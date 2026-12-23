from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.dependencies import get_db
from app.dependencies.auth import get_current_active_user, require_roles
from app.schemas.analytics import AnalyticsFilters, AnalyticsResponse, HealthResponse, ReportResponse
from app.services.analytics_service import analytics_service

router=APIRouter(prefix='/analytics', tags=['Analytics','Dashboards','Reports'])
admin=Depends(require_roles('society_admin','state_admin','super_admin'))

@router.get('/dashboard', response_model=AnalyticsResponse)
async def dashboard(filters: AnalyticsFilters=Depends(), db: AsyncSession=Depends(get_db), user=Depends(get_current_active_user)):
    tables=['farmers','animals','milk_collections','payments','appointments','insurance_policies']
    if user['role']=='farmer': tables=['animals','payments','appointments','insurance_policies']
    return await analytics_service.dashboard(db, filters, tables)

@router.get('/farmers', response_model=AnalyticsResponse)
async def farmer_analytics(filters: AnalyticsFilters=Depends(), db: AsyncSession=Depends(get_db), user=admin):
    return await analytics_service.dashboard(db, filters, ['farmers','animals'])

@router.get('/milk', response_model=AnalyticsResponse)
async def milk_analytics(filters: AnalyticsFilters=Depends(), db: AsyncSession=Depends(get_db), user=admin):
    return await analytics_service.dashboard(db, filters, ['milk_collections','payments'])

@router.get('/reports/{report_type}', response_model=ReportResponse)
async def report(report_type: str, format: str=Query('json', pattern='^(json|csv)$'), limit: int=Query(500, ge=1, le=5000), db: AsyncSession=Depends(get_db), user=admin):
    try: return await analytics_service.report(db, report_type, format, limit)
    except ValueError as exc: raise HTTPException(400, str(exc)) from exc

@router.get('/health', response_model=HealthResponse)
async def analytics_health(db: AsyncSession=Depends(get_db), user=Depends(require_roles('state_admin','super_admin'))):
    tables=await analytics_service.dashboard(db, AnalyticsFilters(), ['users','farmers','animals'])
    missing=tables.metadata.get('missing_tables', [])
    return HealthResponse(status='ok' if not missing else 'degraded', database='connected', tables_checked=3, warnings=[f'Missing table: {x}' for x in missing])
