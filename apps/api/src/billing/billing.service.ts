import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  CreditTxType,
  PaymentOrderStatus,
  PaymentProvider,
} from '@prisma/client';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { getEnv } from '../common/env';
import { PrismaService } from '../prisma/prisma.service';
import { WorkspacesService } from '../workspaces/workspaces.service';

export const CREDIT_PACKS = {
  STARTER_10: { credits: 10, amountIdr: 99_000, label: 'Starter 10 Credits' },
  PRO_50: { credits: 50, amountIdr: 399_000, label: 'Pro 50 Credits' },
  AGENCY_200: { credits: 200, amountIdr: 1_299_000, label: 'Agency 200 Credits' },
} as const;

export type CreditPackId = keyof typeof CREDIT_PACKS;

@Injectable()
export class BillingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workspacesService: WorkspacesService,
  ) {}

  listPacks() {
    return Object.entries(CREDIT_PACKS).map(([id, pack]) => ({
      id,
      ...pack,
    }));
  }

  async createTopupOrder(input: {
    workspaceId: string;
    userId: string;
    userEmail: string;
    packId: CreditPackId;
    provider: PaymentProvider;
  }) {
    await this.workspacesService.assertMembership(input.workspaceId, input.userId);
    const pack = CREDIT_PACKS[input.packId];
    if (!pack) {
      throw new BadRequestException('Unknown credit pack');
    }

    const externalOrderId = `PG-${Date.now()}-${randomUUID().slice(0, 8)}`;
    const order = await this.prisma.paymentOrder.create({
      data: {
        workspaceId: input.workspaceId,
        externalOrderId,
        provider: input.provider,
        amountIdr: pack.amountIdr,
        creditsGranted: pack.credits,
        status: PaymentOrderStatus.PENDING,
      },
    });

    const payment =
      input.provider === PaymentProvider.MIDTRANS
        ? await this.createMidtransSnap(externalOrderId, pack.amountIdr, pack.label, input.userEmail)
        : await this.createXenditInvoice(externalOrderId, pack.amountIdr, pack.label, input.userEmail);

    return {
      orderId: order.id,
      externalOrderId,
      provider: input.provider,
      amountIdr: pack.amountIdr,
      creditsGranted: pack.credits,
      ...payment,
    };
  }

  async handleMidtransWebhook(payload: {
    order_id: string;
    status_code: string;
    gross_amount: string;
    signature_key: string;
    transaction_status: string;
    fraud_status?: string;
  }) {
    const serverKey = getEnv().MIDTRANS_SERVER_KEY;
    if (!serverKey) {
      throw new ServiceUnavailableException('Midtrans is not configured');
    }

    const expected = createHash('sha512')
      .update(`${payload.order_id}${payload.status_code}${payload.gross_amount}${serverKey}`)
      .digest('hex');

    if (!this.safeEqual(expected, payload.signature_key)) {
      throw new UnauthorizedException('Invalid Midtrans signature');
    }

    const txStatus = payload.transaction_status;
    if (
      txStatus === 'settlement' ||
      (txStatus === 'capture' && payload.fraud_status !== 'challenge')
    ) {
      return this.settlePaidOrder(payload.order_id);
    }

    if (txStatus === 'expire' || txStatus === 'cancel' || txStatus === 'deny') {
      await this.markOrderStatus(
        payload.order_id,
        txStatus === 'expire' ? PaymentOrderStatus.EXPIRED : PaymentOrderStatus.FAILED,
      );
    }

    return { ok: true, status: txStatus };
  }

  async handleXenditWebhook(
    callbackToken: string | undefined,
    payload: { external_id: string; status: string },
  ) {
    const expectedToken = getEnv().XENDIT_WEBHOOK_TOKEN;
    if (!expectedToken) {
      throw new ServiceUnavailableException('Xendit webhook token is not configured');
    }
    if (!callbackToken || !this.safeEqual(expectedToken, callbackToken)) {
      throw new UnauthorizedException('Invalid Xendit callback token');
    }

    if (payload.status === 'PAID' || payload.status === 'SETTLED') {
      return this.settlePaidOrder(payload.external_id);
    }

    if (payload.status === 'EXPIRED') {
      await this.markOrderStatus(payload.external_id, PaymentOrderStatus.EXPIRED);
    }

    return { ok: true, status: payload.status };
  }

  private async settlePaidOrder(externalOrderId: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.paymentOrder.findUnique({
        where: { externalOrderId },
      });
      if (!order) {
        throw new NotFoundException('Payment order not found');
      }

      // Atomic status transition ensures duplicate webhooks cannot double-credit.
      const updated = await tx.paymentOrder.updateMany({
        where: { id: order.id, status: PaymentOrderStatus.PENDING },
        data: { status: PaymentOrderStatus.PAID, paidAt: new Date() },
      });

      if (updated.count === 0) {
        return { ok: true, alreadySettled: true };
      }

      await tx.workspace.update({
        where: { id: order.workspaceId },
        data: { creditBalance: { increment: order.creditsGranted } },
      });

      await tx.creditTransaction.create({
        data: {
          workspaceId: order.workspaceId,
          amount: order.creditsGranted,
          type: CreditTxType.TOPUP,
          referenceId: order.externalOrderId,
        },
      });

      return { ok: true, creditsGranted: order.creditsGranted };
    });
  }

  private async markOrderStatus(externalOrderId: string, status: PaymentOrderStatus) {
    await this.prisma.paymentOrder.updateMany({
      where: { externalOrderId, status: PaymentOrderStatus.PENDING },
      data: { status },
    });
  }

  private async createMidtransSnap(
    orderId: string,
    amountIdr: number,
    itemName: string,
    customerEmail: string,
  ) {
    const env = getEnv();
    if (!env.MIDTRANS_SERVER_KEY) {
      throw new ServiceUnavailableException('Midtrans credentials are not configured');
    }

    const baseUrl = env.MIDTRANS_IS_PRODUCTION
      ? 'https://app.midtrans.com'
      : 'https://app.sandbox.midtrans.com';
    const auth = Buffer.from(`${env.MIDTRANS_SERVER_KEY}:`).toString('base64');

    const res = await fetch(`${baseUrl}/snap/v1/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        transaction_details: { order_id: orderId, gross_amount: amountIdr },
        item_details: [{ id: orderId, price: amountIdr, quantity: 1, name: itemName }],
        customer_details: { email: customerEmail },
      }),
    });

    if (!res.ok) {
      throw new ServiceUnavailableException(`Midtrans Snap error (${res.status})`);
    }
    const data = (await res.json()) as { token: string; redirect_url: string };
    return { snapToken: data.token, paymentUrl: data.redirect_url };
  }

  private async createXenditInvoice(
    externalId: string,
    amountIdr: number,
    description: string,
    payerEmail: string,
  ) {
    const secretKey = getEnv().XENDIT_SECRET_KEY;
    if (!secretKey) {
      throw new ServiceUnavailableException('Xendit credentials are not configured');
    }

    const auth = Buffer.from(`${secretKey}:`).toString('base64');
    const res = await fetch('https://api.xendit.co/v2/invoices', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        external_id: externalId,
        amount: amountIdr,
        currency: 'IDR',
        description,
        payer_email: payerEmail,
      }),
    });

    if (!res.ok) {
      throw new ServiceUnavailableException(`Xendit invoice error (${res.status})`);
    }
    const data = (await res.json()) as { id: string; invoice_url: string };
    return { invoiceId: data.id, paymentUrl: data.invoice_url };
  }

  private safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
  }
}

