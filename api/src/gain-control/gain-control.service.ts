import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ModuleKey, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../auth/auth.types';
import { requireTenantId } from '../auth/tenant.util';
import { CreateMeasurementDto } from './dto/create-measurement.dto';

type MetricMap = Record<string, number>;

@Injectable()
export class GainControlService {
  constructor(private readonly prisma: PrismaService) {}

  async assertGainControl(tenantId: string) {
    const row = await this.prisma.entitlement.findUnique({
      where: {
        tenantId_module: { tenantId, module: ModuleKey.gain_control },
      },
    });
    if (!row?.active) {
      throw new ForbiddenException({
        code: 'MODULE_INACTIVE',
        module: 'gain_control',
        message: 'Gain Control module is not active for this tenant',
      });
    }
  }

  async status(user: AuthUser, tenantIdQuery?: string) {
    const tenantId = await this.resolveTenantId(user, tenantIdQuery);
    const row = await this.prisma.entitlement.findUnique({
      where: {
        tenantId_module: { tenantId, module: ModuleKey.gain_control },
      },
    });
    return {
      tenantId,
      entitled: !!row?.active,
      module: 'gain_control' as const,
    };
  }

  async list(
    user: AuthUser,
    opts: { studentId?: string; tenantId?: string },
  ) {
    const tenantId = await this.resolveTenantId(user, opts.tenantId);
    const entitled = await this.isEntitled(tenantId);
    if (!entitled) {
      return { entitled: false, measurements: [] as unknown[] };
    }

    let studentId = opts.studentId;
    if (user.role === Role.student) {
      const mine = await this.prisma.student.findUnique({
        where: { userId: user.id },
      });
      if (!mine) throw new NotFoundException('Student profile not found');
      studentId = mine.id;
    } else if (studentId) {
      await this.assertStudent(tenantId, studentId, user);
    }

    const measurements = await this.prisma.bodyMeasurement.findMany({
      where: {
        tenantId,
        ...(studentId ? { studentId } : {}),
      },
      include: {
        student: { select: { id: true, name: true } },
      },
      orderBy: { recordedAt: 'desc' },
    });
    return { entitled: true, measurements };
  }

  async create(user: AuthUser, dto: CreateMeasurementDto) {
    if (user.role === Role.student) {
      throw new ForbiddenException();
    }
    const tenantId = requireTenantId(user, dto.tenantId);
    await this.assertGainControl(tenantId);
    await this.assertStudent(tenantId, dto.studentId, user);

    return this.prisma.bodyMeasurement.create({
      data: {
        tenantId,
        studentId: dto.studentId,
        recordedAt: dto.recordedAt ? new Date(dto.recordedAt) : new Date(),
        metricsJson: dto.metrics as unknown as Prisma.InputJsonValue,
      },
      include: {
        student: { select: { id: true, name: true } },
      },
    });
  }

  /**
   * Compare two measurement snapshots (by id or nearest to dates).
   * Returns metric keys with a/b values and delta (b - a).
   */
  async compare(
    user: AuthUser,
    opts: {
      studentId: string;
      fromId?: string;
      toId?: string;
      fromDate?: string;
      toDate?: string;
      tenantId?: string;
    },
  ) {
    const tenantId = await this.resolveTenantId(user, opts.tenantId);
    const entitled = await this.isEntitled(tenantId);
    if (!entitled) {
      return { entitled: false, comparison: null };
    }

    let studentId = opts.studentId;
    if (user.role === Role.student) {
      const mine = await this.prisma.student.findUnique({
        where: { userId: user.id },
      });
      if (!mine) throw new NotFoundException('Student profile not found');
      studentId = mine.id;
    } else {
      await this.assertStudent(tenantId, studentId, user);
    }

    const all = await this.prisma.bodyMeasurement.findMany({
      where: { tenantId, studentId },
      orderBy: { recordedAt: 'asc' },
    });
    if (all.length < 2 && !opts.fromId && !opts.toId) {
      return {
        entitled: true,
        comparison: null,
        message: 'Need at least two measurements to compare',
      };
    }

    const from =
      (opts.fromId && all.find((m) => m.id === opts.fromId)) ||
      (opts.fromDate &&
        this.nearest(all, new Date(opts.fromDate))) ||
      all[0];
    const to =
      (opts.toId && all.find((m) => m.id === opts.toId)) ||
      (opts.toDate && this.nearest(all, new Date(opts.toDate))) ||
      all[all.length - 1];

    if (!from || !to) {
      throw new NotFoundException('Measurement(s) not found for comparison');
    }

    const a = this.asMetrics(from.metricsJson);
    const b = this.asMetrics(to.metricsJson);
    const keys = Array.from(new Set([...Object.keys(a), ...Object.keys(b)])).sort();
    const rows = keys.map((key) => {
      const fromVal = a[key] ?? null;
      const toVal = b[key] ?? null;
      const delta =
        fromVal != null && toVal != null
          ? Math.round((Number(toVal) - Number(fromVal)) * 100) / 100
          : null;
      return { metric: key, from: fromVal, to: toVal, delta };
    });

    return {
      entitled: true,
      comparison: {
        from: {
          id: from.id,
          recordedAt: from.recordedAt,
          metrics: a,
        },
        to: {
          id: to.id,
          recordedAt: to.recordedAt,
          metrics: b,
        },
        rows,
      },
    };
  }

  private nearest(
    list: { id: string; recordedAt: Date; metricsJson: Prisma.JsonValue }[],
    target: Date,
  ) {
    if (!list.length) return undefined;
    return list.reduce((best, cur) => {
      const bestDiff = Math.abs(best.recordedAt.getTime() - target.getTime());
      const curDiff = Math.abs(cur.recordedAt.getTime() - target.getTime());
      return curDiff < bestDiff ? cur : best;
    });
  }

  private asMetrics(json: Prisma.JsonValue): MetricMap {
    if (!json || typeof json !== 'object' || Array.isArray(json)) return {};
    const out: MetricMap = {};
    for (const [k, v] of Object.entries(json as Record<string, unknown>)) {
      if (typeof v === 'number' && !Number.isNaN(v)) out[k] = v;
    }
    return out;
  }

  private async isEntitled(tenantId: string) {
    const row = await this.prisma.entitlement.findUnique({
      where: {
        tenantId_module: { tenantId, module: ModuleKey.gain_control },
      },
    });
    return !!row?.active;
  }

  private async resolveTenantId(user: AuthUser, tenantIdQuery?: string) {
    if (user.role === Role.student) {
      const mine = await this.prisma.student.findUnique({
        where: { userId: user.id },
      });
      if (!mine) throw new NotFoundException('Student profile not found');
      return mine.tenantId;
    }
    return requireTenantId(user, tenantIdQuery);
  }

  private async assertStudent(
    tenantId: string,
    studentId: string,
    user: AuthUser,
  ) {
    const student = await this.prisma.student.findUnique({
      where: { id: studentId },
    });
    if (!student) throw new NotFoundException('Student not found');
    if (user.role !== Role.root && student.tenantId !== tenantId) {
      throw new NotFoundException('Student not found');
    }
    return student;
  }
}
