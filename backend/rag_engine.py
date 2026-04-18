"""
RAG Engine Module
Handles LLM integration for generating answers and summaries.
"""

import os
from typing import Dict, List, Optional

from dotenv import load_dotenv
from groq import Groq

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))


class RAGEngine:
    """
    RAG Engine for generating answers using LLM
    
    Supports:
    - Groq (Llama 3, Mixtral, etc.) - Fast, free tier
    - Google Gemini (alternative option)
    """
    
    def __init__(self, provider: Optional[str] = None):
        self.provider = (provider or os.getenv("LLM_PROVIDER", "groq")).lower()
        self.client_ready = False
        self.model = None
        
        if self.provider == "groq":
            self._init_groq()
        elif self.provider == "gemini":
            self._init_gemini()
        else:
            raise ValueError(f"Unsupported provider: {self.provider}")
    
    def _init_groq(self):
        """Initialize Groq client"""
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            print("Warning: GROQ_API_KEY not found in environment variables")
            print("Get a free key at: https://console.groq.com/keys")
            self.groq_client = None
            return

        self.groq_client = Groq(api_key=api_key)
        self.model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
        self.client_ready = True
    
    def _init_gemini(self):
        """Initialize Google Gemini client"""
        import google.generativeai as genai
        
        api_key = os.getenv("GOOGLE_API_KEY")
        if not api_key:
            print("Warning: GOOGLE_API_KEY not found in environment variables")
            self.gemini_model = None
            return

        genai.configure(api_key=api_key)
        self.gemini_model = genai.GenerativeModel(os.getenv("GEMINI_MODEL", "gemini-1.5-flash"))
        self.client_ready = True
    
    def generate_answer(self, question: str, context: List[Dict], language: str = "tr") -> str:
        """
        Generate an answer using retrieved context
        
        Args:
            question: User's question
            context: Retrieved chunks with text and metadata
            language: Response language (default: Turkish)
        
        Returns:
            Generated answer
        """
        if not context:
            return "Üzgünüm, ilgili bilgi bulunamadı. Lütfen daha spesifik bir soru sorun veya farklı dokümanlar yükleyin."

        if not self.client_ready:
            return self._missing_provider_message()
        
        # Build context from retrieved chunks
        context_text = self._build_context(context)
        
        # Create prompt
        prompt = self._create_chat_prompt(question, context_text, language)
        
        # Generate response
        if self.provider == "groq":
            return self._generate_with_groq(prompt)
        if self.provider == "gemini":
            return self._generate_with_gemini(prompt)
        return self._missing_provider_message()
    
    def _build_context(self, chunks: List[Dict]) -> str:
        """Build formatted context from chunks"""
        context_parts = []
        
        for i, chunk in enumerate(chunks, 1):
            doc_name = chunk.get('metadata', {}).get('document_name', 'Belirsiz')
            context_parts.append(f"--- Belge {i} ({doc_name}) ---\n{chunk['text']}")
        
        return "\n\n".join(context_parts)
    
    def _create_chat_prompt(self, question: str, context: str, language: str = "tr") -> str:
        """Create RAG prompt for chat"""
        if language == "tr":
            prompt = f"""Sen yapay zeka destekli bir doküman analiz asistanısın. Aşağıdaki bağlam bilgisini kullanarak kullanıcının sorusunu yanıtla.

KURALLAR:
- Yanıtını SADECE verilen bağlam bilgisine dayanarak oluştur.
- Bağlamda bulunmayan bilgileri tahmin etme veya uydurma.
- Belirsiz bir durum varsa, bunu belirt.
- Türkçe ve samimi bir dil kullan.
- Yanıtın başında emoji kullanarak konuyu özetle (📄, 🔍, 💡, 📊 gibi).

BAĞLAM:
{context}

SORU:
{question}

CEVAP:"""
        else:
            prompt = f"""You are an AI-powered document analysis assistant. Answer the user's question using the provided context.

RULES:
- Answer ONLY based on the provided context.
- Do not invent or guess information not in the context.
- If unclear, mention it.
- Use English.

CONTEXT:
{context}

QUESTION:
{question}

ANSWER:"""
        
        return prompt
    
    def _generate_with_groq(self, prompt: str) -> str:
        """Generate response using Groq"""
        try:
            if not self.groq_client:
                return self._missing_provider_message()

            completion = self.groq_client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "system",
                        "content": "Sen yardımcı ve bilgilendirici bir doküman analiz asistanısın."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                temperature=0.3,
                max_tokens=1000
            )
            
            return completion.choices[0].message.content
            
        except Exception as e:
            print(f"Groq API error: {e}")
            return f"Üzgünüm, bir hata oluştu: {str(e)}"
    
    def _generate_with_gemini(self, prompt: str) -> str:
        """Generate response using Google Gemini"""
        try:
            if not self.gemini_model:
                return self._missing_provider_message()

            response = self.gemini_model.generate_content(prompt)
            return response.text
        except Exception as e:
            print(f"Gemini API error: {e}")
            return f"Üzgünüm, bir hata oluştu: {str(e)}"
    
    def generate_summary(self, text: str, language: str = "tr") -> str:
        """
        Generate a summary of the provided text
        
        Args:
            text: The text to summarize
            language: Response language
        
        Returns:
            Generated summary
        """
        if not self.client_ready:
            return self._missing_provider_message()

        if language == "tr":
            prompt = f"""Aşağıdaki dokümanların kapsamlı ve iyi yapılandırılmış bir özetini oluştur.

ÖZETİNDE ŞUNLARI İÇER:
1. Ana konular ve temalar
2. Önemli noktalar
3. Dokümanlar arası benzerlikler ve farklar
4. Genel yargı ve çıkarımlar

METİN:
{text}

ÖZET:"""
        else:
            prompt = f"""Create a comprehensive and well-structured summary of the following documents.

INCLUDE IN SUMMARY:
1. Main topics and themes
2. Key points
3. Similarities and differences between documents
4. General conclusions and findings

TEXT:
{text}

SUMMARY:"""
        
        if self.provider == "groq":
            return self._generate_with_groq(prompt)
        if self.provider == "gemini":
            return self._generate_with_gemini(prompt)
        return self._missing_provider_message()
    
    def generate_comparison(self, docs_info: List[Dict], language: str = "tr") -> str:
        """
        Generate a comparison between documents
        
        Args:
            docs_info: List of document info with their content
            language: Response language
        
        Returns:
            Generated comparison
        """
        if language == "tr":
            prompt = f"""Aşağıdaki dokümanları karşılaştır ve analiz et.

KARŞILAŞTIRMA:
- Benzerlikleri vurgula
- Farkları detaylandır
- Her birinin güçlü/zayıf yönlerini belirle
- Birbirini tamamlayan kısımları göster

DOKÜMANLAR:
{docs_info}

KARŞILAŞTIRMA ANALİZİ:"""
        else:
            prompt = f"""Compare and analyze the following documents.

COMPARISON:
- Highlight similarities
- Detail differences
- Identify strengths/weaknesses of each
- Show complementary parts

DOCUMENTS:
{docs_info}

COMPARISON ANALYSIS:"""
        
        if not self.client_ready:
            return self._missing_provider_message()

        if self.provider == "groq":
            return self._generate_with_groq(prompt)
        if self.provider == "gemini":
            return self._generate_with_gemini(prompt)
        return self._missing_provider_message()

    def _missing_provider_message(self) -> str:
        """Return a clear message when the selected LLM provider is unavailable."""
        if self.provider == "gemini":
            return (
                "Gemini kullanımı için `backend/.env` dosyasında geçerli bir "
                "`GOOGLE_API_KEY` tanımlanmalıdır."
            )
        return (
            "Groq kullanımı için `backend/.env` dosyasında geçerli bir "
            "`GROQ_API_KEY` tanımlanmalıdır."
        )