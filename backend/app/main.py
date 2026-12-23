import time
import uuid
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.core.config import settings
from app.core.logging import configure_logging
from app.api.v1.router import router as v1_router
from app.database.session import engine, SessionLocal
from app.database.dependencies import check_database

configure_logging()
logger = logging.getLogger('ksheeralink.api')

@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    await engine.dispose()

app = FastAPI(title='KsheeraLink 360 API', version=settings.app_version, description='AI-powered smart dairy management backend foundation', lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origin_list, allow_credentials=True, allow_methods=['*'], allow_headers=['*'])

@app.middleware('http')
async def request_context(request: Request, call_next):
    request_id = str(uuid.uuid4())
    started = time.perf_counter()
    response = await call_next(request)
    response.headers['X-Request-ID'] = request_id
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['X-Frame-Options'] = 'SAMEORIGIN'
    response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
    logger.info('%s %s %s %.2fms', request.method, request.url.path, response.status_code, (time.perf_counter()-started)*1000)
    return response

@app.exception_handler(Exception)
async def unhandled_exception(request: Request, exc: Exception):
    logger.exception('Unhandled exception for %s', request.url.path)
    return JSONResponse(status_code=500, content={'detail': 'Internal server error'})

@app.get('/', tags=['system'])
async def root():
    return {'name': 'KsheeraLink 360 API', 'version': settings.app_version, 'docs': '/docs'}

@app.get('/health', tags=['system'])
async def health():
    try:
        async with SessionLocal() as db:
            database = 'connected' if await check_database(db) else 'unavailable'
    except Exception:
        logger.exception('Health database check failed')
        database = 'unavailable'
    status = 'ok' if database == 'connected' else 'degraded'
    return {'status': status, 'database': database, 'critical_services': {'api': 'ok'}, 'version': settings.app_version}

app.include_router(v1_router, prefix='/api/v1')
