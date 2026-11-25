import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../auth/auth.types';
import { requireTenantId } from '../auth/tenant.util';
import { WhatsAppStubService } from '../notifications/whatsapp-stub.service';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import { UpdatePricingDto } from './dto/update-pricing.dto';

function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '')
    .slice(0, 24);
}

@Injectable()
export class StudentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsapp: WhatsAppStubService,
  ) {}

  async create(user: AuthUser, dto: CreateStudentDto) {
    const tenantId = requireTenantId(user, dto.tenantId);
    const temporaryPassword = randomBytes(4).toString('hex') + 'Aa1!';
    const email =
      dto.email?.toLowerCase() ??
      `${slugify(dto.name)}.${dto.cpf.slice(-4)}@students.titanbody.local`;

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Generated email already exists');
    }

    const passwordHash = await bcrypt.hash(temporaryPassword, 10);

    const student = await this.prisma.$transaction(async (tx) => {
      const account = await tx.user.create({
        data: {
          email,
          passwordHash,
          role: Role.student,
          name: dto.name,
          tenantId,
        },
      });

      const created = await tx.student.create({
        data: {
          tenantId,
          userId: account.id,
          name: dto.name,
          birthday: new Date(dto.birthday),
          cpf: dto.cpf,
          phone: dto.phone,
          whatsapp: dto.whatsapp,
          address: dto.address,
          trainingLocation: dto.trainingLocation,
          pricingType: dto.pricingType,
          pricingValue: dto.pricingValue,
        },
      });

      await tx.pricingHistory.create({
        data: {
          tenantId,
          studentId: created.id,
          pricingType: dto.pricingType,
          value: dto.pricingValue,
          note: 'Initial pricing at student creation',
        },
      });

      return { ...created, user: account };
    });

    await this.whatsapp.send(dto.whatsapp, {
      type: 'student_credentials',
      email,
      temporaryPassword,
      studentName: dto.name,
    });

    return {
      student,
      credentials: {
        email,
        temporaryPassword,
      },
    };
  }

  async findAll(user: AuthUser, tenantIdQuery?: string) {
    if (user.role === Role.student) {
      const mine = await this.prisma.student.findUnique({
        where: { userId: user.id },
      });
      return mine ? [mine] : [];
    }
    const tenantId = requireTenantId(user, tenantIdQuery);
    return this.prisma.student.findMany({
      where: { tenantId },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(user: AuthUser, id: string, tenantIdQuery?: string) {
    const student = await this.prisma.student.findUnique({ where: { id } });
    if (!student) {
      throw new NotFoundException('Student not found');
    }
    this.assertAccess(user, student.tenantId, student.userId, tenantIdQuery);
    return student;
  }

  async update(
    user: AuthUser,
    id: string,
    dto: UpdateStudentDto,
  ) {
    const existing = await this.findOne(user, id, dto.tenantId);
    const data: Record<string, unknown> = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.birthday !== undefined) data.birthday = new Date(dto.birthday);
    if (dto.cpf !== undefined) data.cpf = dto.cpf;
    if (dto.phone !== undefined) data.phone = dto.phone;
    if (dto.whatsapp !== undefined) data.whatsapp = dto.whatsapp;
    if (dto.address !== undefined) data.address = dto.address;
    if (dto.trainingLocation !== undefined)
      data.trainingLocation = dto.trainingLocation;

    const pricingChanged =
      (dto.pricingType !== undefined &&
        dto.pricingType !== existing.pricingType) ||
      (dto.pricingValue !== undefined &&
        Number(dto.pricingValue) !== Number(existing.pricingValue));

    if (dto.pricingType !== undefined) data.pricingType = dto.pricingType;
    if (dto.pricingValue !== undefined) data.pricingValue = dto.pricingValue;

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.student.update({
        where: { id },
        data,
      });
      if (pricingChanged) {
        await tx.pricingHistory.create({
          data: {
            tenantId: existing.tenantId,
            studentId: id,
            pricingType: updated.pricingType,
            value: updated.pricingValue,
            note: 'Pricing updated',
          },
        });
      }
      if (dto.name) {
        await tx.user.update({
          where: { id: existing.userId },
          data: { name: dto.name },
        });
      }
      return updated;
    });
  }

  async pricingHistory(user: AuthUser, id: string, tenantIdQuery?: string) {
    await this.findOne(user, id, tenantIdQuery);
    return this.prisma.pricingHistory.findMany({
      where: { studentId: id },
      orderBy: { effectiveAt: 'desc' },
    });
  }

  async updatePricing(user: AuthUser, id: string, dto: UpdatePricingDto) {
    const existing = await this.findOne(user, id, dto.tenantId);
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.student.update({
        where: { id },
        data: {
          pricingType: dto.pricingType,
          pricingValue: dto.pricingValue,
        },
      });
      const history = await tx.pricingHistory.create({
        data: {
          tenantId: existing.tenantId,
          studentId: id,
          pricingType: dto.pricingType,
          value: dto.pricingValue,
          note: dto.note ?? 'Pricing updated by instructor',
        },
      });
      return { student: updated, history };
    });
  }

  async remove(user: AuthUser, id: string, tenantIdQuery?: string) {
    const existing = await this.findOne(user, id, tenantIdQuery);
    await this.prisma.$transaction(async (tx) => {
      await tx.pricingHistory.deleteMany({ where: { studentId: id } });
      await tx.listCompletion.deleteMany({
        where: { list: { program: { studentId: id } } },
      });
      await tx.trainingListItem.deleteMany({
        where: { list: { program: { studentId: id } } },
      });
      await tx.trainingList.deleteMany({
        where: { program: { studentId: id } },
      });
      await tx.trainingProgram.deleteMany({ where: { studentId: id } });
      await tx.medicalRecord.deleteMany({ where: { studentId: id } });
      await tx.checkIn.deleteMany({ where: { studentId: id } });
      await tx.missedClass.deleteMany({ where: { studentId: id } });
      await tx.bodyMeasurement.deleteMany({ where: { studentId: id } });
      await tx.student.delete({ where: { id } });
      await tx.user.delete({ where: { id: existing.userId } });
    });
    return { ok: true };
  }

  private assertAccess(
    user: AuthUser,
    tenantId: string,
    studentUserId: string,
    tenantIdQuery?: string,
  ) {
    if (user.role === Role.root) {
      return;
    }
    if (user.role === Role.student) {
      if (user.id !== studentUserId) {
        throw new NotFoundException('Student not found');
      }
      return;
    }
    const effective = requireTenantId(user, tenantIdQuery);
    if (tenantId !== effective) {
      throw new NotFoundException('Student not found');
    }
  }
}
