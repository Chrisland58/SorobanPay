import { pruneOperationalAuditRecords } from '../src/services/cancellationAuditService';

const mockPrisma = {
  auditLog: {
    findMany: jest.fn(),
    deleteMany: jest.fn(),
    count: jest.fn(),
  },
  cancellationAudit: {
    findMany: jest.fn(),
    deleteMany: jest.fn(),
    count: jest.fn(),
  },
};

jest.mock('../src/lib/prisma', () => ({ __esModule: true, default: mockPrisma }));

describe('operational audit retention', () => {
  beforeEach(() => jest.clearAllMocks());

  it('prunes both tables in bounded batches and reports completion metrics', async () => {
    mockPrisma.auditLog.findMany
      .mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      .mockResolvedValueOnce([]);
    mockPrisma.auditLog.deleteMany.mockResolvedValueOnce({ count: 2 });
    mockPrisma.cancellationAudit.findMany
      .mockResolvedValueOnce([{ id: 'c-1' }])
      .mockResolvedValueOnce([]);
    mockPrisma.cancellationAudit.deleteMany.mockResolvedValueOnce({ count: 1 });
    mockPrisma.auditLog.count.mockResolvedValue(1);
    mockPrisma.cancellationAudit.count.mockResolvedValue(0);

    const report = await pruneOperationalAuditRecords(7, 2);

    expect(mockPrisma.auditLog.findMany.mock.calls[0][0].take).toBe(2);
    expect(mockPrisma.auditLog.findMany.mock.calls[0][0].where.retentionHold).toBe(false);
    expect(mockPrisma.auditLog.deleteMany.mock.calls[0][0].where.id.in).toEqual([1, 2]);
    expect(mockPrisma.cancellationAudit.findMany.mock.calls[0][0].where.retentionHold).toBe(false);
    expect(report).toMatchObject({
      batchSize: 2,
      batches: 2,
      operationalDeleted: 2,
      cancellationDeleted: 1,
      operationalHeld: 1,
      cancellationHeld: 0,
    });
  });

  it('rejects invalid retention configuration before touching the database', async () => {
    await expect(pruneOperationalAuditRecords(Number.NaN)).rejects.toThrow(/positive finite/);
    expect(mockPrisma.auditLog.findMany).not.toHaveBeenCalled();
  });
});
