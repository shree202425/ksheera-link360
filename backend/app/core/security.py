from datetime import datetime, timedelta, timezone
from typing import Any
from jose import JWTError, jwt
from pwdlib import PasswordHash
from .config import settings

password_hash = PasswordHash.recommended()

def hash_password(password: str) -> str:
    return password_hash.hash(password)

def verify_password(password: str, hashed: str) -> bool:
    return password_hash.verify(password, hashed)

def create_token(subject: str, token_type: str, expires_delta: timedelta, role: str | None = None, jti: str | None = None) -> str:
    now = datetime.now(timezone.utc)
    claims = {"sub": subject, "type": token_type, "iat": now, "exp": now + expires_delta}
    if role: claims["role"] = role
    if jti: claims["jti"] = jti
    return jwt.encode(claims, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)

def create_access_token(subject: str, role: str | None = None, jti: str | None = None) -> str:
    return create_token(subject, "access", timedelta(minutes=settings.access_token_expire_minutes), role, jti)

def create_refresh_token(subject: str, role: str | None = None, jti: str | None = None) -> str:
    return create_token(subject, "refresh", timedelta(days=settings.refresh_token_expire_days), role, jti)

def decode_token(token: str, expected_type: str = "access") -> dict[str, Any]:
    payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
    if payload.get("type") != expected_type or not payload.get("sub"):
        raise JWTError("Invalid token type")
    return payload
