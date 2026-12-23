from datetime import datetime, timezone
from typing import Annotated

from fastapi import Depends, Header, HTTPException
from jose import JWTError
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.service import AuthStorageUnavailable, ROLE_PERMISSIONS, get_account_by_id, portal_role
from app.core.exceptions import forbidden, unauthorized
from app.core.security import decode_token
from app.database.session import get_db
from app.models.auth import AuthSession, AuthUser


def _utc(value: datetime) -> datetime:
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


async def get_current_user(
    authorization: Annotated[str | None, Header()] = None,
    db: AsyncSession = Depends(get_db),
) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise unauthorized()
    token = authorization.split(" ", 1)[1].strip()
    try:
        payload = decode_token(token)
        user_id = payload["sub"]
        jti = payload.get("jti")
        if not jti:
            raise unauthorized("Session has expired or been revoked")
        database = db if isinstance(db, AsyncSession) else None
        account = await get_account_by_id(user_id, database)
        if not account or account.status != "active" or payload.get("role") != account.role:
            raise unauthorized("Account is not active")
        if isinstance(account, AuthUser):
            if database is None:
                raise unauthorized("Session has expired or been revoked")
            result = await database.execute(
                select(AuthSession).where(
                    AuthSession.id == jti,
                    AuthSession.user_id == account.id,
                    AuthSession.revoked_at.is_(None),
                )
            )
            session = result.scalar_one_or_none()
            if not session or _utc(session.expires_at) <= datetime.now(timezone.utc):
                raise unauthorized("Session has expired or been revoked")
        else:
            expires_at = account.sessions.get(jti)
            if not expires_at or _utc(expires_at) <= datetime.now(timezone.utc):
                raise unauthorized("Session has expired or been revoked")
        return {
            "id": account.id,
            "identifier": account.identifier,
            "full_name": account.full_name,
            "mobile_number": account.mobile_number,
            "email": account.email,
            "preferred_language": account.preferred_language,
            "village": account.village,
            "address": account.address,
            "role": portal_role(account.role),
            "role_code": account.role,
            "permissions": sorted(ROLE_PERMISSIONS.get(account.role, set())),
            "status": account.status,
            "scope": None,
            "jti": jti,
        }
    except AuthStorageUnavailable:
        raise HTTPException(status_code=503, detail="Authentication service unavailable") from None
    except SQLAlchemyError:
        raise HTTPException(status_code=503, detail="Authentication service unavailable") from None
    except (JWTError, KeyError, ValueError):
        raise unauthorized("Invalid or expired token") from None


async def get_current_active_user(user: dict = Depends(get_current_user)) -> dict:
    return user


def require_role(*roles: str):
    expected = {portal_role(role) for role in roles}

    async def dependency(user: dict = Depends(get_current_active_user)) -> dict:
        if portal_role(user.get("role")) not in expected:
            raise forbidden()
        return user

    return dependency


require_roles = require_role


def require_permission(permission: str):
    async def dependency(user: dict = Depends(get_current_active_user)) -> dict:
        granted = set(user.get("permissions", []))
        normalized = permission.replace(".", ":")
        if "*:*" not in granted and permission not in granted and normalized not in granted:
            raise forbidden("Permission required")
        return user

    return dependency
