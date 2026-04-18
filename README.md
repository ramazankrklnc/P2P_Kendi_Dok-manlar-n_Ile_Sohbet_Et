# RAG Document Analyzer

Yapay zeka destekli doküman analiz sistemi - Dokümanlarınızı yükleyin, analiz edin ve AI ile sohbet edin.

## 📋 Proje Hakkında

Bu proje, **RAG (Retrieval-Augmented Generation)** mantığını kullanarak kullanıcıların farklı formatlardaki dokümanları yükleyebileceği ve bu dokümanlar üzerinden yapay zeka ile etkileşim kurabileceği bir uygulamadır.

### Özellikler

- ✅ **Çoklu Dosya Formatı Desteği**: TXT, PDF, DOC, DOCX
- 🔍 **Akıllı Arama**: Vektör benzerlik yöntemi ile ilgili içerikleri bulma
- 💬 **Soru-Cevap**: Dokümanlar içerisinden anlamlı cevaplar
- 📝 **Özetleme**: Dokümanların birleşik özetlerini alma
- 🤖 **LLM Entegrasyonu**: Groq (Llama 3) veya Google Gemini
- 🗄️ **Vektör Veritabanı**: ChromaDB ile kalıcı depolama

## 🏗️ Mimari

```
┌─────────────────────────────────────────────────────────────────┐
│                    DOKÜMAN YÜKLEME AKIŞI                         │
└─────────────────────────────────────────────────────────────────┘

1. Dosya Yükleme           → TXT / PDF / DOC / DOCX
         ↓
2. Metne Çevirme           → pdfplumber / python-docx / docx2txt
         ↓
3. Metin Temizleme         → Whitespace, format düzeltme
         ↓
4. Chunking                → 512 token + overlap
         ↓
5. Embedding Oluşturma     → sentence-transformers (multi-lingual)
         ↓
6. Vektör DB Kayıt         → ChromaDB (kalıcı storage)

┌─────────────────────────────────────────────────────────────────┐
│                      SORU-CEVAP AKIŞI                            │
└─────────────────────────────────────────────────────────────────┘

1. Soru Al
         ↓
2. Embedding Oluşturma   → Query embedding
         ↓
3. Vector Search          → Top K benzer chunk
         ↓
4. LLM Cevap Üretimi      → Context + Soru → Cevap
         ↓
5. Cevap Döndür            → + Kaynaklar
```

## 🚀 Başlangıç

### Frontend Kurulumu

```bash
npm install
npm run dev
```

Frontend: `http://localhost:5173`

### Backend Kurulumu

```bash
cd backend

# Python sanal ortam oluşturma (önerilir)
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Bağımlılıkları yükle
pip install -r requirements.txt

# .env dosyasını oluştur ve ayarla
cp .env.example .env  # Windows PowerShell: Copy-Item .env.example .env

# .env dosyasını düzenle ve API key ekle
nano .env
```

#### API Key Alma

**Groq (Ücretsiz):**
1. https://console.groq.com/keys adresine git
2. Ücretsiz hesap oluştur
3. API key'ı kopyala
4. `backend/.env` dosyasına ekle: `GROQ_API_KEY=your_key_here`

**Google Gemini (Alternatif):**
1. https://makersuite.google.com/app/apikey adresine git
2. Proje oluştur
3. API key'ı kopyala
4. `backend/.env` dosyasına ekle: `GOOGLE_API_KEY=your_key_here`

### Backend'i Başlatma

```bash
cd backend
python main.py
```

Backend: `http://localhost:8000`

API Dokümantasyonu: `http://localhost:8000/docs`

### Frontend API Ayarı

Frontend varsayılan olarak `http://localhost:8000` adresine bağlanır.
Farklı bir backend adresi kullanmak isterseniz proje kökünde `.env` oluşturup şu değişkeni ekleyebilirsiniz:

```bash
VITE_API_BASE_URL=http://localhost:8000
```

## ✅ Çalışan Özellikler

- Çoklu doküman yükleme (`TXT`, `PDF`, `DOC`, `DOCX`)
- Metne çevirme, temizleme ve chunking
- Sentence-transformers ile embedding oluşturma
- ChromaDB üzerinde kalıcı vektör saklama
- Dokümanlar üzerinden soru-cevap
- Bir veya birden fazla doküman için özet çıkarma
- Yüklenen dokümanları listeleme ve silme
- Chat yanıtlarında kullanılan kaynak chunk'ları görüntüleme
- Backend yeniden başlatıldığında doküman metadata'sını geri yükleme

## 📚 API Endpoints

### Doküman Yükleme
```http
POST /api/documents/upload
Content-Type: multipart/form-data

Body: files (multiple)
```

### Doküman Listesi
```http
GET /api/documents
```

### Chat (Soru-Cevap)
```http
POST /api/chat
Content-Type: application/json

Body: {
  "question": "Dokümanlardaki ana konular neler?",
  "documentIds": ["doc-1", "doc-2"] // optional
}
```

### Özet
```http
POST /api/chat/summarize
Content-Type: application/json

Body: {
  "documentIds": ["doc-1", "doc-2"]
}
```

### Doküman Silme
```http
DELETE /api/documents/{document_id}
```

## 🛠️ Teknoloji Stack

### Backend
- **FastAPI** - Web framework
- **pdfplumber** - PDF okuma
- **python-docx** - DOCX okuma
- **sentence-transformers** - Embedding (Türkçe desteği)
- **ChromaDB** - Vektör veritabanı
- **Groq / Google Gemini** - LLM

### Frontend
- **React** - UI framework
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Lucide React** - Icons

## 📁 Proje Yapısı

```
rag-document-analyzer/
├── backend/
│   ├── main.py                    # FastAPI uygulaması
│   ├── document_processor.py      # Doküman işleme
│   ├── vector_store.py             # Vektör DB yönetimi
│   ├── rag_engine.py              # LLM entegrasyonu
│   ├── requirements.txt           # Python bağımlılıkları
│   └── .env.example              # Ortam değişkenleri
│
├── src/
│   ├── App.tsx                    # Ana bileşen
│   ├── components/
│   │   ├── DocumentUploader.tsx   # Dosya yükleme
│   │   ├── DocumentList.tsx       # Doküman listesi
│   │   └── ChatInterface.tsx      # Chat arayüzü
│   ├── types/
│   │   └── index.ts              # TypeScript tipleri
│   └── services/
│       └── api.ts                # API servisleri
│
├── package.json
├── vite.config.ts
└── README.md
```

## 🔧 RAG Pipeline Detayları

### 1. Doküman İşleme
- PDF → `pdfplumber`
- DOCX → `python-docx`
- DOC → `docx2txt`
- TXT → Native Python

### 2. Chunking
- Fixed-size: 512 karakter
- Overlap: 50 karakter
- Sentence boundary-aware

### 3. Embedding
- Model: `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2`
- Destek: 50+ dil (Türkçe dahil)
- Boyut: 384 dimensions

### 4. Vector Search
- Engine: ChromaDB
- Distance metric: Cosine similarity
- Top K: 5 chunks

### 5. LLM
- Provider: Groq (Llama 3.3 70B) veya Google Gemini
- Temperature: 0.3
- Max tokens: 1000

## 📝 Kullanım Örnekleri

### Örnek Sorular
- "Dokümanlardaki ana konular neler?"
- "İki doküman arasındaki farklar neler?"
- "Bu konuda özet bilgi ver"
- "Dokümanlarda hangi teknikler kullanılıyor?"

### Çoklu Doküman Analizi
- Birden fazla doküman aynı anda yüklenebilir
- "Dokümanlar arası karşılaştırma yap"
- "Tüm dokümanların birleşik özeti"

## ⚠️ Notlar

- `DOC` desteği legacy format nedeniyle kullanılan dosyaya ve işletim sistemine göre değişebilir. En stabil deneyim için mümkünse `DOCX` tercih edilmelidir.
- LLM yanıt üretebilmek için `backend/.env` içinde geçerli bir `GROQ_API_KEY` veya `GOOGLE_API_KEY` tanımlanmalıdır.
- Chroma verileri `backend/chroma_db`, doküman metadata'sı varsayılan olarak `backend/data/documents.json` altında tutulur.

## 🤝 Katkıda Bulunma

1. Fork yapın
2. Feature branch oluşturun (`git checkout -b feature/AmazingFeature`)
3. Commit yapın (`git commit -m 'Add some AmazingFeature'`)
4. Push yapın (`git push origin feature/AmazingFeature`)
5. Pull Request açın

## 📄 Lisans

MIT License

## 📧 İletişim

Sorularınız için issue açabilirsiniz.

---

**Not**: Bu proje bir eğitim/hackathon projesi olarak geliştirilmiştir. Üretim kullanımı için ek güvenlik ve hata yönetimi önerilir.