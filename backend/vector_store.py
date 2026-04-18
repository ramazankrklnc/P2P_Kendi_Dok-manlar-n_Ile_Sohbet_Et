"""
Vector Store Module
Handles vector storage and similarity search using ChromaDB.
"""

import os
from typing import Dict, List, Optional

import chromadb
from sentence_transformers import SentenceTransformer


class VectorStore:
    """
    Vector Database Manager using ChromaDB
    
    Responsibilities:
    - Store document chunks as vectors
    - Perform similarity search
    - Manage document lifecycle
    - Handle embeddings (using sentence-transformers)
    """
    
    def __init__(
        self,
        collection_name: str = "documents",
        embedding_model: Optional[str] = None,
        persist_directory: Optional[str] = None,
    ):
        self.collection_name = collection_name
        self.persist_directory = persist_directory or os.getenv("CHROMA_PERSIST_DIR", "./chroma_db")
        self.embedding_model_name = embedding_model or os.getenv(
            "EMBEDDING_MODEL",
            "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
        )
        
        # Initialize embedding model
        # paraphrase-multilingual-MiniLM-L12-v2 supports Turkish and 50+ languages
        print(f"Loading embedding model: {self.embedding_model_name}")
        self.embedding_model = SentenceTransformer(self.embedding_model_name)
        print("Embedding model loaded successfully")
        
        # Initialize ChromaDB
        self.client = chromadb.PersistentClient(path=self.persist_directory)
        self.collection = self.client.get_or_create_collection(
            name=collection_name,
            metadata={"hnsw:space": "cosine"}
        )
        
        print(f"Vector store initialized with {self.collection.count()} existing embeddings")
    
    def add_chunk(
        self, 
        text: str, 
        metadata: Dict,
        chunk_id: Optional[str] = None
    ) -> str:
        """
        Add a chunk to the vector store
        
        Args:
            text: The chunk text
            metadata: Associated metadata (document_id, document_name, chunk_index)
            chunk_id: Optional custom ID
            
        Returns:
            The chunk ID assigned by ChromaDB
        """
        import hashlib
        
        # Generate or use provided chunk ID
        if chunk_id is None:
            chunk_id = hashlib.md5(
                f"{metadata['document_id']}_{metadata['chunk_index']}_{text[:50]}".encode()
            ).hexdigest()
        
        # Create embedding
        embedding = self.embedding_model.encode(text, show_progress_bar=False)
        
        # Add to ChromaDB
        self.collection.add(
            ids=[chunk_id],
            embeddings=[embedding.tolist()],
            documents=[text],
            metadatas=[metadata]
        )
        
        return chunk_id
    
    def batch_add_chunks(self, chunks: List[Dict]) -> List[str]:
        """
        Add multiple chunks in batch
        
        Args:
            chunks: List of dicts with 'text' and 'metadata' keys
            
        Returns:
            List of chunk IDs
        """
        import hashlib
        
        ids = []
        texts = []
        metadatas = []
        
        for chunk in chunks:
            chunk_id = hashlib.md5(
                f"{chunk['metadata']['document_id']}_{chunk['metadata']['chunk_index']}_{chunk['text'][:50]}".encode()
            ).hexdigest()
            
            ids.append(chunk_id)
            texts.append(chunk['text'])
            metadatas.append(chunk['metadata'])
        
        # Create embeddings in batch (more efficient)
        embeddings = self.embedding_model.encode(texts, show_progress_bar=False)
        
        # Add all at once
        self.collection.add(
            ids=ids,
            embeddings=[e.tolist() for e in embeddings],
            documents=texts,
            metadatas=metadatas
        )
        
        return ids
    
    def similarity_search(
        self, 
        query: str, 
        k: int = 5,
        filter_dict: Optional[Dict] = None
    ) -> List[Dict]:
        """
        Search for similar chunks
        
        Args:
            query: The search query
            k: Number of results to return
            filter_dict: Optional metadata filter (e.g., {"document_id": {"$in": ["id1", "id2"]}})
        
        Returns:
            List of dicts with text, metadata, and similarity score
        """
        # Create query embedding
        query_embedding = self.embedding_model.encode(query, show_progress_bar=False)
        
        # Search in ChromaDB
        results = self.collection.query(
            query_embeddings=[query_embedding.tolist()],
            n_results=k,
            where=filter_dict
        )
        
        # Format results
        formatted_results = []
        
        if results['ids'] and results['ids'][0]:
            for i in range(len(results['ids'][0])):
                formatted_results.append({
                    "id": results["ids"][0][i],
                    "text": results["documents"][0][i],
                    "metadata": results["metadatas"][0][i],
                    "score": 1 - results["distances"][0][i],  # Convert distance to similarity
                })
        
        return formatted_results
    
    def get_all_chunks(self, filter_dict: Optional[Dict] = None, sort_by_chunk: bool = False) -> List[Dict]:
        """
        Get all chunks, optionally filtered
        
        Args:
            filter_dict: Optional metadata filter
        
        Returns:
            List of all chunks
        """
        results = self.collection.get(where=filter_dict)
        
        formatted_results = []
        
        if results["ids"]:
            for i in range(len(results["ids"])):
                formatted_results.append({
                    "id": results["ids"][i],
                    "text": results["documents"][i],
                    "metadata": results["metadatas"][i],
                })

        if sort_by_chunk:
            formatted_results.sort(
                key=lambda chunk: (
                    chunk.get("metadata", {}).get("document_name", ""),
                    chunk.get("metadata", {}).get("chunk_index", 0),
                )
            )
        
        return formatted_results
    
    def delete_document(self, document_id: str) -> int:
        """
        Delete all chunks for a document
        
        Args:
            document_id: The document ID
            
        Returns:
            Number of deleted chunks
        """
        # Get all chunks for this document
        results = self.collection.get(where={"document_id": document_id})
        
        if results['ids']:
            self.collection.delete(ids=results['ids'])
            return len(results['ids'])
        
        return 0
    
    def get_document_chunks(self, document_id: str) -> List[Dict]:
        """Get all chunks for a specific document"""
        return self.get_all_chunks(filter_dict={"document_id": document_id}, sort_by_chunk=True)
    
    def count_chunks(self, document_id: Optional[str] = None) -> int:
        """Count chunks, optionally for a specific document"""
        if document_id:
            return len(self.get_document_chunks(document_id))
        return self.collection.count()
    
    def clear_collection(self):
        """Clear all data from the collection"""
        # Delete and recreate collection
        self.client.delete_collection(self.collection_name)
        self.collection = self.client.create_collection(
            name=self.collection_name,
            metadata={"hnsw:space": "cosine"}
        )

    def list_documents(self) -> List[Dict]:
        """Build a document index from stored chunk metadata."""
        chunks = self.get_all_chunks(sort_by_chunk=True)
        documents: Dict[str, Dict] = {}

        for chunk in chunks:
            metadata = chunk.get("metadata", {})
            document_id = metadata.get("document_id")
            if not document_id:
                continue

            document = documents.setdefault(
                document_id,
                {
                    "id": document_id,
                    "filename": metadata.get("document_name", "unknown"),
                    "fileType": metadata.get("file_type", ""),
                    "fileSize": int(metadata.get("file_size", 0)),
                    "chunkCount": 0,
                    "uploadedAt": metadata.get("uploaded_at", ""),
                    "status": "ready",
                },
            )
            document["chunkCount"] += 1

        return sorted(documents.values(), key=lambda document: document.get("uploadedAt", ""), reverse=True)