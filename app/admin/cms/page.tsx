import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CMS_SECTIONS } from "@/components/admin/cms-sections";
import { requireRole } from "@/lib/auth/session";

export const metadata: Metadata = { title: "CMS de la landing" };

export default async function AdminCmsPage() {
  await requireRole("ADMIN");

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight text-white">CMS de la landing</h1>
      <ul className="mt-7 grid gap-4 sm:grid-cols-2">
        {CMS_SECTIONS.map(({ href, label, description }) => (
          <li key={href} className="grid">
            <Link
              href={href}
              className="group block border border-white/15 bg-white/5 p-5 transition-colors hover:border-brand-pink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-cyan sm:p-6"
            >
              <h2 className="flex items-center justify-between gap-4 text-xl font-semibold text-white">
                {label}
                <ArrowRight
                  size={18}
                  className="shrink-0 text-brand-cyan group-hover:text-brand-pink-3"
                  aria-hidden="true"
                />
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/75">{description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
