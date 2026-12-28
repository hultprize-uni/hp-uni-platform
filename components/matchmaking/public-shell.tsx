import Image from "next/image";
import Link from "next/link";
import { CONTACT_CHANNELS } from "@/lib/site-config";

/** Marco de las páginas del matchmaking a las que se llega desde un correo: una sola columna, sin navegación. */
export function PublicShell({ children }: { children: React.ReactNode }) {
  const email = CONTACT_CHANNELS.email;
  return (
    <div className="flex min-h-dvh flex-col bg-brand-ink text-white">
      <header className="mx-auto w-full max-w-md px-5 pt-6">
        <Link href="/" aria-label="Hult Prize at UNI, ir al inicio">
          <Image
            src="/logos/ef-hult-uni-degradado.png"
            alt="Hult Prize at UNI 2027"
            width={381}
            height={258}
            priority
            className="h-14 w-auto object-contain"
          />
        </Link>
      </header>
      <main className="mx-auto w-full max-w-md flex-1 px-5 pb-12 pt-8">
        {children}
        {email && (
          <p className="mt-10 text-center text-sm text-white/55">
            ¿Dudas? Escríbenos a{" "}
            <a href={`mailto:${email}`} className="inline-block max-w-full py-1 wrap-anywhere text-brand-pink-3 underline underline-offset-4 hover:text-white">
              {email}
            </a>
          </p>
        )}
      </main>
    </div>
  );
}

export function Message({
  icon: Icon,
  title,
  tone,
  children,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  title: string;
  tone?: "success";
  children: React.ReactNode;
}) {
  return (
    <div role="status" className="text-center">
      <Icon aria-hidden className={`mx-auto size-12 ${tone === "success" ? "text-[#4ade9a]" : "text-white/45"}`} />
      <h1 className="mt-4 text-balance text-2xl font-bold leading-tight">{title}</h1>
      <p className="mt-3 break-words leading-7 text-white/70">{children}</p>
    </div>
  );
}
