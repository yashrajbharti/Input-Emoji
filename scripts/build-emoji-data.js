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
const emojibaseMessages = JSON.parse(
  fs.readFileSync(
    path.join(ROOT, "node_modules/emojibase-data/en/messages.json"),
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

const subgroupNameByOrder = new Map(
  (emojibaseMessages.subgroups || []).map((sg) => [sg.order, sg.message])
);

const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });

function stripFE0F(str) {
  return str.replace(/\uFE0F/g, "");
}

/**
 * Convert an emoji string into an array of Unicode code points, e.g. ["U+1F44D"].
 */
function toUnicodeArray(emoji) {
  return [...emoji].map(
    (ch) => "U+" + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")
  );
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
        parent.variants = [...new Set([parent.emoji, ...currentVariants])];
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

function buildEntry(emojiChar, explicitVariants, groupName) {
  const stripped = stripFE0F(emojiChar);
  const eb = byEmoji.get(emojiChar) || byStripped.get(stripped);

  const name = eb?.label || stripped;
  const shortcodes = getShortcodesForHex(eb?.hexcode, name);
  const slug =
    shortcodes[0] ||
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");

  let emoticon = EMOTICON_OVERRIDES.get(emojiChar) || "";
  if (!emoticon && eb?.emoticon) {
    const candidate = Array.isArray(eb.emoticon) ? eb.emoticon[0] : eb.emoticon;
    if (candidate && !CLAIMED_EMOTICONS.has(candidate)) {
      emoticon = candidate;
    }
  }

  // Include subgroup text in tags (per Issue #5 decision)
  const tagSet = new Set();
  if (eb?.subgroup !== undefined && subgroupNameByOrder.has(eb.subgroup)) {
    tagSet.add(subgroupNameByOrder.get(eb.subgroup).toLowerCase());
  }
  if (Array.isArray(eb?.tags)) {
    for (const t of eb.tags) tagSet.add(String(t).toLowerCase());
  }
  for (const sc of shortcodes) {
    tagSet.add(sc.replace(/_/g, " "));
  }

  let variant = [];
  if (explicitVariants && explicitVariants.length > 0) {
    variant = explicitVariants;
  } else if (Array.isArray(eb?.skins) && eb.skins.length > 0) {
    const singleSkins = eb.skins
      .filter((s) => typeof s.tone === "number")
      .sort((a, b) => a.tone - b.tone)
      .map((s) => s.emoji);
    if (singleSkins.length > 0) {
      variant = [emojiChar, ...singleSkins];
    }
  }

  // Final schema aligned with Issue #5 & PR #8 decisions:
  // - dropped `id` and `ascii`
  // - `unicode` is an array of code points
  // - subgroup name included in `tags`
  return {
    slug,
    unicode: toUnicodeArray(emojiChar),
    htmlEntity: toHtmlEntities(emojiChar),
    emoticon,
    emoji: emojiChar,
    name,
    tags: [...tagSet],
    variant,
    group: groupName,
    _shortcodes: shortcodes,
  };
}

function serializeTxtEntries(entries) {
  return entries
    .map((e) => {
      if (e.variant && e.variant.length > 1) {
        const rest = e.variant.slice(1).join("");
        return `${e.emoji}(${rest})`;
      }
      return e.emoji;
    })
    .join(" ");
}

const GROUP_CONFIG = [
  { group: "Smileys and emotions", file: "Smileys and emotions.txt", icon: "😀", ebGroups: [0], updateTxt: false },
  { group: "People", file: "People.txt", icon: "🙋", ebGroups: [1], updateTxt: true },
  { group: "Animals and Nature", file: "Animals and Nature.txt", icon: "🌿", ebGroups: [3], updateTxt: false },
  { group: "Food and Drink", file: "Food and Drink.txt", icon: "🍕", ebGroups: [4], updateTxt: false },
  { group: "Travel and Places", file: "Travel and Places.txt", icon: "✈️", ebGroups: [5], updateTxt: false },
  { group: "Activities", file: "Activities.txt", icon: "🎈", ebGroups: [6], updateTxt: true },
  { group: "Objects", file: "Objects.txt", icon: "💡", ebGroups: [7], updateTxt: false },
  { group: "Symbols", file: "Symbols.txt", icon: "❤️", ebGroups: [8], updateTxt: false },
  { group: "Flags", file: "Flags.txt", icon: "🏁", ebGroups: [9], updateTxt: false },
];

function main() {
  fs.mkdirSync(JSON_DIR, { recursive: true });
  fs.mkdirSync(SRC_DIR, { recursive: true });

  const curatedByGroup = new Map();
  const curatedStrippedAll = new Set();

  for (const cfg of GROUP_CONFIG) {
    const txtPath = path.join(DATA_DIR, cfg.file);
    if (!fs.existsSync(txtPath)) {
      curatedByGroup.set(cfg.group, []);
      continue;
    }
    const rawText = fs.readFileSync(txtPath, "utf8");
    const parsed = parseEmojiText(rawText);
    curatedByGroup.set(cfg.group, parsed);
    for (const item of parsed) {
      curatedStrippedAll.add(stripFE0F(item.emoji));
    }
  }

  const seenGlobally = new Set();
  const groupPayloads = [];
  let totalCount = 0;

  for (const cfg of GROUP_CONFIG) {
    const entries = [];
    const seenInGroup = new Set();

    // 1. Preserve curated Google Chat order from data/*.txt first
    for (const item of curatedByGroup.get(cfg.group) || []) {
      const key = stripFE0F(item.emoji);
      if (seenInGroup.has(key)) continue;
      seenInGroup.add(key);
      seenGlobally.add(key);
      entries.push(buildEntry(item.emoji, item.variants, cfg.group));
    }

    // 2. Append any remaining / newer Unicode 16+ emojis for this group
    const extras = emojibaseData
      .filter((e) => cfg.ebGroups.includes(e.group) && e.emoji && e.order != null)
      .sort((a, b) => a.order - b.order);

    for (const eb of extras) {
      const key = stripFE0F(eb.emoji);
      if (seenInGroup.has(key) || curatedStrippedAll.has(key) || seenGlobally.has(key)) {
        continue;
      }
      // For groups with already-complete txt lists, include Unicode 16+ additions (like 🫩);
      // for People and Activities, include full Unicode set so categories are complete.
      const includeAll = cfg.group === "People" || cfg.group === "Activities";
      if (!includeAll && (eb.version || 0) < 16) continue;

      seenInGroup.add(key);
      seenGlobally.add(key);
      entries.push(buildEntry(eb.emoji, [], cfg.group));
    }

    // Complete People.txt & Activities.txt so all data/*.txt files satisfy Issue #1
    if (cfg.updateTxt) {
      fs.writeFileSync(
        path.join(DATA_DIR, cfg.file),
        serializeTxtEntries(entries) + "\n",
        "utf8"
      );
    }

    // Write clean JSON file without internal _shortcodes helper field
    const publicJson = entries.map(({ _shortcodes, ...rest }) => rest);
    fs.writeFileSync(
      path.join(JSON_DIR, `${cfg.group}.json`),
      JSON.stringify(publicJson, null, 2) + "\n",
      "utf8"
    );

    totalCount += entries.length;
    groupPayloads.push({ group: cfg.group, icon: cfg.icon, entries });

    console.log(
      `Generated json/${cfg.group}.json (${entries.length} emojis, ${
        entries.filter((e) => e.variant.length > 0).length
      } with variants)`
    );
  }

  // Generate compact bundled JS module reconstructing the exact public JSON schema
  const compactGroups = groupPayloads.map((g) => ({
    group: g.group,
    icon: g.icon,
    items: g.entries.map((e) => [
      e.emoji,
      e.slug,
      e.name,
      e.tags.slice(0, 10),
      e.emoticon || "",
      e.variant.length > 0 ? e.variant : 0,
      e._shortcodes.length > 1 ? e._shortcodes.slice(0, 5) : 0,
    ]),
  }));

  const dataModule = `// Auto-generated by scripts/build-emoji-data.js — do not edit manually.
export const EMOJI_GROUPS_COMPACT = ${JSON.stringify(compactGroups)};

function toUnicodeArray(emoji) {
  return [...emoji].map(
    (ch) => "U+" + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")
  );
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
 * Expand compact bundled data into structured EmojiEntry objects matching json/*.json.
 */
export function getBuiltInEmojiGroups() {
  if (cachedData) return cachedData;
  cachedData = EMOJI_GROUPS_COMPACT.map(({ group, icon, items }) => ({
    group,
    icon,
    emojis: items.map(([emoji, slug, name, tags, emoticon, variant, shortcodes]) => ({
      slug,
      shortcodes: Array.isArray(shortcodes) ? shortcodes : [slug],
      unicode: toUnicodeArray(emoji),
      htmlEntity: toHtmlEntity(emoji),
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
    `Generated src/emoji-data.js (${totalCount} total emojis across ${groupPayloads.length} groups)`
  );
}

main();
