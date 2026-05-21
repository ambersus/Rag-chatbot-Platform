import os
import uuid
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List

from app.core.config import settings
from app.core.dependencies import get_db, get_current_user, get_current_admin
from app.models.models import User, Document
from app.schemas.schemas import DocumentOut
from app.services.rag_service import process_document

router = APIRouter(prefix="/documents", tags=["documents"])

ALLOWED_TYPES = {"pdf", "docx", "doc", "txt", "md", "csv"}


@router.post("/upload", response_model=DocumentOut, status_code=201)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin),  # ← admin only
):
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail=f"File type '.{ext}' not supported. Allowed: {', '.join(ALLOWED_TYPES)}")

    content = await file.read()
    size_mb = len(content) / (1024 * 1024)
    if size_mb > settings.MAX_FILE_SIZE_MB:
        raise HTTPException(status_code=413, detail=f"File exceeds {settings.MAX_FILE_SIZE_MB} MB limit")

    # Save to disk — use a sanitised subfolder (avoids UUID path issues on Windows)
    safe_name = f"{uuid.uuid4()}.{ext}"
    user_dir = os.path.join(settings.UPLOAD_DIR, str(current_user.id))
    os.makedirs(user_dir, exist_ok=True)
    file_path = os.path.join(user_dir, safe_name)
    with open(file_path, "wb") as f:
        f.write(content)

    # Create DB record with status="processing"
    doc = Document(
        id=str(uuid.uuid4()),
        user_id=current_user.id,
        filename=safe_name,
        original_filename=file.filename,
        file_type=ext,
        file_size_bytes=len(content),
        file_path=file_path,
        status="processing",
        chunk_count=0,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    # Kick off background processing with its own DB session (process_document is now sync)
    background_tasks.add_task(process_document, doc.id)
    return doc


@router.get("/", response_model=List[DocumentOut])
def list_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Admins see all documents; regular users see an empty list (docs are shared via RAG)
    if current_user.role == "admin":
        return db.query(Document).order_by(Document.created_at.desc()).all()
    return []


@router.get("/{doc_id}", response_model=DocumentOut)
def get_document(
    doc_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin),
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc


@router.delete("/{doc_id}", status_code=204)
def delete_document(
    doc_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin),  # ← admin only
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    try:
        if os.path.exists(doc.file_path):
            os.remove(doc.file_path)
    except OSError:
        pass
    db.delete(doc)
    db.commit()
