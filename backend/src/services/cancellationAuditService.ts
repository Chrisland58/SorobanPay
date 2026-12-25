/**
 * #1382 — Cancellation audit trail service.
 *
 * Persists every on-chain `cancel` event to the `CancellationAudit` table.
 * Records are immutable audit entries — they are never deleted until the
 * configured retention policy elapses (AUDIT_RETENTION_YEARS, default: 7).
 *
 * Design notes:
 *   - Writes are idempotent: upsert on (network, transactionHash) ensures
 *     duplicate inserts from retries or re-processing are safe.
 *   - Reason text is validated to ≤ 1000 characters server-side.
 *   - Retention pruning selects only out-of-policy rows without a legal hold,
 *     deleting bounded batches from a scheduled job.
 */

import prisma from '../lib/prisma';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CancellationAuditInput {
  network: string;
  contractId: string;
  subscriberAddress: string;
  merchantAddress: string;
  tokenAddress?: string;
  amount?: string;
  intervalSeconds?: bigint;
  nextPaymentAt?: Date;
  ledger: bigint;
  transactionHash: string;
  reason?: string;
  source?: string;
}

export interface CancellationAuditRecord {
  id: string;
  network: string;
  contractId: string;
  subscriberAddress: string;
  merchantAddress: string;
  tokenAddress: string | null;
  amount: string | null;
  intervalSeconds: bigint | null;
  nextPaymentAt: Date | null;
  cancelledAt: Date;
  ledger: bigint;
  transactionHash: string;
  reason: string | null;
  source: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListCancellationsOptions {
  merchantAddress?: string;
  subscriberAddress?: string;
  network?: string;
  from?: Date;
  to?: Date;
  limit?: number;
  offset?: number;
}

export interface ListCancellationsResult {
  data: CancellationAuditRecord[];
  total: number;
  limit: number;
  offset: number;
}

export interface AuditRetentionReport {
  cutoff: Date;
  batchSize: number;
  batches: number;
  cancellationDeleted: number;
  operationalDeleted: number;
  cancellationHeld: number;
  operationalHeld: number;
}

// ---------------------------------------------------------------------------
// recordCancellation
// ---------------------------------------------------------------------------

/**
 * Write a cancellation audit record.
 *
 * Idempotent: if a record with the same (network, transactionHash) already
 * exists, returns the existing record without error or side effects.
 *
 * @param input Cancellation event details
 * @returns The created or existing CancellationAuditRecord
 */
export async function recordCancellation(
  input: CancellationAuditInput,
): Promise<CancellationAuditRecord> {
  const {
    network,
    contractId,
    subscriberAddress,
    merchantAddress,
    tokenAddress,
    amount,
    intervalSeconds,
    nextPaymentAt,
    ledger,
    transactionHash,
    reason,
    source = 'event',
  } = input;

  // Validate reason length before hitting the DB
  if (reason !== undefined && reason !== null && reason.length > 1000) {
    throw new Error('reason must not exceed 1000 characters');
  }

  // Upsert: create on first write, no-op on duplicate transactionHash
  const record = await (prisma as any).cancellationAudit.upsert({
    where: { network_tx_hash: { network, transactionHash } },
    create: {
      network,
      contractId,
      subscriberAddress,
      merchantAddress,
      tokenAddress:    tokenAddress    ?? null,
      amount:          amount          ?? null,
      intervalSeconds: intervalSeconds ?? null,
      nextPaymentAt:   nextPaymentAt   ?? null,
      ledger,
      transactionHash,
      reason:          reason          ?? null,
      source,
    },
    update: {}, // Audit records are immutable — ignore conflicts
  });

  return record as CancellationAuditRecord;
}

// ---------------------------------------------------------------------------
// listCancellations
// ---------------------------------------------------------------------------

/**
 * Return a paginated, filterable list of cancellation audit records.
 * Records are ordered by cancelledAt descending (newest first).
 */
export async function listCancellations(
  options: ListCancellationsOptions = {},
): Promise<ListCancellationsResult> {
  const {
    merchantAddress,
    subscriberAddress,
    network,
    from,
    to,
    limit  = 50,
    offset = 0,
  } = options;

  const where: Record<string, unknown> = {};

  if (merchantAddress)   where.merchantAddress   = merchantAddress;
  if (subscriberAddress) where.subscriberAddress = subscriberAddress;
  if (network)           where.network           = network;
  if (from || to) {
    where.cancelledAt = {
      ...(from && { gte: from }),
      ...(to   && { lte: to   }),
    };
  }

  const cappedLimit = Math.min(Math.max(1, limit), 200);

  const [data, total] = await (prisma as any).$transaction([
    (prisma as any).cancellationAudit.findMany({
      where,
      orderBy: { cancelledAt: 'desc' },
      take: cappedLimit,
      skip: Math.max(0, offset),
    }),
    (prisma as any).cancellationAudit.count({ where }),
  ]);

  return {
    data:   data as CancellationAuditRecord[],
    total:  total as number,
    limit:  cappedLimit,
    offset: Math.max(0, offset),
  };
}

// ---------------------------------------------------------------------------
// pruneExpiredAuditRecords
// ---------------------------------------------------------------------------

/**
 * Delete cancellation audit records older than the retention period in batches.
 * Run as a scheduled maintenance job — never call per-request.
 *
 * @param retentionYears Years to keep records (default: AUDIT_RETENTION_YEARS env or 7)
 * @returns Number of records deleted
 */
export async function pruneExpiredAuditRecords(
  retentionYears?: number,
  batchSize = 500,
): Promise<number> {
  const years =
    retentionYears ??
    parseInt(process.env.AUDIT_RETENTION_YEARS ?? '7', 10);

  if (!Number.isFinite(years) || years <= 0) {
    throw new Error('retentionYears must be a positive finite number');
  }
  const safeBatchSize = normalizeBatchSize(batchSize);
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - years);
  return (await pruneCancellationsBefore(cutoff, safeBatchSize)).deleted;
}

function normalizeBatchSize(batchSize: number): number {
  if (!Number.isFinite(batchSize) || batchSize <= 0) {
    throw new Error('batchSize must be a positive finite number');
  }
  return Math.min(1000, Math.max(1, Math.floor(batchSize)));
}

async function pruneCancellationsBefore(
  cutoff: Date,
  batchSize: number,
): Promise<{ deleted: number; batches: number }> {
  let deleted = 0;
  let batches = 0;
  while (true) {
    const records = await (prisma as any).cancellationAudit.findMany({
      where: { cancelledAt: { lt: cutoff }, retentionHold: false },
      select: { id: true },
      orderBy: { cancelledAt: 'asc' },
      take: batchSize,
    });
    if (records.length === 0) break;
    batches += 1;
    const result = await (prisma as any).cancellationAudit.deleteMany({
      where: { id: { in: records.map((record: { id: string }) => record.id) }, retentionHold: false },
    });
    deleted += result.count as number;
    if (result.count === 0) break;
  }
  return { deleted, batches };
}

/** Prune both operational audit tables in bounded batches and report deleted
 * and legally held rows. Records on hold are never selected for deletion. */
export async function pruneOperationalAuditRecords(
  retentionYears = Number.parseInt(process.env.AUDIT_RETENTION_YEARS ?? '7', 10),
  batchSize = 500,
): Promise<AuditRetentionReport> {
  if (!Number.isFinite(retentionYears) || retentionYears <= 0) {
    throw new Error('retentionYears must be a positive finite number');
  }
  const safeBatchSize = normalizeBatchSize(batchSize);
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - retentionYears);

  let batches = 0;
  let operationalDeleted = 0;
  while (true) {
    const records = await (prisma as any).auditLog.findMany({
      where: { createdAt: { lt: cutoff }, retentionHold: false },
      select: { id: true },
      orderBy: { createdAt: 'asc' },
      take: safeBatchSize,
    });
    if (records.length === 0) break;
    batches += 1;
    const result = await (prisma as any).auditLog.deleteMany({
      where: { id: { in: records.map((record: { id: number }) => record.id) }, retentionHold: false },
    });
    operationalDeleted += result.count as number;
    if (result.count === 0) break;
  }

  const cancellation = await pruneCancellationsBefore(cutoff, safeBatchSize);
  const [operationalHeld, cancellationHeld] = await Promise.all([
    (prisma as any).auditLog.count({ where: { createdAt: { lt: cutoff }, retentionHold: true } }),
    (prisma as any).cancellationAudit.count({ where: { cancelledAt: { lt: cutoff }, retentionHold: true } }),
  ]);

  return {
    cutoff,
    batchSize: safeBatchSize,
    batches: batches + cancellation.batches,
    cancellationDeleted: cancellation.deleted,
    operationalDeleted,
    cancellationHeld: cancellationHeld as number,
    operationalHeld: operationalHeld as number,
  };
}
