import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT, "data");
const JSON_DIR = path.join(ROOT, "json");
const SRC_DIR = path.join(ROOT, "src");

const emojibaseData = JSON.parse(
  fs.readFileSync(
    path.join(ROOT, "node_modules/emojibase-data/en/data.json"),
    "utf8"
  )
);
const emojibaseShortcodes = JSON.parse(
  fs.readFileSync(
    path.join(ROOT, "node_modules/emojibase-data/en/shortcodes/emojibase.json"),
    "utf8"
  )
);
const cldrShortcodes = JSON.parse(
  fs.readFileSync(
    path.join(ROOT, "node_modules/emojibase-data/en/shortcodes/cldr.json"),
    "utf8"
  )
);
const githubShortcodes = JSON.parse(
  fs.readFileSync(
    path.join(ROOT, "node_modules/emojibase-data/en/shortcodes/github.json"),
    "utf8"
  )
);

const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });

/**
 * Strip variation selector FE0F for fuzzy lookup across datasets.
 */
function stripFE0F(str) {
  return str.replace(/\uFE0F/g, "");
}

/**
 * Convert an emoji string into Unicode code point notation, e.g. "U+1F44D".
 */
function toUnicodeString(emoji) {
  return [...emoji]
    .map((ch) => "U+" + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0"))
    .join(" ");
}

/**
 * Convert an emoji string into decimal and hexadecimal HTML entities.
 */
function toHtmlEntities(emoji) {
  const cps = [...emoji].map((ch) => ch.codePointAt(0));
  const dec = cps.map((cp) => `&#${cp};`).join("");
  const hex = cps
    .map((cp) => `&#x${cp.toString(16).toUpperCase()};`)
    .join("");
  return [dec, hex];
}

/**
 * Parse a curated data/*.txt file into [{ emoji, variants }] entries.
 * Correctly attaches parenthesized variants to the immediately preceding emoji
 * using Intl.Segmenter so ZWJ sequences, flags, and skin tones stay intact.
 */
export function parseEmojiText(text) {
  const entries = [];
  let inParens = false;
  let currentVariants = [];

  for (const { segment } of segmenter.segment(text)) {
    const ch = segment.trim();
    if (!ch) continue;

    if (ch === "(") {
      inParens = true;
      currentVariants = [];
      continue;
    }

    if (ch === ")") {
      inParens = false;
      if (entries.length > 0 && currentVariants.length > 0) {
        const parent = entries[entries.length - 1];
        // Include base emoji first followed by unique variants (matches README schema)
        const combined = [parent.emoji, ...currentVariants];
        parent.variants = [...new Set(combined)];
      }
      currentVariants = [];
      continue;
    }

    if (inParens) {
      currentVariants.push(ch);
    } else {
      entries.push({ emoji: ch, variants: [] });
    }
  }

  return entries;
}

// Build fast lookup maps from emojibase
const byEmoji = new Map();
const byStripped = new Map();

for (const item of emojibaseData) {
  if (!item.emoji) continue;
  byEmoji.set(item.emoji, item);
  byStripped.set(stripFE0F(item.emoji), item);
  if (Array.isArray(item.skins)) {
    for (const skin of item.skins) {
      if (!byEmoji.has(skin.emoji)) byEmoji.set(skin.emoji, skin);
      if (!byStripped.has(stripFE0F(skin.emoji))) {
        byStripped.set(stripFE0F(skin.emoji), skin);
      }
    }
  }
}

function getShortcodesForHex(hexcode, fallbackName) {
  const set = new Set();
  const add = (val) => {
    if (!val) return;
    if (Array.isArray(val)) {
      for (const v of val) set.add(String(v).toLowerCase());
    } else {
      set.add(String(val).toLowerCase());
    }
  };

  if (hexcode) {
    add(githubShortcodes[hexcode]);
    add(emojibaseShortcodes[hexcode]);
    add(cldrShortcodes[hexcode]);
    const noFe0f = hexcode.replace(/-FE0F/g, "");
    add(githubShortcodes[noFe0f]);
    add(emojibaseShortcodes[noFe0f]);
    add(cldrShortcodes[noFe0f]);
  }

  if (fallbackName) {
    const slug = fallbackName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    if (slug) set.add(slug);
  }

  return [...set];
}

// Explicit emoticon overrides aligned with README examples (:D -> 😃, etc.)
const EMOTICON_OVERRIDES = new Map([
  ["😃", ":D"],
  ["😀", ":-D"],
  ["🙂", ":)"],
  ["😊", "^_^"],
  ["😉", ";)"],
  ["😢", ":("],
  ["😭", ":'("],
  ["😛", ":P"],
  ["😜", ";P"],
  ["😮", ":O"],
  ["😐", ":|"],
  ["😘", ":*"],
  ["❤️", "<3"],
  ["💔", "</3"],
  ["😎", "B)"],
  ["😈", ">:)"],
  ["😕", ":/"],
  ["😠", ">:("],
]);

const CLAIMED_EMOTICONS = new Set(EMOTICON_OVERRIDES.values());

// Also load any existing custom tags from pre-existing json files so we never lose curated metadata
const existingMeta = new Map();
for (const file of fs.readdirSync(JSON_DIR)) {
  if (!file.endsWith(".json")) continue;
  const full = path.join(JSON_DIR, file);
  const raw = fs.readFileSync(full, "utf8").trim();
  if (!raw) continue;
  try {
    const arr = JSON.parse(raw);
    for (const item of arr) {
      if (item && item.emoji) {
        existingMeta.set(stripFE0F(item.emoji), item);
      }
    }
  } catch {
    // ignore empty/invalid files
  }
}

function buildEntry(emojiChar, explicitVariants, groupName, idRef) {
  const stripped = stripFE0F(emojiChar);
  const eb = byEmoji.get(emojiChar) || byStripped.get(stripped);
  const prev = existingMeta.get(stripped);

  const name = eb?.label || prev?.name || stripped;
  const shortcodes = getShortcodesForHex(eb?.hexcode, name);
  const slug =
    shortcodes[0] ||
    prev?.slug ||
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");

  // Determine emoticon string (primary ASCII emoticon)
  let emoticon = EMOTICON_OVERRIDES.get(emojiChar) || "";
  if (!emoticon && eb?.emoticon) {
    const candidate = Array.isArray(eb.emoticon) ? eb.emoticon[0] : eb.emoticon;
    if (candidate && !CLAIMED_EMOTICONS.has(candidate)) {
      emoticon = candidate;
    }
  }
  if (!emoticon && prev?.emoticon && !CLAIMED_EMOTICONS.has(prev.emoticon)) {
    emoticon = prev.emoticon;
  }

  // Merge tags from emojibase, existing metadata, and name tokens
  const tagSet = new Set();
  if (Array.isArray(eb?.tags)) {
    for (const t of eb.tags) tagSet.add(String(t).toLowerCase());
  }
  if (Array.isArray(prev?.tags)) {
    for (const t of prev.tags) tagSet.add(String(t).toLowerCase());
  }
  for (const sc of shortcodes) {
    tagSet.add(sc.replace(/_/g, " "));
  }
  // Add emoticon variants from emojibase if multiple
  const ascii = emoticon;

  // Determine skin-tone / gender variants
  let variant = [];
  if (explicitVariants && explicitVariants.length > 0) {
    variant = explicitVariants;
  } else if (Array.isArray(eb?.skins) && eb.skins.length > 0) {
    // Prefer single-tone skins (tone 1..5) for standard skin-tone selector compatibility
    const singleSkins = eb.skins
      .filter((s) => typeof s.tone === "number")
      .sort((a, b) => a.tone - b.tone)
      .map((s) => s.emoji);
    if (singleSkins.length > 0) {
      variant = [emojiChar, ...singleSkins];
    }
  }

  return {
    id: idRef.next++,
    slug,
    shortcodes,
    unicode: toUnicodeString(emojiChar),
    htmlEntity: toHtmlEntities(emojiChar),
    ascii,
    emoticon,
    emoji: emojiChar,
    name,
    tags: [...tagSet],
    variant,
    group: groupName,
  };
}

const GROUP_CONFIG = [
  { group: "Smileys and emotions", file: "Smileys and emotions.txt", icon: "😀", ebGroups: [0] },
  { group: "People", file: "People.txt", icon: "🙋", ebGroups: [1] },
  { group: "Animals and Nature", file: "Animals and Nature.txt", icon: "🌿", ebGroups: [3] },
  { group: "Food and Drink", file: "Food and Drink.txt", icon: "🍕", ebGroups: [4] },
  { group: "Travel and Places", file: "Travel and Places.txt", icon: "✈️", ebGroups: [5] },
  { group: "Activities", file: null, icon: "🎈", ebGroups: [6] },
  { group: "Objects", file: "Objects.txt", icon: "💡", ebGroups: [7] },
  { group: "Symbols", file: "Symbols.txt", icon: "❤️", ebGroups: [8] },
  { group: "Flags", file: "Flags.txt", icon: "🏁", ebGroups: [9] },
];

function main() {
  fs.mkdirSync(JSON_DIR, { recursive: true });
  fs.mkdirSync(SRC_DIR, { recursive: true });

  const idRef = { next: 0 };
  const seenGlobally = new Set();
  const groupPayloads = [];

  // First pass: collect emojis already present in curated data/*.txt files
  // so group-fill passes don't duplicate emojis across groups (e.g., hands already in Smileys)
  const curatedByGroup = new Map();
  const curatedStrippedAll = new Set();

  for (const cfg of GROUP_CONFIG) {
    if (!cfg.file) {
      curatedByGroup.set(cfg.group, []);
      continue;
    }
    const txtPath = path.join(DATA_DIR, cfg.file);
    const rawText = fs.readFileSync(txtPath, "utf8");
    const parsed = parseEmojiText(rawText);
    curatedByGroup.set(cfg.group, parsed);
    for (const item of parsed) {
      curatedStrippedAll.add(stripFE0F(item.emoji));
    }
  }

  for (const cfg of GROUP_CONFIG) {
    const entries = [];
    const seenInGroup = new Set();

    // 1. Add all curated emojis from data/*.txt in exact curated order
    for (const item of curatedByGroup.get(cfg.group) || []) {
      const key = stripFE0F(item.emoji);
      if (seenInGroup.has(key)) continue;
      seenInGroup.add(key);
      seenGlobally.add(key);
      entries.push(buildEntry(item.emoji, item.variants, cfg.group, idRef));
    }

    // 2. Supplement People and Activities (plus any missing standard Unicode emojis) from emojibase
    if (cfg.group === "People" || cfg.group === "Activities") {
      const extras = emojibaseData
        .filter((e) => cfg.ebGroups.includes(e.group) && e.emoji && e.order != null)
        .sort((a, b) => a.order - b.order);

      for (const eb of extras) {
        const key = stripFE0F(eb.emoji);
        if (seenInGroup.has(key) || curatedStrippedAll.has(key) || seenGlobally.has(key)) {
          continue;
        }
        seenInGroup.add(key);
        seenGlobally.add(key);
        entries.push(buildEntry(eb.emoji, [], cfg.group, idRef));
      }
    }

    // Write full structured JSON file to json/<group>.json
    const jsonPath = path.join(JSON_DIR, `${cfg.group}.json`);
    fs.writeFileSync(jsonPath, JSON.stringify(entries, null, 2) + "\n", "utf8");

    groupPayloads.push({
      group: cfg.group,
      icon: cfg.icon,
      count: entries.length,
      entries,
    });

    console.log(
      `Generated json/${cfg.group}.json (${entries.length} emojis, ${
        entries.filter((e) => e.variant.length > 0).length
      } with variants)`
    );
  }

  // Generate compact JS data module for zero-runtime-fetch bundling
  // Compact tuple encoding keeps bundle size lightweight while reconstructing the full README JSON schema at runtime!
  const compactGroups = groupPayloads.map((g) => ({
    group: g.group,
    icon: g.icon,
    items: g.entries.map((e) => [
      e.id,
      e.emoji,
      e.slug,
      e.name,
      e.tags.slice(0, 10),
      e.emoticon || "",
      e.variant.length > 0 ? e.variant : 0,
      e.shortcodes.length > 1 ? e.shortcodes.slice(0, 5) : 0,
    ]),
  }));

  const dataModule = `// Auto-generated by scripts/build-emoji-data.js — do not edit manually.
export const EMOJI_GROUPS_COMPACT = ${JSON.stringify(compactGroups)};

function toUnicode(emoji) {
  return [...emoji]
    .map((ch) => "U+" + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0"))
    .join(" ");
}

function toHtmlEntity(emoji) {
  const cps = [...emoji].map((ch) => ch.codePointAt(0));
  return [
    cps.map((cp) => \`&#\${cp};\`).join(""),
    cps.map((cp) => \`&#x\${cp.toString(16).toUpperCase()};\`).join(""),
  ];
}

let cachedData = null;

/**
 * Expand compact bundled data into full structured EmojiEntry objects matching the documented JSON schema.
 */
export function getBuiltInEmojiGroups() {
  if (cachedData) return cachedData;
  cachedData = EMOJI_GROUPS_COMPACT.map(({ group, icon, items }) => ({
    group,
    icon,
    emojis: items.map(([id, emoji, slug, name, tags, emoticon, variant, shortcodes]) => ({
      id,
      slug,
      shortcodes: Array.isArray(shortcodes) ? shortcodes : [slug],
      unicode: toUnicode(emoji),
      htmlEntity: toHtmlEntity(emoji),
      ascii: emoticon,
      emoticon,
      emoji,
      name,
      tags,
      variant: Array.isArray(variant) ? variant : [],
      group,
    })),
  }));
  return cachedData;
}
`;

  fs.writeFileSync(path.join(SRC_DIR, "emoji-data.js"), dataModule, "utf8");
  console.log(
    `Generated src/emoji-data.js (${idRef.next} total emojis across ${groupPayloads.length} groups)`
  );
}

main();
