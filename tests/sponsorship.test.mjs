import assert from "node:assert/strict";
import test from "node:test";
import { formatSoles, groupPartners, sponsorMailto, sponsorPricesPublished } from "../lib/sponsorship.ts";

const partner = (id, type, category = null) => ({ id, type, category });
const ids = (list) => list.map(({ id }) => id);

test("groupPartners ubica cada entidad según su tipo y categoría", () => {
  const { main, sponsors, allies } = groupPartners([
    partner("a", "SPONSOR", " principal "),
    partner("b", "SPONSOR", "Premium"),
    partner("c", "SPONSOR"),
    partner("d", "SPONSOR", "Aliado"),
    partner("e", "ALIADO", "Principal"),
  ]);
  assert.deepEqual(ids(main), ["a"]);
  assert.deepEqual(ids(sponsors), ["b", "c"]);
  assert.deepEqual(ids(allies), ["d", "e"]);
});

test("los montos permanecen ocultos salvo confirmación explícita", () => {
  assert.equal(sponsorPricesPublished(""), false);
  assert.equal(sponsorPricesPublished("1"), false);
  assert.equal(sponsorPricesPublished("true"), true);
});

test("formatSoles separa los miles y sponsorMailto codifica el asunto", () => {
  assert.equal(formatSoles(5000), "S/ 5\u00a0000");
  assert.equal(sponsorMailto("a@b.pe", { level: "Premium" }), "mailto:a@b.pe?subject=Quiero%20ser%20sponsor%20Premium%20de%20Hult%20Prize%20at%20UNI%202027");
  assert.equal(sponsorMailto("a@b.pe", { person: "Ana Paz" }), "mailto:a@b.pe?subject=Para%20Ana%20Paz%3A%20Quiero%20apoyar%20Hult%20Prize%20at%20UNI%202027");
});
