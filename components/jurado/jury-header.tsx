import Image from "next/image";
import Link from "next/link";
import { LogoutButton } from "@/components/auth/logout-button";
import { Avatar } from "@/components/admin/avatar";

type Props = { name: string; firstName: string; subtitle?: string };

/** Barra superior del panel de jurado: identidad, contexto de la pantalla y sesión. */
export function JuryHeader({ name, firstName, subtitle }: Props) {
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
            {subtitle && <span className="block truncate text-xs text-white/55">{subtitle}</span>}
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <div className="flex items-center gap-2.5 rounded-full bg-white/[0.05] py-1 pl-1 pr-3">
            <Avatar name={name} className="size-8 text-xs" />
            <span className="hidden max-w-32 truncate text-sm font-medium sm:block">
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
