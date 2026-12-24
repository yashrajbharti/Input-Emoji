const KEY_ALIASES = {
  ".": ".",
  period: ".",
  dot: ".",
  space: " ",
  spacebar: " ",
  esc: "escape",
  escape: "escape",
  enter: "enter",
  return: "enter",
};

/**
 * Parse a shortcut specification like "ctrl+e", "meta+.", or "ctrl+cmd+space"
 * (comma-separated for multiple bindings) into normalized match objects.
 */
export function parseShortcut(shortcutString) {
  if (!shortcutString || typeof shortcutString !== "string") return [];
  return shortcutString
    .split(",")
    .map((combo) => combo.trim())
    .filter(Boolean)
    .map((combo) => {
      const parts = combo
        .toLowerCase()
        .split("+")
        .map((p) => p.trim())
        .filter(Boolean);

      const spec = {
        ctrl: false,
        meta: false,
        alt: false,
        shift: false,
        key: "",
        raw: combo,
      };

      for (const part of parts) {
        if (part === "ctrl" || part === "control") spec.ctrl = true;
        else if (part === "meta" || part === "cmd" || part === "command" || part === "win" || part === "super") {
          spec.meta = true;
        } else if (part === "alt" || part === "option" || part === "opt") {
          spec.alt = true;
        } else if (part === "shift") {
          spec.shift = true;
        } else {
          spec.key = KEY_ALIASES[part] || part;
        }
      }
      return spec;
    })
    .filter((spec) => spec.key !== "");
}

/**
 * Check whether a KeyboardEvent matches any combo in a shortcut string.
 */
export function matchesShortcut(event, shortcutString) {
  if (!event || !shortcutString) return false;
  const specs = Array.isArray(shortcutString) ? shortcutString : parseShortcut(shortcutString);
  const eventKey = String(event.key || "").toLowerCase();
  const eventCode = String(event.code || "").toLowerCase();

  return specs.some((spec) => {
    if (Boolean(event.ctrlKey) !== spec.ctrl) return false;
    if (Boolean(event.metaKey) !== spec.meta) return false;
    if (Boolean(event.altKey) !== spec.alt) return false;
    if (Boolean(event.shiftKey) !== spec.shift) return false;

    if (spec.key === " ") {
      return eventKey === " " || eventCode === "space";
    }
    if (spec.key === ".") {
      return eventKey === "." || eventCode === "period";
    }
    return eventKey === spec.key || eventCode === `key${spec.key}`;
  });
}

export function detectPlatform() {
  if (typeof navigator === "undefined") return "unknown";
  const ua = (navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || "").toLowerCase();
  if (ua.includes("mac") || ua.includes("iphone") || ua.includes("ipad")) return "mac";
  if (ua.includes("win")) return "windows";
  if (ua.includes("linux") || ua.includes("android")) return "linux";
  return "unknown";
}

export function getNativeEmojiShortcutHint(platform = detectPlatform()) {
  if (platform === "mac") return "Ctrl + Cmd + Space";
  if (platform === "windows") return "Win + .";
  return "Ctrl + .";
}

export function formatShortcutLabel(shortcutString) {
  const specs = parseShortcut(shortcutString);
  if (specs.length === 0) return "";
  const first = specs[0];
  const tokens = [];
  if (first.ctrl) tokens.push("Ctrl");
  if (first.meta) tokens.push(detectPlatform() === "mac" ? "Cmd" : "Win");
  if (first.alt) tokens.push("Alt");
  if (first.shift) tokens.push("Shift");
  tokens.push(first.key === " " ? "Space" : first.key.toUpperCase());
  return tokens.join(" + ");
}
