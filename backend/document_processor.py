"""
Document Processor Module
Handles document text extraction, cleaning, and chunking.
"""

import re
from typing import List

import docx
import pdfplumber

try:
    from docx2txt import process as doc_process
except ImportError:  # pragma: no cover - depends on optional install state
    doc_process = None


class DocumentProcessor:
    """
    Processes documents for RAG pipeline:
    - Extracts text from various formats
    - Cleans and preprocesses text
    - Splits text into chunks
    """
    
    def __init__(
        self,
        chunk_size: int = 512,
        chunk_overlap: int = 50,
        min_chunk_length: int = 100
    ):
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
        self.min_chunk_length = min_chunk_length
    
    def extract_text(self, file_path: str, filename: str) -> str:
        """
        Step 1-2: Extract text from document
        
        Supported formats:
        - TXT: Plain text (direct read)
        - PDF: pdfplumber library
        - DOCX: python-docx or docx2txt
        - DOC: pydocx or convert approach
        """
        file_extension = filename.split(".")[-1].lower()
        
        try:
            if file_extension == "txt":
                return self._extract_from_txt(file_path)
            
            elif file_extension == "pdf":
                return self._extract_from_pdf(file_path)
            
            elif file_extension == "docx":
                return self._extract_from_docx(file_path)
            
            elif file_extension == "doc":
                # Legacy DOC extraction quality varies by operating system and file origin.
                return self._extract_from_doc(file_path)
            
            else:
                raise ValueError(f"Unsupported file format: {file_extension}")
                
        except Exception as e:
            raise Exception(f"Failed to extract text from {filename}: {str(e)}")
    
    def _extract_from_txt(self, file_path: str) -> str:
        """Extract text from plain text file"""
        encodings = ["utf-8", "utf-8-sig", "latin-1", "windows-1254", "iso-8859-9"]
        
        for encoding in encodings:
            try:
                with open(file_path, "r", encoding=encoding) as f:
                    return f.read()
            except UnicodeDecodeError:
                continue
        
        raise Exception("Could not decode the text file with any supported encoding")
    
    def _extract_from_pdf(self, file_path: str) -> str:
        """
        Extract text from PDF using pdfplumber
        
        pdfplumber advantages:
        - Handles complex PDF layouts better
        - Supports Turkish characters
        - Extracts tables and structured content
        """
        text = []
        
        with pdfplumber.open(file_path) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text.append(page_text)
        
        if not text:
            raise Exception("No readable text found in PDF")

        return "\n\n".join(text)
    
    def _extract_from_docx(self, file_path: str) -> str:
        """
        Extract text from DOCX using python-docx
        
        python-docx advantages:
        - Native DOCX support
        - Preserves paragraph structure
        - Handles UTF-8 encoding properly
        """
        doc = docx.Document(file_path)
        paragraphs = []
        
        for paragraph in doc.paragraphs:
            if paragraph.text.strip():
                paragraphs.append(paragraph.text)
        
        if not paragraphs:
            raise Exception("No readable text found in DOCX")

        return "\n\n".join(paragraphs)
    
    def _extract_from_doc(self, file_path: str) -> str:
        """
        Extract text from older DOC format using docx2txt
        
        Note: DOC files are legacy format, conversion may be needed
        """
        if doc_process is None:
            raise Exception(
                "docx2txt is not installed. Install it with `pip install docx2txt` "
                "or convert legacy DOC files to DOCX."
            )

        try:
            text = doc_process(file_path)
            cleaned_text = self.clean_text(text or "")
            if not cleaned_text:
                raise Exception(
                    "No readable text could be extracted from this DOC file. "
                    "Legacy DOC support is limited; converting the file to DOCX is recommended."
                )
            return cleaned_text
        except Exception as e:
            raise Exception(f"Failed to extract from DOC file. Consider converting to DOCX: {str(e)}")
    
    def clean_text(self, text: str) -> str:
        """
        Step 3: Clean and preprocess text
        
        Operations:
        - Remove excessive whitespace
        - Normalize line breaks
        - Clean up special characters (optional)
        - Preserve Turkish characters
        """
        if not text:
            return ""

        text = text.replace("\r\n", "\n").replace("\r", "\n")
        text = re.sub(r"[\f\x0C]+", "\n\n", text)
        text = re.sub(r"\t+", " ", text)

        lines = [re.sub(r"[ \u00A0]+", " ", line).strip() for line in text.split("\n")]

        paragraphs = []
        current_lines: List[str] = []

        for line in lines:
            if line:
                current_lines.append(line)
                continue

            if current_lines:
                paragraphs.append(" ".join(current_lines))
                current_lines = []

        if current_lines:
            paragraphs.append(" ".join(current_lines))

        cleaned_paragraphs = [
            re.sub(r"\s{2,}", " ", paragraph).strip()
            for paragraph in paragraphs
            if paragraph.strip()
        ]

        return "\n\n".join(cleaned_paragraphs).strip()
    
    def chunk_text(self, text: str) -> List[str]:
        """
        Step 4: Split text into chunks for embedding
        
        Strategy:
        - Use token/approximate character-based chunking
        - Maintain overlap between chunks
        - Respect sentence boundaries when possible
        - Filter out very short chunks
        """
        if not text:
            return []

        chunks = []
        paragraphs = [paragraph.strip() for paragraph in text.split("\n\n") if paragraph.strip()]
        current_chunk = ""
        
        for paragraph in paragraphs:
            paragraph_pieces = self._split_large_paragraph(paragraph)

            for piece in paragraph_pieces:
                if len(current_chunk) + len(piece) + 2 > self.chunk_size:
                    if current_chunk:
                        chunks.append(current_chunk.strip())
                        current_chunk = self._build_overlap(current_chunk, piece)
                    else:
                        current_chunk = piece
                else:
                    if current_chunk:
                        current_chunk = f"{current_chunk}\n\n{piece}"
                    else:
                        current_chunk = piece

        if current_chunk:
            chunks.append(current_chunk.strip())
        
        chunks = [
            chunk for chunk in chunks 
            if len(chunk) >= self.min_chunk_length
        ]
        
        if not chunks and text:
            chunks = [text[:self.chunk_size]]
        
        return chunks

    def _split_large_paragraph(self, paragraph: str) -> List[str]:
        """Split oversized paragraphs into sentence-aware pieces."""
        if len(paragraph) <= self.chunk_size:
            return [paragraph]

        sentences = re.split(r"(?<=[.!?])\s+", paragraph)
        sentences = [sentence.strip() for sentence in sentences if sentence.strip()]
        if not sentences:
            return [paragraph[:self.chunk_size]]

        pieces = []
        current_piece = ""

        for sentence in sentences:
            if len(sentence) > self.chunk_size:
                if current_piece:
                    pieces.append(current_piece.strip())
                    current_piece = ""

                start = 0
                step = max(self.chunk_size - self.chunk_overlap, 1)
                while start < len(sentence):
                    pieces.append(sentence[start:start + self.chunk_size].strip())
                    start += step
                continue

            if len(current_piece) + len(sentence) + 1 > self.chunk_size:
                if current_piece:
                    pieces.append(current_piece.strip())
                current_piece = sentence
            else:
                current_piece = f"{current_piece} {sentence}".strip()

        if current_piece:
            pieces.append(current_piece.strip())

        return pieces

    def _build_overlap(self, previous_chunk: str, next_piece: str) -> str:
        """Carry a small word overlap between adjacent chunks."""
        overlap_word_count = max(self.chunk_overlap // 6, 5)
        overlap_words = previous_chunk.split()[-overlap_word_count:]
        overlap_text = " ".join(overlap_words).strip()

        if overlap_text:
            return f"{overlap_text}\n\n{next_piece}".strip()
        return next_piece    
    def chunk_by_sentences(self, text: str) -> List[str]:
        """
        Alternative chunking: Sentence-based
        Better for maintaining semantic boundaries
        """
        # Split by sentence endings
        sentences = re.split(r"[.!?]+", text)
        sentences = [s.strip() for s in sentences if s.strip()]
        
        chunks = []
        current_chunk = ""
        
        for sentence in sentences:
            if len(current_chunk) + len(sentence) > self.chunk_size:
                if current_chunk:
                    chunks.append(current_chunk.strip())
                    # Add overlap logic here if needed
                current_chunk = sentence
            else:
                if current_chunk:
                    current_chunk += ' ' + sentence
                else:
                    current_chunk = sentence
        
        if current_chunk:
            chunks.append(current_chunk.strip())
        
        # Filter short chunks
        chunks = [c for c in chunks if len(c) >= self.min_chunk_length]
        
        return chunks
    
    def get_document_stats(self, text: str) -> dict:
        """Get statistics about the processed document"""
        words = text.split()
        sentences = len(re.split(r'[.!?]+', text))
        paragraphs = len(text.split('\n\n'))
        
        return {
            "character_count": len(text),
            "word_count": len(words),
            "sentence_count": sentences,
            "paragraph_count": paragraphs,
            "avg_word_length": sum(len(w) for w in words) / len(words) if words else 0,
        }
