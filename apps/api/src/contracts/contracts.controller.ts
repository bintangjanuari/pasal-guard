import {
  Body,
  Controller,
  Get,
  MessageEvent,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  Sse,
  UseGuards,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ContractStatus, FileType, UserRoleContext } from '@prisma/client';
import { Response } from 'express';
import { concat, filter, from, fromEvent, map, Observable } from 'rxjs';
import { z } from 'zod';
import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import {
  CONTRACT_VERSION_STATUS_EVENT,
  VersionStatusEvent,
} from './contracts.constants';
import { ContractsService } from './contracts.service';

const uploadUrlSchema = z.object({
  workspaceId: z.string().uuid(),
  fileType: z.enum(['PDF', 'DOCX']),
  fileSizeBytes: z.number().int().positive(),
});

const createContractSchema = z.object({
  workspaceId: z.string().uuid(),
  title: z.string().min(2).max(200),
  counterpartyName: z.string().max(200).optional(),
  userRoleContext: z.enum(['VENDOR', 'CLIENT', 'PARTNER']),
  fileStorageKey: z.string().min(5),
  fileType: z.enum(['PDF', 'DOCX']),
});

const addVersionSchema = z.object({
  fileStorageKey: z.string().min(5),
  fileType: z.enum(['PDF', 'DOCX']),
});

const updateStatusSchema = z.object({
  status: z.enum(['DRAFT', 'IN_REVIEW', 'COMPLETED']),
});

@UseGuards(JwtAuthGuard)
@Controller('contracts')
export class ContractsController {
  constructor(
    private readonly contractsService: ContractsService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @Post('upload-url')
  uploadUrl(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(uploadUrlSchema))
    body: z.infer<typeof uploadUrlSchema>,
  ) {
    return this.contractsService.createUploadUrl(user.id, {
      workspaceId: body.workspaceId,
      fileType: body.fileType as FileType,
      fileSizeBytes: body.fileSizeBytes,
    });
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createContractSchema))
    body: z.infer<typeof createContractSchema>,
  ) {
    return this.contractsService.createContract(user.id, {
      workspaceId: body.workspaceId,
      title: body.title,
      counterpartyName: body.counterpartyName,
      userRoleContext: body.userRoleContext as UserRoleContext,
      fileStorageKey: body.fileStorageKey,
      fileType: body.fileType as FileType,
    });
  }

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query('workspaceId', ParseUUIDPipe) workspaceId: string,
  ) {
    return this.contractsService.listContracts(workspaceId, user.id);
  }

  @Get(':id')
  detail(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.contractsService.getContract(id, user.id);
  }

  @Patch(':id/status')
  updateStatus(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateStatusSchema))
    body: z.infer<typeof updateStatusSchema>,
  ) {
    return this.contractsService.updateStatus(
      id,
      body.status as ContractStatus,
      user.id,
    );
  }

  @Post(':id/versions')
  addVersion(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(addVersionSchema))
    body: z.infer<typeof addVersionSchema>,
  ) {
    return this.contractsService.addVersion(id, user.id, {
      fileStorageKey: body.fileStorageKey,
      fileType: body.fileType as FileType,
    });
  }

  @Get(':id/versions/:versionId/status')
  versionStatus(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('versionId', ParseUUIDPipe) versionId: string,
  ) {
    return this.contractsService.getVersionStatus(id, versionId, user.id);
  }

  @Get(':id/versions/:versionId/file-url')
  versionFileUrl(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('versionId', ParseUUIDPipe) versionId: string,
  ) {
    return this.contractsService.getVersionFileUrl(id, versionId, user.id);
  }

  @Sse(':id/versions/:versionId/events')
  versionEvents(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('versionId', ParseUUIDPipe) versionId: string,
  ): Observable<MessageEvent> {
    const initial$ = from(
      this.contractsService.getVersionStatus(id, versionId, user.id),
    ).pipe(
      map((status) => ({
        data: {
          contractVersionId: status.id,
          status: status.processingStatus,
          errorMessage: status.errorMessage,
        },
      })),
    );

    const live$ = fromEvent<VersionStatusEvent>(
      this.eventEmitter,
      CONTRACT_VERSION_STATUS_EVENT,
    ).pipe(
      filter((event) => event.contractVersionId === versionId),
      map((event) => ({ data: event })),
    );

    return concat(initial$, live$);
  }

  @Get(':id/diff')
  diff(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query('from', ParseIntPipe) fromVersion: number,
    @Query('to', ParseIntPipe) toVersion: number,
  ) {
    return this.contractsService.getVersionDiff(id, fromVersion, toVersion, user.id);
  }

  @Get(':id/versions/:versionId/export')
  async exportReport(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('versionId', ParseUUIDPipe) versionId: string,
    @Query('format') format: string = 'pdf',
    @Res() res: Response,
  ) {
    const normalized = format === 'docx' ? 'docx' : 'pdf';
    const result = await this.contractsService.exportReport(
      id,
      versionId,
      normalized,
      user.id,
    );

    res.setHeader('Content-Type', result.contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    res.send(result.buffer);
  }
}

