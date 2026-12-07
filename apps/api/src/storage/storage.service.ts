import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { FileType } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { getEnv } from '../common/env';

export const MAX_CONTRACT_FILE_BYTES = 15 * 1024 * 1024; // 15 MB per PRD

const CONTENT_TYPES: Record<FileType, string> = {
  PDF: 'application/pdf',
  DOCX: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

@Injectable()
export class StorageService {
  private client: S3Client | null = null;

  private getClient(): { client: S3Client; bucket: string } {
    const env = getEnv();
    if (!env.S3_ACCESS_KEY_ID || !env.S3_SECRET_ACCESS_KEY) {
      throw new ServiceUnavailableException('Object storage credentials are not configured');
    }
    if (!this.client) {
      this.client = new S3Client({
        region: env.S3_REGION,
        endpoint: env.S3_ENDPOINT || undefined,
        forcePathStyle: Boolean(env.S3_ENDPOINT),
        credentials: {
          accessKeyId: env.S3_ACCESS_KEY_ID,
          secretAccessKey: env.S3_SECRET_ACCESS_KEY,
        },
      });
    }
    return { client: this.client, bucket: env.S3_BUCKET };
  }

  async createPresignedUpload(input: {
    workspaceId: string;
    fileType: FileType;
    fileSizeBytes: number;
  }) {
    if (input.fileSizeBytes <= 0 || input.fileSizeBytes > MAX_CONTRACT_FILE_BYTES) {
      throw new BadRequestException('File size must be between 1 byte and 15 MB');
    }

    const { client, bucket } = this.getClient();
    const ext = input.fileType.toLowerCase();
    const fileStorageKey = `workspaces/${input.workspaceId}/${randomUUID()}.${ext}`;
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: fileStorageKey,
      ContentType: CONTENT_TYPES[input.fileType],
      ContentLength: input.fileSizeBytes,
    });

    const uploadUrl = await getSignedUrl(client, command, { expiresIn: 300 });
    return {
      uploadUrl,
      fileStorageKey,
      contentType: CONTENT_TYPES[input.fileType],
      expiresInSeconds: 300,
    };
  }

  async createPresignedDownload(fileStorageKey: string): Promise<string> {
    const { client, bucket } = this.getClient();
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: fileStorageKey,
    });
    return getSignedUrl(client, command, { expiresIn: 900 });
  }
}

