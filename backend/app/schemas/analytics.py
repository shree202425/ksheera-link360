from datetime import date
from decimal import Decimal
from typing import Any
from pydantic import BaseModel, Field

class AnalyticsFilters(BaseModel):
    from_date: date | None = None
    to_date: date | None = None
    society_id: str | None = None
    farmer_id: str | None = None
    district: str | None = None
    state: str | None = None
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=50, ge=1, le=500)

class KPI(BaseModel):
    key: str
    label: str
    value: Decimal | int | float | str
    unit: str | None = None
    change_percent: Decimal | None = None

class ChartPoint(BaseModel):
    label: str
    value: Decimal | int | float
    series: str | None = None

class AnalyticsResponse(BaseModel):
    available: bool = True
    generated_at: str
    filters: AnalyticsFilters
    kpis: list[KPI] = []
    charts: dict[str, list[ChartPoint]] = {}
    metadata: dict[str, Any] = {}

class ReportResponse(BaseModel):
    report_type: str
    format: str
    columns: list[str]
    rows: list[dict[str, Any]]
    total: int
    available: bool = True

class HealthResponse(BaseModel):
    status: str
    database: str
    tables_checked: int
    warnings: list[str] = []
