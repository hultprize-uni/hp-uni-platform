"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { confirmUniVerification, requestUniVerification } from "@/lib/registration/uni-verification";

export async function confirmUniEmailAction(form: FormData) {
  const token = form.get("token");
  let status: "waiting" | "assigned" | "invalid" | "unavailable" = "invalid";
  if (typeof token === "string") {
    try {
      status = await confirmUniVerification(token);
    } catch {
      status = "unavailable";
    }
  }
  redirect(`/registro/verificar-uni?estado=${status}`);
}

export async function resendUniEmailAction(form: FormData) {
  const email = z.string().trim().toLowerCase().email().max(254).safeParse(form.get("email"));
  if (email.success) await requestUniVerification(email.data);
  redirect("/registro/verificar-uni?estado=requested");
}
