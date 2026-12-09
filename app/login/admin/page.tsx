import type { Metadata } from "next";
import { LoginRoute, type LoginSearchParams } from "../login-route";

export const metadata: Metadata = {
  title: "Panel administrativo | Hult Prize at UNI",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage({ searchParams }: { searchParams: LoginSearchParams }) {
  return <LoginRoute variant="admin" searchParams={searchParams} />;
}
