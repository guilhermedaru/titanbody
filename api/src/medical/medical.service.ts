import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../auth/auth.types';
import { requireTenantId } from '../auth/tenant.util';
import { CreateTemplateDto } from './dto/create-template.dto';
import { UpdateTemplateDto } from './dto/update-template.dto';
import { CreateRecordDto } from './dto/create-record.dto';

@Injectable()
export class MedicalService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * System default + tenant custom templates.
   * Instructors see both; students see templates used for their records only via records.
   */
  async listTemplates(user: AuthUser, tenantIdQuery?: string) {
    if (user.role === Role.student) {
      const mine = await this.prisma.student.findUnique({
        where: { userId: user.id },
      });
      if (!mine) return [];
      return this.prisma.medicalTemplate.findMany({
        where: {
          OR: [{ tenantId: null }, { tenantId: mine.tenantId }],
        },
        orderBy: [{ tenantId: 'asc' }, { name: 'asc' }],
      });
    }
    const tenantId = requireTenantId(user, tenantIdQuery);
    return this.prisma.medicalTemplate.findMany({
      where: {
        OR: [{ tenantId: null }, { tenantId }],
      },
      orderBy: [{ tenantId: 'asc' }, { name: 'asc' }],
    });
  }

  async createTemplate(user: AuthUser, dto: CreateTemplateDto) {
    if (user.role === Role.student) {
      throw new ForbiddenException();
    }
    const tenantId = requireTenantId(user, dto.tenantId);
    return this.prisma.medicalTemplate.create({
      data: {
        tenantId,
        name: dto.name,
        schemaJson: dto.schemaJson as Prisma.InputJsonValue,
      },
    });
  }

  async updateTemplate(user: AuthUser, id: string, dto: UpdateTemplateDto) {
    if (user.role === Role.student) {
      throw new ForbiddenException();
    }
    const template = await this.prisma.medicalTemplate.findUnique({
      where: { id },
    });
    if (!template) {
      throw new NotFoundException('Template not found');
    }
    if (template.tenantId === null) {
      if (user.role !== Role.root) {
        throw new ForbiddenException('Only root can edit the default template');
      }
    } else {
      const tenantId = requireTenantId(user, dto.tenantId);
      if (template.tenantId !== tenantId && user.role !== Role.root) {
        throw new ForbiddenException();
      }
    }
    return this.prisma.medicalTemplate.update({
      where: { id },
      data: {
        name: dto.name,
        schemaJson:
          dto.schemaJson !== undefined
            ? (dto.schemaJson as Prisma.InputJsonValue)
            : undefined,
      },
    });
  }

  async deleteTemplate(user: AuthUser, id: string, tenantIdQuery?: string) {
    if (user.role === Role.student) {
      throw new ForbiddenException();
    }
    const template = await this.prisma.medicalTemplate.findUnique({
      where: { id },
    });
    if (!template) {
      throw new NotFoundException('Template not found');
    }
    if (template.tenantId === null) {
      throw new ForbiddenException('Cannot delete the system default template');
    }
    const tenantId = requireTenantId(user, tenantIdQuery);
    if (template.tenantId !== tenantId && user.role !== Role.root) {
      throw new ForbiddenException();
    }
    await this.prisma.medicalTemplate.delete({ where: { id } });
    return { ok: true };
  }

  async listRecords(
    user: AuthUser,
    opts: { studentId?: string; tenantId?: string },
  ) {
    if (user.role === Role.student) {
      const mine = await this.prisma.student.findUnique({
        where: { userId: user.id },
      });
      if (!mine) return [];
      return this.prisma.medicalRecord.findMany({
        where: { studentId: mine.id },
        include: { template: true },
        orderBy: { recordedAt: 'desc' },
      });
    }
    const tenantId = requireTenantId(user, opts.tenantId);
    if (!opts.studentId) {
      return this.prisma.medicalRecord.findMany({
        where: { tenantId },
        include: {
          template: true,
          student: { select: { id: true, name: true } },
        },
        orderBy: { recordedAt: 'desc' },
      });
    }
    await this.assertStudentInTenant(user, opts.studentId, tenantId);
    return this.prisma.medicalRecord.findMany({
      where: { tenantId, studentId: opts.studentId },
      include: { template: true },
      orderBy: { recordedAt: 'desc' },
    });
  }

  async createRecord(user: AuthUser, dto: CreateRecordDto) {
    if (user.role === Role.student) {
      throw new ForbiddenException();
    }
    const tenantId = requireTenantId(user, dto.tenantId);
    const student = await this.assertStudentInTenant(
      user,
      dto.studentId,
      tenantId,
    );
    const template = await this.prisma.medicalTemplate.findUnique({
      where: { id: dto.templateId },
    });
    if (!template) {
      throw new NotFoundException('Template not found');
    }
    if (
      template.tenantId !== null &&
      template.tenantId !== student.tenantId &&
      user.role !== Role.root
    ) {
      throw new ForbiddenException('Template not available for this tenant');
    }

    return this.prisma.medicalRecord.create({
      data: {
        tenantId: student.tenantId,
        studentId: student.id,
        templateId: template.id,
        answersJson: dto.answersJson as Prisma.InputJsonValue,
      },
      include: { template: true },
    });
  }

  async getRecord(user: AuthUser, id: string, tenantIdQuery?: string) {
    const record = await this.prisma.medicalRecord.findUnique({
      where: { id },
      include: {
        template: true,
        student: { select: { id: true, name: true, userId: true } },
      },
    });
    if (!record) {
      throw new NotFoundException('Record not found');
    }
    if (user.role === Role.student) {
      if (record.student.userId !== user.id) {
        throw new NotFoundException('Record not found');
      }
      return record;
    }
    if (user.role !== Role.root) {
      const tenantId = requireTenantId(user, tenantIdQuery);
      if (record.tenantId !== tenantId) {
        throw new NotFoundException('Record not found');
      }
    }
    return record;
  }

  private async assertStudentInTenant(
    user: AuthUser,
    studentId: string,
    tenantId: string,
  ) {
    const student = await this.prisma.student.findUnique({
      where: { id: studentId },
    });
    if (!student) {
      throw new NotFoundException('Student not found');
    }
    if (user.role !== Role.root && student.tenantId !== tenantId) {
      throw new NotFoundException('Student not found');
    }
    return student;
  }
}
