# KsheeraLink 360 Deployment Guide

## Status

**NOT PRODUCTION READY until the blockers in the final section are resolved.** This repository contains a Next.js frontend and FastAPI backend. PostgreSQL migrations are non-destructive and must be run by an operator against the intended database.

## Architecture

Browser → Vercel Next.js frontend → same-origin `/api/v1` rewrite → FastAPI service → Neon/PostgreSQL. `vercel.json` declares the FastAPI service; local Next.js development proxies `/api/v1` to `127.0.0.1:8000`. IoT and messaging providers are optional external services and must be configured with server-side credentials only.

## Environments

Use separate Vercel projects or environments and separate databases for development, staging, and production.

### Frontend variables

- `NEXT_PUBLIC_API_URL`: optional complete HTTPS API base URL, including `/api/v1`; leave unset when using the same-origin Vercel service rewrite.
- `NEXT_PUBLIC_API_MOCK`: `true` only for isolated UI development; unset or `false` for staging/production.
- `NEXT_PUBLIC_DEMO_AUTH_ENABLED` is set by `next.config.mjs` from `VERCEL_ENV`; the demo-login UI is hidden on Production.

### Backend variables

- `DATABASE_URL`: PostgreSQL async SQLAlchemy URL; use SSL-required production credentials.
- `JWT_SECRET_KEY`: unique random secret of at least 32 characters, required in every Vercel environment; use distinct values for Preview and Production and never commit it.
- `JWT_ALGORITHM`: normally `HS256`.
- `ACCESS_TOKEN_EXPIRE_MINUTES`, `REFRESH_TOKEN_EXPIRE_DAYS`.
- `CORS_ORIGINS`: comma-separated exact HTTPS frontend origins; never `*` with credentials.
- `FRONTEND_URL`, `ENVIRONMENT`, `OTP_EXPIRY_MINUTES`, `MAX_LOGIN_ATTEMPTS`.
- Provider credentials, storage credentials, and IoT credentials: add only when the corresponding production adapter exists; keep them server-side.

## Database and migrations

1. Back up the database and verify the backup.
2. Set `DATABASE_URL` in the deployment environment.
3. From `backend/`, run `alembic upgrade head` with the direct/unpooled `DATABASE_URL_UNPOOLED` for the intended Neon branch.
4. Verify the revision with `alembic current`, then run `python scripts/seed_demo_farmer.py` only against a non-production demo database.
5. Never run `downgrade`, drop, reset, or destructive SQL as part of routine deployment.

The Alembic configuration intentionally does not contain credentials. Configure the migration runner to load the database URL from its environment before applying migrations.

## Backend deployment

- Python: 3.13.
- Install: `pip install -r requirements.txt`.
- Start: `uvicorn app.main:app --host 0.0.0.0 --port 8000`.
- Health: `GET /health`; a database outage returns `degraded` without exposing connection details.
- Put the service behind a managed HTTPS reverse proxy/load balancer and configure graceful termination.

## Vercel deployment

The root `vercel.json` declares a FastAPI service from `backend/` and rewrites `/api/v1/*` to it on the frontend origin. Keep `NEXT_PUBLIC_API_URL` unset for this same-origin flow and `NEXT_PUBLIC_API_MOCK=false`. Configure `DATABASE_URL` and a strong `JWT_SECRET_KEY` for the backend service in each Vercel environment. Vercel deployment and database migration/seed execution still require operator verification.

## CORS and domains

The configured Vercel rewrite serves the API on the frontend origin, avoiding browser CORS for the default setup. If `NEXT_PUBLIC_API_URL` points to a separately hosted API, set `CORS_ORIGINS` to the exact HTTPS frontend origin(s), including only the relevant preview/staging origins; never use `*` with credentials.

## Providers, files, and IoT

Email/SMS/push adapters currently have safe mock behavior where credentials are unavailable. Configure real provider credentials and adapters before enabling production delivery. Insurance, claim, animal, and certificate files must use an object-storage abstraction; local filesystem storage is not suitable for ephemeral hosting. IoT credentials must be server-side, machine commands must remain role-protected, and timeouts/offline states must be tested against the real machine integration.

## Backups and disaster recovery

Use the managed PostgreSQL provider's automated daily backups or point-in-time recovery, retain backups according to organizational policy, and periodically perform a restore rehearsal into an isolated database. Record the recovery point and recovery time objectives. Restore to a new instance first, validate migrations and health, then switch traffic; do not overwrite production during a rehearsal.

## Safe deployment sequence

1. Review the release and dependency audit.
2. Confirm Preview and Production have separate Neon branches and strong, environment-specific `JWT_SECRET_KEY` values.
3. Back up PostgreSQL.
4. Apply the Alembic migrations on the intended non-production branch and seed the demo farmer only in Preview.
5. Deploy the Vercel project with the `farmer-api` service and `/api/v1/*` rewrite from `vercel.json`.
6. Verify `/api/v1/health`, logs, database connectivity, demo login, refresh after reload, and logout.
8. Run smoke tests for landing page, login/OTP/2FA, farmer dashboard, milk, passbook, payments, settlements, store, veterinary, animals, insurance, notifications, analytics, reports, governance, IoT, and each admin portal.

## Rollback

For frontend/backend issues, redeploy the previous immutable Vercel deployment or backend image and restore the previous environment configuration. For database issues, stop writes, assess whether the migration is backward-compatible, and use the provider's point-in-time restore into a separate instance; do not reset or delete the production database. Coordinate application rollback with schema compatibility before switching traffic.

## Troubleshooting

- API connectivity errors: verify the Vercel `farmer-api` service and `/api/v1/*` rewrite; for local development, confirm Uvicorn is running on port 8000.
- CORS errors on an externally hosted API: confirm the exact scheme, host, and port in `CORS_ORIGINS` and `NEXT_PUBLIC_API_URL`.
- Authentication failures: verify HTTPS, token expiry, clock synchronization, and environment-specific secrets.
- Health is `degraded`: inspect server-side database connectivity and provider logs without exposing credentials.
- Missing files or notifications: verify that a real production adapter and credentials are configured; do not enable mock adapters for production.

## Production blockers

- The Vercel FastAPI service and same-origin route are declared in `vercel.json`, but a deployment has not yet been created or smoke-tested.
- A strong `JWT_SECRET_KEY`, separate Preview/Production Neon branches, backups, restore rehearsal, and migration execution must be configured and verified by the hosting operator.
- Real object storage is required for persistent documents if file uploads are enabled.
- Real IoT, email, SMS, and push provider configuration must be validated before those workflows are production-enabled.
- Full smoke tests require deployed services and real non-production fixtures; local compilation alone is insufficient evidence of production readiness.

## Security checklist

- [ ] HTTPS frontend, API, and secure database connection
- [ ] Strong environment-specific secrets managed outside Git
- [ ] Exact CORS origins and secure token/cookie policy
- [ ] RBAC, ownership, validation, rate limiting, and safe errors verified
- [ ] No secrets, OTPs, tokens, or credentials in logs
- [ ] Object storage and file validation configured
- [ ] IoT command authorization and timeout/offline behavior verified
- [ ] Automated backups and restore rehearsal completed
- [ ] Dependency audit and full smoke test completed
- [ ] Monitoring/correlation IDs connected to the hosting platform

## Final readiness

Until every unchecked item and blocker above is resolved, the release status is **NOT PRODUCTION READY**.
