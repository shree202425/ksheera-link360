import pytest

from app.auth.service import REFRESH_SESSIONS, USERS, issue_session, logout
from app.core.security import decode_token
from app.dependencies.auth import get_current_user


@pytest.mark.asyncio
async def test_logout_revokes_access_session():
    user = next(iter(USERS.values()))
    session = await issue_session(user)
    await get_current_user(f"Bearer {session['access_token']}")
    claims = decode_token(session['access_token'])
    await logout(user.id, claims['jti'])
    with pytest.raises(Exception):
        await get_current_user(f"Bearer {session['access_token']}")


@pytest.mark.asyncio
async def test_logout_all_sessions_revokes_refresh_tokens():
    user = next(iter(USERS.values()))
    first = await issue_session(user)
    second = await issue_session(user)
    claims = decode_token(first['access_token'])
    await logout(user.id, claims['jti'], all_sessions=True)
    assert not any(session_user_id == user.id for session_user_id, _ in REFRESH_SESSIONS.values())
    assert user.sessions == {}
    assert second['refresh_token']
