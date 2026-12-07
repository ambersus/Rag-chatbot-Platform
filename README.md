# RAG Chatbot Platform

A full-stack Retrieval-Augmented Generation (RAG) chatbot for uploading documents, retrieving relevant context, and answering questions using an LLM. The platform includes Google OAuth, role-based access, chat history, document management, and an administrator dashboard.

Built with **React + Vite**, **FastAPI**, **SQLAlchemy**, and support for OpenAI, Gemini, Anthropic, or local Ollama models.

## Features

- JWT-based email/password authentication
- Google OAuth login
- Separate user and administrator roles
- PDF, DOCX, TXT, Markdown, and CSV document ingestion
- Automatic document chunking and embedding generation
- Cosine-similarity document retrieval
- Chat sessions and persistent message history
- Configurable OpenAI, Gemini, Anthropic, or Ollama providers
- Ollama/Mistral local LLM support
- Administrator document and user management
- Responsive React chat interface
- Interactive Swagger and ReDoc API documentation
- SQLite by default, with MySQL supported through SQLAlchemy

## Tech Stack

### Backend

- Python 3.10+
- FastAPI
- SQLAlchemy
- Pydantic and Pydantic Settings
- JWT authentication
- PyMySQL
- OpenAI, Anthropic, Google Generative AI
- Ollama HTTP API
- PyPDF2 and python-docx
- NumPy

### Frontend

- React 18
- Vite 5
- React Router
- Zustand
- Plain CSS

## Repository Structure

```text
Rag-chatbot_wipro/
├── backend/
│   ├── app/
│   │   ├── api/routes/          API endpoints
│   │   ├── core/                Configuration, security, dependencies
│   │   ├── db/                  SQLAlchemy database setup
│   │   ├── models/              Database models
│   │   ├── schemas/             Pydantic request/response schemas
│   │   └── services/
│   │       └── rag_service.py   Parsing, embeddings, retrieval, generation
│   ├── uploads/                 Uploaded document storage
│   ├── database_schema.sql      SQL schema reference
│   ├── rag_chatbot.db           Local SQLite database
│   ├── main.py                  FastAPI application entry point
│   ├── requirements.txt         Python dependencies
│   └── .env.example             Backend environment template
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/            Login, registration, Google OAuth
│   │   │   ├── chat/            Chat sidebar and message window
│   │   │   ├── admin/           Administrator components
│   │   │   └── settings/        User settings components
│   │   ├── pages/               Chat, auth, admin, and settings pages
│   │   ├── store/               Zustand authentication state
│   │   ├── utils/               Frontend utilities
│   │   ├── App.jsx              Application routes
│   │   └── main.jsx             React entry point
│   ├── package.json
│   ├── vite.config.js
│   └── .env.example
├── TEST.py                      Simple Ollama connection test
├── README.md
└── LICENSE.md
```

## How It Works

1. An administrator uploads a document through the application.
2. The backend extracts text from the file.
3. Text is divided into overlapping chunks.
4. Every chunk is converted into an embedding by the selected provider.
5. Embeddings and chunk text are stored in the database.
6. A user submits a chat question.
7. The question is embedded and compared with stored document chunks using cosine similarity.
8. The most relevant chunks are inserted into an RAG prompt.
9. The configured LLM generates an answer based only on the supplied context.
10. The answer, sources, and token usage are saved to the chat session.

## Prerequisites

Install the following:

- Python 3.10 or newer
- Node.js 18 or newer
- npm
- One supported LLM provider:
  - OpenAI API key
  - Gemini API key
  - Anthropic API key
  - Local Ollama installation
- Optional MySQL server

## Backend Setup

### 1. Create and activate a virtual environment

```bash
cd backend
python -m venv venv
```

Linux/macOS:

```bash
source venv/bin/activate
```

Windows:

```bash
venv\Scripts\activate
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure environment variables

```bash
cp .env.example .env
```

Update `backend/.env`:

```dotenv
DATABASE_URL=sqlite:///./rag_chatbot.db
SECRET_KEY=replace-with-a-long-random-secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440

GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

LLM_PROVIDER=ollama
OPENAI_API_KEY=your-openai-key
ANTHROPIC_API_KEY=your-anthropic-key
GEMINI_API_KEY=your-gemini-key

OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=mistral
OLLAMA_EMBEDDING_MODEL=nomic-embed-text

UPLOAD_DIR=uploads
MAX_FILE_SIZE_MB=20
CHUNK_SIZE=500
CHUNK_OVERLAP=50
TOP_K_RESULTS=5
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

For MySQL:

```dotenv
DATABASE_URL=mysql+pymysql://username:password@localhost/rag_chatbot
```

Create the database first:

```sql
CREATE DATABASE rag_chatbot;
```

### 4. Start the API

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The backend will be available at:

- API: http://localhost:8000
- Health check: http://localhost:8000/health
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

SQLAlchemy automatically creates missing tables from the model definitions at startup.

## Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Configure `frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:8000
VITE_GOOGLE_CLIENT_ID=your-google-client-id
```

Open http://localhost:5173.

Vite proxies `/api` requests to `http://localhost:8000`.

## Ollama Setup

For the default local Ollama configuration:

```bash
ollama pull mistral
ollama pull nomic-embed-text
ollama serve
```

Set `LLM_PROVIDER=ollama` in `backend/.env`. The backend calls Ollama using:

- Chat: `http://localhost:11434/api/chat`
- Embeddings: `http://localhost:11434/api/embeddings`

## LLM Provider Configuration

| Provider | `LLM_PROVIDER` | Required settings |
|---|---|---|
| OpenAI | `openai` | `OPENAI_API_KEY` |
| Gemini | `gemini` | `GEMINI_API_KEY` |
| Anthropic | `anthropic` | `ANTHROPIC_API_KEY` |
| Ollama | `ollama` | Ollama running locally |

OpenAI uses `gpt-4o` and `text-embedding-3-small`. Gemini uses `gemini-1.5-flash` and `models/embedding-001`. Anthropic uses `claude-sonnet-4-20250514` while embeddings fall back to OpenAI.

## Google OAuth

1. Create an OAuth 2.0 client in Google Cloud Console.
2. Add `http://localhost:5173` to authorized JavaScript origins.
3. Set the client ID in both:
   - `backend/.env`
   - `frontend/.env`
4. Set `GOOGLE_CLIENT_SECRET` in `backend/.env`.

> Never commit real API keys, OAuth secrets, JWT secrets, or `.env` files.

## API Groups

The backend registers routes under `/api/v1`:

- `/api/v1/auth` — registration, login, Google authentication
- `/api/v1/users` — profile and user settings
- `/api/v1/documents` — document upload, processing, and retrieval
- `/api/v1/chat` — chat sessions and messages
- `/api/v1/admin` — administrator operations

Run `uvicorn` and open `/docs` for the complete interactive endpoint reference.

## Database Models

The SQLAlchemy model module defines:

- Users
- Documents
- Embeddings
- Chat sessions
- Chat messages
- Admin settings or activity metadata

A SQL schema reference is also provided in `backend/database_schema.sql`.

## Supported Documents

- PDF: `.pdf`
- Word: `.docx` and `.doc`
- Text: `.txt`
- Markdown: `.md`
- CSV: `.csv`

Document processing enforces the configured `MAX_FILE_SIZE_MB` limit.

## Security Considerations

Before production deployment:

- Replace every hard-coded secret and API key.
- Use environment variables or a secrets manager.
- Restrict CORS origins.
- Restrict or disable FastAPI documentation routes.
- Use HTTPS for frontend and backend deployments.
- Add rate limiting and request-size enforcement.
- Replace direct local file storage with object storage if needed.
- Remove `backend/venv`, `frontend/node_modules`, SQLite databases, generated caches, and uploaded test files from the repository.
- Add `.gitignore` rules for secrets, virtual environments, dependencies, uploads, and databases.
- Rotate any credentials already committed to Git history.

## Running a Production Build

Build the frontend:

```bash
cd frontend
npm run build
```

Serve the backend:

```bash
cd backend
uvicorn main:app --host 0.0.0.0 --port 8000
```

Deploy `frontend/dist` to a static host or integrate it with your preferred web server. Configure the static host to route unknown application routes to `index.html`.

## Testing Ollama

A minimal Ollama test script is included:

```bash
python TEST.py
```

It sends a “What is RAG?” request to the `mistral` model.

## License

The repository currently includes `LICENSE.md`, but it contains only the text `hi`. It does not establish a recognized software license. Add an appropriate license before distributing or reusing the project.

## Follow-up Questions

- How should the `/api/v1/chat` and `/api/v1/documents` route contracts be documented with example requests?
- Which secrets in `backend/app/core/config.py` have already been exposed and need immediate rotation?
- Should the repository remove generated directories and the committed SQLite database before deployment?
