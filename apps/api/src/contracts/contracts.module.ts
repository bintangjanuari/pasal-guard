import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { AnalysisProcessor } from './analysis.processor';
import { CONTRACT_ANALYSIS_QUEUE } from './contracts.constants';
import { ContractsController } from './contracts.controller';
import { ContractsService } from './contracts.service';
import { ExportService } from './export.service';

@Module({
  imports: [
    BullModule.registerQueue({
      name: CONTRACT_ANALYSIS_QUEUE,
    }),
  ],
  controllers: [ContractsController],
  providers: [ContractsService, AnalysisProcessor, ExportService],
})
export class ContractsModule {}

