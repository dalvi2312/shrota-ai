# 🎙️ Shrota AI — Multilingual Speech-to-Text Application

A production-ready, multilingual Speech-to-Text application powered by **Groq's Whisper Large V3 Turbo** model. Built with a modern **React** frontend and **FastAPI** backend, featuring the signature floating pill navigation, 3D particle voice orb, ambient spotlight glow, and full CRUD capabilities.

---

## ✨ Features

- **Real-time Speech-to-Text** — Record audio from your microphone and get instant transcriptions
- **Multilingual Support** — Handles mixed-language speech (e.g., Hindi + English) seamlessly
- **CRUD Operations** — Create, view, edit, and delete transcriptions
- **Persistent Storage** — All transcriptions stored in MySQL database
- **Clean Chat UI** — Minimalistic black & sky blue themed interface
- **Responsive Design** — Works on desktop and mobile devices
- **Production Ready** — Docker Compose deployment, proper project structure

---

## 🏗️ Tech Stack

| Layer      | Technology                        |
|------------|-----------------------------------|
| Frontend   | React 18 + Vite                   |
| Backend    | FastAPI (Python 3.12)             |
| Database   | MySQL 8.0                         |
| AI Model   | Whisper Large V3 Turbo (via Groq) |
| Deployment | Docker + Docker Compose           |

---

## 📁 Project Structure

```
VoiceScribe/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py              # FastAPI application entry point
│   │   ├── config.py            # Environment configuration
│   │   ├── database.py          # SQLAlchemy database setup
│   │   ├── models/
│   │   │   └── transcription.py # Database model
│   │   ├── schemas/
│   │   │   └── transcription.py # Pydantic validation schemas
│   │   ├── routers/
│   │   │   └── transcriptions.py # API route handlers
│   │   └── services/
│   │       └── groq_service.py  # Groq Whisper API integration
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/          # React UI components
│   │   ├── services/            # API client
│   │   ├── hooks/               # Custom React hooks
│   │   ├── App.jsx              # Root component
│   │   └── main.jsx             # Entry point
│   ├── package.json
│   ├── vite.config.js
│   └── Dockerfile
├── docker-compose.yml           # Multi-service orchestration
├── .env                         # Environment variables
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ and **npm/pnpm**
- **Python** 3.12+
- **MySQL** 8.0+ (or use Docker)
- **Groq API Key** — Get one free at [console.groq.com](https://console.groq.com)

### Option 1: Docker Compose (Recommended)

1. **Clone & configure environment:**
   ```bash
   cd "Procucev AI"
   cp .env.example .env
   # Edit .env and add your GROQ_API_KEY
   ```

2. **Start all services:**
   ```bash
   docker-compose up --build
   ```

3. **Access the app:**
   - Frontend: [http://localhost](http://localhost)
   - Backend API: [http://localhost:8000](http://localhost:8000)
   - API Docs: [http://localhost:8000/docs](http://localhost:8000/docs)

### Option 2: Local Development

#### 1. Start MySQL

Make sure MySQL is running and create the database:

```sql
CREATE DATABASE speech_to_text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

#### 2. Configure Environment

Edit the `.env` file in the project root:

```env
GROQ_API_KEY=your_actual_groq_api_key
DATABASE_URL=mysql+pymysql://root:your_password@localhost:3306/speech_to_text
CORS_ORIGINS=http://localhost:5173
```

#### 3. Start the Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate    # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### 4. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

#### 5. Open the App

Navigate to [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🔌 API Endpoints

| Method   | Endpoint                             | Description                |
|----------|--------------------------------------|----------------------------|
| `POST`   | `/api/transcriptions/transcribe`     | Upload audio & transcribe  |
| `GET`    | `/api/transcriptions/?user_id=...`   | Get all user transcriptions|
| `GET`    | `/api/transcriptions/{id}`           | Get single transcription   |
| `PUT`    | `/api/transcriptions/{id}`           | Update transcription text  |
| `DELETE` | `/api/transcriptions/{id}`           | Delete a transcription     |
| `GET`    | `/api/health`                        | Health check               |

Full API documentation available at `/docs` (Swagger UI) when the backend is running.

---

## 🎨 UI Theme

The application uses a carefully crafted dark theme:

- **Background**: Deep black (`#0a0a0a`)
- **Accent**: Sky blue (`#38bdf8`)
- **Text**: Soft white (`#f0f0f0`)
- **Design**: Minimalistic, distraction-free chat interface

---

## 📝 License

This project is for personal/educational use. The Groq API has usage limits on the free tier.

---

## 🙏 Acknowledgments

- [Groq](https://groq.com) — Ultra-fast AI inference
- [OpenAI Whisper](https://github.com/openai/whisper) — Speech recognition model
- [FastAPI](https://fastapi.tiangolo.com) — Modern Python web framework
- [React](https://react.dev) — UI library
