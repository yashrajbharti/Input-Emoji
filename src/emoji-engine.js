import { getBuiltInEmojiGroups } from "./emoji-data.js";

export const SKIN_TONES = [
  { index: 0, id: "default", label: "Default", modifier: "", swatch: "#ffca28" },
  { index: 1, id: "light", label: "Light", modifier: "\u{1F3FB}", swatch: "#f7d7c4" },
  { index: 2, id: "medium-light", label: "Medium-Light", modifier: "\u{1F3FC}", swatch: "#d8b094" },
  { index: 3, id: "medium", label: "Medium", modifier: "\u{1F3FD}", swatch: "#bb9167" },
  { index: 4, id: "medium-dark", label: "Medium-Dark", modifier: "\u{1F3FE}", swatch: "#8e562e" },
  { index: 5, id: "dark", label: "Dark", modifier: "\u{1F3FF}", swatch: "#5d3a29" },
];

const SKIN_TONE_BY_NAME = new Map(SKIN_TONES.map((t) => [t.id, t.index]));

export function normalizeSkinTone(value) {
  if (value === null || value === undefined || value === "") return 0;
  if (typeof value === "number" && Number.isInteger(value)) {
    return value >= 0 && value <= 5 ? value : 0;
  }
  const str = String(value).trim().toLowerCase();
  if (/^[0-5]$/.test(str)) return Number(str);
  return SKIN_TONE_BY_NAME.has(str) ? SKIN_TONE_BY_NAME.get(str) : 0;
}

export function stripVariationSelectors(str) {
  return String(str || "").replace(/\uFE0F/g, "");
}

/**
 * Resolve the emoji glyph for an entry given a global skin tone index (0..5).
 */
export function applySkinTone(entry, toneIndex = 0) {
  if (!entry) return "";
  const idx = normalizeSkinTone(toneIndex);
  if (idx === 0 || !Array.isArray(entry.variant) || entry.variant.length === 0) {
    return entry.emoji;
  }
  const modifier = SKIN_TONES[idx].modifier;
  const match = entry.variant.find((v) => v.includes(modifier));
  return match || entry.emoji;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeCustomGroups(customData) {
  if (!Array.isArray(customData) || customData.length === 0) {
    return getBuiltInEmojiGroups();
  }

  // Already grouped: [{ group, icon, emojis: [...] }]
  if (customData[0] && Array.isArray(customData[0].emojis)) {
    return customData;
  }

  // Flat array of EmojiEntry objects: group by entry.group
  const byGroup = new Map();
  for (const item of customData) {
    if (!item || !item.emoji) continue;
    const g = item.group || "Other";
    if (!byGroup.has(g)) {
      byGroup.set(g, { group: g, icon: item.emoji, emojis: [] });
    }
    byGroup.get(g).emojis.push({
      slug: item.slug || "",
      shortcodes: Array.isArray(item.shortcodes)
        ? item.shortcodes
        : item.slug
        ? [item.slug]
        : [],
      unicode: Array.isArray(item.unicode)
        ? item.unicode
        : item.unicode
        ? String(item.unicode).split(/\s+/).filter(Boolean)
        : [],
      htmlEntity: Array.isArray(item.htmlEntity) ? item.htmlEntity : [],
      emoticon: item.emoticon || "",
      emoji: item.emoji,
      name: item.name || item.slug || item.emoji,
      tags: Array.isArray(item.tags) ? item.tags : [],
      variant: Array.isArray(item.variant) ? item.variant : [],
      group: g,
    });
  }
  return Array.from(byGroup.values());
}

/**
 * Create an indexed EmojiEngine supporting search, shortcode/emoticon conversion,
 * autocomplete suggestions, and variant/skin-tone lookup.
 */
export function createEmojiEngine(customData = null) {
  const groups = normalizeCustomGroups(customData);
  const all = [];
  const byEmoji = new Map();
  const byShortcode = new Map();
  const byEmoticon = new Map();

  for (const grp of groups) {
    for (const entry of grp.emojis) {
      all.push(entry);
      byEmoji.set(entry.emoji, entry);
      byEmoji.set(stripVariationSelectors(entry.emoji), entry);

      if (Array.isArray(entry.variant)) {
        for (const v of entry.variant) {
          if (!byEmoji.has(v)) byEmoji.set(v, entry);
          const sv = stripVariationSelectors(v);
          if (!byEmoji.has(sv)) byEmoji.set(sv, entry);
        }
      }

      const codes = Array.isArray(entry.shortcodes) && entry.shortcodes.length
        ? entry.shortcodes
        : entry.slug
        ? [entry.slug]
        : [];
      for (const code of codes) {
        const key = String(code).toLowerCase();
        if (key && !byShortcode.has(key)) {
          byShortcode.set(key, entry);
        }
      }

      const emo = entry.emoticon;
      if (emo && !byEmoticon.has(emo)) {
        byEmoticon.set(emo, entry);
      }
    }
  }

  // Sort emoticons longest-first so ":'(" matches before ":("
  const sortedEmoticons = Array.from(byEmoticon.keys()).sort((a, b) => b.length - a.length);
  const emoticonPattern =
    sortedEmoticons.length > 0
      ? new RegExp(
          `(^|\\s)(${sortedEmoticons.map(escapeRegExp).join("|")})(?=\\s|$)`,
          "g"
        )
      : null;

  function getByEmoji(emojiChar) {
    if (!emojiChar) return null;
    return byEmoji.get(emojiChar) || byEmoji.get(stripVariationSelectors(emojiChar)) || null;
  }

  function getByShortcode(code) {
    if (!code) return null;
    const clean = String(code).replace(/^:|:$/g, "").trim().toLowerCase();
    return byShortcode.get(clean) || null;
  }

  function getByEmoticon(emoticon) {
    if (!emoticon) return null;
    return byEmoticon.get(String(emoticon).trim()) || null;
  }

  /**
   * Search emojis by glyph, name, slug/shortcode, tags, emoticon, or unicode.
   */
  function search(query, options = {}) {
    const raw = String(query || "").trim();
    const { group = null, limit = 120 } = options;
    const source = group
      ? groups.find((g) => g.group === group)?.emojis || []
      : all;

    if (!raw) return source.slice(0, limit);

    const q = raw.toLowerCase();
    const cleanCode = q.replace(/^:|:$/g, "");
    const stripped = stripVariationSelectors(raw);
    const scored = [];

    for (let idx = 0; idx < source.length; idx++) {
      const entry = source[idx];
      let score = 0;
      const unicodeJoined = Array.isArray(entry.unicode)
        ? entry.unicode.join(" ").toLowerCase()
        : String(entry.unicode || "").toLowerCase();

      if (
        entry.emoji === raw ||
        stripVariationSelectors(entry.emoji) === stripped ||
        (Array.isArray(entry.variant) && entry.variant.includes(raw))
      ) {
        score = 100;
      } else if (entry.emoticon && entry.emoticon.toLowerCase() === q) {
        score = 95;
      } else if (
        entry.slug === cleanCode ||
        (entry.shortcodes && entry.shortcodes.includes(cleanCode))
      ) {
        score = 90;
      } else if (entry.name.toLowerCase() === q) {
        score = 88;
      } else if (
        entry.name.toLowerCase().startsWith(q) ||
        entry.slug.startsWith(cleanCode) ||
        (entry.shortcodes && entry.shortcodes.some((s) => s.startsWith(cleanCode)))
      ) {
        score = 75;
      } else if (entry.name.toLowerCase().includes(q)) {
        score = 60;
      } else if (entry.tags && entry.tags.some((t) => t === q || t.startsWith(q))) {
        score = 50;
      } else if (entry.tags && entry.tags.some((t) => t.includes(q))) {
        score = 35;
      } else if (unicodeJoined.includes(q)) {
        score = 30;
      }

      if (score > 0) {
        scored.push({ entry, score, idx });
      }
    }

    scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
    return scored.slice(0, limit).map((s) => s.entry);
  }

  /**
   * Convert :shortcode: sequences (e.g. ":balloon:", ":rose:", ":smiley:") into emojis.
   */
  function convertShortcodes(text, skinTone = 0) {
    if (typeof text !== "string" || !text.includes(":")) return text;
    return text.replace(/:([a-zA-Z0-9_+-]+):/g, (match, code) => {
      const entry = byShortcode.get(code.toLowerCase());
      return entry ? applySkinTone(entry, skinTone) : match;
    });
  }

  /**
   * Convert standalone ASCII emoticons (e.g. ":D", ":)", "<3") into emojis.
   */
  function convertEmoticons(text, skinTone = 0) {
    if (typeof text !== "string" || !emoticonPattern) return text;
    return text.replace(emoticonPattern, (match, prefix, emo) => {
      const entry = byEmoticon.get(emo);
      return entry ? `${prefix}${applySkinTone(entry, skinTone)}` : match;
    });
  }

  /**
   * Convert both :shortcodes: and standalone emoticons, preserving caret index if provided.
   */
  function convertInlineText(text, options = {}) {
    const {
      shortcodes = true,
      emoticons = true,
      skinTone = 0,
      caretPosition = null,
    } = options;

    if (typeof text !== "string") {
      return { text, caretPosition, changed: false };
    }

    const convertChunk = (str) => {
      let out = str;
      if (shortcodes) out = convertShortcodes(out, skinTone);
      if (emoticons) out = convertEmoticons(out, skinTone);
      return out;
    };

    if (typeof caretPosition === "number" && caretPosition >= 0 && caretPosition <= text.length) {
      // Only convert emoticons that have a trailing boundary (e.g. user typed space after ":D")
      // while always converting completed ":shortcode:" immediately.
      const before = text.slice(0, caretPosition);
      const after = text.slice(caretPosition);
      let convertedBefore = before;
      if (shortcodes) {
        convertedBefore = convertShortcodes(convertedBefore, skinTone);
      }
      if (emoticons && /\s$/.test(convertedBefore)) {
        convertedBefore = convertEmoticons(convertedBefore, skinTone);
      }
      const nextText = convertedBefore + after;
      return {
        text: nextText,
        caretPosition: convertedBefore.length,
        changed: nextText !== text,
      };
    }

    const nextText = convertChunk(text);
    return {
      text: nextText,
      caretPosition: nextText.length,
      changed: nextText !== text,
    };
  }

  /**
   * Return autocomplete suggestions for a partial ":query" typed before the caret.
   */
  function suggestShortcodes(textBeforeCaret, limit = 6) {
    if (typeof textBeforeCaret !== "string") return null;
    const match = textBeforeCaret.match(/(?:^|\s):([a-zA-Z0-9_+-]{2,})$/);
    if (!match) return null;
    const query = match[1].toLowerCase();
    const matches = [];
    for (let idx = 0; idx < all.length; idx++) {
      const entry = all[idx];
      const codes = entry.shortcodes || [entry.slug];
      const matchedCode = codes.find((c) => c.startsWith(query)) ||
        codes.find((c) => c.includes(query));
      if (matchedCode) {
        matches.push({
          entry,
          shortcode: matchedCode,
          exactPrefix: matchedCode.startsWith(query),
          idx,
        });
      }
    }
    matches.sort(
      (a, b) =>
        Number(b.exactPrefix) - Number(a.exactPrefix) ||
        a.shortcode.length - b.shortcode.length ||
        a.idx - b.idx
    );
    const items = matches.slice(0, limit);
    if (items.length === 0) return null;
    return {
      token: `:${match[1]}`,
      startIndex: textBeforeCaret.length - match[1].length - 1,
      items,
    };
  }

  return {
    groups,
    all,
    getByEmoji,
    getByShortcode,
    getByEmoticon,
    search,
    convertShortcodes,
    convertEmoticons,
    convertInlineText,
    suggestShortcodes,
  };
}

let defaultEngine = null;

export function getDefaultEmojiEngine() {
  if (!defaultEngine) {
    defaultEngine = createEmojiEngine();
  }
  return defaultEngine;
}

export function searchEmojis(query, options) {
  return getDefaultEmojiEngine().search(query, options);
}

export function convertShortcodes(text, skinTone = 0) {
  return getDefaultEmojiEngine().convertShortcodes(text, skinTone);
}

export function convertEmoticons(text, skinTone = 0) {
  return getDefaultEmojiEngine().convertEmoticons(text, skinTone);
}

export function convertInlineText(text, options) {
  return getDefaultEmojiEngine().convertInlineText(text, options);
}

export function getEmojiData() {
  return getDefaultEmojiEngine().all;
}
