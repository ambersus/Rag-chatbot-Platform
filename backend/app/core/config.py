from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "sqlite:///./rag_chatbot.db"  # default: SQLite (no setup needed)

    # JWT
    SECRET_KEY: str = "change-me-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # Admin registration gate
    ADMIN_SECRET_CODE: str = "admin@rag2024"  # override in .env

    # Google OAuth
    GOOGLE_CLIENT_ID: str = "588108687476-j4p36kac6qm499mn6hanqp39kjn93ucn.apps.googleusercontent.com"
    GOOGLE_CLIENT_SECRET: str = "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"


    # ─────────────────────────────────────────────────────────────
    # LLM PROVIDERS
    # ─────────────────────────────────────────────────────────────

    # OpenAI
    OPENAI_API_KEY: str = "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"
    EMBEDDING_MODEL: str = "text-embedding-3-small"

    # Gemini
    GEMINI_API_KEY: str = "AIzaSyBFEjUYQFHdvyK_9zpW1AGXyTnNizLIqVk"
    GEMINI_EMBEDDING_MODEL: str = "models/embedding-001"

    # Provider Selection
    # Supported:
    # "openai" | "anthropic" | "gemini" | "ollama"
    LLM_PROVIDER: str = "ollama"

    # ─────────────────────────────────────────────────────────────
    # OLLAMA (LOCAL LLM)
    # ─────────────────────────────────────────────────────────────

    # Local Ollama server
    OLLAMA_BASE_URL: str = "http://localhost:11434"

    # Main chat model
    OLLAMA_MODEL: str = "mistral"

    # Embedding model
    OLLAMA_EMBEDDING_MODEL: str = "nomic-embed-text"

    # Ollama generation settings
    OLLAMA_TEMPERATURE: float = 0.2
    OLLAMA_TOP_P: float = 0.9
    OLLAMA_NUM_CTX: int = 4096

    # ─────────────────────────────────────────────────────────────
    # FILES / RAG
    # ─────────────────────────────────────────────────────────────

    UPLOAD_DIR: str = "uploads"
    MAX_FILE_SIZE_MB: int = 20

    # Better settings for Mistral RAG
    CHUNK_SIZE: int = 500
    CHUNK_OVERLAP: int = 50

    # Retrieval
    TOP_K_RESULTS: int = 5

    # Ignore weak matches
    MIN_SIMILARITY_SCORE: float = 0.35

    # ─────────────────────────────────────────────────────────────
    # CORS
    # ─────────────────────────────────────────────────────────────

    ALLOWED_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    @property
    def allowed_origins_list(self) -> List[str]:
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",")]

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()