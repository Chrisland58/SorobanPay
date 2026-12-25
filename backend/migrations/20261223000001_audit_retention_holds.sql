-- Explicit holds protect audit records from automated retention pruning.
ALTER TABLE audit_logs
  ADD COLUMN IF NOT EXISTS retention_hold BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE cancellation_audits
  ADD COLUMN IF NOT EXISTS retention_hold BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS audit_logs_retention_prune_idx
  ON audit_logs (created_at, id)
  WHERE retention_hold = FALSE;

CREATE INDEX IF NOT EXISTS cancellation_audits_retention_prune_idx
  ON cancellation_audits (cancelled_at, id)
  WHERE retention_hold = FALSE;
