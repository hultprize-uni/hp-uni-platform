import type { Metadata } from "next";
import { LoginRoute, type LoginSearchParams } from "../login-route";

export const metadata: Metadata = {
  title: "Panel del jurado | Hult Prize at UNI",
  robots: { index: false, follow: false },
};

export default function JuryLoginPage({ searchParams }: { searchParams: LoginSearchParams }) {
  return <LoginRoute variant="jurado" searchParams={searchParams} />;
}
