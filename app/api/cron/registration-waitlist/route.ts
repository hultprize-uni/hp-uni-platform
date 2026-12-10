import { isAuthorizedCron } from "@/lib/auth/cron";
import { processWaitlist } from "@/lib/registration/waitlist";

export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) return new Response("Unauthorized", { status: 401 });

  try {
    const teamsCreated = await processWaitlist();
    return Response.json({ teamsCreated }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    console.error("[REGISTRATION_WAITLIST_CRON_FAILED]");
    return Response.json({ error: "waitlist_failed" }, { status: 500 });
  }
}
