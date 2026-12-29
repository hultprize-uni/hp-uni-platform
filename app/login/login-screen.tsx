import type { GoogleError } from "@/lib/auth/google";
import { AdminScreen } from "./admin-screen";
import { JuryScreen } from "./jury-screen";
import { ParticipantScreen } from "./participant-screen";
import type { LoginVariant } from "./variants";

type Props = {
  variant: LoginVariant;
  unauthorized: boolean;
  signedIn: boolean;
  googleEnabled: boolean;
  googleError: GoogleError | null;
};

/** Pantalla de acceso: presentacional, sin acceso a la sesión. */
export function LoginScreen({ variant, unauthorized, signedIn, googleEnabled, googleError }: Props) {
  if (variant === "participante") return <ParticipantScreen unauthorized={unauthorized} signedIn={signedIn} />;
  if (variant === "jurado") return <JuryScreen unauthorized={unauthorized} signedIn={signedIn} />;
  return <AdminScreen unauthorized={unauthorized} signedIn={signedIn} googleEnabled={googleEnabled} googleError={googleError} />;
}
