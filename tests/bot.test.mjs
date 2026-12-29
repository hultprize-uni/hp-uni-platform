// Pruebas del bot de WhatsApp sin red ni base de datos.
import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { MODELS, askModel } from "../lib/bot/answer.ts";
import { connectNumber, describeConnectionError, getMissingVariables, getNumberStatus, pinSchema } from "../lib/bot/connection.ts";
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

const botConfig = { accessToken: "t", phoneNumberId: "100", appSecret: "s", verifyToken: "v" };

test("conectar suscribe la cuenta antes de registrar el número", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push([init.method, new URL(url).pathname.replace(/^\/v[\d.]+/, ""), JSON.parse(init.body)]);
    return Response.json({ success: true });
  });
  await connectNumber(botConfig, "200", "123456");
  assert.deepEqual(calls, [
    ["POST", "/200/subscribed_apps", {}],
    ["POST", "/100/register", { messaging_product: "whatsapp", pin: "123456" }],
  ]);
});

test("si la suscripción falla no se intenta registrar y se explica el motivo", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => Response.json({ error: { code: 200 } }, { status: 403 }));
  const error = await connectNumber(botConfig, "200", "123456").catch((cause) => cause);
  assert.equal(fetchMock.mock.callCount(), 1);
  assert.match(describeConnectionError(error), /permisos/);
  assert.match(describeConnectionError(new Error("red")), /Inténtalo de nuevo/);
});

test("el estado distingue un número verificado de uno conectado", async (t) => {
  let status = "PENDING";
  let apps = [];
  t.mock.method(globalThis, "fetch", async (url) =>
    Response.json(String(url).includes("subscribed_apps")
      ? { data: apps }
      : { id: "100", display_phone_number: "+51 987 654 321", verified_name: "Hult", code_verification_status: "VERIFIED", status }));
  assert.deepEqual(await getNumberStatus(botConfig, "200"), { phone: "+51 987 654 321", name: "Hult", verified: true, registered: false, subscribed: false });
  status = "CONNECTED";
  apps = [{ whatsapp_business_api_data: { id: "1" } }];
  const ready = await getNumberStatus(botConfig, "200");
  assert.equal(ready.registered && ready.subscribed, true);
});

test("se informan las variables faltantes y el PIN exige seis dígitos", () => {
  assert.ok(getMissingVariables({}).includes("WHATSAPP_BUSINESS_ACCOUNT_ID"));
  assert.equal(getMissingVariables({ WHATSAPP_ACCESS_TOKEN: "x" }).includes("WHATSAPP_ACCESS_TOKEN"), false);
  for (const pin of ["12345", "1234567", "12345a", 123456]) assert.equal(pinSchema.safeParse(pin).success, false);
  assert.equal(pinSchema.safeParse("012345").success, true);
});

const REPLIES = buildReplies("contacto@example.com", "https://ejemplo.test/privacidad");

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
  assert.deepEqual(calls.sent, [`El 6 de febrero.\n\n${REPLIES.privacy}`]);
  assert.deepEqual(calls.saved, [{ answer: "El 6 de febrero.", covered: true }]);
});

test("el aviso de privacidad solo acompaña la primera respuesta de la conversación", async () => {
  const { calls, deps } = setup({ getHistory: async () => [{ question: "Hola", answer: "Hola" }] });
  await respond(question, deps);
  assert.deepEqual(calls.sent, ["El 6 de febrero."]);
  assert.match(REPLIES.privacy, /https:\/\/ejemplo\.test\/privacidad/);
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

const interaction = (reply, status = "completed") => ({
  status,
  steps: [
    { type: "thought", signature: "x" },
    { type: "model_output", content: [{ type: "text", text: typeof reply === "string" ? reply : JSON.stringify(reply) }] },
  ],
});

/** Simula la API: cada respuesta de la lista atiende una consulta, en orden. */
function mockGemini(t, responses) {
  const requests = [];
  t.mock.method(console, "warn", () => {});
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    requests.push(JSON.parse(init.body));
    const next = responses.shift();
    if (next instanceof Error) throw next;
    return next;
  });
  return requests;
}
const query = { system: "S", history: [], question: "x" };

test("la consulta al modelo incluye el historial y devuelve la respuesta", async (t) => {
  const requests = mockGemini(t, [Response.json(interaction({ answer: " Aún no está confirmado. ", covered: false }))]);
  const reply = await askModel({ system: "S", history: [{ question: "Hola", answer: "Hola" }], question: "¿Y dónde?" });
  assert.deepEqual(reply, { answer: "Aún no está confirmado.", covered: false });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].model, MODELS[0]);
  assert.equal(requests[0].store, false);
  assert.equal(requests[0].system_instruction, "S");
  assert.deepEqual(requests[0].input.map((item) => item.type), ["user_input", "model_output", "user_input"]);
  assert.equal(requests[0].response_format.mime_type, "application/json");
});

test("si el modelo principal falla o agota su cupo, responde el de respaldo", async (t) => {
  for (const failure of [
    Response.json({}, { status: 429 }),
    new Error("red"),
    Response.json(interaction("{", "incomplete")),
    Response.json(interaction("no es json")),
    Response.json(interaction({ answer: " ", covered: true })),
  ]) {
    const requests = mockGemini(t, [failure, Response.json(interaction({ answer: "Hola", covered: true }))]);
    assert.deepEqual(await askModel(query), { answer: "Hola", covered: true });
    assert.deepEqual(requests.map(({ model }) => model), [...MODELS]);
    t.mock.restoreAll();
  }
});

test("si ambos modelos fallan no hay respuesta", async (t) => {
  mockGemini(t, [Response.json({}, { status: 429 }), Response.json({}, { status: 429 })]);
  assert.equal(await askModel(query), null);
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
  assert.match(buildReplies("contacto@example.com", "https://ejemplo.test/privacidad").paused, /contacto@example\.com/);
  assert.doesNotMatch(buildReplies(null, "https://ejemplo.test/privacidad").paused, /escribirnos/);
});
