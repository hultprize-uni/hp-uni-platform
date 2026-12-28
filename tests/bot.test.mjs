// Pruebas del bot de WhatsApp sin red ni base de datos.
import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { askModel } from "../lib/bot/answer.ts";
import { DEFAULT_BOT_KNOWLEDGE, botKnowledgeSchema } from "../lib/bot/knowledge.ts";
import { buildSystemPrompt, formatWebsiteFacts } from "../lib/bot/prompt.ts";
import { DAILY_TOTAL_LIMIT, HOURLY_LIMIT, MAX_QUESTION_LENGTH, buildReplies, respond } from "../lib/bot/respond.ts";
import { hashSender, isSignedByMeta, parseWebhook, sendText } from "../lib/bot/whatsapp.ts";

const text = { id: "wamid.1", from: "51987654321", from_user_id: "PE.1", type: "text", text: { body: " ¿Cuándo es la final? " } };
const webhook = (messages, phoneNumberId = "100", field = "messages") => ({
  object: "whatsapp_business_account",
  entry: [{ id: "1", changes: [{ field, value: { metadata: { phone_number_id: phoneNumberId }, messages } }] }],
});

test("la firma solo es válida para el cuerpo exacto y el secreto de la app", () => {
  const sign = (body, secret) => "sha256=" + createHmac("sha256", secret).update(body).digest("hex");
  assert.equal(isSignedByMeta("{}", sign("{}", "secreto"), "secreto"), true);
  assert.equal(isSignedByMeta("{ }", sign("{}", "secreto"), "secreto"), false);
  assert.equal(isSignedByMeta("{}", sign("{}", "otro"), "secreto"), false);
  assert.equal(isSignedByMeta("{}", null, "secreto"), false);
});

test("el webhook lee texto y distingue los contenidos que no son texto", () => {
  assert.deepEqual(parseWebhook(webhook([text]), "100"), [
    { id: "wamid.1", from: { phone: "51987654321", userId: "PE.1" }, text: "¿Cuándo es la final?" },
  ]);
  const audio = { ...text, id: "wamid.2", type: "audio", text: undefined };
  assert.equal(parseWebhook(webhook([audio]), "100")[0].text, null);
});

test("el webhook admite a quien usa nombre de usuario y no comparte su número", () => {
  const [message] = parseWebhook(webhook([{ ...text, from: undefined }]), "100");
  assert.deepEqual(message.from, { phone: undefined, userId: "PE.1" });
});

test("el webhook ignora otros números, estados, reacciones y datos inválidos", () => {
  assert.deepEqual(parseWebhook(webhook([text], "999"), "100"), []);
  assert.deepEqual(parseWebhook(webhook([text], "100", "statuses"), "100"), []);
  assert.deepEqual(parseWebhook(webhook(undefined), "100"), []);
  assert.deepEqual(parseWebhook(webhook([{ ...text, type: "reaction", text: undefined }]), "100"), []);
  assert.deepEqual(parseWebhook({ object: "page" }, "100"), []);
  // Un mensaje malformado no descarta a los demás.
  assert.equal(parseWebhook(webhook([{ foo: 1 }, text]), "100").length, 1);
});

test("el identificador del remitente no contiene su número", () => {
  const hash = hashSender("51987654321", "secreto");
  assert.equal(hash.includes("51987654321"), false);
  assert.equal(hash, hashSender("51987654321", "secreto"));
  assert.notEqual(hash, hashSender("51987654322", "secreto"));
});

test("el envío usa el número o, si falta, el identificador de usuario", async (t) => {
  const bodies = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    bodies.push(JSON.parse(init.body));
    return Response.json({});
  });
  const config = { accessToken: "t", phoneNumberId: "100", appSecret: "s", verifyToken: "v" };
  await sendText(config, { phone: "51987654321", userId: "PE.1" }, "a".repeat(5000));
  await sendText(config, { userId: "PE.1" }, "Hola");
  assert.equal(bodies[0].to, "+51987654321");
  assert.equal(bodies[0].text.body.length, 4096);
  assert.equal(bodies[1].recipient, "PE.1");
  assert.equal("to" in bodies[1], false);
});

const REPLIES = buildReplies("contacto@example.com");

function setup(overrides = {}) {
  const calls = { sent: [], saved: [], asked: 0 };
  const deps = {
    replies: REPLIES,
    countRecent: async () => ({ sender: 1, total: 1 }),
    isEnabled: async () => true,
    getHistory: async () => [],
    ask: async () => {
      calls.asked += 1;
      return { answer: "El 6 de febrero.", covered: true };
    },
    showTyping: async () => {},
    send: async (body) => void calls.sent.push(body),
    save: async (reply) => void calls.saved.push(reply),
    ...overrides,
  };
  return { calls, deps };
}
const question = { id: "1", from: { phone: "51" }, text: "¿Cuándo es la final?" };

test("responde y guarda la respuesta, aunque falle el indicador de escritura", async () => {
  const { calls, deps } = setup({ showTyping: async () => { throw new Error("caído"); } });
  await respond(question, deps);
  assert.deepEqual(calls.sent, ["El 6 de febrero."]);
  assert.equal(calls.saved.length, 1);
});

test("en pausa, sin texto o con texto muy largo no consulta al modelo", async () => {
  for (const [message, overrides, expected] of [
    [question, { isEnabled: async () => false }, REPLIES.paused],
    [{ ...question, text: null }, {}, REPLIES.textOnly],
    [{ ...question, text: "a".repeat(MAX_QUESTION_LENGTH + 1) }, {}, REPLIES.tooLong],
  ]) {
    const { calls, deps } = setup(overrides);
    await respond(message, deps);
    assert.deepEqual(calls.sent, [expected]);
    assert.equal(calls.asked, 0);
  }
});

test("los límites avisan una sola vez por persona y cortan el uso total", async () => {
  const run = async (sender, total) => {
    const { calls, deps } = setup({ countRecent: async () => ({ sender, total }) });
    await respond(question, deps);
    return calls;
  };
  assert.equal((await run(HOURLY_LIMIT, HOURLY_LIMIT)).asked, 1);
  assert.deepEqual((await run(HOURLY_LIMIT + 1, 50)).sent, [REPLIES.hourlyLimit]);
  assert.deepEqual((await run(HOURLY_LIMIT + 2, 50)).sent, []);
  assert.deepEqual((await run(1, DAILY_TOTAL_LIMIT + 1)).sent, []);
});

test("si el modelo falla o no responde, la persona recibe un aviso", async (t) => {
  t.mock.method(console, "error", () => {});
  for (const ask of [async () => null, async () => { throw new Error("caído"); }]) {
    const { calls, deps } = setup({ ask });
    await respond(question, deps);
    assert.deepEqual(calls.sent, [REPLIES.failed]);
    assert.equal(calls.saved.length, 0);
  }
});

function fakeClient(message) {
  const requests = [];
  const client = new Anthropic({
    apiKey: "prueba",
    maxRetries: 0,
    fetch: async (_url, init) => {
      requests.push(JSON.parse(init.body));
      return Response.json({ id: "m", type: "message", role: "assistant", model: "x", usage: {}, ...message });
    },
  });
  return { client, requests };
}

test("la consulta al modelo incluye el historial y devuelve la respuesta", async () => {
  const { client, requests } = fakeClient({
    stop_reason: "end_turn",
    content: [{ type: "text", text: JSON.stringify({ answer: " Aún no está confirmado. ", covered: false }) }],
  });
  const reply = await askModel({ system: "S", history: [{ question: "Hola", answer: "Hola" }], question: "¿Y dónde?" }, client);
  assert.deepEqual(reply, { answer: "Aún no está confirmado.", covered: false });
  assert.equal(requests[0].model, "claude-haiku-5-5");
  assert.deepEqual(requests[0].messages.map((m) => m.role), ["user", "assistant", "user"]);
  assert.equal(requests[0].output_config.format.type, "json_schema");
});

test("un rechazo del modelo no se envía como respuesta", async (t) => {
  t.mock.method(console, "warn", () => {});
  const { client } = fakeClient({ stop_reason: "refusal", content: [] });
  assert.equal(await askModel({ system: "S", history: [], question: "x" }, client), null);
});

test("las instrucciones reúnen la información, los datos de la web y la fecha de Lima", () => {
  const websiteFacts = formatWebsiteFacts({
    siteUrl: "https://ejemplo.test",
    registrationUrl: null,
    registrationClose: null,
    email: "contacto@ejemplo.test",
    groupUrl: null,
    lumaUrl: "",
    sessions: [{ label: "Webinar 1", date: "2027-01-05", title: "Ecosistema", description: "Inicio.", speakers: "" }],
    events: [{ title: "Final", description: "Presencial.", date: "2027-02-06T00:00:00.000Z", endDate: null }],
  });
  assert.match(websiteFacts, /inscripciones están cerradas/);
  assert.match(websiteFacts, /5 de enero de 2027: Ecosistema/);
  assert.match(websiteFacts, /6 de febrero de 2027: Final/);
  const prompt = buildSystemPrompt({ knowledge: "DATO PROPIO", websiteFacts, now: new Date("2027-01-06T03:00:00Z") });
  assert.match(prompt, /DATO PROPIO/);
  assert.match(prompt, /Hoy es martes, 5 de enero de 2027/);
});

test("la información inicial es válida y mantiene el bot en pausa", () => {
  assert.equal(botKnowledgeSchema.safeParse(DEFAULT_BOT_KNOWLEDGE).success, true);
  assert.equal(DEFAULT_BOT_KNOWLEDGE.enabled, false);
});

test("las respuestas fijas usan el correo vigente y lo omiten si no hay", () => {
  assert.match(buildReplies("contacto@example.com").paused, /contacto@example\.com/);
  assert.doesNotMatch(buildReplies(null).paused, /escribirnos/);
});
