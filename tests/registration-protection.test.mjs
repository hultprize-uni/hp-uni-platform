import test from "node:test";
import assert from "node:assert/strict";

import { resolveRegistrationStatus } from "../lib/registration/access.ts";
import {
  extractClientIp,
  getRateLimitConfigFromEnv,
  InMemoryRateLimitStore,
} from "../lib/registration/rate-limit.ts";
import {
  buildRegistrationConfirmationEmail,
  createTestRegistrationEmailProvider,
  sendRegistrationConfirmation,
} from "../lib/registration/confirmation-email.ts";

// --- Interruptor de apertura de /registro ---

test("registration is closed by default when env and CMS are unset", () => {
  const status = resolveRegistrationStatus({});
  assert.equal(status.open, false);
  assert.equal(status.reason, "NOT_OPENED_YET");
  assert.ok(status.message);
});

test("REGISTRATION_OPEN=false overrides CMS registrationOpen=true", () => {
  const status = resolveRegistrationStatus({
    envValue: "false",
    cmsRegistrationOpen: true,
  });
  assert.equal(status.open, false);
  assert.equal(status.reason, "DISABLED_BY_ENV");
});

test("CMS registrationOpen=true opens registration when env is unset and deadline not passed", () => {
  const status = resolveRegistrationStatus({
    envValue: "",
    cmsRegistrationOpen: true,
    closeIso: "2099-12-31T23:59:59-05:00",
    now: new Date("2026-12-09T12:00:00Z"),
  });
  assert.equal(status.open, true);
  assert.equal(status.reason, null);
});

test("registration closes automatically when closeIso deadline has passed", () => {
  const status = resolveRegistrationStatus({
    envValue: "true",
    closeIso: "2026-12-01T00:00:00Z",
    now: new Date("2026-12-09T12:00:00Z"),
  });
  assert.equal(status.open, false);
  assert.equal(status.reason, "DEADLINE_PASSED");
});

// --- Límite de envíos (rate limiting) ---

test("InMemoryRateLimitStore allows up to maxAttempts and blocks until window expires", () => {
  const store = new InMemoryRateLimitStore();
  const config = { maxAttempts: 2, windowMs: 60_000 };

  const first = store.consume("203.0.113.10", config, 1_000);
  assert.equal(first.allowed, true);
  assert.equal(first.remaining, 1);

  const second = store.consume("203.0.113.10", config, 2_000);
  assert.equal(second.allowed, true);
  assert.equal(second.remaining, 0);

  const blocked = store.consume("203.0.113.10", config, 3_000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds > 0);

  // Otra IP no queda afectada.
  const otherIp = store.consume("198.51.100.5", config, 3_000);
  assert.equal(otherIp.allowed, true);

  // Al vencer la ventana se vuelve a permitir.
  const afterWindow = store.consume("203.0.113.10", config, 62_000);
  assert.equal(afterWindow.allowed, true);
  assert.equal(afterWindow.remaining, 1);
});

test("extractClientIp reads first x-forwarded-for address and falls back to x-real-ip", () => {
  const forwardedHeaders = new Headers({ "x-forwarded-for": "190.12.1.10, 10.0.0.1" });
  assert.equal(extractClientIp(forwardedHeaders), "190.12.1.10");

  const realIpHeaders = new Headers({ "x-real-ip": "190.12.1.20" });
  assert.equal(extractClientIp(realIpHeaders), "190.12.1.20");

  assert.equal(extractClientIp(new Headers()), "unknown");
});

test("getRateLimitConfigFromEnv falls back to defaults on invalid values", () => {
  const config = getRateLimitConfigFromEnv({
    REGISTRATION_RATE_LIMIT_MAX: "-5",
    REGISTRATION_RATE_LIMIT_WINDOW_MS: "abc",
  });
  assert.equal(config.maxAttempts, 5);
  assert.equal(config.windowMs, 900_000);
});

// --- Correo de confirmación inyectable (RF-23) ---

test("buildRegistrationConfirmationEmail escapes HTML and includes team info", () => {
  const email = buildRegistrationConfirmationEmail({
    memberName: '<script>alert("xss")</script>',
    teamName: "Equipo <Impacto>",
    registrationType: "TEAM",
    teamId: "team-123",
  });

  assert.ok(!email.html.includes("<script>"));
  assert.ok(email.html.includes("&lt;script&gt;"));
  assert.ok(email.html.includes("Equipo &lt;Impacto&gt;"));
  assert.ok(email.html.includes("team-123"));
  assert.ok(email.text.includes("team-123"));
});

test("sendRegistrationConfirmation delivers to unique members via injected test provider", async () => {
  const provider = createTestRegistrationEmailProvider();

  const result = await sendRegistrationConfirmation(
    {
      teamId: "team-42",
      teamName: "EcoUNI",
      registrationType: "TEAM",
      members: [
        { name: "Ana Torres", email: "Ana@uni.pe" },
        { name: "Luis Quispe", email: "luis@uni.pe" },
        { name: "Ana Duplicada", email: "ana@uni.pe" },
      ],
    },
    provider
  );

  assert.deepEqual(result.failed, []);
  assert.equal(result.sent.length, 2);
  assert.equal(provider.sentMessages.length, 2);
  assert.deepEqual(
    provider.sentMessages.map((m) => m.to).sort(),
    ["ana@uni.pe", "luis@uni.pe"]
  );
});

test("sendRegistrationConfirmation isolates provider failures per recipient", async () => {
  const flakyProvider = {
    async send(message) {
      if (message.to === "fail@uni.pe") throw new Error("SMTP timeout");
    },
  };

  const result = await sendRegistrationConfirmation(
    {
      teamId: "team-99",
      teamName: "Postulación individual",
      registrationType: "INDIVIDUAL",
      members: [
        { name: "Usuario 1", email: "ok@uni.pe" },
        { name: "Usuario 2", email: "fail@uni.pe" },
      ],
    },
    flakyProvider
  );

  assert.deepEqual(result.sent, ["ok@uni.pe"]);
  assert.equal(result.failed.length, 1);
  assert.equal(result.failed[0].email, "fail@uni.pe");
  assert.equal(result.failed[0].reason, "SMTP timeout");
});
