import { BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import { FileType, UserRoleContext } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { ContractsService } from '../src/contracts/contracts.service';

describe('ContractsService', () => {
  const wsService = { assertMembership: vi.fn().mockResolvedValue({}) };
  const storageService = { createPresignedUpload: vi.fn() };
  const exportService = {};

  it('rejects storage keys outside workspace prefix', async () => {
    const service = new ContractsService(
      {} as never,
      wsService as never,
      storageService as never,
      exportService as never,
      { add: vi.fn() } as never,
    );

    await expect(
      service.createContract('user-1', {
        workspaceId: 'ws-1',
        title: 'SPK Dev',
        userRoleContext: UserRoleContext.VENDOR,
        fileStorageKey: 'workspaces/other-ws/file.pdf',
        fileType: FileType.PDF,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws 402 PaymentRequiredException when available credits are exhausted by balance or in-flight jobs', async () => {
    const tx = {
      workspace: { findUnique: vi.fn().mockResolvedValue({ creditBalance: 1 }) },
      contractVersion: { count: vi.fn().mockResolvedValue(1) },
    };
    const prisma = {
      $transaction: vi.fn((fn: (t: typeof tx) => Promise<unknown>) => fn(tx)),
    };

    const service = new ContractsService(
      prisma as never,
      wsService as never,
      storageService as never,
      exportService as never,
      { add: vi.fn() } as never,
    );

    await expect(
      service.createContract('user-1', {
        workspaceId: 'ws-1',
        title: 'SPK Dev',
        userRoleContext: UserRoleContext.VENDOR,
        fileStorageKey: 'workspaces/ws-1/abc.pdf',
        fileType: FileType.PDF,
      }),
    ).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof HttpException && err.getStatus() === HttpStatus.PAYMENT_REQUIRED,
    );
  });

  it('marks version FAILED without deducting credits if Redis queue enqueue fails', async () => {
    const tx = {
      workspace: { findUnique: vi.fn().mockResolvedValue({ creditBalance: 2 }) },
      contract: { create: vi.fn().mockResolvedValue({ id: 'c-1', workspaceId: 'ws-1', userRoleContext: UserRoleContext.VENDOR }) },
      contractVersion: {
        count: vi.fn().mockResolvedValue(0),
        create: vi.fn().mockResolvedValue({
          id: 'v-1',
          fileStorageKey: 'workspaces/ws-1/abc.pdf',
          fileType: FileType.PDF,
        }),
      },
    };
    const prisma = {
      $transaction: vi.fn((fn: (t: typeof tx) => Promise<unknown>) => fn(tx)),
      contractVersion: { update: vi.fn() },
    };
    const queue = { add: vi.fn().mockRejectedValue(new Error('Redis down')) };

    const service = new ContractsService(
      prisma as never,
      wsService as never,
      storageService as never,
      exportService as never,
      queue as never,
    );

    await expect(
      service.createContract('user-1', {
        workspaceId: 'ws-1',
        title: 'SPK Dev',
        userRoleContext: UserRoleContext.VENDOR,
        fileStorageKey: 'workspaces/ws-1/abc.pdf',
        fileType: FileType.PDF,
      }),
    ).rejects.toThrow('Redis down');

    expect(prisma.contractVersion.update).toHaveBeenCalledWith({
      where: { id: 'v-1' },
      data: {
        processingStatus: 'FAILED',
        errorMessage: 'Failed to enqueue analysis job',
      },
    });
  });

  it('returns presigned download URL for a contract version', async () => {
    const prisma = {
      contract: { findUnique: vi.fn().mockResolvedValue({ id: 'c-1', workspaceId: 'ws-1' }) },
      contractVersion: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'v-1',
          fileType: FileType.PDF,
          fileStorageKey: 'workspaces/ws-1/abc.pdf',
        }),
      },
    };
    const storage = {
      createPresignedDownload: vi.fn().mockResolvedValue('https://signed.example/abc.pdf'),
    };

    const service = new ContractsService(
      prisma as never,
      wsService as never,
      storage as never,
      exportService as never,
      { add: vi.fn() } as never,
    );

    const res = await service.getVersionFileUrl('c-1', 'v-1', 'user-1');
    expect(res).toEqual({
      url: 'https://signed.example/abc.pdf',
      fileType: FileType.PDF,
      expiresInSeconds: 900,
    });
  });
});

