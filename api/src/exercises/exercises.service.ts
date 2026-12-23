import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../auth/auth.types';
import { requireTenantId } from '../auth/tenant.util';
import { CreateExerciseDto } from './dto/create-exercise.dto';
import { UpdateExerciseDto } from './dto/update-exercise.dto';
import {
  assertAllowedMedia,
  deleteLocalMedia,
  saveExerciseMedia,
} from './exercise-media';

@Injectable()
export class ExercisesService {
  constructor(private readonly prisma: PrismaService) {}

  listMuscleGroups() {
    return this.prisma.muscleGroup.findMany({
      orderBy: [{ level: 'asc' }, { name: 'asc' }],
      include: { children: true },
      where: { level: 1 },
    });
  }

  async list(
    user: AuthUser,
    opts: {
      scope?: 'global' | 'custom' | 'all';
      muscleGroupL1?: string;
      muscleGroupL2?: string;
      tenantId?: string;
    },
  ) {
    const scope = opts.scope ?? 'all';
    let tenantFilter: string | null | undefined;

    if (scope === 'global') {
      tenantFilter = null;
    } else if (scope === 'custom') {
      tenantFilter = requireTenantId(user, opts.tenantId);
    }

    const muscleIds: string[] = [];
    if (opts.muscleGroupL2) {
      muscleIds.push(opts.muscleGroupL2);
    } else if (opts.muscleGroupL1) {
      const children = await this.prisma.muscleGroup.findMany({
        where: { parentId: opts.muscleGroupL1 },
        select: { id: true },
      });
      muscleIds.push(opts.muscleGroupL1, ...children.map((c) => c.id));
    }

    const where =
      scope === 'all'
        ? {
            OR: [
              { tenantId: null },
              ...(user.role === Role.root && opts.tenantId
                ? [{ tenantId: opts.tenantId }]
                : user.tenantId
                  ? [{ tenantId: user.tenantId }]
                  : []),
            ],
            ...(muscleIds.length
              ? { muscleGroupId: { in: muscleIds } }
              : {}),
          }
        : {
            tenantId: tenantFilter,
            ...(muscleIds.length
              ? { muscleGroupId: { in: muscleIds } }
              : {}),
          };

    return this.prisma.exercise.findMany({
      where,
      include: {
        muscleGroup: { include: { parent: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(user: AuthUser, id: string) {
    const exercise = await this.prisma.exercise.findUnique({
      where: { id },
      include: {
        muscleGroup: { include: { parent: true } },
      },
    });
    if (!exercise) {
      throw new NotFoundException('Exercise not found');
    }
    this.assertCanView(user, exercise.tenantId);
    return exercise;
  }

  async createCustom(user: AuthUser, dto: CreateExerciseDto) {
    if (user.role === Role.student) {
      throw new ForbiddenException();
    }
    const tenantId = requireTenantId(user, dto.tenantId);
    await this.assertMuscleGroup(dto.muscleGroupId);
    return this.prisma.exercise.create({
      data: {
        name: dto.name,
        description: dto.description,
        gifUrl: dto.gifUrl,
        muscleGroupId: dto.muscleGroupId,
        tenantId,
      },
      include: {
        muscleGroup: { include: { parent: true } },
      },
    });
  }

  async update(user: AuthUser, id: string, dto: UpdateExerciseDto) {
    const exercise = await this.requireEditable(user, id, dto.tenantId);
    if (dto.muscleGroupId) {
      await this.assertMuscleGroup(dto.muscleGroupId);
    }
    if (dto.gifUrl !== undefined && dto.gifUrl !== exercise.gifUrl) {
      deleteLocalMedia(exercise.gifUrl);
    }
    return this.prisma.exercise.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        gifUrl: dto.gifUrl,
        muscleGroupId: dto.muscleGroupId,
      },
      include: {
        muscleGroup: { include: { parent: true } },
      },
    });
  }

  async uploadMedia(
    user: AuthUser,
    id: string,
    file: { buffer: Buffer; mimetype?: string } | undefined,
    tenantIdQuery?: string,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Media file is required');
    }
    const exercise = await this.requireEditable(user, id, tenantIdQuery);
    const detected = assertAllowedMedia(file.buffer, file.mimetype);
    const gifUrl = saveExerciseMedia(file.buffer, detected.ext);
    deleteLocalMedia(exercise.gifUrl);
    return this.prisma.exercise.update({
      where: { id },
      data: { gifUrl },
      include: {
        muscleGroup: { include: { parent: true } },
      },
    });
  }

  async clearMedia(user: AuthUser, id: string, tenantIdQuery?: string) {
    const exercise = await this.requireEditable(user, id, tenantIdQuery);
    deleteLocalMedia(exercise.gifUrl);
    return this.prisma.exercise.update({
      where: { id },
      data: { gifUrl: null },
      include: {
        muscleGroup: { include: { parent: true } },
      },
    });
  }

  async remove(user: AuthUser, id: string, tenantIdQuery?: string) {
    const exercise = await this.requireEditable(user, id, tenantIdQuery);
    deleteLocalMedia(exercise.gifUrl);
    await this.prisma.exercise.delete({ where: { id } });
    return { ok: true };
  }

  private async requireEditable(
    user: AuthUser,
    id: string,
    tenantIdQuery?: string,
  ) {
    const exercise = await this.prisma.exercise.findUnique({ where: { id } });
    if (!exercise) {
      throw new NotFoundException('Exercise not found');
    }
    if (exercise.tenantId === null && user.role !== Role.root) {
      throw new ForbiddenException('Only root can edit global exercises');
    }
    if (exercise.tenantId) {
      const tenantId = requireTenantId(user, tenantIdQuery);
      if (exercise.tenantId !== tenantId && user.role !== Role.root) {
        throw new ForbiddenException();
      }
    }
    return exercise;
  }

  private assertCanView(user: AuthUser, tenantId: string | null) {
    if (user.role === Role.root) return;
    if (tenantId === null) return;
    if (user.tenantId && user.tenantId === tenantId) return;
    throw new ForbiddenException();
  }

  private async assertMuscleGroup(id: string) {
    const mg = await this.prisma.muscleGroup.findUnique({ where: { id } });
    if (!mg) {
      throw new NotFoundException('Muscle group not found');
    }
  }
}
