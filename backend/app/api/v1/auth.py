from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import Actor, current_actor, ensure_demo_visitor, issue_token, verify_password
from app.db.session import get_db
from app.models import User
from app.services import audit

router = APIRouter(prefix="/auth", tags=["authority sign-in"])


class LoginRequest(BaseModel):
    email: str = Field("", max_length=200)
    password: str = Field("", max_length=200)


@router.get("/config")
def auth_config():
    """Tells the sign-in screen whether this is an open demo (no account needed)."""
    return {"data": {"open_access": settings.open_access}}


@router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    if settings.open_access:  # public demo: whatever is typed, enter as the shared demo visitor
        user = ensure_demo_visitor(db)
    else:
        if len(payload.email.strip()) < 3 or not payload.password:
            raise HTTPException(401, detail={"code": "invalid_credentials", "message": "The email or password is incorrect."})
        user = db.query(User).filter(func.lower(User.email) == payload.email.strip().lower()).first()
    if not settings.open_access and (not user or not user.active or not verify_password(payload.password, user.password_hash)):
        raise HTTPException(401, detail={"code": "invalid_credentials", "message": "The email or password is incorrect."})
    token, expires = issue_token(user.id, user.role)
    user.last_login_at = datetime.now(timezone.utc)
    audit.record(db, Actor(user.id, user.display_name, user.role, "user"), "auth.signed_in", "user", user.id)
    db.commit()
    return {"data": {"token": token, "expires_at": datetime.fromtimestamp(expires, timezone.utc).isoformat(), "user": _user(user)}}


@router.get("/me")
def me(actor: Actor = Depends(current_actor), db: Session = Depends(get_db)):
    if actor.kind == "service":
        return {"data": {"id": None, "display_name": actor.name, "role": actor.role, "email": None, "organisation": "Service access"}}
    return {"data": _user(db.get(User, actor.id))}


def _user(user: User) -> dict:
    return {"id": str(user.id), "email": user.email, "display_name": user.display_name, "role": user.role, "organisation": user.organisation}
