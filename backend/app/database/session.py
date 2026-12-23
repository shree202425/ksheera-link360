from collections.abc import AsyncGenerator
from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase
from app.core.config import settings


def normalize_database_url(value: str) -> str:
    url = make_url(value)
    if url.drivername in {"postgres", "postgresql", "postgresql+psycopg"}:
        url = url.set(drivername="postgresql+asyncpg")
    # Neon/libpq URLs commonly include channel_binding and sslmode. Those are
    # libpq keywords and are not accepted as asyncpg connection arguments.
    unsupported = {"channel_binding", "sslmode"}
    if unsupported.intersection(url.query):
        url = url.set(query={key: value for key, value in url.query.items() if key not in unsupported})
    return url.render_as_string(hide_password=False)


_normalized_database_url = normalize_database_url(settings.database_url)
_connect_args = {"ssl": "require"} if _normalized_database_url.startswith("postgresql+asyncpg://") else {}
engine = create_async_engine(_normalized_database_url, pool_pre_ping=True, connect_args=_connect_args)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with SessionLocal() as session:
        yield session
