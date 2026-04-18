"""
RAG Document Analyzer - Backend API
FastAPI based backend for document analysis using RAG.
"""

import json
import os
import uuid
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from document_processor import DocumentProcessor
from rag_engine import RAGEngine
from vector_store import VectorStore

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
TEMP_UPLOAD_DIR = BASE_DIR / "temp_uploads"
DOCUMENTS_DB_PATH = Path(os.getenv("DOCUMENTS_DB_PATH", DATA_DIR / "documents.json"))

SUPPORTED_EXTENSIONS = {"txt", "pdf", "doc", "docx"}
SUMMARY_DOC_CHAR_LIMIT = int(os.getenv("SUMMARY_DOC_CHAR_LIMIT", "5000"))
SUMMARY_TOTAL_CHAR_LIMIT = int(os.getenv("SUMMARY_TOTAL_CHAR_LIMIT", "15000"))


def _build_cors_origins() -> List[str]:
    origins = {
        origin.strip()
        for origin in os.getenv("FRONTEND_URL", "http://localhost:5173").split(",")
        if origin.strip()
    }
    if "http://localhost:5173" in origins:
        origins.add("http://127.0.0.1:5173")
    return sorted(origins)


app = FastAPI(
    title="RAG Document Analyzer API",
    description="AI-powered document analysis using RAG pipeline",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_build_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class DocumentInfo(BaseModel):
    id: str
    filename: str
    fileType: str
    fileSize: int
    chunkCount: int
    uploadedAt: str
    status: str


class ChatRequest(BaseModel):
    question: str
    documentIds: Optional[List[str]] = None


class ChatResponse(BaseModel):
    answer: str
    sources: List[dict]


class SummaryRequest(BaseModel):
    documentIds: List[str]


class SummaryResponse(BaseModel):
    summary: str
    documents: List[str]


class UploadResponse(BaseModel):
    documentId: str
    filename: str
    chunkCount: int
    status: str


document_processor = DocumentProcessor()
vector_store = VectorStore()
rag_engine = RAGEngine()


def load_documents_db() -> Dict[str, DocumentInfo]:
    """Load persisted document metadata from disk."""
    if not DOCUMENTS_DB_PATH.exists():
        return {}

    try:
        raw_data = json.loads(DOCUMENTS_DB_PATH.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return {}

    loaded_documents: Dict[str, DocumentInfo] = {}
    for document_id, payload in raw_data.items():
        try:
            loaded_documents[document_id] = DocumentInfo(**payload)
        except Exception:
            continue

    return loaded_documents


def save_documents_db() -> None:
    """Persist document metadata to disk."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    serialized = {
        document_id: document.model_dump()
        for document_id, document in documents_db.items()
    }
    DOCUMENTS_DB_PATH.write_text(
        json.dumps(serialized, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def sync_documents_db() -> None:
    """Restore document metadata from vector storage when the JSON index is missing entries."""
    stored_documents = vector_store.list_documents()
    for payload in stored_documents:
        document_id = payload["id"]
        if document_id in documents_db:
            continue
        documents_db[document_id] = DocumentInfo(**payload)

    if stored_documents:
        save_documents_db()


documents_db: Dict[str, DocumentInfo] = load_documents_db()
sync_documents_db()


def _sorted_documents() -> List[DocumentInfo]:
    return sorted(
        documents_db.values(),
        key=lambda document: document.uploadedAt,
        reverse=True,
    )


def _ensure_known_documents(document_ids: List[str]) -> List[str]:
    known_document_ids = [document_id for document_id in document_ids if document_id in documents_db]
    if not known_document_ids:
        raise HTTPException(status_code=404, detail="No matching documents found")
    return known_document_ids


def _group_chunks_by_document(chunks: List[Dict]) -> Dict[str, List[Dict]]:
    grouped: Dict[str, List[Dict]] = {}
    for chunk in chunks:
        document_id = chunk.get("metadata", {}).get("document_id")
        if not document_id:
            continue
        grouped.setdefault(document_id, []).append(chunk)
    return grouped


def _build_summary_text(grouped_chunks: Dict[str, List[Dict]]) -> str:
    """Build a bounded summary payload for the LLM."""
    document_sections = []

    for document_id, chunks in grouped_chunks.items():
        document_name = documents_db.get(document_id, DocumentInfo(
            id=document_id,
            filename=document_id,
            fileType="",
            fileSize=0,
            chunkCount=0,
            uploadedAt="",
            status="ready",
        )).filename
        text = "\n\n".join(chunk["text"] for chunk in chunks)
        document_sections.append(f"Belge: {document_name}\n\n{text[:SUMMARY_DOC_CHAR_LIMIT]}")

    combined_text = "\n\n".join(document_sections)
    if len(combined_text) <= SUMMARY_TOTAL_CHAR_LIMIT:
        return combined_text

    reduced_sections = []
    for section in document_sections:
        reduced_sections.append(rag_engine.generate_summary(section[:SUMMARY_DOC_CHAR_LIMIT]))

    return "\n\n".join(reduced_sections)[:SUMMARY_TOTAL_CHAR_LIMIT]


@app.get("/")
async def root():
    """API status check."""
    return {
        "status": "active",
        "message": "RAG Document Analyzer API is running",
        "documentCount": len(documents_db),
        "components": {
            "document_processor": "ready",
            "vector_store": "ready",
            "rag_engine": "ready",
        },
    }


@app.get("/api/documents", response_model=List[DocumentInfo])
async def get_documents():
    """Get list of all uploaded documents."""
    return _sorted_documents()


@app.post("/api/documents/upload", response_model=List[UploadResponse])
async def upload_documents(files: List[UploadFile] = File(...)):
    """
    Upload and process documents using the full RAG ingestion pipeline.
    """
    if not files:
        raise HTTPException(status_code=400, detail="At least one file must be uploaded")

    responses = []
    TEMP_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

    for file in files:
        document_id = str(uuid.uuid4())
        temp_file_path: Optional[Path] = None

        try:
            filename = os.path.basename(file.filename or "")
            if not filename:
                raise HTTPException(status_code=400, detail="Uploaded file must have a valid filename")

            file_type = filename.split(".")[-1].lower()
            if file_type not in SUPPORTED_EXTENSIONS:
                raise HTTPException(
                    status_code=400,
                    detail=f"Unsupported file format: {file_type}",
                )

            file_bytes = await file.read()
            if not file_bytes:
                raise HTTPException(status_code=400, detail=f"{filename} is empty")

            temp_file_path = TEMP_UPLOAD_DIR / f"{document_id}_{filename}"
            temp_file_path.write_bytes(file_bytes)

            extracted_text = document_processor.extract_text(str(temp_file_path), filename)
            cleaned_text = document_processor.clean_text(extracted_text)
            if not cleaned_text:
                raise ValueError("No readable text could be extracted from the document")

            chunks = document_processor.chunk_text(cleaned_text)
            if not chunks:
                raise ValueError("Document could not be split into valid chunks")

            uploaded_at = datetime.utcnow().isoformat()
            chunk_payloads = [
                {
                    "text": chunk,
                    "metadata": {
                        "document_id": document_id,
                        "document_name": filename,
                        "chunk_index": index,
                        "file_type": file_type,
                        "file_size": len(file_bytes),
                        "uploaded_at": uploaded_at,
                    },
                }
                for index, chunk in enumerate(chunks)
            ]
            vector_store.batch_add_chunks(chunk_payloads)

            document_info = DocumentInfo(
                id=document_id,
                filename=filename,
                fileType=file_type,
                fileSize=len(file_bytes),
                chunkCount=len(chunks),
                uploadedAt=uploaded_at,
                status="ready",
            )
            documents_db[document_id] = document_info
            save_documents_db()

            responses.append(
                UploadResponse(
                    documentId=document_id,
                    filename=filename,
                    chunkCount=len(chunks),
                    status="ready",
                )
            )
        except HTTPException:
            vector_store.delete_document(document_id)
            raise
        except Exception as exc:
            vector_store.delete_document(document_id)
            print(f"Error processing {file.filename}: {exc}")
            raise HTTPException(
                status_code=500,
                detail=f"Failed to process {file.filename}: {str(exc)}",
            )
        finally:
            if temp_file_path and temp_file_path.exists():
                temp_file_path.unlink(missing_ok=True)

    return responses


@app.post("/api/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """
    Chat with documents using RAG retrieval and generation.
    """
    try:
        question = request.question.strip()
        if not question:
            raise HTTPException(status_code=400, detail="Question cannot be empty")

        filter_dict = None
        if request.documentIds:
            document_ids = _ensure_known_documents(request.documentIds)
            filter_dict = {"document_id": {"$in": document_ids}}

        retrieved_chunks = vector_store.similarity_search(
            query=question,
            k=5,
            filter_dict=filter_dict,
        )

        if not retrieved_chunks:
            return ChatResponse(
                answer="İlgili bilgi bulunamadı. Lütfen daha spesifik bir soru sorun.",
                sources=[],
            )

        answer = rag_engine.generate_answer(
            question=question,
            context=retrieved_chunks,
        )

        sources = [
            {
                "documentId": chunk["metadata"]["document_id"],
                "documentName": chunk["metadata"]["document_name"],
                "chunkIndex": chunk["metadata"]["chunk_index"],
                "similarity": float(chunk.get("score", 0.0)),
                "content": chunk["text"][:280] + "..." if len(chunk["text"]) > 280 else chunk["text"],
            }
            for chunk in retrieved_chunks
        ]

        return ChatResponse(answer=answer, sources=sources)
    except HTTPException:
        raise
    except Exception as exc:
        print(f"Error in chat: {exc}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate response: {str(exc)}",
        )


@app.post("/api/chat/summarize", response_model=SummaryResponse)
async def summarize(request: SummaryRequest):
    """
    Generate a bounded summary for one or more documents.
    """
    try:
        if not request.documentIds:
            raise HTTPException(status_code=400, detail="At least one document is required")

        document_ids = _ensure_known_documents(request.documentIds)
        all_chunks = vector_store.get_all_chunks(
            {"document_id": {"$in": document_ids}},
            sort_by_chunk=True,
        )

        if not all_chunks:
            return SummaryResponse(
                summary="Özetlenecek doküman bulunamadı.",
                documents=document_ids,
            )

        grouped_chunks = _group_chunks_by_document(all_chunks)
        summary_input = _build_summary_text(grouped_chunks)
        summary = rag_engine.generate_summary(summary_input)

        return SummaryResponse(
            summary=summary,
            documents=[documents_db[document_id].filename for document_id in document_ids],
        )
    except HTTPException:
        raise
    except Exception as exc:
        print(f"Error in summarize: {exc}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate summary: {str(exc)}",
        )


@app.delete("/api/documents/{document_id}")
async def delete_document(document_id: str):
    """Delete a document and its chunks from the vector database."""
    try:
        if document_id not in documents_db:
            raise HTTPException(status_code=404, detail="Document not found")

        vector_store.delete_document(document_id)
        del documents_db[document_id]
        save_documents_db()

        return {"message": "Document deleted successfully"}
    except HTTPException:
        raise
    except Exception as exc:
        print(f"Error deleting document: {exc}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to delete document: {str(exc)}",
        )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        app,
        host=os.getenv("API_HOST", "0.0.0.0"),
        port=int(os.getenv("API_PORT", "8000")),
    )