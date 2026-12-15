import type { Metadata } from "next";
import { PublicShell } from "@/components/matchmaking/public-shell";
import { StartForm } from "@/components/matchmaking/start-form";

export const metadata: Metadata = {
  title: "Armen su equipo | Hult Prize at UNI",
  description: "Si te inscribiste por tu cuenta y ya encontraste compañeros, invítalos a tu equipo.",
};

export default function StartTeamPage() {
  return (
    <PublicShell>
      <StartForm />
    </PublicShell>
  );
}
