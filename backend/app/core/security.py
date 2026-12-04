import hmac

from fastapi import Header, HTTPException, status

from app.core.config import settings


def require_authority(authorization: str | None = Header(default=None)) -> str:
    configured = settings.authority_api_token
    supplied = authorization.removeprefix("Bearer ") if authorization else ""
    if not configured or not supplied or not hmac.compare_digest(supplied, configured):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail={"code": "authority_auth_required", "message": "A configured authority token is required for this action."}, headers={"WWW-Authenticate": "Bearer"})
    return "authority-token"
