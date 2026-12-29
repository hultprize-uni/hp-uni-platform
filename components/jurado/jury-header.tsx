"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { LogoutButton } from "@/components/auth/logout-button";
import { Avatar } from "@/components/admin/avatar";
import { stageShortDate } from "@/lib/jurado/scoring";
import { parseStage, STAGE_INFO, type Stage } from "@/lib/jurado/stages";

type Props = {
  name: string;
  firstName: string;
  stages: Record<Stage, { date: string | null; teamIds: string[] }>;
};

/** Barra superior del panel de jurado: identidad, etapa y equipo en pantalla, y sesión. */
export function JuryHeader({ name, firstName, stages }: Props) {
  const params = useParams<{ etapa?: string; id?: string }>();
  const stage = parseStage(params.etapa);
  const position = stage && params.id ? stages[stage].teamIds.indexOf(params.id) + 1 : 0;
  const date = stage && stages[stage].date;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-(--hp-sidebar)/95 backdrop-blur supports-[backdrop-filter]:bg-(--hp-sidebar)/80">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center gap-4 px-4 sm:px-8">
        <Link href="/jurado" className="flex min-w-0 items-center gap-3" aria-label="Portal del jurado, ir al inicio">
          <Image
            src="/logos/ef-hult-uni-degradado.png"
            alt=""
            width={381}
            height={258}
            priority
            className="h-9 w-auto shrink-0 object-contain"
          />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-semibold">Portal del jurado</span>
            <span className="block truncate text-xs text-white/55">
              {!stage ? (
                "Hult Prize at UNI 2027"
              ) : (
                <>
                  {STAGE_INFO[stage].label}
                  {date && <span className="max-lg:hidden"> ({stageShortDate(date)})</span>}
                  {position > 0 && (
                    <span className="lg:hidden">
                      , equipo {position} de {stages[stage].teamIds.length}
                    </span>
                  )}
                </>
              )}
            </span>
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <div className="flex items-center gap-2.5 rounded-full bg-white/[0.05] p-1 sm:pr-3">
            <Avatar name={name} className="size-8 text-xs" />
            <span className="sr-only sm:not-sr-only sm:max-w-32 sm:truncate sm:text-sm sm:font-medium">
              <span className="sr-only">Sesión iniciada como </span>
              {firstName}
            </span>
          </div>
          <LogoutButton iconOnly />
        </div>
      </div>
    </header>
  );
}
