import { InjectQueue } from '@nestjs/bullmq';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ContractStatus,
  FileType,
  Prisma,
  ProcessingStatus,
  UserRoleContext,
} from '@prisma/client';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { WorkspacesService } from '../workspaces/workspaces.service';
import {
  AnalysisJobPayload,
  CONTRACT_ANALYSIS_QUEUE,
} from './contracts.constants';
import { computeTextDiff } from './diff.util';
import { ExportService } from './export.service';

@Injectable()
export class ContractsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workspacesService: WorkspacesService,
    private readonly storageService: StorageService,
    private readonly exportService: ExportService,
    @InjectQueue(CONTRACT_ANALYSIS_QUEUE)
    private readonly analysisQueue: Queue<AnalysisJobPayload>,
  ) {}

  async createUploadUrl(
    userId: string,
    input: { workspaceId: string; fileType: FileType; fileSizeBytes: number },
  ) {
    await this.workspacesService.assertMembership(input.workspaceId, userId);
    return this.storageService.createPresignedUpload(input);
  }

  async createContract(
    userId: string,
    input: {
      workspaceId: string;
      title: string;
      counterpartyName?: string;
      userRoleContext: UserRoleContext;
      fileStorageKey: string;
      fileType: FileType;
    },
  ) {
    await this.workspacesService.assertMembership(input.workspaceId, userId);
    this.assertStorageKeyScope(input.workspaceId, input.fileStorageKey);

    const { contract, version } = await this.prisma.$transaction(async (tx) => {
      await this.assertAvailableCredit(tx, input.workspaceId);

      const contract = await tx.contract.create({
        data: {
          workspaceId: input.workspaceId,
          createdBy: userId,
          title: input.title.trim(),
          counterpartyName: input.counterpartyName?.trim() || null,
          userRoleContext: input.userRoleContext,
          status: ContractStatus.DRAFT,
        },
      });

      const version = await tx.contractVersion.create({
        data: {
          contractId: contract.id,
          versionNumber: 1,
          fileStorageKey: input.fileStorageKey,
          fileType: input.fileType,
          processingStatus: ProcessingStatus.PENDING,
        },
      });

      return { contract, version };
    });

    await this.enqueueAnalysis({
      contractVersionId: version.id,
      contractId: contract.id,
      workspaceId: contract.workspaceId,
      fileStorageKey: version.fileStorageKey,
      fileType: version.fileType,
      userRoleContext: contract.userRoleContext,
    });

    return { contract, version };
  }

  async addVersion(
    contractId: string,
    userId: string,
    input: { fileStorageKey: string; fileType: FileType },
  ) {
    const contract = await this.loadContractWithAccess(contractId, userId);
    this.assertStorageKeyScope(contract.workspaceId, input.fileStorageKey);

    const version = await this.prisma.$transaction(async (tx) => {
      await this.assertAvailableCredit(tx, contract.workspaceId);

      const latest = await tx.contractVersion.findFirst({
        where: { contractId },
        orderBy: { versionNumber: 'desc' },
        select: { versionNumber: true },
      });

      return tx.contractVersion.create({
        data: {
          contractId,
          versionNumber: (latest?.versionNumber ?? 0) + 1,
          fileStorageKey: input.fileStorageKey,
          fileType: input.fileType,
          processingStatus: ProcessingStatus.PENDING,
        },
      });
    });

    await this.enqueueAnalysis({
      contractVersionId: version.id,
      contractId: contract.id,
      workspaceId: contract.workspaceId,
      fileStorageKey: version.fileStorageKey,
      fileType: version.fileType,
      userRoleContext: contract.userRoleContext,
    });

    return version;
  }

  async listContracts(workspaceId: string, userId: string) {
    await this.workspacesService.assertMembership(workspaceId, userId);
    return this.prisma.contract.findMany({
      where: { workspaceId },
      orderBy: { updatedAt: 'desc' },
      include: {
        versions: {
          orderBy: { versionNumber: 'desc' },
          take: 1,
          select: {
            id: true,
            versionNumber: true,
            fileType: true,
            processingStatus: true,
            createdAt: true,
            report: {
              select: {
                overallRiskScore: true,
              },
            },
          },
        },
      },
    });
  }

  async getContract(contractId: string, userId: string) {
    await this.loadContractWithAccess(contractId, userId);
    return this.prisma.contract.findUniqueOrThrow({
      where: { id: contractId },
      include: {
        versions: {
          orderBy: { versionNumber: 'asc' },
          include: {
            report: {
              include: {
                findings: { orderBy: { pageNumber: 'asc' } },
              },
            },
          },
        },
      },
    });
  }

  async getVersionStatus(contractId: string, versionId: string, userId: string) {
    await this.loadContractWithAccess(contractId, userId);
    const version = await this.prisma.contractVersion.findFirst({
      where: { id: versionId, contractId },
      select: {
        id: true,
        versionNumber: true,
        processingStatus: true,
        errorMessage: true,
      },
    });
    if (!version) {
      throw new NotFoundException('Contract version not found');
    }
    return version;
  }

  async getVersionFileUrl(contractId: string, versionId: string, userId: string) {
    await this.loadContractWithAccess(contractId, userId);
    const version = await this.prisma.contractVersion.findFirst({
      where: { id: versionId, contractId },
      select: { id: true, fileType: true, fileStorageKey: true },
    });
    if (!version) {
      throw new NotFoundException('Contract version not found');
    }
    const url = await this.storageService.createPresignedDownload(version.fileStorageKey);
    return {
      url,
      fileType: version.fileType,
      expiresInSeconds: 900,
    };
  }

  async getVersionDiff(
    contractId: string,
    fromVersionNumber: number,
    toVersionNumber: number,
    userId: string,
  ) {
    await this.loadContractWithAccess(contractId, userId);
    if (fromVersionNumber === toVersionNumber) {
      throw new BadRequestException('Cannot compare a version with itself');
    }

    const versions = await this.prisma.contractVersion.findMany({
      where: {
        contractId,
        versionNumber: { in: [fromVersionNumber, toVersionNumber] },
      },
    });

    const fromVer = versions.find((v) => v.versionNumber === fromVersionNumber);
    const toVer = versions.find((v) => v.versionNumber === toVersionNumber);
    if (!fromVer || !toVer) {
      throw new NotFoundException('Requested contract versions not found');
    }
    if (!fromVer.extractedRawText || !toVer.extractedRawText) {
      throw new ConflictException('Both versions must finish text extraction before diffing');
    }

    return {
      contractId,
      fromVersion: fromVersionNumber,
      toVersion: toVersionNumber,
      diff: computeTextDiff(fromVer.extractedRawText, toVer.extractedRawText),
    };
  }

  async exportReport(
    contractId: string,
    versionId: string,
    format: 'pdf' | 'docx',
    userId: string,
  ): Promise<{ buffer: Buffer; contentType: string; filename: string }> {
    const contract = await this.loadContractWithAccess(contractId, userId);
    const version = await this.prisma.contractVersion.findFirst({
      where: { id: versionId, contractId },
      include: {
        report: {
          include: { findings: { orderBy: { pageNumber: 'asc' } } },
        },
      },
    });
    if (!version) {
      throw new NotFoundException('Contract version not found');
    }
    if (!version.report) {
      throw new ConflictException('Analysis report is not ready yet');
    }

    const safeSlug = contract.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'contract';

    if (format === 'pdf') {
      const buffer = await this.exportService.buildPdfSummary({
        contract,
        version,
        report: version.report,
      });
      return {
        buffer,
        contentType: 'application/pdf',
        filename: `${safeSlug}-v${version.versionNumber}-report.pdf`,
      };
    }

    const buffer = await this.exportService.buildDocxReport({
      contract,
      version,
      report: version.report,
    });
    return {
      buffer,
      contentType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      filename: `${safeSlug}-v${version.versionNumber}-report.docx`,
    };
  }

  async updateStatus(contractId: string, status: ContractStatus, userId: string) {
    await this.loadContractWithAccess(contractId, userId);
    return this.prisma.contract.update({
      where: { id: contractId },
      data: { status },
    });
  }

  private async loadContractWithAccess(contractId: string, userId: string) {
    const contract = await this.prisma.contract.findUnique({
      where: { id: contractId },
    });
    if (!contract) {
      throw new NotFoundException('Contract not found');
    }
    await this.workspacesService.assertMembership(contract.workspaceId, userId);
    return contract;
  }

  private assertStorageKeyScope(workspaceId: string, fileStorageKey: string): void {
    const expectedPrefix = `workspaces/${workspaceId}/`;
    if (!fileStorageKey.startsWith(expectedPrefix) || fileStorageKey.includes('..')) {
      throw new BadRequestException('Invalid fileStorageKey for workspace');
    }
  }

  private async assertAvailableCredit(
    tx: Prisma.TransactionClient,
    workspaceId: string,
  ): Promise<void> {
    const [workspace, inFlight] = await Promise.all([
      tx.workspace.findUnique({
        where: { id: workspaceId },
        select: { creditBalance: true },
      }),
      tx.contractVersion.count({
        where: {
          contract: { workspaceId },
          processingStatus: {
            in: [ProcessingStatus.PENDING, ProcessingStatus.PROCESSING],
          },
        },
      }),
    ]);

    if ((workspace?.creditBalance ?? 0) - inFlight < 1) {
      throw new HttpException(
        'Insufficient workspace credits',
        HttpStatus.PAYMENT_REQUIRED,
      );
    }
  }

  private async enqueueAnalysis(payload: AnalysisJobPayload): Promise<void> {
    try {
      await this.analysisQueue.add('analyze-contract', payload, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: 100,
        removeOnFail: 200,
      });
    } catch (err) {
      await this.prisma.contractVersion.update({
        where: { id: payload.contractVersionId },
        data: {
          processingStatus: ProcessingStatus.FAILED,
          errorMessage: 'Failed to enqueue analysis job',
        },
      });
      throw err;
    }
  }
}

