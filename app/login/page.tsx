import type { Metadata } from "next";
import { LoginRoute, type LoginSearchParams } from "./login-route";

export const metadata: Metadata = {
  title: "Portal del participante | Hult Prize at UNI",
  robots: { index: false, follow: false },
};

export default function ParticipantLoginPage({ searchParams }: { searchParams: LoginSearchParams }) {
  return <LoginRoute variant="participante" searchParams={searchParams} />;
}
