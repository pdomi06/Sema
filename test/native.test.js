const test = require("node:test");
const assert = require("node:assert/strict");
const { OpusEncoder } = require("@discordjs/opus");
const Database = require("better-sqlite3");

test("Opus round-trips a 20 ms stereo PCM frame", () => {
  const encoder = new OpusEncoder(48000, 2);
  const decoder = new OpusEncoder(48000, 2);
  const pcm = Buffer.alloc(960 * 2 * 2);
  pcm.writeInt16LE(16000, 400);
  const packet = encoder.encode(pcm);
  assert.ok(packet.length > 0);
  const decoded = decoder.decode(packet);
  assert.equal(decoded.length, pcm.length);
  assert.ok(decoded.some((byte) => byte !== 0));
});

test("SQLite executes an in-memory query", () => {
  const db = new Database(":memory:");
  try {
    assert.equal(db.prepare("SELECT 1").pluck().get(), 1);
  } finally {
    db.close();
  }
});
