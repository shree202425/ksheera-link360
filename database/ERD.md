# KsheeraLink 360 database architecture

## Design decisions

The schema uses UUID identifiers for operational entities, `citext` for case-insensitive identity fields, timezone-aware timestamps, explicit status enums, and soft deletion only for user-owned records that may need historical retention. Financial values use `numeric(14,2)` and milk measurements use `numeric(12,3)` / `numeric(6,3)` to avoid floating-point drift.

Authentication stores only password hashes, OTP hashes, refresh-token hashes, and JWT identifiers. Raw passwords, OTPs, and bank account numbers must never be persisted. Bank account ciphertext is produced by the application/KMS boundary before insertion.

## Relationship map

- `states 1—N districts 1—N taluks 1—N villages`.
- `states 1—N dairy_unions 1—N dairy_societies 1—N collection_centers`.
- `dairy_societies 1—N farmers`; `farmers 1—N farmer_documents`, addresses, bank accounts, milk collections, payments, purchases, coupons, appointments, and animals.
- `milk_collections 1—1 milk_collection_quality`; a collection references a center and farmer.
- `payments 1—N payment_transactions`, deductions, and `1—1 payment_settlements`; deductions reference normalized deduction types.
- `products` belong to categories; inventory is scoped by product and society; purchases contain purchase items and invoices.
- `animals 1—N health records, vaccinations, treatments, breeding, insemination, pregnancy, calving, and insurance policies`.
- `insurance_policies 1—N claims`; claims have documents, inspections, status history, and renewals.
- `users N—N roles N—N permissions`; users own sessions, login history, notifications, reports, and audit events.
- Support tickets are authored by either a farmer or user, and ticket messages are authored by exactly one of those actors.

## Integrity notes

1. Application services should verify that a farmer bank account belongs to the farmer receiving a settlement.
2. Application services should prevent overlapping effective milk-rate windows per union and overlapping active policies per animal.
3. Inventory changes should be transactional and reconcile against `inventory_transactions`; never update stock outside a service transaction.
4. Claim approval must enforce `approved_amount <= claim_amount`; the database check constraint protects direct writes.
5. `notifications` and `notification_preferences` intentionally support either a user or farmer principal. Service code should enforce one principal consistently.
6. Attachments store URLs only; the future storage provider should enforce private access and authorization.
7. Audit logs are append-only by policy. Database permissions for the application role should deny updates/deletes on audit tables.
8. Alembic should apply the SQL in dependency order: extensions/enums, identity/master data, farmer/milk/payments, commerce, animals/insurance, communications/support, reporting/audit.

## Migration layout

- `alembic/versions/0001_initial_schema.py` — invokes the baseline schema migration.
- `alembic/versions/0002_master_data.py` — roles, permissions, deduction types, appointment types, categories, diseases, and geographic master data.
- `alembic/versions/0003_development_seed.py` — explicitly development-only sample records; never run in production.

The SQL files under `database/sql/` remain reviewable source artifacts for DBAs and can be translated into SQLAlchemy/Alembic operations during backend implementation.
