import type { Metadata } from "next";
import { parseGoogleResult } from "@/lib/auth/google";
import { GoogleReturn } from "./google-return";

export const metadata: Metadata = {
  title: "Acceso con Google | Hult Prize at UNI",
  robots: { index: false, follow: false },
};

export default async function GoogleReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return <GoogleReturn result={parseGoogleResult((await searchParams).result)} />;
}
