import { Body, Controller, Get, Headers, Post, UseGuards } from '@nestjs/common';
import { PaymentProvider } from '@prisma/client';
import { z } from 'zod';
import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { BillingService, CreditPackId } from './billing.service';

const topupSchema = z.object({
  workspaceId: z.string().uuid(),
  packId: z.enum(['STARTER_10', 'PRO_50', 'AGENCY_200']),
  provider: z.enum(['MIDTRANS', 'XENDIT']),
});

const midtransWebhookSchema = z.object({
  order_id: z.string().min(1),
  status_code: z.string().min(1),
  gross_amount: z.string().min(1),
  signature_key: z.string().min(1),
  transaction_status: z.string().min(1),
  fraud_status: z.string().optional(),
});

const xenditWebhookSchema = z.object({
  external_id: z.string().min(1),
  status: z.string().min(1),
});

@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get('packs')
  packs() {
    return this.billingService.listPacks();
  }

  @UseGuards(JwtAuthGuard)
  @Post('topup')
  topup(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(topupSchema))
    body: z.infer<typeof topupSchema>,
  ) {
    return this.billingService.createTopupOrder({
      workspaceId: body.workspaceId,
      userId: user.id,
      userEmail: user.email,
      packId: body.packId as CreditPackId,
      provider: body.provider as PaymentProvider,
    });
  }

  @Post('webhooks/midtrans')
  midtransWebhook(
    @Body(new ZodValidationPipe(midtransWebhookSchema))
    body: z.infer<typeof midtransWebhookSchema>,
  ) {
    return this.billingService.handleMidtransWebhook(body);
  }

  @Post('webhooks/xendit')
  xenditWebhook(
    @Headers('x-callback-token') callbackToken: string | undefined,
    @Body(new ZodValidationPipe(xenditWebhookSchema))
    body: z.infer<typeof xenditWebhookSchema>,
  ) {
    return this.billingService.handleXenditWebhook(callbackToken, body);
  }
}

