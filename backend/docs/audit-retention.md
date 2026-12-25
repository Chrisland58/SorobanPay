# Audit retention and session revocation

## Merchant session revocation

SEP-10 merchant JWTs remain valid for 24 hours unless the merchant calls `POST /api/v1/auth/revoke` with a currently valid bearer token. The endpoint records a revocation cutoff for that merchant in shared Redis and returns `revoked_at`. Middleware checks the cutoff on every authenticated request, so all tokens issued at or before the cutoff fail immediately; a fresh SEP-10 token issued after the cutoff can be used normally. Redis is required for the check and revocation operation fails closed if it is unavailable. The audit log records only the redacted merchant address and cutoff timestamp, never the JWT.

## Operational audit retention

The weekly maintenance job runs Sundays at 04:00 UTC. `AUDIT_RETENTION_YEARS` controls the age threshold and defaults to seven years. Eligible records in `AuditLog` and `CancellationAudit` are deleted in batches of at most 500 rows (hard maximum 1,000) until no eligible rows remain. Each table uses its event timestamp (`createdAt` or `cancelledAt`) for the cutoff.

Set `retentionHold = true` on a record to exclude it from automated deletion for a compliance or legal hold. Held old rows are counted in the completion metrics. The job reports its cutoff, batch size, batches completed, records deleted per table, and held records per table. It does not log record contents or identifiers.
