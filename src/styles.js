export const SHADOW_STYLES = `
:host {
  --ie-accent: #3b82f6;
  --ie-bg: #ffffff;
  --ie-surface: #f8fafc;
  --ie-surface-hover: #eef2f7;
  --ie-border: #e2e8f0;
  --ie-text: #0f172a;
  --ie-muted: #64748b;
  --ie-shadow: 0 20px 50px -12px rgba(15, 23, 42, 0.22), 0 4px 16px -4px rgba(15, 23, 42, 0.1);
  --ie-radius: 14px;
  --ie-font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --ie-emoji-size: 26px;
  --ie-cell-size: 40px;
  --ie-drawer-width: 356px;
  --ie-drawer-height: 410px;
  --ie-z-index: 9999;

  display: inline-block;
  position: relative;
  font-family: var(--ie-font-family);
  color: var(--ie-text);
  box-sizing: border-box;
  vertical-align: middle;
}

:host([data-theme="dark"]) {
  --ie-bg: #18181b;
  --ie-surface: #27272a;
  --ie-surface-hover: #3f3f46;
  --ie-border: #3f3f46;
  --ie-text: #fafafa;
  --ie-muted: #a1a1aa;
  --ie-shadow: 0 24px 54px -12px rgba(0, 0, 0, 0.65), 0 6px 20px -6px rgba(0, 0, 0, 0.45);
}

:host([data-size="sm"]) {
  --ie-emoji-size: 20px;
  --ie-cell-size: 32px;
}
:host([data-size="md"]) {
  --ie-emoji-size: 26px;
  --ie-cell-size: 40px;
}
:host([data-size="lg"]) {
  --ie-emoji-size: 32px;
  --ie-cell-size: 48px;
}
:host([data-size="xl"]) {
  --ie-emoji-size: 40px;
  --ie-cell-size: 56px;
}

*, *::before, *::after {
  box-sizing: border-box;
}

/* ---------- Input + Icon Triggers ---------- */
.ie-wrapper {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 100%;
  font-family: var(--ie-font-family);
}

.ie-input-shell {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 240px;
  background: var(--ie-bg);
  color: var(--ie-text);
  border: 1.5px solid var(--ie-border);
  border-radius: 12px;
  padding: 5px 8px 5px 12px;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.ie-input-shell:focus-within {
  border-color: var(--ie-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ie-accent) 18%, transparent);
}

.ie-input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--ie-text);
  font-family: var(--ie-font-family);
  font-size: 15px;
  line-height: 1.45;
  padding: 4px 0;
}

.ie-input::placeholder {
  color: var(--ie-muted);
}

.ie-input:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.ie-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  color: var(--ie-text);
  font-size: 20px;
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
  transition: background-color 0.15s ease, transform 0.12s ease, border-color 0.15s ease;
  font-variant-emoji: emoji;
}

.ie-icon-btn:hover:not(:disabled) {
  background: var(--ie-surface-hover);
}

.ie-icon-btn:active:not(:disabled) {
  transform: scale(0.94);
}

.ie-icon-btn[aria-expanded="true"] {
  background: color-mix(in srgb, var(--ie-accent) 16%, transparent);
  border-color: color-mix(in srgb, var(--ie-accent) 45%, transparent);
}

.ie-icon-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.ie-trigger-standalone {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 42px;
  padding: 0 14px;
  border-radius: 12px;
  border: 1.5px solid var(--ie-border);
  background: var(--ie-bg);
  color: var(--ie-text);
  font-family: var(--ie-font-family);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
}

.ie-trigger-standalone:hover:not(:disabled) {
  border-color: var(--ie-accent);
  background: var(--ie-surface);
}

.ie-trigger-standalone[aria-expanded="true"] {
  border-color: var(--ie-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ie-accent) 18%, transparent);
}

.ie-trigger-glyph {
  font-size: 22px;
  line-height: 1;
  font-variant-emoji: emoji;
}

/* ---------- Inline :shortcode: Autocomplete ---------- */
.ie-suggest {
  position: absolute;
  left: 0;
  bottom: calc(100% + 6px);
  min-width: 220px;
  max-width: 100%;
  background: var(--ie-bg);
  border: 1px solid var(--ie-border);
  border-radius: 12px;
  box-shadow: var(--ie-shadow);
  padding: 4px;
  z-index: calc(var(--ie-z-index) + 2);
  display: none;
}

.ie-suggest.open {
  display: block;
}

.ie-suggest-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  border: 0;
  background: transparent;
  color: var(--ie-text);
  font-family: var(--ie-font-family);
  font-size: 13px;
  padding: 7px 10px;
  border-radius: 8px;
  cursor: pointer;
  text-align: left;
}

.ie-suggest-item:hover,
.ie-suggest-item[aria-selected="true"] {
  background: color-mix(in srgb, var(--ie-accent) 16%, transparent);
}

.ie-suggest-emoji {
  font-size: 20px;
  line-height: 1;
}

.ie-suggest-code {
  font-weight: 600;
  color: var(--ie-accent);
}

.ie-suggest-name {
  color: var(--ie-muted);
  margin-left: auto;
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ---------- Drawer Container (Floating & Fixed) ---------- */
.ie-drawer {
  display: none;
  flex-direction: column;
  background: var(--ie-bg);
  color: var(--ie-text);
  border: 1px solid var(--ie-border);
  box-shadow: var(--ie-shadow);
  font-family: var(--ie-font-family);
  z-index: var(--ie-z-index);
  overflow: hidden;
  user-select: none;
}

.ie-drawer.open {
  display: flex;
}

/* Floating Draggable Panel */
.ie-drawer.floating {
  position: fixed;
  width: min(var(--ie-drawer-width), calc(100vw - 16px));
  height: min(var(--ie-drawer-height), calc(100vh - 24px));
  border-radius: var(--ie-radius);
  animation: ie-pop-in 0.16s cubic-bezier(0.2, 0.8, 0.2, 1);
}

/* Fixed Bottom Drawer */
.ie-drawer.fixed {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: min(380px, 54dvh);
  border-radius: 18px 18px 0 0;
  border-left: 0;
  border-right: 0;
  border-bottom: 0;
  animation: ie-slide-up 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
}

@keyframes ie-pop-in {
  from { opacity: 0; transform: translateY(6px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes ie-slide-up {
  from { opacity: 0; transform: translateY(24px); }
  to { opacity: 1; transform: translateY(0); }
}

/* ---------- Drag Handle & Top Header ---------- */
.ie-drag-handle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 10px 4px;
  background: var(--ie-surface);
  border-bottom: 1px solid var(--ie-border);
  cursor: grab;
  touch-action: none;
  flex-shrink: 0;
}

.ie-drawer.fixed .ie-drag-handle {
  cursor: default;
}

.ie-drag-handle.dragging {
  cursor: grabbing;
}

.ie-handle-left {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--ie-muted);
}

.ie-grip-pill {
  width: 34px;
  height: 4px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--ie-muted) 42%, transparent);
}

.ie-handle-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.ie-mini-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 26px;
  min-width: 26px;
  padding: 0 6px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--ie-muted);
  font-size: 13px;
  cursor: pointer;
  transition: background-color 0.14s ease, color 0.14s ease;
}

.ie-mini-btn:hover {
  background: var(--ie-surface-hover);
  color: var(--ie-text);
}

/* ---------- Search Row ---------- */
.ie-search-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px 6px;
  background: var(--ie-bg);
  flex-shrink: 0;
}

.ie-search-box {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--ie-surface);
  border: 1.5px solid var(--ie-border);
  border-radius: 10px;
  padding: 0 8px;
  height: 36px;
  transition: border-color 0.15s ease;
}

.ie-search-box:focus-within {
  border-color: var(--ie-accent);
}

.ie-search-icon {
  font-size: 14px;
  color: var(--ie-muted);
  flex-shrink: 0;
}

.ie-search-input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--ie-text);
  font-family: var(--ie-font-family);
  font-size: 13.5px;
}

.ie-search-input::placeholder {
  color: var(--ie-muted);
}

.ie-search-clear {
  border: 0;
  background: transparent;
  color: var(--ie-muted);
  cursor: pointer;
  font-size: 14px;
  padding: 2px 4px;
  border-radius: 6px;
  display: none;
}

.ie-search-clear.visible {
  display: inline-flex;
}

.ie-search-clear:hover {
  background: var(--ie-surface-hover);
  color: var(--ie-text);
}

/* ---------- Category Tabs ---------- */
.ie-tabs {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 2px 8px 6px;
  border-bottom: 1px solid var(--ie-border);
  overflow-x: auto;
  scrollbar-width: none;
  flex-shrink: 0;
}

.ie-tabs::-webkit-scrollbar {
  display: none;
}

.ie-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 1 0 30px;
  height: 32px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  font-size: 17px;
  cursor: pointer;
  opacity: 0.78;
  transition: opacity 0.14s ease, background-color 0.14s ease;
  font-variant-emoji: emoji;
}

.ie-tab:hover {
  opacity: 1;
  background: var(--ie-surface-hover);
}

.ie-tab[aria-selected="true"] {
  opacity: 1;
  background: color-mix(in srgb, var(--ie-accent) 14%, transparent);
}

.ie-tab[aria-selected="true"]::after {
  content: "";
  position: absolute;
  left: 6px;
  right: 6px;
  bottom: -6px;
  height: 2.5px;
  border-radius: 999px;
  background: var(--ie-accent);
}

/* ---------- Emoji Grid Body ---------- */
.ie-body {
  flex: 1;
  overflow-y: auto;
  padding: 6px 10px 10px;
  scroll-behavior: smooth;
  position: relative;
}

.ie-section-title {
  position: sticky;
  top: -6px;
  z-index: 2;
  padding: 6px 2px 4px;
  margin: 0;
  font-size: 11.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ie-muted);
  background: color-mix(in srgb, var(--ie-bg) 92%, transparent);
  backdrop-filter: blur(6px);
}

.ie-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--ie-cell-size), 1fr));
  gap: 2px;
  margin-bottom: 10px;
}

.ie-emoji-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: var(--ie-cell-size);
  border: 0;
  border-radius: 9px;
  background: transparent;
  font-size: var(--ie-emoji-size);
  line-height: 1;
  cursor: pointer;
  padding: 0;
  transition: background-color 0.1s ease, transform 0.1s ease;
  font-variant-emoji: emoji;
  touch-action: pan-y;
}

.ie-emoji-btn:hover,
.ie-emoji-btn:focus-visible {
  background: var(--ie-surface-hover);
  transform: scale(1.14);
  outline: none;
}

.ie-emoji-btn:focus-visible {
  box-shadow: inset 0 0 0 2px var(--ie-accent);
}

.ie-emoji-btn.has-variants::after {
  content: "";
  position: absolute;
  right: 3px;
  bottom: 3px;
  width: 0;
  height: 0;
  border-style: solid;
  border-width: 0 0 5px 5px;
  border-color: transparent transparent color-mix(in srgb, var(--ie-muted) 65%, transparent) transparent;
}

.ie-empty {
  text-align: center;
  padding: 36px 16px;
  color: var(--ie-muted);
  font-size: 13.5px;
}

/* ---------- Variant Popover ---------- */
.ie-variant-popover {
  position: absolute;
  z-index: 20;
  display: none;
  flex-wrap: wrap;
  gap: 2px;
  max-width: 264px;
  padding: 6px;
  background: var(--ie-bg);
  border: 1px solid var(--ie-border);
  border-radius: 12px;
  box-shadow: var(--ie-shadow);
}

.ie-variant-popover.open {
  display: flex;
}

.ie-variant-btn {
  width: 38px;
  height: 38px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  font-size: 24px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-variant-emoji: emoji;
}

.ie-variant-btn:hover {
  background: var(--ie-surface-hover);
  transform: scale(1.12);
}

/* ---------- Footer: Preview + Skin Tone Selector ---------- */
.ie-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  background: var(--ie-surface);
  border-top: 1px solid var(--ie-border);
  flex-shrink: 0;
  min-height: 44px;
}

.ie-preview {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.ie-preview-glyph {
  font-size: 24px;
  line-height: 1;
  flex-shrink: 0;
  font-variant-emoji: emoji;
}

.ie-preview-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.ie-preview-name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ie-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ie-preview-meta {
  font-size: 11px;
  color: var(--ie-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ie-skin-bar {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.ie-skin-dot {
  width: 17px;
  height: 17px;
  border-radius: 999px;
  border: 2px solid transparent;
  cursor: pointer;
  padding: 0;
  transition: transform 0.12s ease, border-color 0.12s ease;
}

.ie-skin-dot:hover:not(:disabled) {
  transform: scale(1.18);
}

.ie-skin-dot[aria-pressed="true"] {
  border-color: var(--ie-accent);
  box-shadow: 0 0 0 1.5px var(--ie-bg) inset;
  transform: scale(1.15);
}

.ie-skin-dot:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.ie-skin-locked-badge {
  font-size: 11px;
  color: var(--ie-muted);
  margin-left: 2px;
}

/* ---------- Touch Drag Floating Ghost ---------- */
.ie-touch-ghost {
  position: fixed;
  z-index: calc(var(--ie-z-index) + 10);
  pointer-events: none;
  font-size: 38px;
  line-height: 1;
  transform: translate(-50%, -85%);
  filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.28));
  display: none;
  font-variant-emoji: emoji;
}

.ie-touch-ghost.active {
  display: block;
}
`;
