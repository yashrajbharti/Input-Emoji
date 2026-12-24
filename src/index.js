import { InputEmojiElement, registerInputEmoji } from "./input-emoji.js";
import {
  EmojiLRUCache,
  createMemoryStorageAdapter,
  createLocalStorageAdapter,
} from "./lru-cache.js";
import {
  SKIN_TONES,
  normalizeSkinTone,
  applySkinTone,
  createEmojiEngine,
  getDefaultEmojiEngine,
  searchEmojis,
  convertShortcodes,
  convertEmoticons,
  convertInlineText,
  getEmojiData,
} from "./emoji-engine.js";
import { getBuiltInEmojiGroups } from "./emoji-data.js";
import {
  parseShortcut,
  matchesShortcut,
  detectPlatform,
  getNativeEmojiShortcutHint,
  formatShortcutLabel,
} from "./shortcuts.js";

// Auto-register <input-emoji> when imported in a browser environment
registerInputEmoji();

/**
 * Functional / programmatic API ("emojiDrawerFunction" / "only functions" mode).
 * Mounts an <input-emoji mode="emojiDrawerFunction"> instance and returns clean controls.
 */
export function createEmojiDrawer(options = {}) {
  if (typeof document === "undefined") {
    throw new Error("createEmojiDrawer requires a browser DOM environment.");
  }

  registerInputEmoji();

  const el = document.createElement("input-emoji");
  el.setAttribute("mode", options.mode || "emojiDrawerFunction");
  el.setAttribute("position", options.position || "floating");

  if (options.accentColor) el.setAttribute("accent-color", options.accentColor);
  if (options.themeColor) el.setAttribute("theme-color", options.themeColor);
  if (options.fontColor) el.setAttribute("font-color", options.fontColor);
  if (options.typography) el.setAttribute("typography", options.typography);
  if (options.size) el.setAttribute("size", options.size);
  if (options.defaultSkinTone !== undefined) {
    el.setAttribute("default-skin-tone", String(options.defaultSkinTone));
  }
  if (options.lockSkinTone) el.setAttribute("lock-skin-tone", "");
  if (options.isShortCut) el.setAttribute("isShortCut", "");
  if (options.shortcut) el.setAttribute("shortcut", options.shortcut);
  if (options.maxRecent) el.setAttribute("max-recent", String(options.maxRecent));
  if (options.target) el.setAttribute("target", options.target);
  if (options.persist) el.setAttribute("persist", "");
  if (options.showUnicode) el.setAttribute("show-unicode", "");
  if (options.storage) el.storage = options.storage;
  if (options.emojiData) el.emojiData = options.emojiData;
  if (typeof options.onSelect === "function" || options.closeOnSelect) {
    el.onEmojiClick = (detail, event) => {
      if (typeof options.onSelect === "function") options.onSelect(detail, event);
      if (options.closeOnSelect) el.close();
    };
  }
  if (typeof options.onRecentChange === "function") {
    el.addEventListener("recent-change", (e) => options.onRecentChange(e.detail));
  }
  if (typeof options.onOpen === "function") {
    el.addEventListener("drawer-open", (e) => options.onOpen(e.detail));
  }
  if (typeof options.onClose === "function") {
    el.addEventListener("drawer-close", (e) => options.onClose(e.detail));
  }

  const mountTarget = options.container || document.body;
  mountTarget.appendChild(el);

  return {
    element: el,
    open: () => el.open(),
    close: () => el.close(),
    toggle: () => el.toggle(),
    focus: () => el.focus(),
    search: (q) => el.search(q),
    setSkinTone: (tone) => el.setSkinTone(tone),
    getRecentEmojis: () => el.getRecentEmojis(),
    exportState: () => el.exportState(),
    importState: (state) => el.importState(state),
    destroy: () => {
      el.close();
      el.remove();
    },
  };
}

export {
  InputEmojiElement,
  registerInputEmoji,
  EmojiLRUCache,
  createMemoryStorageAdapter,
  createLocalStorageAdapter,
  SKIN_TONES,
  normalizeSkinTone,
  applySkinTone,
  createEmojiEngine,
  getDefaultEmojiEngine,
  getBuiltInEmojiGroups,
  getEmojiData,
  searchEmojis,
  convertShortcodes,
  convertEmoticons,
  convertInlineText,
  parseShortcut,
  matchesShortcut,
  detectPlatform,
  getNativeEmojiShortcutHint,
  formatShortcutLabel,
};

export default InputEmojiElement;
