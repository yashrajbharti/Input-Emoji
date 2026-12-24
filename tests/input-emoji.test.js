import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { parseEmojiText } from "../app.js";
import {
  EmojiLRUCache,
  createMemoryStorageAdapter,
  createEmojiEngine,
  searchEmojis,
  convertShortcodes,
  convertEmoticons,
  convertInlineText,
  applySkinTone,
  normalizeSkinTone,
  parseShortcut,
  matchesShortcut,
  getNativeEmojiShortcutHint,
  getEmojiData,
  getBuiltInEmojiGroups,
} from "../src/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

test("app.js parseEmojiText attaches variants to the preceding parent and preserves ZWJ clusters", () => {
  const sample = "😀👍(👍🏻👍🏼👍🏽👍🏾👍🏿)🙇(🙇🏻🙇‍♀️)😶‍🌫️";
  const parsed = parseEmojiText(sample, "Test");
  assert.equal(parsed.length, 4);
  assert.equal(parsed[0].emoji, "😀");
  assert.deepEqual(parsed[0].variant, []);
  assert.equal(parsed[1].emoji, "👍");
  assert.deepEqual(parsed[1].variant, ["👍", "👍🏻", "👍🏼", "👍🏽", "👍🏾", "👍🏿"]);
  assert.equal(parsed[2].emoji, "🙇");
  assert.deepEqual(parsed[2].variant, ["🙇", "🙇🏻", "🙇‍♀️"]);
  assert.equal(parsed[3].emoji, "😶‍🌫️");
  assert.deepEqual(parsed[3].variant, []);
});

test("all 9 generated json/*.json files are valid and conform to documented schema", () => {
  const expectedFiles = [
    "Smileys and emotions.json",
    "People.json",
    "Animals and Nature.json",
    "Food and Drink.json",
    "Travel and Places.json",
    "Activities.json",
    "Objects.json",
    "Symbols.json",
    "Flags.json",
  ];

  let total = 0;
  for (const filename of expectedFiles) {
    const filePath = path.join(ROOT, "json", filename);
    assert.ok(fs.existsSync(filePath), `Missing ${filename}`);
    const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
    assert.ok(Array.isArray(data) && data.length > 0, `${filename} must be non-empty array`);
    total += data.length;

    const first = data[0];
    for (const key of [
      "slug",
      "unicode",
      "htmlEntity",
      "emoticon",
      "emoji",
      "name",
      "tags",
      "variant",
      "group",
    ]) {
      assert.ok(key in first, `${filename} item missing key "${key}"`);
    }
    assert.equal("id" in first, false, `${filename} should not contain deprecated id field`);
    assert.equal("ascii" in first, false, `${filename} should not contain deprecated ascii field`);
    assert.ok(Array.isArray(first.unicode) && first.unicode.length > 0, `${filename} unicode must be an array`);
  }

  // Verify PR #8 duplicate check (Objects.json) and Issue #5 Unicode 16 emoji (🫩)
  const objects = JSON.parse(fs.readFileSync(path.join(ROOT, "json", "Objects.json"), "utf8"));
  const lotionEntries = objects.filter((e) => e.slug === "lotion_bottle");
  assert.equal(lotionEntries.length, 1, "Objects.json should have exactly one lotion_bottle entry");
  assert.ok(searchEmojis("🫩").some((e) => e.emoji === "🫩"), "Unicode 16 🫩 should be included");

  // Verify Issue #1 categorized txt files are complete
  const peopleTxt = fs.readFileSync(path.join(ROOT, "data", "People.txt"), "utf8");
  assert.ok(parseEmojiText(peopleTxt, "People").length > 200, "data/People.txt should be complete");
  assert.ok(fs.existsSync(path.join(ROOT, "data", "Activities.txt")), "data/Activities.txt should exist");

  assert.ok(total >= 1500, `Expected >=1500 emojis total, got ${total}`);
  assert.equal(getEmojiData().length, total);
  assert.equal(getBuiltInEmojiGroups().length, 9);
});

test("EmojiLRUCache promotes recent emojis, evicts least recently used, and serializes cleanly", () => {
  const cache = new EmojiLRUCache(3);
  cache.touch("😀");
  cache.touch("🔥");
  cache.touch("🎉");
  assert.deepEqual(cache.toArray(), ["🎉", "🔥", "😀"]);

  // Touching oldest promotes it to most-recently-used
  cache.touch("😀");
  assert.deepEqual(cache.toArray(), ["😀", "🎉", "🔥"]);

  // Adding a 4th evicts least recently used ("🔥")
  cache.touch("🚀");
  assert.deepEqual(cache.toArray(), ["🚀", "😀", "🎉"]);
  assert.equal(cache.has("🔥"), false);

  const raw = cache.serialize();
  const restored = EmojiLRUCache.deserialize(raw, 3);
  assert.deepEqual(restored.toArray(), ["🚀", "😀", "🎉"]);
});

test("Memory storage adapter stores and clears state without touching global localStorage", () => {
  const storage = createMemoryStorageAdapter();
  assert.equal(storage.get("state"), null);
  storage.set("state", { recent: ["😀"], skinTone: 3 });
  assert.deepEqual(storage.get("state"), { recent: ["😀"], skinTone: 3 });
  storage.remove("state");
  assert.equal(storage.get("state"), null);
});

test("searchEmojis matches by glyph, name, slug, tags, emoticon, and unicode", () => {
  assert.equal(searchEmojis("🎈")[0]?.emoji, "🎈");
  assert.equal(searchEmojis("balloon")[0]?.emoji, "🎈");
  assert.equal(searchEmojis(":D")[0]?.emoji, "😃");
  assert.ok(searchEmojis("thumbs up").some((e) => e.emoji === "👍"));
  assert.ok(searchEmojis("U+1F339").some((e) => e.emoji === "🌹"));
  assert.ok(searchEmojis("rose").some((e) => e.emoji === "🌹"));
});

test("convertShortcodes and convertEmoticons convert accurately without corrupting URLs or timestamps", () => {
  assert.equal(convertShortcodes("Celebrate :balloon: and :rose:!"), "Celebrate 🎈 and 🌹!");
  assert.equal(convertShortcodes(":smiley: :thumbs_up:", 3), "😃 👍🏽");
  assert.equal(convertEmoticons("Hello :D how are you :) <3"), "Hello 😃 how are you 🙂 ❤️");
  assert.equal(
    convertEmoticons("Visit https://example.com at 10:30 sharp"),
    "Visit https://example.com at 10:30 sharp"
  );

  const live = convertInlineText("Hi :balloon: ", { caretPosition: 13 });
  assert.equal(live.text, "Hi 🎈 ");
  assert.equal(live.changed, true);

  const engine = createEmojiEngine();
  const suggestion = engine.suggestShortcodes("Check :ball");
  assert.ok(suggestion);
  assert.equal(suggestion.items[0].entry.emoji, "🎈");
});

test("skin tone normalization and variant application", () => {
  assert.equal(normalizeSkinTone(0), 0);
  assert.equal(normalizeSkinTone("medium"), 3);
  assert.equal(normalizeSkinTone("dark"), 5);
  assert.equal(normalizeSkinTone("invalid"), 0);

  const thumbsUp = searchEmojis("👍")[0];
  assert.equal(applySkinTone(thumbsUp, 0), "👍");
  assert.equal(applySkinTone(thumbsUp, 1), "👍🏻");
  assert.equal(applySkinTone(thumbsUp, 3), "👍🏽");
  assert.equal(applySkinTone(thumbsUp, 5), "👍🏿");
});

test("keyboard shortcut parsing and matching", () => {
  const specs = parseShortcut("ctrl+e, meta+., ctrl+cmd+space");
  assert.equal(specs.length, 3);
  assert.equal(
    matchesShortcut({ ctrlKey: true, metaKey: false, altKey: false, shiftKey: false, key: "e", code: "KeyE" }, "ctrl+e"),
    true
  );
  assert.equal(
    matchesShortcut({ ctrlKey: false, metaKey: true, altKey: false, shiftKey: false, key: ".", code: "Period" }, "meta+."),
    true
  );
  assert.equal(
    matchesShortcut({ ctrlKey: true, metaKey: true, altKey: false, shiftKey: false, key: " ", code: "Space" }, "ctrl+cmd+space"),
    true
  );
  assert.equal(
    matchesShortcut({ ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, key: "e", code: "KeyE" }, "ctrl+e"),
    false
  );
  assert.equal(getNativeEmojiShortcutHint("mac"), "Ctrl + Cmd + Space");
  assert.equal(getNativeEmojiShortcutHint("windows"), "Win + .");
});

test("dist bundles and TypeScript declarations exist and ESM bundle imports cleanly in Node", async () => {
  const esmPath = path.join(ROOT, "dist", "input-emoji.esm.js");
  const iifePath = path.join(ROOT, "dist", "input-emoji.min.js");
  const dtsPath = path.join(ROOT, "dist", "index.d.ts");

  assert.ok(fs.existsSync(esmPath), "Missing dist/input-emoji.esm.js");
  assert.ok(fs.existsSync(iifePath), "Missing dist/input-emoji.min.js");
  assert.ok(fs.existsSync(dtsPath), "Missing dist/index.d.ts");

  const mod = await import(esmPath);
  assert.equal(typeof mod.InputEmojiElement, "function");
  assert.equal(typeof mod.createEmojiDrawer, "function");
  assert.equal(typeof mod.EmojiLRUCache, "function");
  assert.equal(mod.convertShortcodes(":balloon:"), "🎈");
});
