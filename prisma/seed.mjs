// Datos de ejemplo para el entorno de desarrollo (hp-uni-dev o una base local).
// Todos los registros usan identificadores con prefijo "seed-" y son idempotentes: se pueden ejecutar varias veces.
//
// Ejecución:
//   SEED_TARGET=development npm run db:seed
//
// Variables opcionales para vincular cuentas de Supabase Auth ya existentes (UUID de auth.users):
//   SEED_ADMIN_USER_ID, SEED_ADMIN_EMAIL, SEED_JUDGE_USER_ID, SEED_JUDGE_EMAIL
//
// El script se rehúsa a ejecutarse sin SEED_TARGET=development o con NODE_ENV=production.
import { PrismaClient } from "@prisma/client";

if (process.env.SEED_TARGET !== "development" || process.env.NODE_ENV === "production") {
  console.error("Seed cancelado: definir SEED_TARGET=development y no usar NODE_ENV=production.");
  process.exit(1);
}

const prisma = new PrismaClient();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// UUID determinista para las personas ficticias, que no tienen cuenta en Auth.
function fakeUuid(n) {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

async function linkAccount(role, idKey, emailKey, name) {
  const id = process.env[idKey];
  const email = process.env[emailKey];
  if (!id && !email) return null;
  if (!id || !email || !UUID.test(id)) throw new Error(`${idKey} y ${emailKey} deben definirse juntos; ${idKey} debe ser un UUID.`);
  return prisma.user.upsert({
    where: { id },
    update: { role, email, name },
    create: { id, role, email, name },
  });
}

async function main() {
  const admin = await linkAccount("ADMIN", "SEED_ADMIN_USER_ID", "SEED_ADMIN_EMAIL", "Administrador de ejemplo");
  const judge = await linkAccount("JURADO", "SEED_JUDGE_USER_ID", "SEED_JUDGE_EMAIL", "Jurado de ejemplo");

  // Rúbrica (RF-31, RF-39).
  const rubric = await prisma.rubric.upsert({
    where: { id: "seed-rubric" },
    update: {},
    create: { id: "seed-rubric", title: "Rúbrica de ejemplo", description: "Criterios de demostración; la rúbrica final se define en el CMS." },
  });
  const criteria = [
    { id: "seed-criterion-impact", name: "Impacto", maxScore: 10, weight: 2, order: 0 },
    { id: "seed-criterion-viability", name: "Viabilidad", maxScore: 10, weight: 2, order: 1 },
    { id: "seed-criterion-innovation", name: "Innovación", maxScore: 5, weight: 1, order: 2 },
  ];
  for (const criterion of criteria)
    await prisma.rubricCriterion.upsert({ where: { id: criterion.id }, update: {}, create: { ...criterion, rubricId: rubric.id } });

  // Home (RF-01 a RF-06).
  const home = {
    heroTitle: "Hult Prize at UNI",
    heroSubtitle: "Contenido de ejemplo para desarrollo.",
    ctaLabel: "Inscríbete",
    ctaHref: "/registro",
    aboutText: "Texto de ejemplo. El contenido definitivo se edita desde el CMS.",
    registrationOpen: true,
  };
  await prisma.siteContent.upsert({ where: { key: "home" }, update: {}, create: { key: "home", value: home } });

  // Cronograma (RF-07 a RF-11). Fechas ficticias.
  const events = [
    { id: "seed-event-open", title: "Apertura de inscripciones (ejemplo)", date: "2027-03-01", order: 0 },
    { id: "seed-event-bootcamp", title: "Bootcamp de Emprendimiento (ejemplo)", date: "2027-03-15", endDate: "2027-03-19", isBootcamp: true, order: 1 },
    { id: "seed-event-deliverables", title: "Entrega de entregables (ejemplo)", date: "2027-04-10", order: 2 },
    { id: "seed-event-final", title: "Final en campus (ejemplo)", date: "2027-05-08", order: 3 },
  ];
  for (const { date, endDate, ...rest } of events)
    await prisma.timelineEvent.upsert({
      where: { id: rest.id },
      update: {},
      create: { description: "Descripción de ejemplo.", ...rest, date: new Date(date), endDate: endDate ? new Date(endDate) : null },
    });

  // Aliados (RF-12 a RF-15).
  const partners = [
    { id: "seed-partner-gold", name: "Sponsor de ejemplo", type: "SPONSOR", category: "Gold", order: 0 },
    { id: "seed-partner-silver", name: "Sponsor secundario de ejemplo", type: "SPONSOR", category: "Silver", order: 1 },
    { id: "seed-partner-community", name: "Comunidad de ejemplo", type: "ALIADO", category: null, order: 2 },
  ];
  for (const partner of partners)
    await prisma.partner.upsert({ where: { id: partner.id }, update: {}, create: { ...partner, logoUrl: "/logos/ejemplo.png" } });

  // Equipo organizador (RF-17) y ganadores (RF-18).
  const organizers = [
    { id: "seed-organizer-campus-1", name: "Persona de ejemplo 1", role: "Dirección de campus", group: "CAMPUS", order: 0 },
    { id: "seed-organizer-campus-2", name: "Persona de ejemplo 2", role: "Dirección de campus", group: "CAMPUS", order: 1 },
    { id: "seed-organizer-area-1", name: "Persona de ejemplo 3", role: "Dirección de área", group: "AREA", order: 0 },
  ];
  for (const organizer of organizers)
    await prisma.organizerProfile.upsert({ where: { id: organizer.id }, update: {}, create: organizer });

  for (const place of [1, 2, 3]) {
    const winner = await prisma.pastWinner.upsert({
      where: { edition_place: { edition: 2026, place } },
      update: {},
      create: { id: `seed-winner-${place}`, edition: 2026, place, teamName: `Equipo ganador ${place} (ejemplo)`, description: "Descripción de ejemplo.", order: place },
    });
    await prisma.pastWinnerMember.upsert({
      where: { id: `seed-winner-${place}-member` },
      update: {},
      create: { id: `seed-winner-${place}-member`, winnerId: winner.id, name: `Integrante de ejemplo ${place}` },
    });
  }

  // Equipos ficticios con integrantes sin cuenta de Auth.
  const teams = [
    { id: "seed-team-alpha", name: "Equipo Alpha (ejemplo)", uploaded: ["Entregable de problematización", "Entregable de entrevistas", "Pitch deck"] },
    { id: "seed-team-beta", name: "Equipo Beta (ejemplo)", uploaded: ["Entregable de problematización"] },
    { id: "seed-team-gamma", name: "Equipo Gamma (ejemplo)", uploaded: [] },
  ];
  let person = 1;
  for (const team of teams) {
    await prisma.team.upsert({ where: { id: team.id }, update: {}, create: { id: team.id, name: team.name } });
    for (const isLeader of [true, false]) {
      const n = person++;
      await prisma.user.upsert({
        where: { id: fakeUuid(n) },
        update: {},
        create: {
          id: fakeUuid(n),
          name: `Postulante de ejemplo ${n}`,
          email: `postulante${n}@seed.example.test`,
          universityCode: isLeader ? `2026000${n}A` : null,
          phone: `9000000${String(n).padStart(2, "0")}`,
          isLeader,
          teamId: team.id,
        },
      });
    }
    for (const title of team.uploaded) {
      const isLink = false;
      const slug = title.toLowerCase().replace(/ /g, "-");
      const id = `seed-deliverable-${team.id}-${slug}`;
      await prisma.deliverable.upsert({
        where: { id },
        update: {},
        create: {
          id,
          teamId: team.id,
          title,
          fileType: isLink ? "LINK" : "PDF",
          fileUrl: isLink ? "https://youtu.be/ejemplo" : `${team.id}/${slug}/seed.pdf`,
          status: "SUBIDO",
          uploadedAt: new Date("2027-04-01T12:00:00Z"),
        },
      });
    }
    if (judge) await prisma.judgeAssignment.upsert({ where: { judgeId_teamId: { judgeId: judge.id, teamId: team.id } }, update: {}, create: { judgeId: judge.id, teamId: team.id } });
  }

  console.log(
    `Seed completado. Cuentas vinculadas: admin=${admin ? "si" : "no"}, jurado=${judge ? "si" : "no"}. ` +
      "Los archivos PDF de ejemplo no existen en Storage.",
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
