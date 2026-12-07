import { UnauthorizedException } from '@nestjs/common';
import { PaymentOrderStatus } from '@prisma/client';
import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BillingService } from '../src/billing/billing.service';
import { resetEnvCache } from '../src/common/env';

describe('BillingService webhooks', () => {
  beforeEach(() => {
    process.env.DATABASE_URL = 'postgresql://localhost:5432/test';
    process.env.MIDTRANS_SERVER_KEY = 'midtrans-secret';
    process.env.XENDIT_WEBHOOK_TOKEN = 'xendit-token';
    resetEnvCache();
  });

  it('rejects invalid Midtrans signatures', async () => {
    const service = new BillingService({} as never, {} as never);

    await expect(
      service.handleMidtransWebhook({
        order_id: 'PG-1',
        status_code: '200',
        gross_amount: '99000.00',
        signature_key: 'bad-signature',
        transaction_status: 'settlement',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('credits workspace once and skips duplicate Midtrans webhook settlement', async () => {
    const tx = {
      paymentOrder: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'order-1',
          workspaceId: 'ws-1',
          externalOrderId: 'PG-1',
          creditsGranted: 10,
          status: PaymentOrderStatus.PENDING,
        }),
        updateMany: vi
          .fn()
          .mockResolvedValueOnce({ count: 1 })
          .mockResolvedValueOnce({ count: 0 }),
      },
      workspace: { update: vi.fn() },
      creditTransaction: { create: vi.fn() },
    };

    const prisma = {
      $transaction: vi.fn((fn: (t: typeof tx) => Promise<unknown>) => fn(tx)),
    };

    const service = new BillingService(prisma as never, {} as never);
    const sig = createHash('sha512')
      .update('PG-120099000.00midtrans-secret')
      .digest('hex');

    const payload = {
      order_id: 'PG-1',
      status_code: '200',
      gross_amount: '99000.00',
      signature_key: sig,
      transaction_status: 'settlement',
    };

    const first = await service.handleMidtransWebhook(payload);
    const second = await service.handleMidtransWebhook(payload);

    expect(first).toEqual({ ok: true, creditsGranted: 10 });
    expect(second).toEqual({ ok: true, alreadySettled: true });
    expect(tx.workspace.update).toHaveBeenCalledTimes(1);
    expect(tx.creditTransaction.create).toHaveBeenCalledTimes(1);
  });

  it('rejects Xendit webhook when callback token does not match', async () => {
    const service = new BillingService({} as never, {} as never);

    await expect(
      service.handleXenditWebhook('wrong-token', { external_id: 'PG-2', status: 'PAID' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});

