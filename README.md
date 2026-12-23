# KsheeraLink 360

**Complete project review** · Reviewed 2026-10-29

> This document summarizes the current repository implementation based on source inspection. It distinguishes working interface features from demo-only behavior and production blockers; it is not a claim that external providers, production data, or every end-to-end flow have been verified.

## Executive summary

KsheeraLink 360 is a Karnataka, India dairy-management application with a public landing site, six role-specific portal experiences, shared authentication screens, and a FastAPI backend foundation. The UI includes farmer, cooperative, district/state, veterinary, insurance, and platform-administration workflows. Backend modules cover authentication, farmer records, payments, commerce, appointments, animals, breeding, insurance, notifications, and analytics.

**Current readiness: a database-backed Farmer Portal demo plus prototype surfaces for the remaining roles; not production-ready for sensitive data.** Farmer collections, ledger entries, payments, orders, appointments, notifications, support tickets, preferences, news, and scheme examples now use persistent, farmer-scoped APIs. All financial and commerce actions remain simulated. Admin account management, external OTP delivery, organisation scoping, and production operations still need work; see [Security and production readiness](#security-and-production-readiness).

### What is in place

- Responsive public landing page, features page, Admin Access page, and six role-specific portal shells.
- Farmer Portal database models and Alembic migration, plus an idempotent synthetic-data seed script modeled on the attached collection-register fields without copying its member identity.
- Farmer dashboard, milk collection, passbook, payments, authenticated QR receipts, reports, product/cart/coupon checkout, appointments, notifications, support, news, schemes, help chatbot, roadmap feedback, and settings connected to shared backend records.
- Server-calculated milk totals, ledger balances, coupon discounts, order totals, stock updates, and simulated settlement changes; cross-feature actions refresh the workspace data.
- Farmer profile and preferences persist; generated product photography, CSV exports, browser print/save-to-PDF, and demo OTP disclosure are included.
- Remaining role portals, public content, chat and speech endpoints, and shared auth foundations are retained; project-wide production hardening remains incomplete.

### Geographic scope

- **Application state:** Karnataka
- **Country:** India
- **Coverage:** Karnataka only; the application does not provide all-India service coverage.
- **Location hierarchy:** Karnataka → District → Taluk → Hobli → Village → Dairy Society → Milk Collection Centre → Farmer.
- The state is fixed to Karnataka in the authentication location step. District and taluk options are Karnataka demo master data and are labeled synthetic until connected to verified master records.
- India remains correct for country names, `en-IN` formatting, INR/₹ currency, Indian phone numbers, and addresses such as Karnataka, India.

### What is not yet production-complete

- OTP is development-only and no SMS/email provider is configured; the demo code is returned only in development and no message is sent.
- Administrator demo accounts are development/preview-only and use server-verified credentials plus a signed HttpOnly session cookie. Live (non-demo) administrator sign-in still depends on the FastAPI password + OTP service.
- Admin portal dashboards and registers show only database-backed records from the administration API; registers without a connected database source display professional empty states. District/society/veterinary/insurance record-level scoping inside the backend is still incomplete.
- The database migration and seed are included but were not applied to the connected shared/production database as part of this implementation.
- Most non-farmer business repositories, audit events, and admin account/permission management remain in-memory or UI-only.
- District, society, veterinary-area, and insurance-organisation assignments are not yet complete enforceable resource scopes.

## Product surfaces and routes

| Surface | Route | Current implementation |
| --- | --- | --- |
| Public landing page | `/` | Landing header, hero, about, features, statistics, upcoming items, stories, news, contact, footer, and public help chatbot. |
| Features | `/features` | Product feature overview. |
| Admin role selection and sign-in | `/login/super-admin` | Admin Access layout with the five-role selector, credential form, and demo accounts dropdown that auto-fills the selected role's credentials. Role selection only chooses the route; credentials and role assignment are verified by `POST /api/auth/admin/login`. |
| Super Admin sign-in | `/login/super-admin/login` | Shared role-configured credential form; admin roles post to the same server sign-in route. |
| Other role sign-in | `/login/{type}` | Shared role-configured authentication screen; administrator roles redirect to their own dashboard after verification. |
| Farmer registration | `/login/farmer/register` | Mobile details, registration OTP, and generated Farmer ID flow. |
| Role portals | `/portal/{role}` and `/portal/{role}/{module}` | Shared portal shell and role-specific navigation/workspaces. |
| Legal and accessibility | `/privacy`, `/terms`, `/accessibility` | Draft legal information and accessibility statement. |

The Admin Access dropdown contains exactly five roles: Super Admin, District Admin, Dairy Society Admin, Veterinary Doctor, and Insurance Officer. Selecting a role only chooses a sign-in route; role selection alone should not be treated as authorization. Internally, District Admin maps to `state-admin` / `STATE_KMF_ADMIN`, and Veterinary Doctor maps to `ai-doctor` / `AI_DOCTOR`; these internal role codes are kept stable for existing accounts and database records, while every user-facing screen labels the roles District Admin and Veterinary Doctor.

## Role portal review

| Role | Existing interface areas | Review notes |
| --- | --- | --- |
| **Farmer** | Dashboard; collections; passbook; payments; receipts; reports; products/cart/coupons; appointments; notifications; help/support; news; schemes; help chatbot; roadmap feedback; settings. | Loads one authenticated farmer workspace from `/farmers/me/workspace`. Mutations persist through scoped APIs; reports, ledger, QR receipts, stock, coupon use, notifications, and preferences use the shared database records. Financial actions are simulated, external messages are not sent, and scheme/news examples are clearly identified. Demo sign-in uses a persisted farmer account in local development and Vercel Preview; real SMS OTP is unavailable until a provider is configured. |
| **Super Admin** | System dashboard/analytics, Karnataka state and district master data, taluks, villages, societies, collection centers, users, roles, permissions, notifications, audit logs, reports, backup, restore, and settings. | Dashboard counts and register tables read database-backed endpoints only; registers without a connected database source show empty states instead of sample data. The permissions screen stages changes in local component state; user/role management and audit/report actions are not connected to persistent admin-management APIs. |
| **District Admin** | District/state overview, district and society analytics, milk/revenue/farmer/livestock statistics, policy and reports. | Uses the internal State KMF role. Dashboard counts come from the database analytics endpoint scoped to allowed tables; registers without a database source show empty states. No durable district assignment or tenant-filtered data access is present in the user model yet. |
| **Dairy Society Admin** | Society dashboard/analytics, farmers, staff, milk collection/rates, inventory, reports, notifications, and settings. | Dashboard and registers are read-only and database-backed where available; unconnected registers and analytics show professional empty states. Society-bound writes and data access still need persistent backend integration. |
| **Veterinary Doctor** | Animal registration and management, QR scanner, insemination, animal history, follow-ups, reports, and settings. | Internal role code is `ai-doctor`, kept stable for existing accounts and database records. Animal/appointment counts and registers use role-scoped database endpoints where permitted; registers outside the role scope return access restricted. Role-specific assignments need verification. |
| **Insurance Officer** | Insurance dashboard and navigation for policies, claims, inspections, renewals, and reports. | Policies, claims, and animal registers use database-backed reports permitted for `insurance_officer`; application/document workflows show empty states until connected. Organisation-level isolation is not yet verified. |

The Farmer Portal is backed by its persistent demo workspace and uses server-authoritative values for the listed business actions. The five administrator portals use role-scoped, server-authorized reads of database-backed registers; unconnected modules render empty states. In-memory backend demo services are intentionally not used to populate administrator registers.

## Frontend architecture and shared features

- **Framework:** Next.js 16 App Router, React 19, TypeScript, and Tailwind CSS 4.
- **UI:** shared components in `components/ui`, Lucide icons, semantic theme tokens, and shared brand/auth/portal components.
- **Navigation/configuration:** `lib/portal-config.ts` defines portal menus; `lib/auth-config.ts` defines login presentation; `lib/permissions.ts` provides a client-side route/capability map.
- **API client:** `services/api/client.ts` provides typed fetch helpers, same-origin `/api/v1` routing by default, request timeout, in-memory access token, and refresh-cookie retry. `next.config.mjs` proxies local development to FastAPI at `127.0.0.1:8000`; `vercel.json` routes Vercel traffic to the FastAPI service.
- **Farmer data:** `services/api/farmer.ts` defines the workspace contract; `FarmerWorkspace` uses SWR against `/farmers/me/workspace` and revalidates it after successful mutations. The backend uses SQLAlchemy models and farmer-scoped queries for these records.
- **Other role data:** `data/mock` and other portal workspace components still supply sample metrics and tables; not all non-farmer screens call the API.
- **Theme:** `next-themes` and shared CSS variables provide light/dark themes across the landing, auth, and portals.
- **Language:** the selector supports exactly English and Kannada. Translation coverage is partial; significant module copy remains hard-coded.
- **Analytics:** Vercel Analytics is rendered in production.
- **Security headers:** the Next.js configuration sets `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`, HSTS, and a report-only CSP. The CSP should be reviewed against deployed third-party origins before enforcement.

### Public, legal, and accessibility content

- The landing page contains the public product story and contact sections. The testimonials carousel retains 10 existing entries and has responsive navigation.
- `/privacy` and `/terms` are project-specific drafts. Legal entity, official contacts, retention details, effective dates, production data processing, and final legal review remain outstanding.
- `/accessibility` documents implemented responsive/keyboard/form practices and known limitations. WCAG 2.2 AA conformance has not been independently audited.
- Government scheme examples require a verified government data source before being presented as authoritative eligibility, deadlines, or benefit information.

## Backend architecture and API domains

The FastAPI application is mounted at `/api/v1`; API documentation is available through FastAPI at `/docs` when the backend is running. The root and health routes expose basic service/database status.

Mounted API domains include:

- Authentication, farmer profile/registration, Farmer Portal workspace/dashboard, milk collections, date-filtered reports, passbook history, and farmer-scoped receipts.
- Farmer payments and simulated settlement, alongside existing settlements, deductions, advances, and payment settings.
- Persistent farmer product catalogue, cart, simulated checkout, inventory updates, orders, and coupon validation/redemption.
- Appointment types, doctors, availability, farmer appointments, veterinary records, and appointment analytics.
- Animals, health records, vaccinations, QR lookup, breeding, insemination, pregnancy, calving, lactation, cases, and follow-ups.
- Insurance providers/products, eligibility, applications, policies, claims, reviews, settlements, and dashboards.
- User notifications, admin notifications, analytics, reports, and exports.

The backend uses FastAPI, Pydantic, SQLAlchemy async sessions, PostgreSQL-compatible configuration, JWT signing/verification, `pwdlib` password hashing, and pytest. Role/permission dependency helpers and token/session checks exist, and multiple API routes use these dependencies. That foundation does not by itself prove complete endpoint authorization or cross-organisation isolation; those need an explicit route/resource audit and tests.

## Farmer Portal implementation

### Persistent demo data

- `backend/alembic/versions/456776acbc8b_add_persistent_farmer_portal_demo.py` adds the farmer profile, settings, collection, payment, ledger, product, coupon, cart, order, livestock, appointment, notification, support, news, scheme, chat, and feedback tables. `20261029_0001_auth_storage.py` adds database-backed auth users and refresh sessions.
- `backend/scripts/seed_demo_farmer.py` seeds one stable synthetic farmer (`VENKATESH`, Farmer ID `KL-FAR-0419`) and repeatable related records. It is restricted to `development`/`test`; it inserts stable IDs without resetting mutable orders, preferences, inventory, or collections.
- The uploaded PDF supplied the reference fields and terminology: member/passbook identity, NARASIPURA MPCS 169, registration/member reference `0419`, July–August 2026 date range, morning/evening shifts, cow milk, litres, fat, SNF, CLR, ₹28.50/L rate, amount, sample number, Auto/Manual collection mode, and edited status. The seeded quantities, quality values, and all backend rows are explicitly synthetic demo records; no private PDF contact data is copied.
- Demo amounts use the application's documented `quantity × rate` rule with Decimal rounding; the PDF's quality-based amount presentation is retained as a reference only and is not treated as an unverified pricing formula.
- Data is farmer-scoped in the service queries. Apply migrations, then explicitly seed a development/test database with `cd backend && PYTHONPATH=. python scripts/seed_demo_farmer.py`. The idempotent seed creates 717 synthetic collection records (morning and evening shifts for every day from 2026-01-01 through 2026-12-24, plus the morning shift on 2026-12-25), matching ledger credits, completed simulated monthly settlements for January–November 2026, and one pending December 2026 settlement whose records stay marked `recorded` and unsettled. No seed runs automatically at application startup. The migration and seed are code only; this task did not migrate the connected shared/production database.

### Feature behavior and boundaries

| Feature | Current behavior | Boundary |
| --- | --- | --- |
| Dashboard, collection history, reports | Metrics and charts load from the shared workspace; search, date/shift/type filters, sorting, pagination, and CSV export use stored collection records. A saved demo collection adds a ledger credit and notification. | Synthetic July–August 2026 demo rows; no official weighment or KMF rate claim. |
| Passbook and payments | Date-filtered ledger carries a calculated opening balance; completed simulated payments and deductions post ledger debits. Payment totals derive from the same records. | No real bank transfer. Completing demo payments is disabled in production builds and rejected outside development/test by the backend. |
| QR receipts | Stable receipt IDs open a backend-verified, farmer-scoped receipt page with a QR code and print action. | The destination stays behind Farmer Portal authentication. |
| Store and coupons | Database catalogue, cart, server-side price/tax/discount preview, idempotent checkout, stock updates, coupon redemption, order history, and permitted cancellation. | Products, taxes, inventory, and checkout are synthetic; no payment is taken. |
| Appointments and notifications | Saved requests are farmer-scoped; request/cancel/reschedule actions check date/time/animal/slot rules. Related in-app notifications honor saved category preferences. | A request is not a doctor confirmation or diagnosis; no external delivery is configured. |
| Profile and settings | Profile, UI/language/theme/accessibility preferences, in-app notification preferences, livestock reminders, and masked synthetic bank change requests persist. | Bank details remain unverified; only last four digits are collected. Mobile changes, password management, active-session history, and verification are unavailable. |
| Support, news, schemes, help chatbot, roadmap | Support tickets and feedback persist. News and scheme examples are read from the database and labeled with source/verification state. The help chatbot is rule-based and queries current demo records. | Scheme examples are not official guidance; the chatbot is not a veterinary service; roadmap items remain planned. |

CSV exports are Excel-compatible; PDF output uses the browser print/save-to-PDF flow. No `.xlsx` generator or server-side PDF service is configured.

## Authentication, authorization, and session review

### Implemented foundations

- Password hashing and verification use `pwdlib`; auth users and refresh sessions use SQLAlchemy tables when the database is available.
- Backend JWT access/refresh-token creation, expiry, active-account checks, refresh handling, and session JTI revocation are implemented.
- Backend role and permission mappings are defined for Super Admin, State KMF Admin, Society Admin, Dairy Staff, Veterinary Doctor, Insurance Officer, and Farmer.
- `/api/v1/auth/admin/login` and `/api/v1/auth/admin/verify-otp` validate the selected role; farmer OTP requests and verification validate the Farmer role.
- Password lockout, OTP expiry, verification-attempt checks, and development-only OTP response disclosure exist. Audit events remain in process memory.
- Farmer registration request/verify endpoints persist accounts and generate a Farmer ID after successful verification.
- The Farmer Portal validates `/auth/me` before loading its workspace; shared sign-out calls the backend logout endpoint when an access token is present, clears the refresh cookie/session marker, and redirects to `/`.
- Administrator roles use server-side sign-in: `POST /api/auth/admin/login` verifies credentials and that the account is assigned to the selected role, then sets a signed HttpOnly `kl_admin_session` cookie (HMAC-SHA256, 8-hour expiry). Wrong credentials return 401; role mismatches return 403. `POST /api/auth/admin/verify-otp` bridges live backend OTP verification into the same session cookie.
- `app/portal/[role]/layout.tsx` protects every administrator portal route on the server: unauthenticated requests redirect to the role's login with `?session=expired`, and a signed-in account visiting another role's portal is redirected to its own dashboard. `GET /api/admin/data/[resource]` and `GET /api/admin/overview` return 401 without a session and 403 for registers outside the role's allowlist. `POST /api/auth/logout` clears the session cookie and revokes the backend session when present.

### Administrator demo accounts (development and preview only)

These synthetic accounts are shown on the admin sign-in screens only when demo authentication is enabled (`VERCEL_ENV` is `preview`, or local non-production with `DEMO_AUTH_ENABLED` not set to `false`). Demo sign-in is disabled in production (Vercel `production`), and backend password login refuses the demo identifiers when demo auth is disabled.

| Role | Portal | Demo user ID | Demo password |
| --- | --- | --- | --- |
| Super Admin | `/portal/super-admin` | `superadmin@ksheeralink.local` | `Admin@12345` |
| District Admin | `/portal/state-admin` | `district.admin@ksheeralink.local` | `Admin@12345` |
| Dairy Society Admin | `/portal/society-admin` | `society.admin@ksheeralink.local` | `Admin@12345` |
| Veterinary Doctor | `/portal/ai-doctor` | `vet.doctor@ksheeralink.local` | `Doctor@12345` |
| Insurance Officer | `/portal/insurance-officer` | `insurance.officer@ksheeralink.local` | `Insurance@12345` |

Set `ADMIN_SESSION_SECRET` (or `AUTH_SECRET`) in production to sign administrator sessions; without it, administrator sessions fail closed in production. Local development/preview without a secret uses an ephemeral per-process secret.

### Gaps found in the current source

| Requirement | Current state | Impact |
| --- | --- | --- |
| Mandatory two-step login for all five admin roles | All five admin role configs now set `twoStep: true`, so the shared login flow uses `/auth/admin/login` and `/auth/admin/verify-otp` for each role. | The role flow is wired, but demo OTP delivery and backend account provisioning remain development-only until a real provider and durable admin-management workflow are configured. |
| OTP delivery | `DevelopmentOTPProvider.send()` is a no-op; development/test uses a demo code returned by the API, and the Farmer login screen clearly says no SMS/email was sent. OTP requests are rejected outside development/test until a provider is configured. | Do not use demo OTP behavior for production. Resend throttling and a real delivery provider remain production work. |
| Demo access | Farmer login no longer offers client-only demo access. Administrator demo accounts use credential + role verification on the server; the former role-only `Enter demo access` bypass was removed. | Demo accounts are development/preview-only, hidden in production, and refused by the backend password login outside demo environments. |
| Protected portal routes | Administrator portal routes are guarded in `app/portal/[role]/layout.tsx` by the signed session cookie, with server-side 401/403 checks on `/api/admin/*`. Farmer `PortalShell` still refreshes/validates the backend session with `/auth/me`, and Farmer APIs require the Farmer role. | Role isolation is enforced at the Next.js session/data boundary and backend role dependencies; durable per-district/society record scoping in the database is still pending. |
| Session persistence and logout | Refresh sessions are stored in `kl_auth_sessions` and sent in an HttpOnly cookie; the access token stays in memory and refreshes through the cookie. The shared sign-out control calls `/api/v1/auth/logout` when the access token is present. | `sessionStorage` remains only a client UI marker; the “remember me” control on non-farmer forms is not wired to a distinct persistence policy. |
| Scope isolation | Static role permission sets exist, but the current backend `User` model has no district/society/organisation assignment field; `get_current_user` returns `scope` as `None` unless one is added. | Role checks do not yet establish record-level district, society, veterinary-area, or insurance-organisation isolation. |
| Admin account management | The permission panel stages changes locally. The mounted API router has no user/role-management router. The Super Admin registration page is a local form, and the Admin Access Create account link does not submit to a registration API. | User creation, activation/deactivation, role assignment, and persistent permission updates are not complete. |
| Audit trail | Auth audit events are held in process-local `AUDIT_LOG`; `/api/v1/auth/audit` now requires the Super Admin role. | Audit records are not durable or tamper-resistant; persist and review privileged-action audit events before production. |
| Farmer ID and recovery | The Farmer ID selector requests the same development-only OTP using the ID as its account identifier; `/auth/farmer/login` password endpoint is not exposed in the shared Farmer form. The recovery route does not implement password reset. | Production OTP delivery and a real password-reset flow are unavailable; do not imply that the API has sent an OTP or reset a password. |

Database-backed auth uses `kl_auth_users` and `kl_auth_sessions`. In-memory fallback accounts are limited to local development/test and are disabled in Vercel runtimes. The stable farmer account is created by the explicit demo seed script, not by a startup hook. The demo-login endpoint is enabled only in local development/test and Vercel Preview; production Vercel deployments require a strong `JWT_SECRET_KEY` and reject demo login.

## Data, persistence, and external integrations

- `DATABASE_URL` configures SQLAlchemy async sessions. Alembic revisions define auth storage and the Farmer Portal `kl_farmer_*` tables; the farmer seed script populates stable synthetic records.
- Farmer workspace reads and mutations use persistent models. Administrator dashboards and registers call database-backed analytics endpoints (`/api/v1/analytics/dashboard`, `/api/v1/analytics/reports/{type}`) through the role-authorized `/api/admin/*` Next.js routes; registers without a database table show empty states. Frontend sample datasets and the unused `EnterpriseWorkspace`/`InsuranceOfficerWorkspace` mock screens were removed. Other business areas still include in-memory repositories.
- Farmer order stock, coupon use, collections, ledger entries, settings, support tickets, and chat history persist in the demo database. Bank details are synthetic and unverified.
- Farmer notifications are in-app only. External email/SMS/push providers are not configured, and no external delivery is claimed.
- The public `/api/assistant` help chatbot endpoint is rule-based server code: it matches the latest question against a fixed set of bilingual topics and returns guidance from built-in application knowledge. When called with `role: 'farmer'`, it calculates answers from that signed-in farmer's saved records. It does not call an external model provider, and the public endpoint must not receive private account data.
- `/api/speech` uses `SARVAM_API_KEY` for text-to-speech and returns a configuration error when the key is absent. Live voice-provider behavior has not been verified in this review.

## Security and production readiness

Before using this application with real user, financial, health, or insurance data, prioritize:

1. Configure and test a real OTP provider with resend throttles, expiry, replay protection, and monitored delivery; keep the development code disabled in production.
2. Apply the auth and Farmer Portal migrations, then seed only a non-production database. Validate rollback and migration behavior before any production rollout.
3. Complete server-side resource scopes for district, society, veterinary assignment, and insurance organisation access; do not treat `sessionStorage` or client permission maps as authorization.
4. Keep the development-only administrator demo accounts disabled in production, configure `ADMIN_SESSION_SECRET`, and complete live backend role-bound password-plus-OTP flows for every administrative role.
5. Persist admin user/role/permission actions through protected APIs and make privileged audit events durable and tamper-resistant.
6. Review development in-memory auth fallback, production environment validation, cookie/CORS configuration, and secret rotation before deployment.
7. Configure real payment/banking integrations only with explicit verification, audit trails, idempotency, and reconciliation; current Farmer Portal actions remain simulated.
8. Verify official scheme/news sources and legal copy before presenting them as authoritative; finish accessibility and deployed security-header reviews.

Backend settings include `DATABASE_URL`, `JWT_SECRET_KEY`, `JWT_ALGORITHM`, `ENVIRONMENT`, `CORS_ORIGINS`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `REFRESH_TOKEN_EXPIRE_DAYS`, `OTP_EXPIRY_MINUTES`, and `MAX_LOGIN_ATTEMPTS`. Vercel Preview and Production require a unique `JWT_SECRET_KEY` of at least 32 characters; production also rejects wildcard CORS. Same-origin `/api/v1` routing is the default, so `NEXT_PUBLIC_API_URL` is only needed for a separately hosted API. Voice requires `SARVAM_API_KEY`. Never commit or expose secret values.

## Local development and verification

### Frontend

```bash
pnpm install
pnpm dev
```

Useful checks:

```bash
pnpm exec tsc --noEmit
pnpm lint
pnpm build
```

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
PYTHONPATH=. python scripts/seed_demo_farmer.py
uvicorn app.main:app --reload --port 8000
```

Use a non-production database for migrations and seeding; the seed script refuses environments other than `development` or `test`. The browser calls same-origin `/api/v1`; `next dev` proxies these requests to FastAPI at `127.0.0.1:8000`, so start the backend before testing API-backed flows. Configure the backend database and security settings in the local environment. Backend tests are run from `backend/`:

```bash
pytest app/tests -q
```

The available backend test files cover authentication, password/JWT security, security regressions, analytics, animals, insurance, notifications, and store behavior. These tests do not substitute for live OTP-provider checks, database migration/persistence tests, five-role browser flows, or cross-scope authorization tests.

## Review scope and change record

This README is a source-based implementation review, not a deployment certification. The Farmer Portal code now includes database-backed APIs and frontend integration, but this task did not apply migrations to the connected shared/production database or configure an external OTP/payment provider. See the checks and actual browser/backend results recorded after validation below; do not treat the remaining production-readiness items as complete.

See [`backend/README.md`](backend/README.md) for backend-specific setup and API notes.

### Final audit evidence (2026-10-31)

**Overall status: NOT READY FOR PUBLICATION.** The frontend and backend test suite now pass in an isolated Python 3.13 virtual environment, and FastAPI starts under `TestClient`. Publication remains blocked by the unavailable PostgreSQL runtime, unverified authenticated end-to-end authorization, development-only OTP delivery, durable audit persistence, payment/provider verification, and production configuration checks.

| Check | Result | Evidence |
| --- | --- | --- |
| Login role selector | PASS | Browser snapshot showed exactly Super Admin, District Admin, Dairy Society Admin, Veterinary Doctor, and Insurance Officer. |
| Frontend lint and production build | PASS | `pnpm lint && pnpm build` completed successfully; lint has one warning from a vendored Torch file, and Recharts containers now declare explicit minimum dimensions. |
| Responsive/theme smoke check | PASS | Landing page exercised at 375x812 and 1366x768 in light/dark browser modes; no overflow was observed in captured mobile renders. |
| Backend dependency installation | PASS | Created `backend/.venv` with Python 3.13.17 and installed the declared `backend/requirements.txt` dependencies. |
| Backend tests | PASS | `backend/.venv/bin/python -m pytest backend/app/tests -q` passed 25 tests; only timezone deprecation warnings remain. |
| Backend import/startup | PASS | FastAPI `TestClient` returned 200 for `/`; `/health` returned 200 with `status: degraded` and `database: unavailable`, accurately reflecting no local PostgreSQL service. |
| PostgreSQL and migrations | BLOCKED | No PostgreSQL service or isolated database is available in this runtime; migrations and persistence remain unverified. |
| Authentication and role authorization | PARTIAL | Unit security tests pass and session revocation is covered; authenticated route and cross-scope API tests against a running database are still required. |
| OTP delivery | PARTIAL | Development-only simulated OTP is explicitly blocked outside development/test; no provider credentials or delivery account were available. |
| Audit logging | PARTIAL | Auth events are captured in an in-memory development audit list; durable append-only PostgreSQL audit persistence is not yet verified. |
| Payment integration | PARTIAL | Payment service tests pass for business rules, but no external payment provider or webhook was configured. |
| Production deployment | NOT TESTED | No live deployment, production API, database, or external provider was exercised. |

The report uses `BLOCKED`, `PARTIAL`, and `NOT TESTED` instead of treating source inspection or a successful build as runtime verification. Next required actions are to provision an isolated PostgreSQL database, apply migrations, run authenticated authorization/persistence tests, configure a real OTP provider, and verify production integrations.
