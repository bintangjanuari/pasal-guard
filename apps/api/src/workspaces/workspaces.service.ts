import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { WorkspaceRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WorkspacesService {
  constructor(private readonly prisma: PrismaService) {}

  async assertMembership(
    workspaceId: string,
    userId: string,
    allowedRoles?: WorkspaceRole[],
  ) {
    const member = await this.prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: { workspaceId, userId },
      },
      include: { workspace: true },
    });

    if (!member) {
      throw new ForbiddenException('You do not have access to this workspace');
    }
    if (allowedRoles && !allowedRoles.includes(member.role)) {
      throw new ForbiddenException('Insufficient workspace role');
    }
    return member;
  }

  async listForUser(userId: string) {
    const memberships = await this.prisma.workspaceMember.findMany({
      where: { userId },
      include: { workspace: true },
      orderBy: { joinedAt: 'asc' },
    });

    return memberships.map((m) => ({
      ...m.workspace,
      role: m.role,
    }));
  }

  async getCredits(workspaceId: string, userId: string) {
    const member = await this.assertMembership(workspaceId, userId);
    const transactions = await this.prisma.creditTransaction.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return {
      workspaceId,
      planTier: member.workspace.planTier,
      creditBalance: member.workspace.creditBalance,
      transactions,
    };
  }

  async addMember(
    workspaceId: string,
    actorUserId: string,
    email: string,
    role: WorkspaceRole,
  ) {
    await this.assertMembership(workspaceId, actorUserId, [
      WorkspaceRole.OWNER,
      WorkspaceRole.ADMIN,
    ]);

    const targetUser = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    if (!targetUser) {
      throw new NotFoundException('User with that email was not found');
    }

    const existing = await this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId: targetUser.id } },
    });
    if (existing) {
      throw new ConflictException('User is already a workspace member');
    }

    return this.prisma.workspaceMember.create({
      data: {
        workspaceId,
        userId: targetUser.id,
        role: role === WorkspaceRole.OWNER ? WorkspaceRole.ADMIN : role,
      },
      include: {
        user: { select: { id: true, email: true, fullName: true } },
      },
    });
  }
}

