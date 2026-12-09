import test from "node:test";
import assert from "node:assert/strict";
import { isUniMemberView, summarizeMembers, whatsappLink } from "../lib/admin/member-summary.ts";

const member = (name, extra = {}) => ({ name, email: `${name}@gmail.com`, universityCode: null, isLeader: false, ...extra });

test("the summary puts the leader first and counts the hidden members", () => {
  const { shown, extra } = summarizeMembers([member("b"), member("c"), member("a", { isLeader: true }), member("d")]);
  assert.deepEqual(shown.map((item) => item.name), ["a", "b"]);
  assert.equal(extra, 2);
  assert.equal(summarizeMembers([member("a")]).extra, 0);
});

test("UNI members are recognized by institutional email or a valid student code", () => {
  assert.equal(isUniMemberView({ email: "ana@uni.pe", universityCode: null }), true);
  assert.equal(isUniMemberView({ email: "ana@gmail.com", universityCode: "20231234A" }), true);
  assert.equal(isUniMemberView({ email: "ana@gmail.com", universityCode: null }), false);
  assert.equal(isUniMemberView({ email: "ana@gmail.com", universityCode: "1234" }), false);
});

test("WhatsApp links accept local and international numbers and reject unusable ones", () => {
  assert.equal(whatsappLink("999 111 222"), "https://wa.me/51999111222");
  assert.equal(whatsappLink("+51 999111222"), "https://wa.me/51999111222");
  assert.equal(whatsappLink(null), null);
  assert.equal(whatsappLink("12345"), null);
});
