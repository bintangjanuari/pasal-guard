import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CreditTxType, PlanTier, WorkspaceRole } from '@prisma/client';
import { getEnv } from '../common/env';
import { PrismaService } from '../prisma/prisma.service';
import { JwtPayload } from './auth.types';
import { hashPassword, verifyPassword } from './password';

const STARTER_FREE_CREDITS = 3;

interface GoogleTokenInfo {
  aud?: string;
  email?: string;
  email_verified?: string;
  name?: string;
  picture?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(input: { email: string; password: string; fullName: string }) {
    const email = input.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = hashPassword(input.password);
    const created = await this.createUserWithWorkspace({
      email,
      passwordHash,
      fullName: input.fullName.trim(),
    });

    return {
      accessToken: await this.signToken(created.user),
      user: this.sanitizeUser(created.user),
      workspace: created.workspace,
    };
  }

  async login(input: { email: string; password: string }) {
    const email = input.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user?.passwordHash || !verifyPassword(input.password, user.passwordHash)) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return {
      accessToken: await this.signToken(user),
      user: this.sanitizeUser(user),
    };
  }

  async loginWithGoogle(idToken: string) {
    const info = await this.verifyGoogleIdToken(idToken);
    const email = info.email!.trim().toLowerCase();

    let user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      const created = await this.createUserWithWorkspace({
        email,
        fullName: info.name?.trim() || email.split('@')[0],
        avatarUrl: info.picture ?? null,
      });
      user = created.user;
    }

    return {
      accessToken: await this.signToken(user),
      user: this.sanitizeUser(user),
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        createdAt: true,
        memberships: {
          include: {
            workspace: {
              select: {
                id: true,
                name: true,
                planTier: true,
                creditBalance: true,
              },
            },
          },
        },
      },
    });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    return user;
  }

  private async createUserWithWorkspace(data: {
    email: string;
    passwordHash?: string;
    fullName: string;
    avatarUrl?: string | null;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: data.email,
          passwordHash: data.passwordHash ?? null,
          fullName: data.fullName,
          avatarUrl: data.avatarUrl ?? null,
        },
      });

      const workspace = await tx.workspace.create({
        data: {
          name: `${data.fullName}'s Workspace`,
          planTier: PlanTier.FREE,
          creditBalance: STARTER_FREE_CREDITS,
        },
      });

      await tx.workspaceMember.create({
        data: {
          workspaceId: workspace.id,
          userId: user.id,
          role: WorkspaceRole.OWNER,
        },
      });

      await tx.creditTransaction.create({
        data: {
          workspaceId: workspace.id,
          amount: STARTER_FREE_CREDITS,
          type: CreditTxType.MONTHLY_GRANT,
          referenceId: 'starter_grant',
        },
      });

      return { user, workspace };
    });
  }

  private async verifyGoogleIdToken(idToken: string): Promise<GoogleTokenInfo> {
    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
    );
    if (!res.ok) {
      throw new UnauthorizedException('Invalid Google ID token');
    }
    const info = (await res.json()) as GoogleTokenInfo;
    const expectedClientId = getEnv().GOOGLE_CLIENT_ID;
    if (expectedClientId && info.aud !== expectedClientId) {
      throw new UnauthorizedException('Google token audience mismatch');
    }
    if (!info.email || info.email_verified !== 'true') {
      throw new UnauthorizedException('Google email is not verified');
    }
    return info;
  }

  private signToken(user: { id: string; email: string; fullName: string }): Promise<string> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
    };
    return this.jwtService.signAsync(payload);
  }

  private sanitizeUser(user: {
    id: string;
    email: string;
    fullName: string;
    avatarUrl: string | null;
  }) {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
    };
  }
}

