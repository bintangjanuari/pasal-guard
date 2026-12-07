import { BullModule } from '@nestjs/bullmq';
import { Controller, Get, Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { AuthModule } from './auth/auth.module';
import { BillingModule } from './billing/billing.module';
import { getEnv } from './common/env';
import { ContractsModule } from './contracts/contracts.module';
import { PrismaModule } from './prisma/prisma.module';
import { StorageModule } from './storage/storage.module';
import { WorkspacesModule } from './workspaces/workspaces.module';

@Controller('health')
class HealthController {
  @Get()
  check() {
    return { status: 'ok', service: 'pasal-guard-api' };
  }
}

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    BullModule.forRootAsync({
      useFactory: () => {
        const redisUrl = new URL(getEnv().REDIS_URL);
        return {
          connection: {
            host: redisUrl.hostname,
            port: Number(redisUrl.port || 6379),
            username: redisUrl.username || undefined,
            password: redisUrl.password || undefined,
            tls: redisUrl.protocol === 'rediss:' ? {} : undefined,
          },
        };
      },
    }),
    PrismaModule,
    AuthModule,
    WorkspacesModule,
    StorageModule,
    BillingModule,
    ContractsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}

