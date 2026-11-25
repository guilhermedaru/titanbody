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
  await prisma.user.deleteMany();
  await prisma.instructor.deleteMany();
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

  await prisma.medicalTemplate.create({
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
      { tenantId: instructor.id, module: ModuleKey.gain_control, active: false },
    ],
  });

  await prisma.exercise.create({
    data: {
      name: 'Coach Band Glute Bridge',
      description: 'Tenant-custom glute bridge with band.',
      muscleGroupId: quads.id,
      tenantId: instructor.id,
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
      pricingType: PricingType.monthly,
      pricingValue: 450,
    },
  });
  await prisma.pricingHistory.create({
    data: {
      tenantId: instructor.id,
      studentId: student.id,
      pricingType: PricingType.monthly,
      value: 450,
      note: 'Seed initial pricing',
    },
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
  console.log('  coach@titanbody.local / Coach123!');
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
