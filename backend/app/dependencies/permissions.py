from fastapi import Depends
from app.core.exceptions import forbidden
from .auth import get_current_user

def require_permissions(*permissions: str):
    async def dependency(user: dict = Depends(get_current_user)) -> dict:
        granted = set(user.get('permissions', []))
        if '*:*' in granted:
            return user
        if permissions and not set(permissions).issubset(granted):
            raise forbidden('Required permission is missing')
        return user
    return dependency
