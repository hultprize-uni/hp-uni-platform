// Pruebas de las consultas de lib/queries contra una base PostgreSQL local con las migraciones aplicadas.
// Ejecución: DATABASE_URL=postgresql://postgres@localhost:5432/queries_test npm run test:queries
// Se omiten si DATABASE_URL no apunta a localhost, para no escribir nunca en los proyectos de Supabase.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const url = process.env.DATABASE_URL ?? "";
const isLocal = /^postgres(ql)?:\/\/[^/]*@(localhost|127\.0\.0\.1)(:\d+)?\//.test(url);
const skip = isLocal ? false : "requiere DATABASE_URL apuntando a una base local";

const { prisma } = await import("../lib/prisma.ts");
const portal = await import("../lib/queries/portal.ts");
const jury = await import("../lib/queries/jury.ts");
const juryStages = await import("../lib/queries/jury-stages.ts");
const admin = await import("../lib/queries/admin.ts");
const publicContent = await import("../lib/queries/public.ts");
const { DELIVERABLE_SLOTS } = await import("../lib/deliverables/rules.ts");
const cleanup = await import("../lib/deliverables/cleanup.ts");
const { HOME_CONTENT_KEY } = await import("../lib/cms/keys.ts");

const tag = `qt${Date.now().toString(36)}`;
const ids = { teams: [], users: [], rubrics: [], events: [], partners: [], organizers: [], winners: [] };
const f = {};
const storage = { createdSchema: false, createdTable: false, bucket: `${tag}-bucket` };

async function makeUser(label, role, teamId = null, extra = {}) {
  const user = await prisma.user.create({
    data: { id: randomUUID(), name: `${tag} ${label}`, email: `${tag}.${label}@example.test`, role, teamId, ...extra },
  });
  ids.users.push(user.id);
  return user;
}

async function makeTeam(label) {
  const team = await prisma.team.create({ data: { name: `${tag} ${label}` } });
  ids.teams.push(team.id);
  return team;
}

before(async () => {
  if (skip) return;
  // Esquema mínimo de Supabase Storage para probar la limpieza (la base local no lo incluye).
  const hasSchema = (await prisma.$queryRaw`select to_regnamespace('storage')::text as s`)[0].s !== null;
  const hasTable = hasSchema && (await prisma.$queryRaw`select to_regclass('storage.objects')::text as t`)[0].t !== null;
  if (!hasSchema) {
    await prisma.$executeRawUnsafe("CREATE SCHEMA storage");
    storage.createdSchema = true;
  }
  if (!hasTable) {
    await prisma.$executeRawUnsafe(
      "CREATE TABLE storage.objects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), bucket_id text, name text, created_at timestamptz DEFAULT now())",
    );
    storage.createdTable = true;
  }
  f.baseline = {
    teams: await prisma.team.count(),
    registrants: await prisma.user.count({ where: { role: "POSTULANTE" } }),
    judges: await prisma.user.count({ where: { role: "JURADO" } }),
  };
  f.alpha = await makeTeam("alpha");
  f.beta = await makeTeam("beta");
  f.empty = await makeTeam("empty");
  f.leader = await makeUser("leader", "POSTULANTE", f.alpha.id, { isLeader: true, universityCode: "99990001A", phone: "999111222" });
  f.member = await makeUser("member", "POSTULANTE", f.alpha.id);
  f.betaMember = await makeUser("beta-member", "POSTULANTE", f.beta.id);
  f.loner = await makeUser("loner", "POSTULANTE");
  f.judgeA = await makeUser("judge-a", "JURADO");
  f.judgeB = await makeUser("judge-b", "JURADO");

  f.rubric = await prisma.rubric.create({
    data: {
      title: `${tag} rubrica`,
      isActive: true,
      criteria: {
        create: [
          { name: "Impacto", maxScore: 10, weight: 2, order: 1 },
          { name: "Viabilidad", maxScore: 5, weight: 1, order: 0 },
        ],
      },
    },
    include: { criteria: true },
  });
  ids.rubrics.push(f.rubric.id, "SEMIFINAL");
  f.inactive = await prisma.rubric.create({ data: { title: `${tag} inactiva`, isActive: false } });
  ids.rubrics.push(f.inactive.id);

  const uploaded = new Date("2026-11-01T10:00:00Z");
  await prisma.deliverable.createMany({
    data: [
      { teamId: f.alpha.id, title: DELIVERABLE_SLOTS[0].title, fileType: "PDF", fileUrl: `${f.alpha.id}/resumen-ejecutivo/1.pdf`, status: "SUBIDO", uploadedAt: uploaded, reviewStatus: "VALIDO" },
      { teamId: f.alpha.id, title: DELIVERABLE_SLOTS[2].title, fileType: "LINK", fileUrl: "https://youtu.be/abc", status: "RECIBIDO", uploadedAt: uploaded, reviewStatus: "OBSERVADO", reviewNotes: "Falta subtitular", reviewedAt: uploaded },
      { teamId: f.beta.id, title: DELIVERABLE_SLOTS[1].title, fileType: "PDF", fileUrl: `${f.beta.id}/pitch-deck/1.pdf`, status: "SUBIDO", uploadedAt: uploaded },
    ],
  });
  await prisma.judgeAssignment.createMany({
    data: [
      { judgeId: f.judgeA.id, teamId: f.alpha.id, stage: "SEMIFINAL" },
      { judgeId: f.judgeA.id, teamId: f.beta.id, stage: "SEMIFINAL" },
      { judgeId: f.judgeB.id, teamId: f.alpha.id, stage: "SEMIFINAL" },
    ],
  });
  await prisma.stageTeam.createMany({ data: [f.alpha, f.beta].map((team) => ({ stage: "SEMIFINAL", teamId: team.id })) });
});

after(async () => {
  if (!skip) {
    await prisma.$executeRawUnsafe("DELETE FROM storage.objects WHERE bucket_id = $1", storage.bucket);
    if (storage.createdSchema) await prisma.$executeRawUnsafe("DROP SCHEMA storage CASCADE");
    else if (storage.createdTable) await prisma.$executeRawUnsafe("DROP TABLE storage.objects");
    await prisma.team.deleteMany({ where: { id: { in: ids.teams } } });
    await prisma.user.deleteMany({ where: { id: { in: ids.users } } });
    await prisma.rubric.deleteMany({ where: { id: { in: ids.rubrics } } });
    await prisma.timelineEvent.deleteMany({ where: { id: { in: ids.events } } });
    await prisma.partner.deleteMany({ where: { id: { in: ids.partners } } });
    await prisma.organizerProfile.deleteMany({ where: { id: { in: ids.organizers } } });
    await prisma.pastWinner.deleteMany({ where: { id: { in: ids.winners } } });
    await prisma.siteContent.deleteMany({ where: { key: HOME_CONTENT_KEY } });
  }
  await prisma.$disconnect();
});

// ------------------------------------------------------------------ Portal
test("portal: resuelve el equipo del usuario y falla de forma cerrada sin equipo", { skip }, async () => {
  assert.equal(await portal.findTeamIdByUserId(f.leader.id), f.alpha.id);
  assert.equal(await portal.findTeamIdByUserId(f.loner.id), null);
  assert.equal(await portal.findTeamIdByUserId(randomUUID()), null);
});

test("portal: datos del equipo con el líder primero", { skip }, async () => {
  const view = await portal.getTeamView(f.alpha.id);
  assert.equal(view.name, f.alpha.name);
  assert.deepEqual(view.members.map((member) => member.id), [f.leader.id, f.member.id]);
  assert.equal(view.members[0].phone, "999111222");
  assert.equal(await portal.getTeamView(randomUUID()), null);
});

test("portal: estado y observaciones por entregable requerido", { skip }, async () => {
  const reviews = await portal.listDeliverableReviews(f.alpha.id);
  assert.deepEqual(reviews.map((item) => item.title), DELIVERABLE_SLOTS.map((slot) => slot.title));
  assert.equal(reviews[0].reviewStatus, "VALIDO");
  assert.equal(reviews[1].status, "PENDIENTE");
  assert.equal(reviews[2].reviewNotes, "Falta subtitular");
  const none = await portal.listDeliverableReviews(f.empty.id);
  assert.ok(none.every((item) => item.status === "PENDIENTE" && item.reviewStatus === "SIN_REVISAR"));
});

test("portal: resumen con plazo abierto y vencido", { skip }, async () => {
  const now = new Date("2026-11-10T00:00:00Z");
  const open = await portal.getPortalSummary(f.alpha.id, new Date("2026-12-01T00:00:00Z"), now);
  assert.equal(open.team.memberCount, 2);
  assert.deepEqual(open.deliverables, { required: 3, uploaded: 2, pending: 1, valid: 1, observed: 1 });
  assert.equal(open.isOpen, true);
  const closed = await portal.getPortalSummary(f.alpha.id, new Date("2026-11-05T00:00:00Z"), now);
  assert.equal(closed.isOpen, false);
  assert.equal((await portal.getPortalSummary(f.alpha.id, null, now)).deadline, null);
  assert.equal(await portal.getPortalSummary(randomUUID(), null, now), null);
});

// ------------------------------------------------------------------ Jurado
test("jurado: rúbrica activa con criterios ordenados, sin rúbricas inactivas", { skip }, async () => {
  const rubric = await jury.getActiveRubric();
  assert.ok(rubric);
  assert.notEqual(rubric.id, f.inactive.id);
  const mine = (await admin.listRubrics()).find((item) => item.id === f.rubric.id, "SEMIFINAL");
  assert.deepEqual(mine.criteria.map((criterion) => criterion.name), ["Viabilidad", "Impacto"]);
});

test("jurado: lista solo los equipos asignados con su avance", { skip }, async () => {
  const teams = await jury.listAssignedTeams(f.judgeA.id, f.rubric.id, "SEMIFINAL");
  assert.deepEqual(teams.map((team) => team.id).sort(), [f.alpha.id, f.beta.id].sort());
  const alpha = teams.find((team) => team.id === f.alpha.id);
  assert.deepEqual(alpha.deliverables, { required: 3, uploaded: 2 });
  assert.equal(alpha.memberCount, 2);
  assert.ok(teams.every((team) => team.evaluationState === "pending"));
  assert.deepEqual((await jury.listAssignedTeams(f.judgeB.id, f.rubric.id, "SEMIFINAL")).map((team) => team.id), [f.alpha.id]);
  assert.deepEqual(await jury.listAssignedTeams(f.loner.id, f.rubric.id, "SEMIFINAL"), []);
  assert.deepEqual(await jury.listAssignedTeams(f.judgeA.id, f.rubric.id, "FINAL"), []);
});

test("jurado: no entrega equipos no asignados", { skip }, async () => {
  assert.equal(await jury.getAssignedTeamDetail(f.judgeB.id, f.beta.id, f.rubric.id, "SEMIFINAL"), null);
  assert.equal(await jury.getAssignedTeamDetail(f.judgeA.id, randomUUID(), f.rubric.id, "SEMIFINAL"), null);
});

test("jurado: detalle con entregables por tipo de origen y evaluación", { skip }, async () => {
  const [impact, viability] = ["Impacto", "Viabilidad"].map((name) => f.rubric.criteria.find((criterion) => criterion.name === name));
  const draft = await prisma.evaluation.create({
    data: {
      judgeId: f.judgeA.id,
      teamId: f.alpha.id,
      rubricId: f.rubric.id,
      stage: "SEMIFINAL",
      scores: { create: [{ criterionId: impact.id, score: 10 }, { criterionId: viability.id, score: 0 }] },
    },
  });
  const detail = await jury.getAssignedTeamDetail(f.judgeA.id, f.alpha.id, f.rubric.id, "SEMIFINAL");
  assert.deepEqual(detail.deliverables.map((item) => item.source.kind), ["storage", "link"]);
  assert.equal(detail.evaluation.isCompleted, false);
  assert.equal(detail.evaluation.total, 66.67);
  assert.equal((await jury.listAssignedTeams(f.judgeA.id, f.rubric.id, "SEMIFINAL")).find((team) => team.id === f.alpha.id).evaluationState, "in-progress");

  await prisma.evaluation.update({ where: { id: draft.id }, data: { isCompleted: true } });
  assert.equal((await jury.listAssignedTeams(f.judgeA.id, f.rubric.id, "SEMIFINAL")).find((team) => team.id === f.alpha.id).evaluationState, "completed");
  assert.equal((await jury.getAssignedTeamDetail(f.judgeA.id, f.beta.id, null, "SEMIFINAL")).evaluation, null);
});

// ------------------------------------------------------------------ Admin
test("admin: resumen con conteos acumulados", { skip }, async () => {
  const summary = await admin.getAdminSummary();
  assert.equal(summary.teams - f.baseline.teams, 3);
  assert.equal(summary.registrants - f.baseline.registrants, 4);
  assert.equal(summary.judges - f.baseline.judges, 2);
  assert.ok(summary.deliverables.uploaded >= 3 && summary.deliverables.valid >= 1 && summary.deliverables.observed >= 1);
});

test("admin: inscritos con búsqueda, contacto y paginación", { skip }, async () => {
  const all = await admin.listRegistrants({ search: tag });
  assert.equal(all.total, 4);
  assert.ok(all.items.every((item) => item.email.startsWith(tag)));
  const leader = all.items.find((item) => item.id === f.leader.id);
  assert.equal(leader.phone, "999111222");
  assert.equal(leader.team.name, f.alpha.name);
  const paged = await admin.listRegistrants({ search: tag, page: 2, pageSize: 3 });
  assert.equal(paged.items.length, 1);
  assert.equal((await admin.listRegistrants({ search: tag, pageSize: 5000 })).pageSize, 100);
  assert.equal((await admin.listRegistrants({ search: `${tag} no existe` })).total, 0);
});

test("admin: entregables por estado de revisión y búsqueda", { skip }, async () => {
  const all = await admin.listDeliverablesForReview({ search: tag });
  assert.equal(all.total, 3);
  const observed = await admin.listDeliverablesForReview({ search: tag, reviewStatus: "OBSERVADO" });
  assert.deepEqual(observed.items.map((item) => item.reviewNotes), ["Falta subtitular"]);
  assert.equal((await admin.listDeliverablesForReview({ search: tag, reviewStatus: "SIN_REVISAR" })).total, 1);
});

test("admin: jurados con equipos asignados y ranking ponderado", { skip }, async () => {
  const { judges } = await juryStages.getStageBoard("SEMIFINAL");
  const mine = judges.filter((judge) => judge.email.startsWith(tag));
  assert.equal(mine.length, 2);
  assert.equal(mine.find((judge) => judge.id === f.judgeA.id).teamIds.length, 2);

  const [impact, viability] = ["Impacto", "Viabilidad"].map((name) => f.rubric.criteria.find((criterion) => criterion.name === name));
  await prisma.evaluation.create({
    data: {
      judgeId: f.judgeB.id,
      teamId: f.alpha.id,
      rubricId: f.rubric.id,
      stage: "SEMIFINAL",
      isCompleted: true,
      scores: { create: [{ criterionId: impact.id, score: 10 }, { criterionId: viability.id, score: 2.5 }] },
    },
  });
  const rubric = (await admin.listRubrics()).find((item) => item.id === f.rubric.id);
  const { rows, max } = await juryStages.getStageResults("SEMIFINAL", rubric);
  const alpha = rows.find((row) => row.id === f.alpha.id);
  assert.equal(max, 100);
  assert.deepEqual([alpha.judges, alpha.submitted, alpha.score], [2, 2, 75]); // (66.67 + 83.33) / 2
  assert.deepEqual([alpha.rank, rows.find((row) => row.id === f.beta.id).rank], [1, null]);
  assert.deepEqual((await juryStages.getStageResults("FINAL", rubric)).rows.filter((row) => row.name.startsWith(tag)), []);
});

test("portal: las notas del jurado se ven solo con la etapa cerrada y publicada", { skip }, async () => {
  const where = { stage: "SEMIFINAL" };
  const previous = await prisma.evaluationStage.findUnique({ where });
  // La consulta usa la rúbrica vigente: se deja activa solo la de la prueba y luego se restaura.
  const others = await prisma.rubric.findMany({ where: { isActive: true, id: { not: f.rubric.id } }, select: { id: true } });
  await prisma.rubric.updateMany({ where: { id: { in: others.map((item) => item.id) } }, data: { isActive: false } });
  try {
    await prisma.evaluationStage.update({ where, data: { status: "BLOQUEADA", resultsPublishedAt: null } });
    await prisma.team.update({ where: { id: f.alpha.id }, data: { status: "ACEPTADA" } });
    assert.equal((await juryStages.getTeamJuryResults(f.alpha.id)).semifinalist, null);
    await prisma.evaluationStage.update({ where, data: { status: "ABIERTA", resultsPublishedAt: new Date() } });
    const open = await juryStages.getTeamJuryResults(f.alpha.id);
    assert.deepEqual([open.semifinalist, open.semifinal, open.finalist], [true, null, null]);
    // Sin revisar no hay resultado que informar; una postulación aceptada que no compite sí lo tiene.
    const withStatus = async (status) => {
      await prisma.team.update({ where: { id: f.empty.id }, data: { status } });
      return (await juryStages.getTeamJuryResults(f.empty.id)).semifinalist;
    };
    assert.deepEqual([await withStatus("PENDIENTE"), await withStatus("ACEPTADA")], [null, false]);
    await prisma.evaluationStage.update({ where, data: { status: "CERRADA", resultsPublishedAt: null } });
    assert.equal((await juryStages.getTeamJuryResults(f.alpha.id)).semifinal, null);
    await prisma.evaluationStage.update({ where, data: { resultsPublishedAt: new Date() } });
    const published = await juryStages.getTeamJuryResults(f.alpha.id);
    assert.equal(published.semifinal.score, 75);
    assert.deepEqual(Object.keys(published.semifinal).sort(), ["criteria", "max", "score"]);
  } finally {
    await prisma.team.update({ where: { id: f.empty.id }, data: { status: f.empty.status } });
    await prisma.team.update({ where: { id: f.alpha.id }, data: { status: f.alpha.status } });
    await prisma.evaluationStage.update({ where, data: { status: previous.status, resultsPublishedAt: previous.resultsPublishedAt } });
    await prisma.rubric.updateMany({ where: { id: { in: others.map((item) => item.id) } }, data: { isActive: true } });
  }
});

// ------------------------------------------------------------------ Público
test("público: cronograma y aliados respetan el orden del CMS", { skip }, async () => {
  const events = await prisma.$transaction([
    prisma.timelineEvent.create({ data: { title: `${tag} B`, description: "b", date: new Date("2027-03-01T00:00:00Z"), order: 2 } }),
    prisma.timelineEvent.create({ data: { title: `${tag} A`, description: "a", date: new Date("2027-04-01T00:00:00Z"), order: 1, isBootcamp: true } }),
    prisma.timelineEvent.create({ data: { title: `${tag} (ejemplo)`, description: "demo", date: new Date("2027-02-01T00:00:00Z"), order: 0 } }),
  ]);
  ids.events.push(...events.map((event) => event.id));
  const partners = await prisma.$transaction([
    prisma.partner.create({ data: { name: `${tag} Y`, logoUrl: "/y.png", order: 2 } }),
    prisma.partner.create({ data: { name: `${tag} X`, logoUrl: "/x.png", order: 1, type: "ALIADO" } }),
    prisma.partner.create({ data: { name: `${tag} de ejemplo`, logoUrl: "/logos/ejemplo.png", order: 0 } }),
  ]);
  ids.partners.push(...partners.map((partner) => partner.id));

  const timeline = (await publicContent.listTimelineEvents()).filter((event) => event.title.startsWith(tag));
  assert.deepEqual(timeline.map((event) => event.id), [events[2].id, events[1].id, events[0].id]);
  assert.equal(timeline[1].isBootcamp, true);
  const published = (await publicContent.listAdditionalTimelineEvents()).filter((event) => event.title.startsWith(tag));
  assert.deepEqual(published.map(event => event.id), [events[1].id, events[0].id]);
  const list = (await publicContent.listPartners()).filter((partner) => partner.name.startsWith(tag));
  assert.deepEqual(list.map((partner) => partner.name), [`${tag} X`, `${tag} Y`]);
  assert.ok((await publicContent.listPartners({ includeExamples: true })).some(partner => partner.id === partners[2].id));
});

test("público: organizadores con campus primero y ganadores por edición y puesto", { skip }, async () => {
  const organizers = await prisma.$transaction([
    prisma.organizerProfile.create({ data: { name: `${tag} area`, role: "Director de TI", group: "AREA", order: 1 } }),
    prisma.organizerProfile.create({ data: { name: `${tag} campus`, role: "Director de campus", group: "CAMPUS", order: 5 } }),
  ]);
  ids.organizers.push(...organizers.map((organizer) => organizer.id));
  const listed = (await publicContent.listOrganizers()).filter((organizer) => organizer.name.startsWith(tag));
  assert.deepEqual(listed.map((organizer) => organizer.group), ["CAMPUS", "AREA"]);

  const edition = 9000 + Math.floor(Math.random() * 900);
  const second = await prisma.pastWinner.create({
    data: { edition, place: 2, teamName: `${tag} segundo`, description: "d", members: { create: [{ name: "Beta", order: 2 }, { name: "Alfa", order: 1 }] } },
  });
  const first = await prisma.pastWinner.create({ data: { edition, place: 1, teamName: `${tag} primero`, description: "d" } });
  const demo = await prisma.pastWinner.create({
    data: { edition, place: 3, teamName: `${tag} (ejemplo)`, description: "Descripción de ejemplo." },
  });
  ids.winners.push(first.id, second.id, demo.id);
  const winners = await publicContent.listPastWinners(edition);
  assert.deepEqual(winners.map((winner) => winner.place), [1, 2]);
  assert.deepEqual(winners[1].members.map((member) => member.name), ["Alfa", "Beta"]);
  assert.deepEqual(await publicContent.listPastWinners(edition + 1000), []);
  await assert.rejects(prisma.pastWinner.create({ data: { edition, place: 1, teamName: "duplicado", description: "d" } }));
});

test("público: bloque del Home nulo si falta o es inválido", { skip }, async () => {
  assert.equal(await publicContent.getHomeContent(), null);
  await prisma.siteContent.create({ data: { key: HOME_CONTENT_KEY, value: { heroTitle: "" } } });
  assert.equal(await publicContent.getHomeContent(), null);
  const valid = {
    heroTitle: "Hult Prize at UNI",
    heroSubtitle: "Convierte tu idea en impacto",
    ctaLabel: "Inscríbete",
    ctaHref: "/registro",
    aboutText: "Descripción del programa.",
    registrationOpen: true,
  };
  await prisma.siteContent.update({ where: { key: HOME_CONTENT_KEY }, data: { value: valid } });
  assert.deepEqual(await publicContent.getHomeContent(), valid);
});

// ------------------------------------------------------------ Entregables y limpieza
test("entregables: un solo registro por equipo y título", { skip }, async () => {
  await assert.rejects(
    prisma.deliverable.create({ data: { teamId: f.alpha.id, title: DELIVERABLE_SLOTS[0].title, fileType: "PDF", fileUrl: "otro", status: "SUBIDO" } }),
    (error) => error.code === "P2002",
  );
  const args = {
    where: { teamId_title: { teamId: f.alpha.id, title: DELIVERABLE_SLOTS[1].title } },
    update: { fileUrl: "x/y/1700000000999.pdf" },
    create: { teamId: f.alpha.id, title: DELIVERABLE_SLOTS[1].title, fileType: "PDF", fileUrl: "x/y/1700000000998.pdf", status: "SUBIDO" },
  };
  const first = await prisma.deliverable.upsert(args);
  const second = await prisma.deliverable.upsert(args);
  assert.equal(second.id, first.id);
  assert.equal(await prisma.deliverable.count({ where: { teamId: f.alpha.id, title: DELIVERABLE_SLOTS[1].title } }), 1);
  await prisma.deliverable.delete({ where: { id: first.id } });
});

test("limpieza: elimina solo los huérfanos propios y antiguos", { skip }, async () => {
  const team = await makeTeam("cleanup");
  const path = (n) => `${team.id}/pitch-deck/17000000000${n}.pdf`;
  const hoursAgo = (hours) => new Date(Date.now() - hours * 3600 * 1000);
  const rows = [
    [path(10), hoursAgo(5)], // referenciado por el entregable vigente
    [path(11), hoursAgo(5)], // huérfano antiguo
    [path(12), hoursAgo(1)], // huérfano reciente: dentro de la gracia
    ["manual/leeme.txt", hoursAgo(50)], // ajeno al formato de la aplicación
  ];
  for (const [name, createdAt] of rows)
    await prisma.$executeRawUnsafe("INSERT INTO storage.objects (bucket_id, name, created_at) VALUES ($1, $2, $3)", storage.bucket, name, createdAt);
  await prisma.deliverable.create({ data: { teamId: team.id, title: DELIVERABLE_SLOTS[1].title, fileType: "PDF", fileUrl: path(10), status: "SUBIDO" } });

  const removed = [];
  const remove = async (paths) => {
    removed.push(...paths);
    return true;
  };
  const dry = await cleanup.cleanupOrphanedDeliverables({ bucket: storage.bucket, remove, dryRun: true });
  assert.deepEqual({ orphans: dry.orphans, deleted: dry.deleted, dryRun: dry.dryRun }, { orphans: 1, deleted: 0, dryRun: true });
  assert.deepEqual(removed, []);

  const real = await cleanup.cleanupOrphanedDeliverables({ bucket: storage.bucket, remove });
  assert.deepEqual({ orphans: real.orphans, deleted: real.deleted }, { orphans: 1, deleted: 1 });
  assert.deepEqual(removed, [path(11)]);

  const failing = await cleanup.cleanupOrphanedDeliverables({ bucket: storage.bucket, remove: async () => false });
  assert.equal(failing.deleted, 0); // un lote rechazado por Storage no cuenta como eliminado

  const stranded = await cleanup.countStrandedUploads({ bucket: storage.bucket, teamId: team.id, key: "pitch-deck", currentPath: path(10) });
  assert.equal(stranded, 2); // el huérfano antiguo (aún en Storage) y el reciente
});
