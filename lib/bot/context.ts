import "server-only";
import { getBootcampProgram } from "../cms/bootcamp.ts";
import { BOT_KNOWLEDGE_KEY } from "../cms/keys.ts";
import { prisma } from "../prisma.ts";
import { getRegistrationHref } from "../public-content.ts";
import { getBootcampDetails, getContactInfo, getHomeContent, listAdditionalTimelineEvents } from "../queries/public.ts";
import { formatRegistrationClose } from "../site-config.ts";
import { DEFAULT_BOT_KNOWLEDGE, botKnowledgeSchema } from "./knowledge.ts";
import { formatWebsiteFacts } from "./prompt.ts";

export async function getBotKnowledge() {
  const row = await prisma.siteContent.findUnique({
    where: { key: BOT_KNOWLEDGE_KEY },
    select: { value: true, updatedAt: true },
  });
  const parsed = botKnowledgeSchema.safeParse(row?.value);
  return {
    knowledge: parsed.success ? parsed.data : DEFAULT_BOT_KNOWLEDGE,
    version: row?.updatedAt.toISOString() ?? "",
  };
}

export const getSiteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "https://www.hultprizeuni.org").replace(/\/+$/, "");

/** Datos que el bot toma de la web en cada consulta: un cambio en el CMS se refleja en la siguiente respuesta. */
export async function getWebsiteFacts(): Promise<string> {
  const [{ details }, home, contact] = await Promise.all([getBootcampDetails(), getHomeContent(), getContactInfo()]);
  const { sessions } = getBootcampProgram(details);
  const events = await listAdditionalTimelineEvents(sessions);
  const siteUrl = getSiteUrl();
  const href = getRegistrationHref(home);
  return formatWebsiteFacts({
    siteUrl,
    registrationUrl: href && new URL(href, siteUrl).href,
    registrationClose: contact.registrationCloseIso && formatRegistrationClose(contact.registrationCloseIso),
    email: contact.email ?? "",
    groupUrl: contact.whatsappUrl,
    lumaUrl: details.lumaUrl,
    sessions,
    events,
  });
}
