"""
RAG Service: handles document parsing, chunking, embedding, and retrieval.

Supported LLM/Embedding providers:
  - openai    → text-embedding-3-small (default)
  - gemini    → models/text-embedding-004
  - anthropic → still uses OpenAI embeddings (Anthropic has no embedding API)
  - ollama    → local models like mistral + nomic-embed-text
"""

import os
import uuid
import logging
import numpy as np
from typing import List, Tuple

from app.core.config import settings
from app.models.models import Document, Embedding

logger = logging.getLogger(__name__)


# ─── Text Extraction ──────────────────────────────────────────────────────────

def extract_text_from_pdf(file_path: str) -> str:
    try:
        import PyPDF2

        text = ""

        with open(file_path, "rb") as f:
            reader = PyPDF2.PdfReader(f)

            for page in reader.pages:
                extracted = page.extract_text()

                if extracted:
                    text += extracted + "\n"

        return text.strip()

    except Exception as e:
        logger.error(f"PDF extraction error: {e}")
        raise


def extract_text_from_docx(file_path: str) -> str:
    try:
        import docx

        doc = docx.Document(file_path)

        return "\n".join(
            [para.text for para in doc.paragraphs if para.text.strip()]
        )

    except Exception as e:
        logger.error(f"DOCX extraction error: {e}")
        raise


def extract_text_from_txt(file_path: str) -> str:
    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
        return f.read()


def extract_text(file_path: str, file_type: str) -> str:
    ext = file_type.lower().strip(".")

    if ext == "pdf":
        return extract_text_from_pdf(file_path)

    elif ext in ("docx", "doc"):
        return extract_text_from_docx(file_path)

    elif ext in ("txt", "md", "csv"):
        return extract_text_from_txt(file_path)

    else:
        raise ValueError(f"Unsupported file type: {file_type}")


# ─── Chunking ─────────────────────────────────────────────────────────────────

def chunk_text(
    text: str,
    chunk_size: int = None,
    overlap: int = None
) -> List[str]:
    """
    Split text into overlapping chunks by word count.
    """

    # Better defaults for Mistral RAG
    chunk_size = chunk_size or settings.CHUNK_SIZE or 500
    overlap = overlap or settings.CHUNK_OVERLAP or 50

    words = text.split()

    if not words:
        return []

    chunks = []
    start = 0

    while start < len(words):
        end = start + chunk_size

        chunk = " ".join(words[start:end])

        if chunk.strip():
            chunks.append(chunk.strip())

        start += chunk_size - overlap

    return chunks


# ─── Embedding ────────────────────────────────────────────────────────────────

def get_embedding(text: str) -> List[float]:
    """
    Get a single embedding vector using the configured provider.
    """

    provider = settings.LLM_PROVIDER.lower()

    if provider == "gemini":
        return _get_gemini_embedding(text)

    elif provider == "ollama":
        return _get_ollama_embedding(text)

    else:
        # OpenAI (also fallback for Anthropic)
        return _get_openai_embedding(text)


def get_embeddings_batch(texts: List[str]) -> List[List[float]]:
    """
    Get embeddings for multiple texts.
    """

    provider = settings.LLM_PROVIDER.lower()

    if provider == "gemini":
        return [_get_gemini_embedding(t) for t in texts]

    elif provider == "ollama":
        return _get_ollama_embeddings_batch(texts)

    else:
        return _get_openai_embeddings_batch(texts)


# ── OpenAI ────────────────────────────────────────────────────────────────────

def _get_openai_embedding(text: str) -> List[float]:
    from openai import OpenAI

    client = OpenAI(api_key=settings.OPENAI_API_KEY)

    response = client.embeddings.create(
        model=settings.EMBEDDING_MODEL,
        input=text[:8000],
    )

    return response.data[0].embedding


def _get_openai_embeddings_batch(texts: List[str]) -> List[List[float]]:
    from openai import OpenAI

    client = OpenAI(api_key=settings.OPENAI_API_KEY)

    all_embeddings = []

    for i in range(0, len(texts), 100):
        batch = [t[:8000] for t in texts[i:i + 100]]

        response = client.embeddings.create(
            model=settings.EMBEDDING_MODEL,
            input=batch
        )

        all_embeddings.extend([r.embedding for r in response.data])

    return all_embeddings


# ── Gemini ────────────────────────────────────────────────────────────────────

def _get_gemini_embedding(text: str) -> List[float]:
    """
    Embed text using Google Gemini.
    """

    import time

    try:
        import google.generativeai as genai
        from google.api_core.exceptions import ResourceExhausted

        genai.configure(api_key=settings.GEMINI_API_KEY)

        for attempt in range(4):
            try:
                result = genai.embed_content(
                    model=settings.GEMINI_EMBEDDING_MODEL,
                    content=text[:8000],
                    task_type="retrieval_document",
                )

                return result["embedding"]

            except ResourceExhausted:

                if attempt < 3:
                    wait = 2 ** attempt * 5

                    logger.warning(
                        f"Gemini rate limit hit, retrying in {wait}s"
                    )

                    time.sleep(wait)

                else:
                    raise

    except Exception as e:
        logger.error(f"Gemini embedding error: {e}")
        raise


# ── Ollama / Mistral ─────────────────────────────────────────────────────────

def check_ollama_connection() -> bool:
    """
    Check if Ollama server is running.
    """

    import requests

    try:
        response = requests.get(
            f"{settings.OLLAMA_BASE_URL}/api/tags",
            timeout=10
        )

        return response.status_code == 200

    except Exception:
        return False


def _get_ollama_embedding(text: str) -> List[float]:
    """
    Embed text using local Ollama instance.
    Uses nomic-embed-text by default.
    """

    import requests

    try:
        url = f"{settings.OLLAMA_BASE_URL.rstrip('/')}/api/embeddings"

        payload = {
            "model": settings.OLLAMA_EMBEDDING_MODEL,
            "prompt": text[:8000]
        }

        response = requests.post(
            url,
            json=payload,
            timeout=None
        )

        response.raise_for_status()

        data = response.json()

        if "embedding" not in data:
            raise ValueError(
                f"Invalid Ollama embedding response: {data}"
            )

        return data["embedding"]

    except Exception as e:
        logger.error(f"Ollama embedding error: {e}")
        raise


def _get_ollama_embeddings_batch(
    texts: List[str]
) -> List[List[float]]:
    """
    Ollama has no batch embedding endpoint.
    """

    embeddings = []

    for text in texts:
        embeddings.append(_get_ollama_embedding(text))

    return embeddings


# ─── Cosine Similarity ────────────────────────────────────────────────────────

def cosine_similarity(a: List[float], b: List[float]) -> float:
    a_np = np.array(a)
    b_np = np.array(b)

    denom = np.linalg.norm(a_np) * np.linalg.norm(b_np)

    if denom == 0:
        return 0.0

    return float(np.dot(a_np, b_np) / denom)


# ─── Document Processing Pipeline ────────────────────────────────────────────

def process_document(document_id: str) -> None:
    """
    Full pipeline:
    extract → chunk → embed → store
    """

    from app.db.database import SessionLocal

    db = SessionLocal()

    try:
        doc = (
            db.query(Document)
            .filter(Document.id == document_id)
            .first()
        )

        if not doc:
            logger.warning(
                f"process_document: document {document_id} not found"
            )
            return

        logger.info(
            f"Starting processing for document {document_id}"
        )

        # 1. Extract text
        text = extract_text(doc.file_path, doc.file_type)

        if not text.strip():
            raise ValueError(
                "No text could be extracted from document."
            )

        # 2. Chunk text
        chunks = chunk_text(text)

        if not chunks:
            raise ValueError(
                "Document produced no chunks."
            )

        logger.info(
            f"Document {document_id}: "
            f"{len(chunks)} chunks generated"
        )

        # 3. Generate embeddings
        embeddings = get_embeddings_batch(chunks)

        # 4. Store embeddings
        for idx, (chunk, emb) in enumerate(
            zip(chunks, embeddings)
        ):

            embedding_row = Embedding(
                id=str(uuid.uuid4()),
                document_id=doc.id,
                user_id=doc.user_id,
                chunk_index=idx,
                chunk_text=chunk,
                embedding=emb,
                token_count=len(chunk.split()),
            )

            db.add(embedding_row)

        # 5. Update document
        doc.status = "ready"
        doc.chunk_count = len(chunks)

        db.commit()

        logger.info(
            f"Document {document_id} processed successfully"
        )

    except Exception as e:
        logger.error(
            f"Document processing failed: {e}",
            exc_info=True
        )

        try:
            doc = (
                db.query(Document)
                .filter(Document.id == document_id)
                .first()
            )

            if doc:
                doc.status = "failed"
                doc.error_message = str(e)

                db.commit()

        except Exception:
            pass

    finally:
        db.close()


# ─── Retrieval ────────────────────────────────────────────────────────────────

def retrieve_relevant_chunks(
    query: str,
    db,
    top_k: int = None,
) -> List[Tuple[Embedding, float]]:
    """
    Retrieve most relevant chunks using cosine similarity.
    """

    top_k = top_k or settings.TOP_K_RESULTS

    all_embeddings = (
        db.query(Embedding)
        .join(Document)
        .filter(Document.status == "ready")
        .all()
    )

    if not all_embeddings:
        return []

    query_embedding = get_embedding(query)

    scored = []

    for emb in all_embeddings:

        score = cosine_similarity(
            query_embedding,
            emb.embedding
        )

        # Ignore weak matches
        if score < 0.35:
            continue

        scored.append((emb, score))

    scored.sort(
        key=lambda x: x[1],
        reverse=True
    )

    return scored[:top_k]


# ─── Prompt Builder ───────────────────────────────────────────────────────────

def build_prompt(
    question: str,
    context_chunks: List[str]
) -> str:

    context = "\n\n---\n\n".join(context_chunks)

    return f"""
You are a helpful RAG assistant.

Answer ONLY from the provided context.

If the answer is not found in the documents, say:

"I couldn't find information about that in the uploaded documents."

Do not use external knowledge.

DOCUMENTS:
{context}

QUESTION:
{question}

ANSWER:
"""


# ─── LLM Answer Generation ───────────────────────────────────────────────────

def generate_answer(
    question: str,
    context_chunks: List[str]
) -> Tuple[str, int]:

    prompt = build_prompt(question, context_chunks)

    provider = settings.LLM_PROVIDER.lower()

    # ── Anthropic ────────────────────────────────────────────────────────────

    if provider == "anthropic":

        import anthropic

        client = anthropic.Anthropic(
            api_key=settings.ANTHROPIC_API_KEY
        )

        response = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=1024,
            messages=[
                {
                    "role": "user",
                    "content": prompt
                }
            ],
        )

        answer = response.content[0].text

        tokens = (
            response.usage.input_tokens
            + response.usage.output_tokens
        )

        return answer, tokens

    # ── Gemini ──────────────────────────────────────────────────────────────

    elif provider == "gemini":

        import google.generativeai as genai

        genai.configure(
            api_key=settings.GEMINI_API_KEY
        )

        model = genai.GenerativeModel(
            "gemini-1.5-flash"
        )

        response = model.generate_content(prompt)

        answer = response.text

        tokens = (
            getattr(
                response.usage_metadata,
                "total_token_count",
                0
            )
            if hasattr(response, "usage_metadata")
            else 0
        )

        return answer, tokens

    # ── Ollama / Mistral ────────────────────────────────────────────────────

    elif provider == "ollama":

        import requests

        url = (
            f"{settings.OLLAMA_BASE_URL.rstrip('/')}"
            "/api/chat"
        )

        payload = {
            "model": settings.OLLAMA_MODEL,
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "You are a RAG assistant. "
                        "Answer ONLY from the provided context. "
                        "If the answer is missing, say "
                        "you could not find it in the documents."
                    )
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            "stream": False,
            "options": {
                "temperature": 0.2,
                "top_p": 0.9,
                "num_ctx": 4096
            }
        }

        try:
            response = requests.post(
                url,
                json=payload,
                timeout=None
            )

            response.raise_for_status()

            data = response.json()

            answer = (
                data.get("message", {})
                .get("content", "")
            )

            tokens = (
                data.get("prompt_eval_count", 0)
                + data.get("eval_count", 0)
            )

            return answer, tokens

        except Exception as e:
            logger.error(
                f"Ollama generation error: {e}"
            )
            raise

    # ── OpenAI ──────────────────────────────────────────────────────────────

    else:

        from openai import OpenAI

        client = OpenAI(
            api_key=settings.OPENAI_API_KEY
        )

        response = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            max_tokens=1024,
            temperature=0.2,
        )

        answer = response.choices[0].message.content

        tokens = response.usage.total_tokens

        return answer, tokens