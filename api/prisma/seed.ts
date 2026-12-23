import {
  DurationUnit,
  ModuleKey,
  PricingType,
  PrismaClient,
  Role,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Titanbody…');

  await prisma.listCompletion.deleteMany();
  await prisma.trainingListItem.deleteMany();
  await prisma.trainingList.deleteMany();
  await prisma.trainingProgram.deleteMany();
  await prisma.notificationLog.deleteMany();
  await prisma.checkIn.deleteMany();
  await prisma.missedClass.deleteMany();
  await prisma.bodyMeasurement.deleteMany();
  await prisma.medicalRecord.deleteMany();
  await prisma.pricingHistory.deleteMany();
  await prisma.exercise.deleteMany();
  await prisma.student.deleteMany();
  await prisma.entitlement.deleteMany();
  await prisma.medicalTemplate.deleteMany();
  // Break User ↔ Instructor circular FKs
  await prisma.user.updateMany({ data: { tenantId: null } });
  await prisma.instructor.deleteMany();
  await prisma.user.deleteMany();
  await prisma.muscleGroup.deleteMany();

  const legs = await prisma.muscleGroup.create({
    data: { name: 'Legs', level: 1 },
  });
  const quads = await prisma.muscleGroup.create({
    data: { name: 'Quadriceps', level: 2, parentId: legs.id },
  });
  const hamstrings = await prisma.muscleGroup.create({
    data: { name: 'Hamstrings', level: 2, parentId: legs.id },
  });
  const chest = await prisma.muscleGroup.create({
    data: { name: 'Chest', level: 1 },
  });
  const pecs = await prisma.muscleGroup.create({
    data: { name: 'Pectorals', level: 2, parentId: chest.id },
  });
  const back = await prisma.muscleGroup.create({
    data: { name: 'Back', level: 1 },
  });
  const lats = await prisma.muscleGroup.create({
    data: { name: 'Lats', level: 2, parentId: back.id },
  });

  const squat = await prisma.exercise.create({
    data: {
      name: 'Back Squat',
      description: 'Barbell back squat. Brace core, sit between hips.',
      muscleGroupId: quads.id,
      tenantId: null,
      gifUrl: '/uploads/seed/back-squat.gif',
    },
  });
  await prisma.exercise.create({
    data: {
      name: 'Romanian Deadlift',
      description: 'Hinge at hips, soft knees, feel hamstrings.',
      muscleGroupId: hamstrings.id,
      tenantId: null,
    },
  });
  await prisma.exercise.create({
    data: {
      name: 'Bench Press',
      description: 'Flat barbell press. Control eccentric.',
      muscleGroupId: pecs.id,
      tenantId: null,
      gifUrl: '/uploads/seed/bench-press.gif',
    },
  });
  await prisma.exercise.create({
    data: {
      name: 'Lat Pulldown',
      description: 'Pull bar to upper chest, elbows down.',
      muscleGroupId: lats.id,
      tenantId: null,
    },
  });

  const defaultTemplate = await prisma.medicalTemplate.create({
    data: {
      tenantId: null,
      name: 'Default intake checklist',
      schemaJson: {
        items: [
          'Recent injuries',
          'Chronic conditions',
          'Medications',
          'Surgery history',
          'Physician clearance',
        ],
      },
    },
  });

  const rootHash = await bcrypt.hash('Root123!', 10);
  await prisma.user.create({
    data: {
      email: 'root@titanbody.local',
      passwordHash: rootHash,
      role: Role.root,
      name: 'System Root',
      tenantId: null,
    },
  });

  const coachHash = await bcrypt.hash('Coach123!', 10);
  const coachUser = await prisma.user.create({
    data: {
      email: 'coach@titanbody.local',
      passwordHash: coachHash,
      role: Role.instructor,
      name: 'Ana Coach',
    },
  });
  const instructor = await prisma.instructor.create({
    data: { userId: coachUser.id },
  });
  await prisma.user.update({
    where: { id: coachUser.id },
    data: { tenantId: instructor.id },
  });
  await prisma.entitlement.createMany({
    data: [
      { tenantId: instructor.id, module: ModuleKey.basic, active: true },
      { tenantId: instructor.id, module: ModuleKey.gain_control, active: true },
    ],
  });

  const customTemplate = await prisma.medicalTemplate.create({
    data: {
      tenantId: instructor.id,
      name: 'Studio Cypress intake',
      schemaJson: {
        items: [
          'Joint pain',
          'Sleep quality',
          'Stress level',
          'Dietary restrictions',
        ],
      },
    },
  });

  await prisma.exercise.create({
    data: {
      name: 'Coach Band Glute Bridge',
      description: 'Tenant-custom glute bridge with band.',
      muscleGroupId: quads.id,
      tenantId: instructor.id,
      gifUrl: '/uploads/seed/glute-bridge.gif',
    },
  });

  const studentHash = await bcrypt.hash('Aluno123!', 10);
  const studentUser = await prisma.user.create({
    data: {
      email: 'aluno@titanbody.local',
      passwordHash: studentHash,
      role: Role.student,
      name: 'Bruno Aluno',
      tenantId: instructor.id,
    },
  });
  const student = await prisma.student.create({
    data: {
      tenantId: instructor.id,
      userId: studentUser.id,
      name: 'Bruno Aluno',
      birthday: new Date('1995-04-12'),
      cpf: '39053344705',
      phone: '11999990001',
      whatsapp: '11999990001',
      address: 'Rua das Palmeiras, 100 — São Paulo, SP',
      trainingLocation: 'Studio Cypress',
      pricingType: PricingType.hourly_with_reposition,
      pricingValue: 480,
    },
  });
  const priorPricing = new Date();
  priorPricing.setMonth(priorPricing.getMonth() - 2);
  await prisma.pricingHistory.create({
    data: {
      tenantId: instructor.id,
      studentId: student.id,
      pricingType: PricingType.monthly,
      value: 450,
      effectiveAt: priorPricing,
      note: 'Seed initial monthly pricing',
    },
  });
  await prisma.pricingHistory.create({
    data: {
      tenantId: instructor.id,
      studentId: student.id,
      pricingType: PricingType.hourly_with_reposition,
      value: 480,
      note: 'Upgraded to plan with reposition',
    },
  });

  const missedAt = new Date();
  missedAt.setDate(missedAt.getDate() - 5);
  const openMiss = await prisma.missedClass.create({
    data: {
      tenantId: instructor.id,
      studentId: student.id,
      missedAt,
      repositionAt: null,
      repositioned: false,
    },
  });

  const olderMiss = new Date();
  olderMiss.setDate(olderMiss.getDate() - 20);
  const olderReposition = new Date();
  olderReposition.setDate(olderReposition.getDate() - 12);
  const closedMiss = await prisma.missedClass.create({
    data: {
      tenantId: instructor.id,
      studentId: student.id,
      missedAt: olderMiss,
      repositionAt: olderReposition,
      repositioned: true,
    },
  });
  await prisma.checkIn.create({
    data: {
      tenantId: instructor.id,
      studentId: student.id,
      instructorId: instructor.id,
      checkedInAt: olderReposition,
      latitude: -23.5505,
      longitude: -46.6333,
      isReposition: true,
      missedClassId: closedMiss.id,
    },
  });
  await prisma.checkIn.create({
    data: {
      tenantId: instructor.id,
      studentId: student.id,
      instructorId: instructor.id,
      checkedInAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      latitude: -23.5505,
      longitude: -46.6333,
      isReposition: false,
    },
  });
  console.log(`  Open missed class id: ${openMiss.id}`);

  await prisma.medicalRecord.create({
    data: {
      tenantId: instructor.id,
      studentId: student.id,
      templateId: defaultTemplate.id,
      answersJson: {
        'Recent injuries': 'None',
        'Chronic conditions': 'Mild asthma',
        Medications: 'Inhaler as needed',
        'Surgery history': 'No',
        'Physician clearance': 'Yes — 2026-01',
      },
      recordedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    },
  });
  await prisma.medicalRecord.create({
    data: {
      tenantId: instructor.id,
      studentId: student.id,
      templateId: customTemplate.id,
      answersJson: {
        'Joint pain': 'Left knee after runs',
        'Sleep quality': '6–7h',
        'Stress level': 'Moderate',
        'Dietary restrictions': 'Lactose intolerant',
      },
    },
  });

  const jan = new Date();
  jan.setMonth(jan.getMonth() - 2);
  const feb = new Date();
  feb.setMonth(feb.getMonth() - 1);
  await prisma.bodyMeasurement.create({
    data: {
      tenantId: instructor.id,
      studentId: student.id,
      recordedAt: jan,
      metricsJson: {
        weightKg: 82.4,
        chestCm: 102,
        waistCm: 88,
        leftArmCm: 34.5,
        rightArmCm: 34.8,
        leftThighCm: 58,
        rightThighCm: 58.2,
        bodyFatPct: 18.5,
      },
    },
  });
  await prisma.bodyMeasurement.create({
    data: {
      tenantId: instructor.id,
      studentId: student.id,
      recordedAt: feb,
      metricsJson: {
        weightKg: 80.1,
        chestCm: 104,
        waistCm: 85,
        leftArmCm: 35.2,
        rightArmCm: 35.5,
        leftThighCm: 57.5,
        rightThighCm: 57.6,
        bodyFatPct: 16.8,
      },
    },
  });

  // Second instructor WITHOUT Gain Control (for entitlement contrast)
  const coach2Hash = await bcrypt.hash('Coach123!', 10);
  const coach2User = await prisma.user.create({
    data: {
      email: 'coach.basic@titanbody.local',
      passwordHash: coach2Hash,
      role: Role.instructor,
      name: 'Basic-Only Coach',
    },
  });
  const instructor2 = await prisma.instructor.create({
    data: { userId: coach2User.id },
  });
  await prisma.user.update({
    where: { id: coach2User.id },
    data: { tenantId: instructor2.id },
  });
  await prisma.entitlement.createMany({
    data: [
      { tenantId: instructor2.id, module: ModuleKey.basic, active: true },
      {
        tenantId: instructor2.id,
        module: ModuleKey.gain_control,
        active: false,
      },
    ],
  });

  const due = new Date();
  due.setDate(due.getDate() + 21);

  await prisma.trainingProgram.create({
    data: {
      tenantId: instructor.id,
      studentId: student.id,
      name: 'Foundation 4 weeks',
      durationUnit: DurationUnit.weeks,
      durationValue: 4,
      dueDate: due,
      lists: {
        create: [
          {
            label: 'A',
            sortOrder: 0,
            items: {
              create: [
                {
                  exerciseId: squat.id,
                  series: 4,
                  reps: '10-10-8-6',
                  comment: 'Focus on depth',
                  sortOrder: 0,
                },
              ],
            },
          },
          {
            label: 'B',
            sortOrder: 1,
            items: {
              create: [
                {
                  exerciseId: squat.id,
                  series: 3,
                  reps: '8',
                  comment: 'Pause at bottom',
                  sortOrder: 0,
                },
              ],
            },
          },
        ],
      },
    },
  });

  console.log('Seed complete.');
  console.log('  root@titanbody.local / Root123!');
  console.log('  coach@titanbody.local / Coach123!  (Gain Control ON)');
  console.log('  coach.basic@titanbody.local / Coach123!  (Gain Control OFF)');
  console.log('  aluno@titanbody.local / Aluno123!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
