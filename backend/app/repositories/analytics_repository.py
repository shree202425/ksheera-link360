from __future__ import annotations
from datetime import date
from typing import Any
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

class AnalyticsRepository:
    async def available_tables(self, db: AsyncSession) -> set[str]:
        result = await db.execute(text("SELECT table_name FROM information_schema.tables WHERE table_schema='public'"))
        return {row[0] for row in result.fetchall()}

    async def count_rows(self, db: AsyncSession, table: str) -> int:
        allowed = {'users','farmers','animals','milk_collections','payments','settlements','products','appointments','insurance_policies','notifications'}
        if table not in allowed: raise ValueError('Unsupported analytics table')
        result = await db.execute(text(f'SELECT COUNT(*) FROM "{table}"'))
        return int(result.scalar_one())

    async def raw_rows(self, db: AsyncSession, table: str, limit: int = 500) -> list[dict[str, Any]]:
        allowed = {'farmers','animals','payments','appointments','insurance_policies'}
        if table not in allowed: raise ValueError('Unsupported report table')
        result = await db.execute(text(f'SELECT * FROM "{table}" LIMIT :limit'), {'limit': limit})
        return [dict(row._mapping) for row in result.fetchall()]

analytics_repository = AnalyticsRepository()
