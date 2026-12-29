"use server";

// Conducción de las etapas del jurado: equipos que compiten, asignaciones, apertura, cierre y publicación.
import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/actions/types";
import { openingBlocker, STAGE_INFO, type Stage } from "@/lib/jurado/stages";
import { judgeTeamsSchema, stagePublicationSchema, stageStatusSchema, stageTeamsSchema } from "@/lib/validations/cms-schema";
import { fail } from "./team-action-utils";

const INVALID = "Revisa los datos e inténtalo de nuevo.";

function refresh() {
  revalidatePath("/admin/jurados");
  revalidatePath("/jurado", "layout");
  revalidatePath("/portal", "layout");
}

const list = (names: string[]) => new Intl.ListFormat("es-PE").format([...new Set(names)]);

/** Bloquea las filas de las etapas para que dos personas de la directiva no las cambien a la vez. */
async function lockStages(tx: Prisma.TransactionClient) {
  await tx.$queryRaw`SELECT "stage"::text FROM "evaluation_stages" ORDER BY "stage" FOR UPDATE`;
  const rows = await tx.evaluationStage.findMany();
  const statusOf = (stage: Stage) => rows.find((row) => row.stage === stage)?.status ?? "BLOQUEADA";
  return { SEMIFINAL: statusOf("SEMIFINAL"), FINAL: statusOf("FINAL") };
}

/** Confirma qué equipos compiten en la etapa. Quitar un equipo retira también sus asignaciones. */
export async function setStageTeamsAction(input: unknown): Promise<ActionResult> {
  await requireRole("ADMIN");
  const parsed = stageTeamsSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: INVALID };
  const { stage, teamIds } = parsed.data;
  try {
    const problem = await prisma.$transaction(async (tx) => {
      const statuses = await lockStages(tx);
      if (statuses[stage] === "CERRADA") return "La etapa está cerrada. Reábrela para cambiar los equipos.";
      if (stage === "FINAL" && statuses.SEMIFINAL !== "CERRADA") return "Primero cierra la semifinal.";
      const eligible = await tx.team.count({
        where: {
          id: { in: teamIds },
          status: "ACEPTADA",
          ...(stage === "FINAL" ? { stages: { some: { stage: "SEMIFINAL" } } } : {}),
        },
      });
      if (eligible !== teamIds.length) return "Uno de los equipos ya no puede competir en esta etapa. Actualiza la página.";
      const graded = await tx.evaluation.findMany({
        where: { stage, teamId: { notIn: teamIds }, isCompleted: true },
        select: { team: { select: { name: true } } },
      });
      if (graded.length) return `Ya tienen calificaciones enviadas y no se pueden quitar: ${list(graded.map((row) => row.team.name))}.`;

      await tx.judgeAssignment.deleteMany({ where: { stage, teamId: { notIn: teamIds } } });
      await tx.stageTeam.deleteMany({ where: { stage, teamId: { notIn: teamIds } } });
      await tx.stageTeam.createMany({ data: teamIds.map((teamId) => ({ stage, teamId })), skipDuplicates: true });
      return null;
    });
    if (problem) return { success: false, message: problem };
    refresh();
    return { success: true, message: `${STAGE_INFO[stage].label}: ${teamIds.length} equipos confirmados.` };
  } catch (error) {
    return fail(error, "SET_STAGE_TEAMS_ERROR");
  }
}

/** Reemplaza los equipos que califica cada jurado elegido. Varios jurados a la vez equivalen a un salón. */
export async function setJudgeTeamsAction(input: unknown): Promise<ActionResult> {
  await requireRole("ADMIN");
  const parsed = judgeTeamsSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? INVALID };
  const { stage, judgeIds, teamIds } = parsed.data;
  try {
    const problem = await prisma.$transaction(async (tx) => {
      const statuses = await lockStages(tx);
      if (statuses[stage] === "CERRADA") return "La etapa está cerrada. Reábrela para cambiar las asignaciones.";
      const [judges, teams, graded] = await Promise.all([
        tx.user.count({ where: { id: { in: judgeIds }, role: "JURADO" } }),
        tx.stageTeam.count({ where: { stage, teamId: { in: teamIds } } }),
        tx.evaluation.findMany({
          where: { stage, judgeId: { in: judgeIds }, teamId: { notIn: teamIds }, isCompleted: true },
          select: { team: { select: { name: true } } },
        }),
      ]);
      if (judges !== judgeIds.length || teams !== teamIds.length) return "Los datos cambiaron. Actualiza la página e inténtalo de nuevo.";
      if (graded.length) return `No se pueden quitar equipos que ya tienen nota enviada: ${list(graded.map((row) => row.team.name))}.`;

      await tx.judgeAssignment.deleteMany({ where: { stage, judgeId: { in: judgeIds }, teamId: { notIn: teamIds } } });
      await tx.judgeAssignment.createMany({
        data: judgeIds.flatMap((judgeId) => teamIds.map((teamId) => ({ stage, judgeId, teamId }))),
        skipDuplicates: true,
      });
      return null;
    });
    if (problem) return { success: false, message: problem };
    refresh();
    return { success: true, message: "Asignación guardada." };
  } catch (error) {
    return fail(error, "SET_JUDGE_TEAMS_ERROR");
  }
}

/** Abre, cierra o reabre una etapa. Al reabrir se retiran las notas publicadas. */
export async function setStageStatusAction(input: unknown): Promise<ActionResult> {
  await requireRole("ADMIN");
  const parsed = stageStatusSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: INVALID };
  const { stage, status } = parsed.data;
  const { label } = STAGE_INFO[stage];
  try {
    const problem = await prisma.$transaction(async (tx) => {
      const statuses = await lockStages(tx);
      if (status === "CERRADA") {
        if (statuses[stage] !== "ABIERTA") return "Solo se puede cerrar una etapa abierta.";
      } else {
        const [assignments, finalEvaluations, rubrics] = await Promise.all([
          tx.judgeAssignment.count({ where: { stage } }),
          tx.evaluation.count({ where: { stage: "FINAL" } }),
          tx.rubric.count({ where: { isActive: true } }),
        ]);
        if (rubrics === 0) return "No hay una rúbrica activa.";
        const blocker = openingBlocker({
          stage,
          status: statuses[stage],
          otherStatus: statuses[stage === "FINAL" ? "SEMIFINAL" : "FINAL"],
          assignments,
          finalEvaluations,
        });
        if (blocker) return blocker;
        // Con la semifinal otra vez abierta, los finalistas todavía pueden cambiar.
        if (stage === "SEMIFINAL") await tx.evaluationStage.updateMany({ where: { stage: "FINAL" }, data: { status: "BLOQUEADA" } });
      }
      const data = { status, ...(status === "ABIERTA" ? { resultsPublishedAt: null } : {}) };
      await tx.evaluationStage.upsert({ where: { stage }, create: { stage, ...data }, update: data });
      return null;
    });
    if (problem) return { success: false, message: problem };
    refresh();
    return { success: true, message: status === "ABIERTA" ? `${label} abierta: el jurado ya puede calificar.` : `${label} cerrada.` };
  } catch (error) {
    return fail(error, "SET_STAGE_STATUS_ERROR");
  }
}

/** Muestra u oculta a cada equipo sus notas de la etapa. Las de semifinal se publican el día de la final (PTE-07). */
export async function setStagePublicationAction(input: unknown): Promise<ActionResult> {
  await requireRole("ADMIN");
  const parsed = stagePublicationSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: INVALID };
  const { stage, published } = parsed.data;
  try {
    const { count } = await prisma.evaluationStage.updateMany({
      where: { stage, status: "CERRADA" },
      data: { resultsPublishedAt: published ? new Date() : null },
    });
    if (count === 0) return { success: false, message: "Cierra la etapa antes de publicar las notas." };
    refresh();
    return { success: true, message: published ? "Cada equipo ya ve sus notas en el portal." : "Las notas volvieron a estar ocultas." };
  } catch (error) {
    return fail(error, "SET_STAGE_PUBLICATION_ERROR");
  }
}
