import { SHADOW_STYLES } from "./styles.js";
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
} from "./emoji-engine.js";
import {
  matchesShortcut,
  getNativeEmojiShortcutHint,
  formatShortcutLabel,
} from "./shortcuts.js";

const RECENT_TAB_ID = "__recent__";
const SMILE_LINE_SVG =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" x2="9.01" y1="9" y2="9"/><line x1="15" x2="15.01" y1="9" y2="9"/></svg>';
const RECENT_LINE_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';

function isBooleanAttrEnabled(el, attrName) {
  if (!el.hasAttribute(attrName)) return false;
  const val = el.getAttribute(attrName);
  return val !== "false" && val !== "0";
}

function isDarkColor(colorStr) {
  if (!colorStr || typeof colorStr !== "string") return false;
  const c = colorStr.trim().toLowerCase();
  if (c === "dark" || c === "black") return true;
  if (c === "light" || c === "white") return false;

  // Hex #rgb or #rrggbb
  const hexMatch = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hexMatch) {
    let hex = hexMatch[1];
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance < 0.5;
  }

  // rgb(r, g, b)
  const rgbMatch = c.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance < 0.5;
  }

  return false;
}

function insertAtCaret(targetEl, text) {
  if (!targetEl) return;
  if (
    targetEl.tagName === "INPUT" ||
    targetEl.tagName === "TEXTAREA"
  ) {
    const start =
      typeof targetEl.selectionStart === "number"
        ? targetEl.selectionStart
        : targetEl.value.length;
    const end =
      typeof targetEl.selectionEnd === "number"
        ? targetEl.selectionEnd
        : targetEl.value.length;
    const before = targetEl.value.slice(0, start);
    const after = targetEl.value.slice(end);
    targetEl.value = before + text + after;
    const nextPos = start + text.length;
    try {
      targetEl.setSelectionRange(nextPos, nextPos);
    } catch {
      // some input types don't support setSelectionRange
    }
    targetEl.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    targetEl.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    return;
  }

  if (targetEl.isContentEditable) {
    targetEl.focus();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && targetEl.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const node = document.createTextNode(text);
      range.insertNode(node);
      range.setStartAfter(node);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    } else {
      targetEl.textContent = (targetEl.textContent || "") + text;
    }
    targetEl.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    return;
  }

  if (targetEl.hasAttribute && targetEl.hasAttribute("data-emoji-dropzone")) {
    targetEl.textContent = (targetEl.textContent || "") + text;
  }
}

const BaseHTMLElement =
  typeof globalThis.HTMLElement === "function"
    ? globalThis.HTMLElement
    : class {};

export class InputEmojiElement extends BaseHTMLElement {
  static formAssociated = true;

  static get observedAttributes() {
    return [
      "mode",
      "emojidrawerwithinput",
      "emojidrawerwithicon",
      "emojidrawerfunction",
      "position",
      "floating",
      "fixed",
      "accent-color",
      "theme-color",
      "font-color",
      "typography",
      "font-family",
      "size",
      "placeholder",
      "value",
      "name",
      "disabled",
      "readonly",
      "inputmode",
      "open",
      "default-skin-tone",
      "default-tone",
      "lock-skin-tone",
      "fixed-skin-tone",
      "isshortcut",
      "is-shortcut",
      "shortcut",
      "auto-convert",
      "max-recent",
      "persist",
      "storage-key",
      "target",
      "icon",
      "label",
      "show-unicode",
    ];
  }

  constructor() {
    super();
    this._shadow = this.attachShadow({ mode: "open" });
    this._internals =
      typeof this.attachInternals === "function" ? this.attachInternals() : null;

    this._engine = createEmojiEngine();
    this._lru = new EmojiLRUCache(32);
    this._storage = createMemoryStorageAdapter();
    this._customStorageProvided = false;

    this._isOpen = false;
    this._value = "";
    this._selectedEmoji = "";
    this._skinTone = 0;
    this._activeGroup = this._engine.groups[0]?.group || RECENT_TAB_ID;
    this._searchQuery = "";
    this._dragOffset = null;
    this._isDraggingDrawer = false;
    this._suggestState = null;
    this._suggestIndex = 0;
    this._keyboardSuppressed = false;
    this._onEmojiClick = null;
    this._mediaQuery = null;
    this._lastPreview = null;

    // Touch drag & drop / long-press state
    this._pressTimer = null;
    this._touchDragState = null;

    this._handleDocumentClick = this._handleDocumentClick.bind(this);
    this._handleDocumentKeydown = this._handleDocumentKeydown.bind(this);
    this._handleWindowResize = this._handleWindowResize.bind(this);
    this._handleColorSchemeChange = this._handleColorSchemeChange.bind(this);

    this._renderSkeleton();
  }

  connectedCallback() {
    this._syncStorageAdapter();
    this._hydrateFromStorage();
    this._syncSkinToneFromAttributes();
    this._applyThemeAndStyles();
    this._renderTriggerArea();
    this._renderTabs();
    this._renderSkinToneBar();
    this._renderEmojiGrid();
    this._updatePreview(null);

    if (this.hasAttribute("value")) {
      this._setValueInternal(this.getAttribute("value") || "", false);
    }

    if (isBooleanAttrEnabled(this, "open")) {
      this.open();
    }

    document.addEventListener("pointerdown", this._handleDocumentClick);
    document.addEventListener("keydown", this._handleDocumentKeydown);
    window.addEventListener("resize", this._handleWindowResize);

    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      this._mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      this._mediaQuery.addEventListener?.("change", this._handleColorSchemeChange);
    }
  }

  disconnectedCallback() {
    document.removeEventListener("pointerdown", this._handleDocumentClick);
    document.removeEventListener("keydown", this._handleDocumentKeydown);
    window.removeEventListener("resize", this._handleWindowResize);
    this._mediaQuery?.removeEventListener?.("change", this._handleColorSchemeChange);
    this._clearPressTimer();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    if (!this.isConnected) return;

    switch (name) {
      case "mode":
      case "emojidrawerwithinput":
      case "emojidrawerwithicon":
      case "emojidrawerfunction":
      case "placeholder":
      case "disabled":
      case "readonly":
      case "inputmode":
      case "icon":
      case "label":
        this._renderTriggerArea();
        break;
      case "position":
      case "floating":
      case "fixed":
        this._applyDrawerPositionClass();
        if (this._isOpen) this._positionFloatingDrawer(true);
        break;
      case "accent-color":
      case "theme-color":
      case "font-color":
      case "typography":
      case "font-family":
      case "size":
        this._applyThemeAndStyles();
        break;
      case "value":
        this._setValueInternal(newValue || "", false);
        break;
      case "open":
        if (isBooleanAttrEnabled(this, "open")) this.open();
        else this.close();
        break;
      case "default-skin-tone":
      case "default-tone":
      case "lock-skin-tone":
      case "fixed-skin-tone":
        this._syncSkinToneFromAttributes();
        this._renderSkinToneBar();
        this._renderEmojiGrid();
        break;
      case "max-recent":
        this._lru.setCapacity(Number(newValue) || 32);
        this._renderEmojiGrid();
        break;
      case "persist":
      case "storage-key":
        this._syncStorageAdapter();
        this._hydrateFromStorage();
        this._renderTabs();
        this._renderEmojiGrid();
        break;
      case "isshortcut":
      case "is-shortcut":
      case "shortcut":
      case "show-unicode":
        this._updatePreview(this._lastPreview?.entry || null, this._lastPreview?.glyph || null);
        break;
    }
  }

  /* ---------- Public Properties ---------- */

  get mode() {
    const attrMode = this.getAttribute("mode");
    if (
      attrMode === "emojiDrawerWithInput" ||
      attrMode === "emojiDrawerWithIcon" ||
      attrMode === "emojiDrawerFunction"
    ) {
      return attrMode;
    }
    if (isBooleanAttrEnabled(this, "emojidrawerfunction")) return "emojiDrawerFunction";
    if (isBooleanAttrEnabled(this, "emojidrawerwithicon")) return "emojiDrawerWithIcon";
    if (isBooleanAttrEnabled(this, "emojidrawerwithinput")) return "emojiDrawerWithInput";
    return "emojiDrawerWithInput";
  }

  set mode(val) {
    this.setAttribute("mode", String(val));
  }

  get position() {
    const pos = this.getAttribute("position");
    if (pos === "fixed" || pos === "floating") return pos;
    if (isBooleanAttrEnabled(this, "fixed")) return "fixed";
    if (isBooleanAttrEnabled(this, "floating")) return "floating";
    return "floating";
  }

  set position(val) {
    this.setAttribute("position", val === "fixed" ? "fixed" : "floating");
  }

  get isOpen() {
    return this._isOpen;
  }

  get value() {
    return this._value;
  }

  set value(val) {
    this._setValueInternal(String(val ?? ""), false);
  }

  get selectedEmoji() {
    return this._selectedEmoji;
  }

  get skinTone() {
    return this._skinTone;
  }

  set skinTone(val) {
    this.setSkinTone(val);
  }

  get isSkinToneLocked() {
    return (
      isBooleanAttrEnabled(this, "lock-skin-tone") ||
      isBooleanAttrEnabled(this, "fixed-skin-tone")
    );
  }

  get showUnicode() {
    return isBooleanAttrEnabled(this, "show-unicode");
  }

  set showUnicode(val) {
    if (val) this.setAttribute("show-unicode", "");
    else this.removeAttribute("show-unicode");
  }

  get isShortcutEnabled() {
    return (
      isBooleanAttrEnabled(this, "isshortcut") ||
      isBooleanAttrEnabled(this, "is-shortcut")
    );
  }

  get shortcut() {
    return this.getAttribute("shortcut") || "ctrl+e";
  }

  set shortcut(val) {
    this.setAttribute("shortcut", String(val || "ctrl+e"));
  }

  get autoConvert() {
    if (this.mode !== "emojiDrawerWithInput") return false;
    const attr = this.getAttribute("auto-convert");
    return attr !== "false" && attr !== "0";
  }

  get storage() {
    return this._storage;
  }

  /**
   * Expose pluggable storage adapter without directly forcing localStorage.
   */
  set storage(adapter) {
    if (
      adapter &&
      typeof adapter.get === "function" &&
      typeof adapter.set === "function"
    ) {
      this._storage = adapter;
      this._customStorageProvided = true;
      this._hydrateFromStorage();
      this._renderTabs();
      this._renderEmojiGrid();
    } else {
      this._storage = createMemoryStorageAdapter();
      this._customStorageProvided = false;
    }
  }

  get emojiData() {
    return this._engine.all;
  }

  set emojiData(customData) {
    this._engine = createEmojiEngine(customData);
    this._activeGroup = this._engine.groups[0]?.group || RECENT_TAB_ID;
    this._renderTabs();
    this._renderEmojiGrid();
  }

  get onEmojiClick() {
    return this._onEmojiClick;
  }

  set onEmojiClick(fn) {
    this._onEmojiClick = typeof fn === "function" ? fn : null;
  }

  /* ---------- Public Methods ---------- */

  open() {
    if (this.hasAttribute("disabled")) return;
    if (this._isOpen) return;
    this._isOpen = true;
    this._applyDrawerPositionClass();
    this._els.drawer.classList.add("open");
    this._updateTriggerAria();

    // Keep mobile native keyboard tucked away while browsing fixed drawer
    if (this._els.input && this.position === "fixed") {
      this._keyboardSuppressed = true;
      this._els.input.inputMode = "none";
      this._els.input.blur();
    }
    this._renderTriggerAreaButtons();
    this._positionFloatingDrawer(false);

    this.dispatchEvent(
      new CustomEvent("drawer-open", {
        detail: { position: this.position, mode: this.mode },
        bubbles: true,
        composed: true,
      })
    );
  }

  close() {
    if (!this._isOpen) return;
    this._isOpen = false;
    this._els.drawer.classList.remove("open");
    this._closeVariantPopover();
    this._closeSkinMenu();
    this._updateTriggerAria();

    if (this._els.input && this._keyboardSuppressed) {
      this._keyboardSuppressed = false;
      this._els.input.inputMode = this.getAttribute("inputmode") || "text";
    }
    this._renderTriggerAreaButtons();

    this.dispatchEvent(
      new CustomEvent("drawer-close", {
        detail: { position: this.position, mode: this.mode },
        bubbles: true,
        composed: true,
      })
    );
  }

  toggle() {
    if (this._isOpen) this.close();
    else this.open();
  }

  focus() {
    if (this._els.input) {
      this._keyboardSuppressed = false;
      this._els.input.inputMode = this.getAttribute("inputmode") || "text";
      this._els.input.focus();
    } else if (this._els.triggerBtn) {
      this._els.triggerBtn.focus();
    } else if (this._isOpen && this._els.searchInput) {
      this._els.searchInput.focus();
    }
  }

  blur() {
    this._els.input?.blur();
    this._els.searchInput?.blur();
    this._els.triggerBtn?.blur();
  }

  search(query) {
    this._searchQuery = String(query || "");
    if (this._els.searchInput) {
      this._els.searchInput.value = this._searchQuery;
    }
    this._els.searchClear?.classList.toggle("visible", this._searchQuery.length > 0);
    this._renderEmojiGrid();
    return this._engine.search(this._searchQuery);
  }

  setSkinTone(tone) {
    if (this.isSkinToneLocked) return this._skinTone;
    const normalized = normalizeSkinTone(tone);
    if (normalized === this._skinTone) return this._skinTone;
    this._skinTone = normalized;
    this._persistState();
    this._renderSkinToneBar();
    this._renderEmojiGrid();
    this.dispatchEvent(
      new CustomEvent("skin-tone-change", {
        detail: {
          skinTone: this._skinTone,
          id: SKIN_TONES[this._skinTone].id,
        },
        bubbles: true,
        composed: true,
      })
    );
    return this._skinTone;
  }

  insertEmoji(emojiOrEntry) {
    let glyph = "";
    let entry = null;

    if (typeof emojiOrEntry === "string") {
      entry = this._engine.getByEmoji(emojiOrEntry) || this._engine.getByShortcode(emojiOrEntry);
      glyph = entry ? (emojiOrEntry.startsWith(":") ? applySkinTone(entry, this._skinTone) : emojiOrEntry) : emojiOrEntry;
    } else if (emojiOrEntry && typeof emojiOrEntry === "object") {
      entry = emojiOrEntry;
      glyph = emojiOrEntry.selectedEmoji || applySkinTone(emojiOrEntry, this._skinTone);
    }

    if (!glyph) return null;
    return this._selectEmoji(entry, glyph, null);
  }

  getRecentEmojis() {
    return this._lru.toArray();
  }

  setRecentEmojis(list) {
    this._lru.hydrate(list);
    this._persistState();
    this._renderTabs();
    this._renderEmojiGrid();
  }

  clearRecentEmojis() {
    this._lru.clear();
    this._persistState();
    this._renderTabs();
    this._renderEmojiGrid();
    this.dispatchEvent(
      new CustomEvent("recent-change", {
        detail: { recent: [], entries: [] },
        bubbles: true,
        composed: true,
      })
    );
  }

  /**
   * Export serializable state for external storage (localStorage, IndexedDB, backend, etc.).
   */
  exportState() {
    return {
      recent: this._lru.toEntries(),
      skinTone: this._skinTone,
    };
  }

  /**
   * Hydrate component state from externally persisted storage.
   */
  importState(state) {
    if (!state || typeof state !== "object") return;
    if (Array.isArray(state.recent)) {
      this._lru.hydrate(state.recent);
    }
    if (!this.isSkinToneLocked && state.skinTone !== undefined) {
      this._skinTone = normalizeSkinTone(state.skinTone);
    }
    this._renderTabs();
    this._renderSkinToneBar();
    this._renderEmojiGrid();
  }

  getEmojiData() {
    return this._engine.all;
  }

  /* ---------- Internal Storage & Attribute Sync ---------- */

  _getStoragePrefix() {
    return this.getAttribute("storage-key") || "input-emoji:";
  }

  _syncStorageAdapter() {
    if (this._customStorageProvided) return;
    if (isBooleanAttrEnabled(this, "persist")) {
      this._storage = createLocalStorageAdapter(this._getStoragePrefix());
    } else {
      this._storage = createMemoryStorageAdapter();
    }
  }

  _hydrateFromStorage() {
    const maxRecent = Number(this.getAttribute("max-recent")) || 32;
    this._lru.setCapacity(maxRecent);
    const saved = this._storage?.get?.("state");
    if (saved && typeof saved === "object") {
      if (Array.isArray(saved.recent)) {
        this._lru.hydrate(saved.recent);
      }
      if (!this.isSkinToneLocked && saved.skinTone !== undefined) {
        this._skinTone = normalizeSkinTone(saved.skinTone);
      }
    }
  }

  _persistState() {
    this._storage?.set?.("state", this.exportState());
  }

  _syncSkinToneFromAttributes() {
    const attrTone =
      this.getAttribute("default-skin-tone") ?? this.getAttribute("default-tone");
    if (attrTone !== null && attrTone !== "") {
      this._skinTone = normalizeSkinTone(attrTone);
    }
  }

  /* ---------- Styling & Theme Application ---------- */

  _handleColorSchemeChange() {
    if ((this.getAttribute("theme-color") || "light").toLowerCase() === "auto") {
      this._applyThemeAndStyles();
    }
  }

  _applyThemeAndStyles() {
    const rawTheme = (this.getAttribute("theme-color") || "light").trim();
    const lowerTheme = rawTheme.toLowerCase();

    let resolvedMode = "light";
    let customBg = "";

    if (lowerTheme === "dark") {
      resolvedMode = "dark";
    } else if (lowerTheme === "light" || lowerTheme === "") {
      resolvedMode = "light";
    } else if (lowerTheme === "auto") {
      const prefersDark =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-color-scheme: dark)")?.matches;
      resolvedMode = prefersDark ? "dark" : "light";
    } else {
      customBg = rawTheme;
      resolvedMode = isDarkColor(rawTheme) ? "dark" : "light";
    }

    this.setAttribute("data-theme", resolvedMode);

    if (customBg) {
      this.style.setProperty("--ie-bg", customBg);
      this.style.setProperty(
        "--ie-surface",
        resolvedMode === "dark"
          ? `color-mix(in srgb, ${customBg} 86%, white)`
          : `color-mix(in srgb, ${customBg} 93%, black)`
      );
      this.style.setProperty(
        "--ie-surface-hover",
        resolvedMode === "dark"
          ? `color-mix(in srgb, ${customBg} 76%, white)`
          : `color-mix(in srgb, ${customBg} 85%, black)`
      );
    } else {
      this.style.removeProperty("--ie-bg");
      this.style.removeProperty("--ie-surface");
      this.style.removeProperty("--ie-surface-hover");
    }

    const accent = this.getAttribute("accent-color");
    if (accent) this.style.setProperty("--ie-accent", accent);
    else this.style.removeProperty("--ie-accent");

    const fontColor = this.getAttribute("font-color");
    if (fontColor) this.style.setProperty("--ie-text", fontColor);
    else this.style.removeProperty("--ie-text");

    const fontFamily =
      this.getAttribute("typography") || this.getAttribute("font-family");
    if (fontFamily) this.style.setProperty("--ie-font-family", fontFamily);
    else this.style.removeProperty("--ie-font-family");

    const size = (this.getAttribute("size") || "md").toLowerCase();
    const validSize = ["sm", "md", "lg", "xl"].includes(size) ? size : "md";
    this.setAttribute("data-size", validSize);
  }

  /* ---------- Shadow DOM Construction ---------- */

  _renderSkeleton() {
    this._shadow.innerHTML = `
      <style>${SHADOW_STYLES}</style>
      <div class="ie-wrapper" part="container">
        <div class="ie-trigger-mount"></div>
        <div class="ie-suggest" role="listbox" aria-label="Emoji shortcode suggestions"></div>
      </div>
      <div class="ie-drawer floating" part="drawer" role="dialog" aria-label="Emoji picker">
        <div class="ie-drag-handle" part="drag-handle" title="Drag to reposition">
          <div class="ie-handle-left">
            <span class="ie-handle-title">Emojis</span>
          </div>
          <div class="ie-grip-pill" aria-hidden="true"></div>
          <div class="ie-handle-actions">
            <button type="button" class="ie-mini-btn ie-kbd-toggle" title="Show keyboard" aria-label="Show keyboard"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M8 13h.01M12 13h.01M16 13h.01M7 16h10"/></svg></button>
            <button type="button" class="ie-mini-btn ie-close-btn" title="Close emoji drawer" aria-label="Close"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
          </div>
        </div>
        <div class="ie-search-row">
          <div class="ie-search-box" part="search">
            <span class="ie-search-icon" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></span>
            <input
              type="search"
              class="ie-search-input"
              inputmode="search"
              placeholder="Search emoji, name, tag, :D..."
              aria-label="Search emojis"
              autocomplete="off"
              spellcheck="false"
            />
            <button type="button" class="ie-search-clear" aria-label="Clear search"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
          </div>
        </div>
        <div class="ie-tabs" part="tabs" role="tablist" aria-label="Emoji categories"></div>
        <div class="ie-body" part="grid">
          <div class="ie-grid-mount"></div>
        </div>
        <div class="ie-footer" part="footer">
          <div class="ie-preview">
            <span class="ie-preview-glyph">😀</span>
            <div class="ie-preview-text">
              <span class="ie-preview-name">Pick an emoji</span>
              <span class="ie-preview-meta"></span>
            </div>
          </div>
          <div class="ie-skin-bar" part="skin-tones" role="group" aria-label="Skin tone"></div>
        </div>
      </div>
      <div class="ie-variant-popover" role="menu" aria-label="Emoji variants"></div>
      <div class="ie-skin-menu" role="menu" aria-label="Global skin tone"></div>
      <div class="ie-touch-ghost" aria-hidden="true"></div>
    `;

    this._els = {
      wrapper: this._shadow.querySelector(".ie-wrapper"),
      triggerMount: this._shadow.querySelector(".ie-trigger-mount"),
      suggest: this._shadow.querySelector(".ie-suggest"),
      drawer: this._shadow.querySelector(".ie-drawer"),
      dragHandle: this._shadow.querySelector(".ie-drag-handle"),
      handleTitle: this._shadow.querySelector(".ie-handle-title"),
      kbdToggle: this._shadow.querySelector(".ie-kbd-toggle"),
      closeBtn: this._shadow.querySelector(".ie-close-btn"),
      searchInput: this._shadow.querySelector(".ie-search-input"),
      searchClear: this._shadow.querySelector(".ie-search-clear"),
      tabs: this._shadow.querySelector(".ie-tabs"),
      body: this._shadow.querySelector(".ie-body"),
      gridMount: this._shadow.querySelector(".ie-grid-mount"),
      variantPopover: this._shadow.querySelector(".ie-variant-popover"),
      previewGlyph: this._shadow.querySelector(".ie-preview-glyph"),
      previewName: this._shadow.querySelector(".ie-preview-name"),
      previewMeta: this._shadow.querySelector(".ie-preview-meta"),
      skinBar: this._shadow.querySelector(".ie-skin-bar"),
      skinMenu: this._shadow.querySelector(".ie-skin-menu"),
      touchGhost: this._shadow.querySelector(".ie-touch-ghost"),
      input: null,
      triggerBtn: null,
    };

    this._bindDrawerEvents();
  }

  _renderTriggerArea() {
    const mode = this.mode;
    const mount = this._els.triggerMount;
    mount.innerHTML = "";
    this._els.input = null;
    this._els.triggerBtn = null;

    if (mode === "emojiDrawerFunction") {
      mount.style.display = "none";
      this._renderTriggerAreaButtons();
      return;
    }

    mount.style.display = "block";
    mount.style.width = mode === "emojiDrawerWithInput" ? "100%" : "auto";

    const disabled = this.hasAttribute("disabled");
    const readonly = this.hasAttribute("readonly");
    const customIcon = this.getAttribute("icon");

    if (mode === "emojiDrawerWithIcon") {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ie-trigger-standalone";
      btn.setAttribute("part", "trigger");
      btn.setAttribute("aria-haspopup", "dialog");
      btn.setAttribute("aria-expanded", String(this._isOpen));
      btn.disabled = disabled;

      const glyphSpan = document.createElement("span");
      glyphSpan.className = "ie-trigger-glyph";
      if (this._selectedEmoji) {
        glyphSpan.textContent = this._selectedEmoji;
      } else if (customIcon) {
        glyphSpan.textContent = customIcon;
      } else {
        glyphSpan.innerHTML = SMILE_LINE_SVG;
      }
      btn.appendChild(glyphSpan);

      const labelText = this.getAttribute("label");
      if (labelText) {
        const labelSpan = document.createElement("span");
        labelSpan.textContent = labelText;
        btn.appendChild(labelSpan);
      }

      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.toggle();
      });

      mount.appendChild(btn);
      this._els.triggerBtn = btn;
      this._els.triggerGlyph = glyphSpan;
      this._renderTriggerAreaButtons();
      return;
    }

    // Default: emojiDrawerWithInput
    const shell = document.createElement("div");
    shell.className = "ie-input-shell";

    const input = document.createElement("input");
    input.type = "text";
    input.className = "ie-input";
    input.setAttribute("part", "input");
    input.placeholder =
      this.getAttribute("placeholder") || "Type a message, :balloon:, or :D...";
    input.value = this._value;
    input.disabled = disabled;
    input.readOnly = readonly;
    input.inputMode = this._keyboardSuppressed
      ? "none"
      : this.getAttribute("inputmode") || "text";
    input.setAttribute("aria-label", this.getAttribute("label") || "Emoji text input");

    // Re-enable virtual keyboard when user taps the main input
    input.addEventListener("pointerdown", () => {
      if (this._keyboardSuppressed) {
        this._keyboardSuppressed = false;
        input.inputMode = this.getAttribute("inputmode") || "text";
      }
    });

    input.addEventListener("input", () => this._handleTextInput(input));
    input.addEventListener("keydown", (e) => this._handleInputKeydown(e, input));
    input.addEventListener("blur", () => {
      // Allow clicks on autocomplete suggestion items to register before hiding
      setTimeout(() => this._hideSuggestions(), 150);
    });

    // Accept desktop drag-and-drop onto input
    input.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    });
    input.addEventListener("drop", (e) => {
      const rawJson = e.dataTransfer?.getData("application/x-input-emoji+json");
      const text = e.dataTransfer?.getData("text/plain");
      if (rawJson || text) {
        e.preventDefault();
        let entry = null;
        if (rawJson) {
          try {
            entry = JSON.parse(rawJson);
          } catch {
            entry = null;
          }
        }
        const glyph = entry?.selectedEmoji || text;
        if (glyph) {
          this._selectEmoji(entry || this._engine.getByEmoji(glyph), glyph, e);
          this.dispatchEvent(
            new CustomEvent("emoji-drop", {
              detail: { emoji: glyph, entry: entry || this._engine.getByEmoji(glyph), target: input },
              bubbles: true,
              composed: true,
            })
          );
        }
      }
    });

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "ie-icon-btn";
    toggleBtn.setAttribute("part", "trigger");
    toggleBtn.setAttribute("aria-label", "Toggle emoji drawer");
    toggleBtn.setAttribute("aria-haspopup", "dialog");
    toggleBtn.setAttribute("aria-expanded", String(this._isOpen));
    toggleBtn.disabled = disabled;
    if (customIcon) {
      toggleBtn.textContent = customIcon;
    } else {
      toggleBtn.innerHTML = SMILE_LINE_SVG;
    }
    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.toggle();
    });

    shell.appendChild(input);
    shell.appendChild(toggleBtn);
    mount.appendChild(shell);

    this._els.input = input;
    this._els.triggerBtn = toggleBtn;
    this._renderTriggerAreaButtons();
  }

  _renderTriggerAreaButtons() {
    if (!this._els.kbdToggle) return;
    const showKbdBtn = this.mode === "emojiDrawerWithInput";
    this._els.kbdToggle.style.display = showKbdBtn ? "inline-flex" : "none";
  }

  _updateTriggerAria() {
    this._els.triggerBtn?.setAttribute("aria-expanded", String(this._isOpen));
  }

  _applyDrawerPositionClass() {
    const pos = this.position;
    this._els.drawer.classList.toggle("fixed", pos === "fixed");
    this._els.drawer.classList.toggle("floating", pos === "floating");
    this._els.handleTitle.textContent = pos === "floating" ? "Emojis · Drag" : "Emojis";
    if (pos === "fixed") {
      this._els.drawer.style.left = "";
      this._els.drawer.style.top = "";
    }
  }

  _positionFloatingDrawer(resetCustomDrag = false) {
    if (this.position !== "floating" || !this._isOpen) return;
    if (resetCustomDrag) this._dragOffset = null;

    const drawer = this._els.drawer;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = drawer.getBoundingClientRect();
    const drawerW = rect.width || 356;
    const drawerH = rect.height || 410;

    if (this._dragOffset) {
      const clampedX = Math.max(8, Math.min(this._dragOffset.x, vw - drawerW - 8));
      const clampedY = Math.max(8, Math.min(this._dragOffset.y, vh - drawerH - 8));
      drawer.style.left = `${clampedX}px`;
      drawer.style.top = `${clampedY}px`;
      return;
    }

    const hostRect = this.getBoundingClientRect();
    const hasVisibleHost = hostRect.width > 0 || hostRect.height > 0;

    let left = Math.round((vw - drawerW) / 2);
    let top = Math.round((vh - drawerH) / 2);

    if (hasVisibleHost) {
      left = Math.max(8, Math.min(hostRect.left, vw - drawerW - 8));
      const spaceBelow = vh - hostRect.bottom;
      if (spaceBelow >= drawerH + 12) {
        top = hostRect.bottom + 8;
      } else if (hostRect.top >= drawerH + 12) {
        top = hostRect.top - drawerH - 8;
      } else {
        top = Math.max(8, Math.min(hostRect.bottom + 8, vh - drawerH - 8));
      }
    }

    drawer.style.left = `${left}px`;
    drawer.style.top = `${top}px`;
  }

  /* ---------- Drawer Event Bindings ---------- */

  _bindDrawerEvents() {
    // Close button
    this._els.closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.close();
    });

    // Keyboard toggle button — restores native keyboard on main input
    this._els.kbdToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      this._keyboardSuppressed = false;
      if (this._els.input) {
        this._els.input.inputMode = this.getAttribute("inputmode") || "text";
        this._els.input.focus();
      }
    });

    // Search input — explicitly reopens mobile keyboard on click!
    this._els.searchInput.addEventListener("pointerdown", () => {
      this._els.searchInput.inputMode = "search";
    });
    this._els.searchInput.addEventListener("click", () => {
      this._els.searchInput.inputMode = "search";
      this._els.searchInput.focus();
    });
    this._els.searchInput.addEventListener("input", (e) => {
      this.search(e.target.value);
    });
    this._els.searchClear.addEventListener("click", () => {
      this.search("");
      this._els.searchInput.focus();
    });

    // Drag handle for floating drawer (mouse + touch via Pointer Events)
    this._els.dragHandle.addEventListener("pointerdown", (e) => {
      if (this.position !== "floating") return;
      if (e.target.closest("button")) return;
      e.preventDefault();
      this._closeVariantPopover();
      this._closeSkinMenu();

      const drawerRect = this._els.drawer.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const origLeft = drawerRect.left;
      const origTop = drawerRect.top;

      this._isDraggingDrawer = true;
      this._els.dragHandle.classList.add("dragging");
      this._els.dragHandle.setPointerCapture?.(e.pointerId);

      const onMove = (moveEvent) => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const nextLeft = Math.max(
          8,
          Math.min(origLeft + (moveEvent.clientX - startX), vw - drawerRect.width - 8)
        );
        const nextTop = Math.max(
          8,
          Math.min(origTop + (moveEvent.clientY - startY), vh - drawerRect.height - 8)
        );
        this._dragOffset = { x: nextLeft, y: nextTop };
        this._els.drawer.style.left = `${nextLeft}px`;
        this._els.drawer.style.top = `${nextTop}px`;
      };

      const onUp = () => {
        this._isDraggingDrawer = false;
        this._els.dragHandle.classList.remove("dragging");
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    });

    // Keyboard navigation inside emoji grid
    this._els.body.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (this._els.variantPopover.classList.contains("open")) {
          this._closeVariantPopover();
        } else {
          this.close();
          this.focus();
        }
        return;
      }

      const active = this._shadow.activeElement;
      if (!active || !active.classList.contains("ie-emoji-btn")) return;

      const buttons = Array.from(this._els.gridMount.querySelectorAll(".ie-emoji-btn"));
      const idx = buttons.indexOf(active);
      if (idx === -1) return;

      const cols = Math.max(
        1,
        Math.floor(this._els.gridMount.clientWidth / (active.offsetWidth || 40))
      );

      let nextIdx = -1;
      if (e.key === "ArrowRight") nextIdx = Math.min(buttons.length - 1, idx + 1);
      else if (e.key === "ArrowLeft") nextIdx = Math.max(0, idx - 1);
      else if (e.key === "ArrowDown") nextIdx = Math.min(buttons.length - 1, idx + cols);
      else if (e.key === "ArrowUp") nextIdx = Math.max(0, idx - cols);

      if (nextIdx !== -1 && nextIdx !== idx) {
        e.preventDefault();
        buttons[nextIdx].focus();
      }
    });

    // Dismiss variant popover on body scroll
    this._els.body.addEventListener("scroll", () => {
      this._closeVariantPopover();
    });
  }

  _handleDocumentClick(e) {
    if (!this._isOpen) return;
    const path = e.composedPath ? e.composedPath() : [e.target];
    if (path.includes(this) || path.includes(this._els.drawer)) {
      if (
        this._els.variantPopover.classList.contains("open") &&
        !path.includes(this._els.variantPopover)
      ) {
        this._closeVariantPopover();
      }
      if (
        this._els.skinMenu.classList.contains("open") &&
        !path.includes(this._els.skinMenu) &&
        !path.includes(this._els.skinBar)
      ) {
        this._closeSkinMenu();
      }
      return;
    }
    this.close();
  }

  _handleDocumentKeydown(e) {
    if (e.key === "Escape" && this._isOpen) {
      if (this._els.skinMenu.classList.contains("open")) {
        this._closeSkinMenu();
        return;
      }
      if (this._els.variantPopover.classList.contains("open")) {
        this._closeVariantPopover();
        return;
      }
      this.close();
      return;
    }
    if (this.isShortcutEnabled && matchesShortcut(e, this.shortcut)) {
      e.preventDefault();
      this.toggle();
    }
  }

  _handleWindowResize() {
    this._closeVariantPopover();
    this._closeSkinMenu();
    if (this._isOpen && this.position === "floating") {
      this._positionFloatingDrawer(false);
    }
  }

  /* ---------- Inline Text, Shortcodes, & Emoticons ---------- */

  _setValueInternal(nextVal, emitEvents = true) {
    this._value = nextVal;
    if (this._els.input && this._els.input.value !== nextVal) {
      this._els.input.value = nextVal;
    }
    if (this._internals?.setFormValue) {
      this._internals.setFormValue(nextVal);
    }
    if (emitEvents) {
      this.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
      this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    }
  }

  _handleTextInput(input) {
    const rawVal = input.value;
    const caret = input.selectionStart ?? rawVal.length;

    if (this.autoConvert) {
      const result = this._engine.convertInlineText(rawVal, {
        shortcodes: true,
        emoticons: true,
        skinTone: this._skinTone,
        caretPosition: caret,
      });

      if (result.changed) {
        input.value = result.text;
        try {
          input.setSelectionRange(result.caretPosition, result.caretPosition);
        } catch {
          // ignore
        }
        this._setValueInternal(result.text, true);
        this._hideSuggestions();
        return;
      }

      // Check for partial :shortcode autocomplete suggestions
      const beforeCaret = rawVal.slice(0, caret);
      const suggestion = this._engine.suggestShortcodes(beforeCaret, 6);
      if (suggestion) {
        this._showSuggestions(suggestion);
      } else {
        this._hideSuggestions();
      }
    }

    this._setValueInternal(rawVal, true);
  }

  _handleInputKeydown(e, input) {
    if (this._suggestState) {
      const count = this._suggestState.items.length;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        this._suggestIndex = (this._suggestIndex + 1) % count;
        this._renderSuggestionsList();
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        this._suggestIndex = (this._suggestIndex - 1 + count) % count;
        this._renderSuggestionsList();
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        const chosen = this._suggestState.items[this._suggestIndex];
        if (chosen) this._applySuggestion(chosen, input);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        this._hideSuggestions();
        return;
      }
    }

    // On Enter, also convert trailing emoticon like ":D" at end of message
    if (e.key === "Enter" && this.autoConvert) {
      const converted = this._engine.convertInlineText(input.value, {
        shortcodes: true,
        emoticons: true,
        skinTone: this._skinTone,
      });
      if (converted.changed) {
        this._setValueInternal(converted.text, true);
      }
    }
  }

  _showSuggestions(suggestion) {
    this._suggestState = suggestion;
    this._suggestIndex = 0;
    this._renderSuggestionsList();
    this._els.suggest.classList.add("open");
  }

  _hideSuggestions() {
    this._suggestState = null;
    this._suggestIndex = 0;
    this._els.suggest?.classList.remove("open");
  }

  _renderSuggestionsList() {
    const box = this._els.suggest;
    box.innerHTML = "";
    if (!this._suggestState) return;

    this._suggestState.items.forEach((item, idx) => {
      const glyph = applySkinTone(item.entry, this._skinTone);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ie-suggest-item";
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", String(idx === this._suggestIndex));
      btn.innerHTML = `
        <span class="ie-suggest-emoji">${glyph}</span>
        <span class="ie-suggest-code">:${item.shortcode}:</span>
        <span class="ie-suggest-name">${item.entry.name}</span>
      `;
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this._applySuggestion(item, this._els.input);
      });
      box.appendChild(btn);
    });
  }

  _applySuggestion(item, input) {
    if (!input || !this._suggestState) return;
    const glyph = applySkinTone(item.entry, this._skinTone);
    const start = this._suggestState.startIndex;
    const caret = input.selectionStart ?? input.value.length;
    const nextVal = input.value.slice(0, start) + glyph + " " + input.value.slice(caret);
    const nextCaret = start + glyph.length + 1;
    input.value = nextVal;
    try {
      input.setSelectionRange(nextCaret, nextCaret);
    } catch {
      // ignore
    }
    this._hideSuggestions();
    this._recordUsage(item.entry, glyph);
    this._setValueInternal(nextVal, true);
    input.focus();
  }

  /* ---------- Category Tabs, Skin Tones, & Emoji Grid ---------- */

  _renderTabs() {
    const container = this._els.tabs;
    container.innerHTML = "";

    const tabDefs = [
      { id: RECENT_TAB_ID, svg: RECENT_LINE_SVG, label: "Frequently Used" },
      ...this._engine.groups.map((g) => ({
        id: g.group,
        icon: g.icon,
        label: g.group,
      })),
    ];

    for (const tab of tabDefs) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ie-tab";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-label", tab.label);
      btn.setAttribute("title", tab.label);
      btn.setAttribute("aria-selected", String(this._activeGroup === tab.id && !this._searchQuery));
      if (tab.svg) {
        btn.innerHTML = tab.svg;
      } else {
        btn.textContent = tab.icon;
      }
      btn.addEventListener("click", () => {
        this._activeGroup = tab.id;
        if (this._searchQuery) {
          this._searchQuery = "";
          this._els.searchInput.value = "";
          this._els.searchClear.classList.remove("visible");
        }
        this._closeVariantPopover();
        this._renderTabs();
        this._renderEmojiGrid();
        this._els.body.scrollTop = 0;
      });
      container.appendChild(btn);
    }
  }

  _renderSkinToneBar() {
    const bar = this._els.skinBar;
    bar.innerHTML = "";
    const locked = this.isSkinToneLocked;
    const current = SKIN_TONES[this._skinTone] || SKIN_TONES[0];

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "ie-skin-trigger";
    trigger.disabled = locked;
    trigger.setAttribute("aria-haspopup", "menu");
    trigger.setAttribute("aria-expanded", String(this._els.skinMenu?.classList.contains("open") || false));
    trigger.setAttribute(
      "aria-label",
      locked ? `Skin tone: ${current.label} (locked)` : `Skin tone: ${current.label}`
    );
    trigger.title = locked
      ? `Global skin tone: ${current.label} (locked)`
      : `Global skin tone: ${current.label}`;

    const iconSvg = locked
      ? '<svg class="ie-skin-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>'
      : '<svg class="ie-skin-chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>';

    trigger.innerHTML = `<span class="ie-skin-swatch" style="background:${current.swatch}"></span>${iconSvg}`;

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      if (locked) return;
      if (this._els.skinMenu.classList.contains("open")) {
        this._closeSkinMenu();
      } else {
        this._openSkinMenu(trigger);
      }
    });

    bar.appendChild(trigger);
    this._els.skinTrigger = trigger;
  }

  _openSkinMenu(anchorBtn) {
    this._closeVariantPopover();
    const menu = this._els.skinMenu;
    menu.innerHTML = "";

    for (const tone of SKIN_TONES) {
      const selected = tone.index === this._skinTone;
      const item = document.createElement("button");
      item.type = "button";
      item.className = "ie-skin-option";
      item.setAttribute("role", "menuitemradio");
      item.setAttribute("aria-checked", String(selected));
      item.innerHTML = `
        <span class="ie-skin-swatch" style="background:${tone.swatch}"></span>
        <span class="ie-skin-option-label">${tone.label}</span>
        <svg class="ie-skin-check" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
      `;
      item.addEventListener("click", (e) => {
        e.stopPropagation();
        this.setSkinTone(tone.index);
        this._closeSkinMenu();
        this._els.skinTrigger?.focus();
      });
      menu.appendChild(item);
    }

    menu.classList.add("open");
    anchorBtn.setAttribute("aria-expanded", "true");

    const rect = anchorBtn.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const aboveTop = rect.top - menuRect.height - 8;
    const belowTop = rect.bottom + 8;
    const top =
      aboveTop >= 8
        ? aboveTop
        : Math.min(belowTop, Math.max(8, vh - menuRect.height - 8));
    const rightAlignedLeft = rect.right - menuRect.width;
    const left = Math.max(8, Math.min(rightAlignedLeft, vw - menuRect.width - 8));

    menu.style.top = `${Math.round(top)}px`;
    menu.style.left = `${Math.round(left)}px`;
  }

  _closeSkinMenu() {
    this._els.skinMenu?.classList.remove("open");
    this._els.skinTrigger?.setAttribute("aria-expanded", "false");
  }

  _renderEmojiGrid() {
    const mount = this._els.gridMount;
    mount.innerHTML = "";
    const frag = document.createDocumentFragment();

    if (this._searchQuery.trim().length > 0) {
      const results = this._engine.search(this._searchQuery, { limit: 180 });
      if (results.length === 0) {
        const empty = document.createElement("div");
        empty.className = "ie-empty";
        empty.textContent = `No emojis found for "${this._searchQuery}"`;
        frag.appendChild(empty);
      } else {
        this._appendEmojiSection(
          frag,
          `Search Results (${results.length})`,
          results,
          false
        );
      }
      mount.appendChild(frag);
      return;
    }

    if (this._activeGroup === RECENT_TAB_ID) {
      const recentGlyphs = this._lru.toArray();
      if (recentGlyphs.length === 0) {
        const empty = document.createElement("div");
        empty.className = "ie-empty";
        empty.textContent = "Frequently used emojis will appear here as you pick them.";
        frag.appendChild(empty);
      } else {
        const recentEntries = recentGlyphs.map((glyph) => ({
          entry: this._engine.getByEmoji(glyph) || {
            slug: "",
            unicode: [],
            htmlEntity: [],
            emoticon: "",
            emoji: glyph,
            name: glyph,
            tags: [],
            variant: [],
            group: "Frequently Used",
          },
          explicitGlyph: glyph,
        }));
        this._appendEmojiSection(frag, "Frequently Used", recentEntries, true);
      }
      mount.appendChild(frag);
      return;
    }

    // If on first tab and user has recent emojis, show a compact Frequently Used strip at top
    const firstGroup = this._engine.groups[0]?.group;
    const recentGlyphs = this._lru.toArray();
    if (this._activeGroup === firstGroup && recentGlyphs.length > 0) {
      const quickRecent = recentGlyphs.slice(0, 16).map((glyph) => ({
        entry: this._engine.getByEmoji(glyph) || {
          slug: "",
          unicode: [],
          htmlEntity: [],
          emoticon: "",
          emoji: glyph,
          name: glyph,
          tags: [],
          variant: [],
          group: "Frequently Used",
        },
        explicitGlyph: glyph,
      }));
      this._appendEmojiSection(frag, "Frequently Used", quickRecent, true);
    }

    const groupObj = this._engine.groups.find((g) => g.group === this._activeGroup);
    if (groupObj) {
      this._appendEmojiSection(frag, groupObj.group, groupObj.emojis, false);
    }

    mount.appendChild(frag);
  }

  _appendEmojiSection(frag, title, items, isExplicitGlyphPairs) {
    const heading = document.createElement("h4");
    heading.className = "ie-section-title";
    heading.textContent = title;
    frag.appendChild(heading);

    const grid = document.createElement("div");
    grid.className = "ie-grid";

    for (const item of items) {
      const entry = isExplicitGlyphPairs ? item.entry : item;
      const glyph = isExplicitGlyphPairs
        ? item.explicitGlyph
        : applySkinTone(entry, this._skinTone);

      const hasVariants =
        !this.isSkinToneLocked &&
        Array.isArray(entry.variant) &&
        entry.variant.length > 1;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = hasVariants ? "ie-emoji-btn has-variants" : "ie-emoji-btn";
      btn.textContent = glyph;
      btn.title = hasVariants
        ? `${entry.name || glyph} — click to insert · click corner, hold, or right-click for variants`
        : entry.name || glyph;
      btn.setAttribute("aria-label", entry.name || glyph);
      btn.setAttribute("part", "emoji");
      btn.draggable = true;

      // Dedicated clickable bottom-right arrow hit zone for per-emoji variants
      if (hasVariants) {
        const corner = document.createElement("span");
        corner.className = "ie-variant-corner";
        corner.setAttribute("role", "button");
        corner.setAttribute("aria-label", `Pick skin tone or variant for ${entry.name || glyph}`);
        corner.title = "Pick skin tone / variant (this emoji only)";
        corner.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
        });
        corner.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this._openVariantPopover(btn, entry);
        });
        btn.appendChild(corner);
      }

      btn.addEventListener("mouseenter", () => this._updatePreview(entry, glyph));
      btn.addEventListener("focus", () => this._updatePreview(entry, glyph));

      // Desktop HTML5 drag & drop
      btn.addEventListener("dragstart", (e) => {
        this._clearPressTimer();
        const payload = this._buildEventPayload(entry, glyph);
        e.dataTransfer?.setData("text/plain", glyph);
        e.dataTransfer?.setData("application/x-input-emoji+json", JSON.stringify(payload));
        if (e.dataTransfer) e.dataTransfer.effectAllowed = "copy";
      });

      // Right-click opens per-emoji variant popover
      if (hasVariants) {
        btn.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          this._openVariantPopover(btn, entry);
        });
      }

      // Mouse & touch long-press (variant popover) + touch drag & drop
      btn.addEventListener("pointerdown", (e) => {
        if (e.button && e.button !== 0) return;
        this._clearPressTimer();
        const startX = e.clientX;
        const startY = e.clientY;
        const isTouch = e.pointerType === "touch";
        let draggingTouch = false;
        let openedVariants = false;

        if (!isTouch && !hasVariants) return;

        this._pressTimer = setTimeout(() => {
          if (draggingTouch) return;
          if (hasVariants) {
            openedVariants = true;
            this._openVariantPopover(btn, entry);
          } else if (isTouch) {
            draggingTouch = true;
            this._startTouchDrag(glyph, entry, startX, startY);
          }
        }, isTouch ? 340 : 280);

        const onMove = (moveEvent) => {
          const dx = moveEvent.clientX - startX;
          const dy = moveEvent.clientY - startY;
          if (!isTouch) {
            if (Math.hypot(dx, dy) > 6) {
              this._clearPressTimer();
            }
            return;
          }
          if (!draggingTouch && !openedVariants && Math.hypot(dx, dy) > 16) {
            // Horizontal drag initiates touch drag-and-drop; vertical swipe stays scroll
            if (Math.abs(dx) > Math.abs(dy) * 1.25) {
              this._clearPressTimer();
              draggingTouch = true;
              this._startTouchDrag(glyph, entry, moveEvent.clientX, moveEvent.clientY);
            } else {
              this._clearPressTimer();
            }
          }
          if (draggingTouch) {
            moveEvent.preventDefault();
            this._moveTouchDrag(moveEvent.clientX, moveEvent.clientY);
          }
        };

        const onEnd = (endEvent) => {
          this._clearPressTimer();
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onEnd);
          window.removeEventListener("pointercancel", onEnd);
          if (draggingTouch) {
            this._endTouchDrag(endEvent.clientX, endEvent.clientY);
            btn.dataset.suppressClick = "1";
          } else if (openedVariants) {
            btn.dataset.suppressClick = "1";
          }
        };

        window.addEventListener("pointermove", onMove, { passive: false });
        window.addEventListener("pointerup", onEnd);
        window.addEventListener("pointercancel", onEnd);
      });

      btn.addEventListener("click", (e) => {
        if (btn.dataset.suppressClick === "1") {
          delete btn.dataset.suppressClick;
          return;
        }
        if (hasVariants && e.shiftKey) {
          e.preventDefault();
          this._openVariantPopover(btn, entry);
          return;
        }
        this._selectEmoji(entry, glyph, e);
      });

      grid.appendChild(btn);
    }

    frag.appendChild(grid);
  }

  /* ---------- Variant Popover ---------- */

  _openVariantPopover(anchorBtn, entry) {
    this._closeSkinMenu();
    const pop = this._els.variantPopover;
    pop.innerHTML = "";

    const list = document.createElement("div");
    list.className = "ie-variant-list";
    const activeGlyph = applySkinTone(entry, this._skinTone);

    for (const vGlyph of entry.variant) {
      const vBtn = document.createElement("button");
      vBtn.type = "button";
      vBtn.className = vGlyph === activeGlyph ? "ie-variant-btn active" : "ie-variant-btn";
      vBtn.textContent = vGlyph;
      vBtn.setAttribute("role", "menuitem");
      vBtn.setAttribute("aria-label", `${entry.name || "emoji"} variant ${vGlyph}`);
      vBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this._closeVariantPopover();
        this._selectEmoji(entry, vGlyph, e);
      });
      list.appendChild(vBtn);
    }
    pop.appendChild(list);

    pop.classList.add("open");

    const rect = anchorBtn.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const aboveTop = rect.top - popRect.height - 8;
    const belowTop = rect.bottom + 8;
    const top =
      aboveTop >= 8
        ? aboveTop
        : Math.min(belowTop, Math.max(8, vh - popRect.height - 8));

    const centeredLeft = rect.left + rect.width / 2 - popRect.width / 2;
    const left = Math.max(8, Math.min(centeredLeft, vw - popRect.width - 8));

    pop.style.top = `${Math.round(top)}px`;
    pop.style.left = `${Math.round(left)}px`;
  }

  _closeVariantPopover() {
    this._els.variantPopover?.classList.remove("open");
  }

  /* ---------- Touch Drag & Drop ---------- */

  _clearPressTimer() {
    if (this._pressTimer) {
      clearTimeout(this._pressTimer);
      this._pressTimer = null;
    }
  }

  _startTouchDrag(glyph, entry, x, y) {
    this._touchDragState = { glyph, entry };
    this._els.touchGhost.textContent = glyph;
    this._els.touchGhost.style.left = `${x}px`;
    this._els.touchGhost.style.top = `${y}px`;
    this._els.touchGhost.classList.add("active");
  }

  _moveTouchDrag(x, y) {
    if (!this._touchDragState) return;
    this._els.touchGhost.style.left = `${x}px`;
    this._els.touchGhost.style.top = `${y}px`;
  }

  _endTouchDrag(x, y) {
    const state = this._touchDragState;
    this._touchDragState = null;
    this._els.touchGhost.classList.remove("active");
    if (!state) return;

    const dropEl = this._resolveDeepElementFromPoint(x, y);
    const isDropTarget =
      dropEl &&
      (dropEl.tagName === "INPUT" ||
        dropEl.tagName === "TEXTAREA" ||
        dropEl.isContentEditable ||
        dropEl.hasAttribute?.("data-emoji-dropzone"));

    if (isDropTarget) {
      if (dropEl === this._els.input) {
        this._selectEmoji(state.entry, state.glyph, null);
      } else {
        insertAtCaret(dropEl, state.glyph);
        this._recordUsage(state.entry, state.glyph);
      }
      this.dispatchEvent(
        new CustomEvent("emoji-drop", {
          detail: {
            emoji: state.glyph,
            entry: this._buildEventPayload(state.entry, state.glyph),
            target: dropEl,
            x,
            y,
          },
          bubbles: true,
          composed: true,
        })
      );
    }
  }

  _resolveDeepElementFromPoint(x, y) {
    let el = document.elementFromPoint(x, y);
    while (el && el.shadowRoot) {
      const inner = el.shadowRoot.elementFromPoint(x, y);
      if (!inner || inner === el) break;
      el = inner;
    }
    return el;
  }

  /* ---------- Selection, Preview & Target Insertion ---------- */

  _buildEventPayload(entry, glyph) {
    const base = entry || {
      slug: "",
      unicode: [],
      htmlEntity: [],
      emoticon: "",
      emoji: glyph,
      name: glyph,
      tags: [],
      variant: [],
      group: "",
    };
    const { shortcodes, ...publicFields } = base;
    return {
      ...publicFields,
      selectedEmoji: glyph,
    };
  }

  _recordUsage(entry, glyph) {
    this._lru.touch(glyph);
    this._persistState();
    this.dispatchEvent(
      new CustomEvent("recent-change", {
        detail: {
          recent: this._lru.toArray(),
          entries: this._lru.toEntries(),
        },
        bubbles: true,
        composed: true,
      })
    );
    if (
      this._activeGroup === RECENT_TAB_ID ||
      this._activeGroup === this._engine.groups[0]?.group
    ) {
      this._renderEmojiGrid();
    }
  }

  _selectEmoji(entry, glyph, originalEvent) {
    const payload = this._buildEventPayload(entry, glyph);
    this._selectedEmoji = glyph;
    this._updatePreview(entry, glyph);
    this._recordUsage(entry, glyph);

    if (this.mode === "emojiDrawerWithInput" && this._els.input) {
      insertAtCaret(this._els.input, glyph);
      this._value = this._els.input.value;
      if (this._internals?.setFormValue) {
        this._internals.setFormValue(this._value);
      }
    } else if (this.mode === "emojiDrawerWithIcon") {
      if (this._els.triggerGlyph) {
        this._els.triggerGlyph.textContent = glyph;
      }
      this._value = glyph;
      if (this._internals?.setFormValue) {
        this._internals.setFormValue(glyph);
      }
      this._insertIntoExternalTarget(glyph);
    } else if (this.mode === "emojiDrawerFunction") {
      this._value = glyph;
      this._insertIntoExternalTarget(glyph);
    }

    if (typeof this._onEmojiClick === "function") {
      this._onEmojiClick(payload, originalEvent);
    }

    this.dispatchEvent(
      new CustomEvent("emoji-select", {
        detail: payload,
        bubbles: true,
        composed: true,
      })
    );

    return payload;
  }

  _insertIntoExternalTarget(glyph) {
    const selector = this.getAttribute("target");
    if (!selector) return;
    try {
      const targetEl = document.querySelector(selector);
      if (targetEl) insertAtCaret(targetEl, glyph);
    } catch {
      // ignore invalid selector
    }
  }

  _updatePreview(entry, explicitGlyph = null) {
    this._lastPreview = entry ? { entry, glyph: explicitGlyph } : null;
    if (!entry) {
      const nativeHint = getNativeEmojiShortcutHint();
      const shortcutHint = this.isShortcutEnabled
        ? `${formatShortcutLabel(this.shortcut)} · OS: ${nativeHint}`
        : `OS emoji: ${nativeHint}`;
      this._els.previewGlyph.textContent = this._selectedEmoji || "😀";
      this._els.previewName.textContent = "Pick an emoji";
      this._els.previewMeta.textContent = shortcutHint;
      return;
    }

    const glyph = explicitGlyph || applySkinTone(entry, this._skinTone);
    this._els.previewGlyph.textContent = glyph;
    this._els.previewName.textContent = entry.name || glyph;
    const parts = [];
    if (entry.slug) parts.push(`:${entry.slug}:`);
    if (entry.emoticon) parts.push(entry.emoticon);
    if (this.showUnicode && entry.unicode) {
      const codeStr = Array.isArray(entry.unicode) ? entry.unicode.join(" ") : entry.unicode;
      if (codeStr) parts.push(codeStr);
    }
    this._els.previewMeta.textContent = parts.join(" · ");
  }
}

export function registerInputEmoji(tagName = "input-emoji") {
  if (
    typeof globalThis.customElements !== "undefined" &&
    !globalThis.customElements.get(tagName)
  ) {
    globalThis.customElements.define(tagName, InputEmojiElement);
  }
  return InputEmojiElement;
}
