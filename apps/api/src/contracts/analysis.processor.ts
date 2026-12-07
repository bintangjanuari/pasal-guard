import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  ClauseCategory,
  ContractStatus,
  CreditTxType,
  ProcessingStatus,
  RiskLevel,
} from '@prisma/client';
import { Job } from 'bullmq';
import { z } from 'zod';
import { getEnv } from '../common/env';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import {
  AnalysisJobPayload,
  CONTRACT_ANALYSIS_QUEUE,
  CONTRACT_VERSION_STATUS_EVENT,
  VersionStatusEvent,
} from './contracts.constants';

const workerResponseSchema = z.object({
  extracted_raw_text: z.string().min(1),
  overall_risk_score: z.number().int().min(0).max(100),
  executive_summary: z.string().min(1),
  missing_clauses: z.array(z.string()),
  negotiation_draft: z.string().optional().default(''),
  llm_model_used: z.string().min(1),
  processing_time_ms: z.number().int().nonnegative(),
  findings: z.array(
    z.object({
      clause_title: z.string().min(1),
      category: z.enum([
        'PAYMENT',
        'IP_RIGHTS',
        'TERMINATION',
        'LIABILITY',
        'CONFIDENTIALITY',
        'OTHER',
      ]),
      risk_level: z.enum(['HIGH', 'MEDIUM', 'LOW']),
      original_text: z.string().min(1),
      risk_explanation: z.string().min(1),
      suggested_revision_moderate: z.string().min(1),
      suggested_revision_strict: z.string().min(1),
      page_number: z.number().int().positive(),
    }),
  ),
});

@Processor(CONTRACT_ANALYSIS_QUEUE)
export class AnalysisProcessor extends WorkerHost {
  private readonly logger = new Logger(AnalysisProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
    private readonly eventEmitter: EventEmitter2,
  ) {
    super();
  }

  async process(job: Job<AnalysisJobPayload>): Promise<void> {
    const {
      contractVersionId,
      contractId,
      workspaceId,
      fileStorageKey,
      fileType,
      userRoleContext,
    } = job.data;

    await this.prisma.contractVersion.update({
      where: { id: contractVersionId },
      data: { processingStatus: ProcessingStatus.PROCESSING, errorMessage: null },
    });
    this.emitStatus({ contractVersionId, status: 'PROCESSING' });

    try {
      const downloadUrl = await this.storageService.createPresignedDownload(fileStorageKey);
      const env = getEnv();

      const res = await fetch(`${env.AI_WORKER_URL}/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Worker-Secret': env.AI_WORKER_SECRET,
        },
        body: JSON.stringify({
          download_url: downloadUrl,
          file_type: fileType,
          user_role_context: userRoleContext,
        }),
      });

      if (!res.ok) {
        const body = await res.text();
        throw new Error(`AI worker returned ${res.status}: ${body.slice(0, 300)}`);
      }

      const parsed = workerResponseSchema.parse(await res.json());

      await this.prisma.$transaction(async (tx) => {
        const markedDone = await tx.contractVersion.updateMany({
          where: {
            id: contractVersionId,
            processingStatus: { not: ProcessingStatus.DONE },
          },
          data: {
            extractedRawText: parsed.extracted_raw_text,
            processingStatus: ProcessingStatus.DONE,
            errorMessage: null,
          },
        });

        await tx.analysisReport.upsert({
          where: { contractVersionId },
          create: {
            contractVersionId,
            overallRiskScore: parsed.overall_risk_score,
            executiveSummary: parsed.executive_summary,
            missingClauses: parsed.missing_clauses,
            negotiationDraft: parsed.negotiation_draft || null,
            llmModelUsed: parsed.llm_model_used,
            processingTimeMs: parsed.processing_time_ms,
            findings: {
              create: parsed.findings.map((f) => ({
                clauseTitle: f.clause_title,
                category: f.category as ClauseCategory,
                riskLevel: f.risk_level as RiskLevel,
                originalText: f.original_text,
                riskExplanation: f.risk_explanation,
                suggestedRevisionModerate: f.suggested_revision_moderate,
                suggestedRevisionStrict: f.suggested_revision_strict,
                pageNumber: f.page_number,
              })),
            },
          },
          update: {
            overallRiskScore: parsed.overall_risk_score,
            executiveSummary: parsed.executive_summary,
            missingClauses: parsed.missing_clauses,
            negotiationDraft: parsed.negotiation_draft || null,
            llmModelUsed: parsed.llm_model_used,
            processingTimeMs: parsed.processing_time_ms,
            findings: {
              deleteMany: {},
              create: parsed.findings.map((f) => ({
                clauseTitle: f.clause_title,
                category: f.category as ClauseCategory,
                riskLevel: f.risk_level as RiskLevel,
                originalText: f.original_text,
                riskExplanation: f.risk_explanation,
                suggestedRevisionModerate: f.suggested_revision_moderate,
                suggestedRevisionStrict: f.suggested_revision_strict,
                pageNumber: f.page_number,
              })),
            },
          },
        });

        await tx.contract.updateMany({
          where: { id: contractId, status: ContractStatus.DRAFT },
          data: { status: ContractStatus.IN_REVIEW },
        });

        // Charge credit only when analysis completes successfully (once per version).
        if (markedDone.count === 1) {
          await tx.workspace.updateMany({
            where: { id: workspaceId, creditBalance: { gte: 1 } },
            data: { creditBalance: { decrement: 1 } },
          });
          await tx.creditTransaction.create({
            data: {
              workspaceId,
              amount: -1,
              type: CreditTxType.ANALYSIS_USAGE,
              referenceId: contractVersionId,
            },
          });
        }
      });

      this.emitStatus({ contractVersionId, status: 'DONE' });
    } catch (error) {
      const baseMsg = error instanceof Error ? error.message : 'Unknown analysis error';
      const causeMsg =
        error instanceof Error && error.cause instanceof Error
          ? ` (${error.cause.message})`
          : '';
      const message = `${baseMsg}${causeMsg}`;
      const maxAttempts = job.opts.attempts ?? 1;
      const isFinalAttempt = job.attemptsMade + 1 >= maxAttempts;

      this.logger.error(
        `Analysis job failed for version ${contractVersionId} (attempt ${job.attemptsMade + 1}/${maxAttempts}): ${message}`,
      );

      if (isFinalAttempt) {
        await this.prisma.contractVersion.updateMany({
          where: {
            id: contractVersionId,
            processingStatus: { not: ProcessingStatus.FAILED },
          },
          data: {
            processingStatus: ProcessingStatus.FAILED,
            errorMessage: message,
          },
        });
        this.emitStatus({ contractVersionId, status: 'FAILED', errorMessage: message });
      }

      throw error;
    }
  }

  private emitStatus(event: VersionStatusEvent): void {
    this.eventEmitter.emit(CONTRACT_VERSION_STATUS_EVENT, event);
  }
}

