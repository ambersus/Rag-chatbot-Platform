from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr


# ─── User Schemas ─────────────────────────────────────────────────────────────

class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None


class UserCreate(UserBase):
    password: str
    role: str = "user"          # "user" or "admin"
    admin_code: Optional[str] = None  # required when role=="admin"


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    theme: Optional[str] = None
    accent_color: Optional[str] = None


class UserOut(UserBase):
    id: str
    role: str
    auth_provider: str
    is_active: bool
    theme: str
    accent_color: str
    avatar_url: Optional[str] = None
    created_at: datetime
    last_login: Optional[datetime] = None

    class Config:
        from_attributes = True


# ─── Auth Schemas ─────────────────────────────────────────────────────────────

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class GoogleAuthRequest(BaseModel):
    credential: str   # Google ID token


# ─── Document Schemas ─────────────────────────────────────────────────────────

class DocumentOut(BaseModel):
    id: str
    filename: str
    original_filename: str
    file_type: str
    file_size_bytes: int
    status: str
    chunk_count: int
    error_message: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Chat Schemas ─────────────────────────────────────────────────────────────

class ChatMessageOut(BaseModel):
    id: str
    session_id: str
    role: str
    content: str
    sources: Optional[List[dict]] = None
    tokens_used: int
    created_at: datetime

    class Config:
        from_attributes = True


class ChatSessionOut(BaseModel):
    id: str
    title: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None


class ChatResponse(BaseModel):
    session_id: str
    message: ChatMessageOut


# ─── Admin Schemas ────────────────────────────────────────────────────────────

class AdminUserUpdate(BaseModel):
    role: Optional[str] = None
    is_active: Optional[bool] = None
