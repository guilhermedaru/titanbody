import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { StudentsModule } from './students/students.module';
import { ExercisesModule } from './exercises/exercises.module';
import { ProgramsModule } from './programs/programs.module';
import { AttendanceModule } from './attendance/attendance.module';
import { MedicalModule } from './medical/medical.module';
import { EntitlementsModule } from './entitlements/entitlements.module';
import { GainControlModule } from './gain-control/gain-control.module';
import { CommercialModule } from './commercial/commercial.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    StudentsModule,
    ExercisesModule,
    ProgramsModule,
    AttendanceModule,
    MedicalModule,
    EntitlementsModule,
    GainControlModule,
    CommercialModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
