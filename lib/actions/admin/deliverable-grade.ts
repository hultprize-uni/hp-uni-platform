"use server";

// Calificar un entregable de 0 a 20 (ADM-04). La nota se muestra después en el portal del equipo (PTE-06).
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/actions/types";
import { deliverableKeySchema, findSlot, GRADE_MAX, GRADE_MIN } from "@/lib/deliverables/rules";
import { parseGrade } from "@/lib/admin/scoring";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const gradeInputSchema = z.object({
  teamId: z.string().regex(UUID, "Equipo no reconocido."),
  key: deliverableKeySchema,
  /** Texto del campo: vacío quita la nota. */
  grade: z.union([z.string(), z.number(), z.null()]),
});

export async function gradeDeliverableAction(input: unknown): Promise<ActionResult<{ grade: number | null }>> {
  await requireRole("ADMIN");
  const parsed = gradeInputSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: "Revisa los datos de la calificación." };
  const grade = parseGrade(parsed.data.grade, GRADE_MIN, GRADE_MAX);
  if (!grade.ok) return { success: false, message: `La nota debe ser un número de ${GRADE_MIN} a ${GRADE_MAX}.` };

  const slot = findSlot(parsed.data.key)!;
  try {
    const team = await prisma.team.findUnique({ where: { id: parsed.data.teamId }, select: { status: true } });
    if (!team) return { success: false, message: "El equipo ya no existe." };
    if (team.status !== "ACEPTADA")
      return { success: false, message: "Solo se califican entregables de equipos aceptados." };

    // updateMany evita crear filas: solo se califica una entrega que el equipo ya hizo.
    const updated = await prisma.deliverable.updateMany({
      where: { teamId: parsed.data.teamId, title: slot.title },
      data: { grade: grade.value, gradedAt: grade.value === null ? null : new Date() },
    });
    if (updated.count === 0) return { success: false, message: "El equipo aún no entrega este archivo." };

    revalidatePath("/admin", "layout");
    revalidatePath("/portal", "layout");
    return {
      success: true,
      message: grade.value === null ? "Nota eliminada." : "Nota guardada.",
      data: { grade: grade.value },
    };
  } catch (error) {
    unstable_rethrow(error);
    console.error("[GRADE_DELIVERABLE_ERROR]", error);
    return { success: false, message: "No se pudo guardar la nota. Inténtalo nuevamente." };
  }
}
