from datetime import datetime, timezone

from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories.analytics_repository import analytics_repository
from app.schemas.analytics import AnalyticsFilters, AnalyticsResponse, KPI, ReportResponse


REPORT_TABLE_MAP = {
    'farmers': 'farmers',
    'animals': 'animals',
    'payments': 'payments',
    'appointments': 'appointments',
    'policies': 'insurance_policies',
    'claims': 'insurance_claims',
    'milk-collection': 'milk_collections',
    'milk_collections': 'milk_collections',
    'vaccinations': 'vaccinations',
    'treatments': 'treatments',
}


class AnalyticsService:
    async def dashboard(self, db: AsyncSession, filters: AnalyticsFilters, tables: list[str]) -> AnalyticsResponse:
        available = await analytics_repository.available_tables(db)
        kpis = []
        metadata = {'missing_tables': []}
        for table in tables:
            if table not in available:
                metadata['missing_tables'].append(table)
                continue
            kpis.append(KPI(key=f'{table}_count', label=f'{table.replace("_", " ").title()} records', value=await analytics_repository.count_rows(db, table)))
        return AnalyticsResponse(available=bool(kpis or not tables), generated_at=datetime.now(timezone.utc).isoformat(), filters=filters, kpis=kpis, metadata=metadata)

    async def report(self, db: AsyncSession, report_type: str, output_format: str, limit: int = 500) -> ReportResponse:
        table = REPORT_TABLE_MAP.get(report_type)
        if not table:
            raise ValueError('Unsupported report type')
        available = await analytics_repository.available_tables(db)
        if table not in available:
            return ReportResponse(report_type=report_type, format=output_format, columns=[], rows=[], total=0, available=False)
        rows = await analytics_repository.raw_rows(db, table, limit)
        return ReportResponse(report_type=report_type, format=output_format, columns=list(rows[0]) if rows else [], rows=rows, total=len(rows))


analytics_service = AnalyticsService()
