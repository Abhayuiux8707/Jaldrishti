"""Authority authentication: scrypt password hashes, HMAC-signed bearer tokens and role checks.

Community endpoints never require authentication. Authority actions record the signed-in
actor from the token, never a name supplied in the request body.
"""
import base64
import hashlib
import hmac
import json
import logging
import os
import secrets
import time
from dataclasses import dataclass
from uuid import UUID, uuid5, NAMESPACE_URL

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db

logger = logging.getLogger("jaldrishti.security")
ROLES = ("reviewer", "coordinator", "admin")
_SECRET = settings.secret_key or secrets.token_urlsafe(48)
if not settings.secret_key:
    logger.warning("SECRET_KEY is not set; using a per-process key. Sign-ins end when the API restarts.")


# Same ID on every server instance, so an open-demo session works wherever a request lands.
DEMO_VISITOR_ID = uuid5(NAMESPACE_URL, "https://jaldrishti.app/demo-visitor")


def ensure_demo_visitor(db):
    """The shared account used when demo open access is on. Its actions are audited as "Demo visitor"."""
    from app.models import User
    user = db.get(User, DEMO_VISITOR_ID)
    if not user:
        user = User(id=DEMO_VISITOR_ID, email="visitor@demo.jaldrishti", display_name="Demo visitor", role="coordinator", organisation="Public demo", password_hash="disabled$-$-")
        db.add(user); db.commit()
    return user


@dataclass(frozen=True)
class Actor:
    id: UUID | None
    name: str
    role: str
    kind: str  # "user" or "service"


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1, dklen=32)
    return f"scrypt${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, salt, expected = stored.split("$")
        if scheme != "scrypt":
            return False
        digest = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=2**14, r=8, p=1, dklen=32)
        return hmac.compare_digest(digest.hex(), expected)
    except (ValueError, TypeError):
        return False


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def _unb64(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def issue_token(user_id: UUID, role: str) -> tuple[str, int]:
    expires = int(time.time()) + settings.token_ttl_minutes * 60
    body = _b64(json.dumps({"sub": str(user_id), "role": role, "exp": expires}).encode())
    signature = _b64(hmac.new(_SECRET.encode(), body.encode(), hashlib.sha256).digest())
    return f"{body}.{signature}", expires


def _decode(token: str) -> dict | None:
    try:
        body, signature = token.split(".")
        expected = _b64(hmac.new(_SECRET.encode(), body.encode(), hashlib.sha256).digest())
        if not hmac.compare_digest(signature, expected):
            return None
        payload = json.loads(_unb64(body))
        return payload if payload.get("exp", 0) > time.time() else None
    except (ValueError, json.JSONDecodeError):
        return None


def _unauthorised(message="Sign in with an authority account to continue."):
    return HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail={"code": "authority_auth_required", "message": message}, headers={"WWW-Authenticate": "Bearer"})


def current_actor(authorization: str | None = Header(default=None), db: Session = Depends(get_db)) -> Actor:
    from app.models import User  # local import avoids a models ↔ security cycle

    supplied = authorization.removeprefix("Bearer ").strip() if authorization else ""
    if not supplied:
        raise _unauthorised()
    service = settings.authority_api_token
    if service and hmac.compare_digest(supplied, service):
        return Actor(id=None, name="Service token", role="admin", kind="service")
    payload = _decode(supplied)
    if not payload:
        raise _unauthorised("Your session has expired or is invalid. Sign in again.")
    user = db.get(User, UUID(payload["sub"]))
    if not user and settings.open_access and UUID(payload["sub"]) == DEMO_VISITOR_ID:
        user = ensure_demo_visitor(db)
    if not user or not user.active:
        raise _unauthorised("This account is not active.")
    return Actor(id=user.id, name=user.display_name, role=user.role, kind="user")


def require_role(*allowed: str):
    def dependency(actor: Actor = Depends(current_actor)) -> Actor:
        if actor.role not in allowed:
            raise HTTPException(status.HTTP_403_FORBIDDEN, detail={"code": "insufficient_role", "message": f"This action needs one of these roles: {', '.join(allowed)}."})
        return actor
    return dependency


require_authority = require_role(*ROLES)
require_coordinator = require_role("coordinator", "admin")
require_admin = require_role("admin")
