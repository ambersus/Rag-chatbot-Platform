from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import datetime

from app.core.config import settings
from app.core.dependencies import get_db, get_current_user
from app.core.security import verify_password, hash_password, create_access_token
from app.models.models import User
from app.schemas.schemas import Token, UserCreate, UserOut, GoogleAuthRequest

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserOut, status_code=201)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    # Validate role
    if payload.role not in ("user", "admin"):
        raise HTTPException(status_code=400, detail="role must be 'user' or 'admin'")

    # Admin registration requires a secret code
    if payload.role == "admin":
        if not payload.admin_code or payload.admin_code != settings.ADMIN_SECRET_CODE:
            raise HTTPException(status_code=403, detail="Invalid admin code")

    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        email=payload.email,
        full_name=payload.full_name,
        hashed_password=hash_password(payload.password),
        auth_provider="local",
        role=payload.role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=Token)
def login(
    form: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.email == form.username, User.is_active == True).first()
    if not user or not user.hashed_password or not verify_password(form.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    user.last_login = datetime.utcnow()
    db.commit()
    token = create_access_token({"sub": user.id, "role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.post("/google", response_model=Token)
def google_auth(payload: GoogleAuthRequest, db: Session = Depends(get_db)):
    """Exchange Google ID token for app JWT."""
    from google.oauth2 import id_token
    from google.auth.transport import requests as google_requests

    try:
        info = id_token.verify_oauth2_token(
            payload.credential, google_requests.Request(), settings.GOOGLE_CLIENT_ID
        )
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid Google token")

    email = info["email"]
    google_id = info["sub"]
    name = info.get("name", "")
    picture = info.get("picture", "")

    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            email=email, full_name=name, google_id=google_id,
            avatar_url=picture, auth_provider="google",
        )
        db.add(user)
    else:
        user.google_id = google_id
        user.avatar_url = picture

    user.last_login = datetime.utcnow()
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": user.id, "role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return current_user
