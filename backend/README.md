# KsheeraLink 360 FastAPI Backend

Foundation service for the KsheeraLink 360 dairy management ecosystem.

## Local setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

The API exposes `/`, `/health`, `/docs`, `/redoc`, `/api/v1/health`, `/api/v1/auth/*`, the Farmer Portal workspace and its collection, passbook, payment, store, coupon, appointment, notification, settings, support, news, scheme, report, and assistant APIs, plus the existing payment/settlement, insurance, communications, analytics, and reporting routes. Farmer data uses SQLAlchemy models and farmer-scoped PostgreSQL queries; other business modules still include in-memory repository adapters and require separate persistence work. Farmer notifications are in-app only; no email/SMS/push provider is configured.

## Farmer Portal demo setup

Use a non-production database and a development/test environment. The Farmer Portal schema is managed with Alembic, and the seed script is idempotent for stable synthetic demo records:

```bash
alembic upgrade head
PYTHONPATH=. python scripts/seed_demo_farmer.py
```

The seed script refuses environments other than `development` or `test`. It creates the synthetic `Ramesh Kumar` demo identity, collection history, ledger/payment records, products, coupons, livestock, appointments, notifications, news/scheme examples, and settings. Financial transactions are simulated; no real bank transfer or external notification is represented.

## Tests

```bash
pytest app/tests -q
```
