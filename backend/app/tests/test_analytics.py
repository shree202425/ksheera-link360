from decimal import Decimal
from app.schemas.analytics import AnalyticsFilters, KPI

def test_filters_defaults_are_safe():
    filters=AnalyticsFilters()
    assert filters.page == 1
    assert filters.page_size == 50

def test_kpi_accepts_zero_values():
    item=KPI(key='milk_count', label='Milk records', value=0)
    assert item.value == 0
