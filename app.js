/**
 * Emoji text parser utility.
 * Parses curated data/*.txt files (where skin-tone / gender variants appear in
 * parentheses immediately after their base emoji) into structured JSON entries
 * without misassigning variants to the following emoji or breaking ZWJ sequences.
 */
const segmenter =
  typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("en", { granularity: "grapheme" })
    : null;

function splitGraphemes(text) {
  if (segmenter) {
    return [...segmenter.segment(text)].map((s) => s.segment);
  }
  return [...text];
}

function toUnicodeString(emoji) {
  return [...emoji]
    .map((ch) => "U+" + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0"))
    .join(" ");
}

function toHtmlEntities(emoji) {
  const cps = [...emoji].map((ch) => ch.codePointAt(0));
  return [
    cps.map((cp) => `&#${cp};`).join(""),
    cps.map((cp) => `&#x${cp.toString(16).toUpperCase()};`).join(""),
  ];
}

export function parseEmojiText(text, group = "") {
  const items = [];
  let inParens = false;
  let pendingVariants = [];

  for (const segment of splitGraphemes(text)) {
    const ch = segment.trim();
    if (!ch) continue;

    if (ch === "(") {
      inParens = true;
      pendingVariants = [];
      continue;
    }

    if (ch === ")") {
      inParens = false;
      if (items.length > 0 && pendingVariants.length > 0) {
        const parent = items[items.length - 1];
        parent.variant = [...new Set([parent.emoji, ...pendingVariants])];
      }
      pendingVariants = [];
      continue;
    }

    if (inParens) {
      pendingVariants.push(ch);
    } else {
      items.push({
        id: items.length,
        slug: "",
        unicode: toUnicodeString(ch),
        htmlEntity: toHtmlEntities(ch),
        ascii: "",
        emoticon: "",
        emoji: ch,
        name: "",
        tags: [],
        variant: [],
        group,
      });
    }
  }

  return items;
}
