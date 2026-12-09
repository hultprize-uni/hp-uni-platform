import test from "node:test";
import assert from "node:assert/strict";
import { jpegPdf } from "../lib/admin/jpeg-pdf.ts";

test("el PDF incrusta la imagen y su tabla de referencias apunta a cada objeto", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x01, 0xff, 0xd9]);
  const pdf = Buffer.from(jpegPdf(jpeg, { width: 1080, height: 1440, pageWidth: 255, pageHeight: 340 }));
  const text = pdf.toString("latin1");
  assert.ok(text.startsWith("%PDF-1.4"));
  assert.ok(text.trimEnd().endsWith("%%EOF"));
  assert.ok(text.includes("/Filter /DCTDecode /Length 7"));
  assert.ok(text.includes("/MediaBox [0 0 255 340]"));
  assert.ok(pdf.includes(Buffer.from(jpeg)));

  const start = Number(text.match(/startxref\n(\d+)/)[1]);
  assert.equal(text.slice(start, start + 4), "xref");
  const offsets = [...text.slice(start).matchAll(/(\d{10}) 00000 n/g)].map((match) => Number(match[1]));
  assert.equal(offsets.length, 5);
  offsets.forEach((offset, index) => assert.ok(text.slice(offset).startsWith(`${index + 1} 0 obj`)));
});
