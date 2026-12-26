const test = require("node:test");
const assert = require("node:assert/strict");
const Genius = require("genius-lyrics");

test("/lyrics parses Genius HTML and respects Discord's size limit", async (t) => {
  // Avoid starting the bot or loading local credentials.
  const index = require.resolve("../index.js");
  const queue = { songs: [{ name: "Fixture" }] };
  require.cache[index] = {
    loaded: true,
    exports: { client: { distube: { getQueue: () => queue } } },
  };
  t.mock.method(require("dotenv"), "config", () => ({}));
  process.env.GENIUS_API = "fixture";
  process.env.DEF_COLOR = "#123456";

  let html;
  const calls = [];
  const { request } = new Genius.Client();
  t.mock.method(request.constructor.prototype, "get", (path) => {
    calls.push(path);
    if (path === "/search?q=fixture") {
      const result = {
        url: "https://example.invalid/song",
        primary_artist: {},
      };
      return JSON.stringify({ response: { hits: [{ type: "song", result }] } });
    }
    return html;
  });

  const command = require("../commands/music/lyrics.js");
  assert.equal(command.data.name, "lyrics");
  for (const [body, expected] of [
    ["A &amp; B<br><b>C</b>", "A & B\nC\nD"],
    ["x".repeat(4096), `${"x".repeat(4093)}...`],
  ]) {
    html = `<div id="lyrics-root"><div data-lyrics-container="true">${body}</div>
      <div>ignored</div><div data-lyrics-container="true">D</div></div>`;
    const replies = [];
    await command.execute({
      reply: (message) => Promise.resolve(replies.push(message)),
      editReply: (message) => Promise.resolve(replies.push(message)),
    });
    assert.deepEqual(calls.splice(0), [
      "/search?q=fixture",
      "https://example.invalid/song",
    ]);
    assert.equal(replies[0].ephemeral, true);
    assert.equal(replies[1].embeds[0].data.description, expected);
  }
});
