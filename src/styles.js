export const SHADOW_STYLES = `
:host {
  --ie-accent: #18181b;
  --ie-bg: #ffffff;
  --ie-surface: #fafafa;
  --ie-surface-hover: #f4f4f5;
  --ie-border: #e4e4e7;
  --ie-text: #09090b;
  --ie-muted: #71717a;
  --ie-shadow: 0 10px 38px -10px rgba(9, 9, 11, 0.16), 0 4px 14px -4px rgba(9, 9, 11, 0.08);
  --ie-radius: 12px;
  --ie-font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --ie-emoji-size: 24px;
  --ie-cell-size: 38px;
  --ie-drawer-width: 368px;
  --ie-drawer-height: 424px;
  --ie-z-index: 9999;

  display: inline-block;
  position: relative;
  font-family: var(--ie-font-family);
  color: var(--ie-text);
  box-sizing: border-box;
  vertical-align: middle;
  overflow: visible;
}

:host([data-theme="dark"]) {
  --ie-accent: #fafafa;
  --ie-bg: #09090b;
  --ie-surface: #121215;
  --ie-surface-hover: #27272a;
  --ie-border: #27272a;
  --ie-text: #fafafa;
  --ie-muted: #a1a1aa;
  --ie-shadow: 0 20px 50px -12px rgba(0, 0, 0, 0.72), 0 6px 20px -6px rgba(0, 0, 0, 0.5);
}

:host([data-size="sm"]) {
  --ie-emoji-size: 19px;
  --ie-cell-size: 32px;
}
:host([data-size="md"]) {
  --ie-emoji-size: 24px;
  --ie-cell-size: 38px;
}
:host([data-size="lg"]) {
  --ie-emoji-size: 30px;
  --ie-cell-size: 46px;
}
:host([data-size="xl"]) {
  --ie-emoji-size: 38px;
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
  overflow: visible;
}

.ie-input-shell {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 220px;
  background: var(--ie-bg);
  color: var(--ie-text);
  border: 1px solid var(--ie-border);
  border-radius: 10px;
  padding: 4px 6px 4px 12px;
  box-shadow: 0 1px 2px rgba(9, 9, 11, 0.04);
  transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
}

.ie-input-shell:hover:not(:focus-within) {
  border-color: color-mix(in srgb, var(--ie-muted) 45%, var(--ie-border));
}

.ie-input-shell:focus-within {
  border-color: var(--ie-accent);
  box-shadow: 0 0 0 2px var(--ie-bg), 0 0 0 4px color-mix(in srgb, var(--ie-accent) 40%, transparent);
}

.ie-input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--ie-text);
  font-family: var(--ie-font-family);
  font-size: 14px;
  line-height: 1.5;
  padding: 5px 0;
}

.ie-input::placeholder {
  color: var(--ie-muted);
}

.ie-input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ie-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: var(--ie-muted);
  font-size: 18px;
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
  font-variant-emoji: emoji;
}

.ie-icon-btn:hover:not(:disabled) {
  background: var(--ie-surface-hover);
  border-color: var(--ie-border);
  color: var(--ie-text);
}

.ie-icon-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--ie-accent);
}

.ie-icon-btn[aria-expanded="true"] {
  background: color-mix(in srgb, var(--ie-accent) 14%, var(--ie-bg));
  border-color: color-mix(in srgb, var(--ie-accent) 45%, transparent);
  color: var(--ie-accent);
}

.ie-icon-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.ie-trigger-standalone {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 38px;
  padding: 0 12px;
  border-radius: 9px;
  border: 1px solid var(--ie-border);
  background: var(--ie-bg);
  color: var(--ie-text);
  font-family: var(--ie-font-family);
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
  box-shadow: 0 1px 2px rgba(9, 9, 11, 0.04);
  transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
}

.ie-trigger-standalone:hover:not(:disabled) {
  background: var(--ie-surface-hover);
  border-color: color-mix(in srgb, var(--ie-muted) 45%, var(--ie-border));
}

.ie-trigger-standalone:focus-visible,
.ie-trigger-standalone[aria-expanded="true"] {
  outline: none;
  border-color: var(--ie-accent);
  box-shadow: 0 0 0 2px var(--ie-bg), 0 0 0 4px color-mix(in srgb, var(--ie-accent) 35%, transparent);
}

.ie-trigger-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 19px;
  line-height: 1;
  color: var(--ie-muted);
  font-variant-emoji: emoji;
  transition: color 0.15s ease;
}

.ie-trigger-standalone:hover .ie-trigger-glyph,
.ie-trigger-standalone[aria-expanded="true"] .ie-trigger-glyph {
  color: var(--ie-text);
}

/* ---------- Inline :shortcode: Autocomplete ---------- */
.ie-suggest {
  position: absolute;
  left: 0;
  bottom: calc(100% + 8px);
  min-width: 240px;
  max-width: 100%;
  background: var(--ie-bg);
  border: 1px solid var(--ie-border);
  border-radius: 10px;
  box-shadow: var(--ie-shadow);
  padding: 5px;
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
  border-radius: 7px;
  cursor: pointer;
  text-align: left;
  transition: background-color 0.12s ease;
}

.ie-suggest-item:hover,
.ie-suggest-item[aria-selected="true"] {
  background: var(--ie-surface-hover);
}

.ie-suggest-emoji {
  font-size: 19px;
  line-height: 1;
}

.ie-suggest-code {
  font-weight: 600;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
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
  animation: ie-pop-in 0.15s cubic-bezier(0.2, 0.8, 0.2, 1);
}

/* Fixed Bottom Drawer */
.ie-drawer.fixed {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: min(392px, 55dvh);
  border-radius: 16px 16px 0 0;
  border-left: 0;
  border-right: 0;
  border-bottom: 0;
  animation: ie-slide-up 0.18s cubic-bezier(0.2, 0.8, 0.2, 1);
}

@keyframes ie-pop-in {
  from { opacity: 0; transform: translateY(5px) scale(0.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes ie-slide-up {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

/* ---------- Drag Handle & Top Header ---------- */
.ie-drag-handle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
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
  letter-spacing: -0.01em;
  color: var(--ie-muted);
}

.ie-grip-pill {
  width: 36px;
  height: 4px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--ie-muted) 38%, transparent);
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
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: var(--ie-muted);
  cursor: pointer;
  transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
}

.ie-mini-btn:hover {
  background: var(--ie-surface-hover);
  border-color: var(--ie-border);
  color: var(--ie-text);
}

.ie-mini-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--ie-accent);
}

/* ---------- Search Row ---------- */
.ie-search-row {
  display: flex;
  align-items: center;
  padding: 10px 12px 6px;
  background: var(--ie-bg);
  flex-shrink: 0;
}

.ie-search-box {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--ie-surface);
  border: 1px solid var(--ie-border);
  border-radius: 9px;
  padding: 0 10px;
  height: 36px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
}

.ie-search-box:hover:not(:focus-within) {
  border-color: color-mix(in srgb, var(--ie-muted) 45%, var(--ie-border));
}

.ie-search-box:focus-within {
  background: var(--ie-bg);
  border-color: var(--ie-accent);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--ie-accent) 20%, transparent);
}

.ie-search-icon {
  display: inline-flex;
  align-items: center;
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

/* Hide native browser search clear button so our custom button is consistent */
.ie-search-input::-webkit-search-cancel-button {
  -webkit-appearance: none;
  appearance: none;
}

.ie-search-clear {
  border: 0;
  background: transparent;
  color: var(--ie-muted);
  cursor: pointer;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  display: none;
  align-items: center;
  justify-content: center;
  padding: 0;
  transition: background-color 0.12s ease, color 0.12s ease;
}

.ie-search-clear.visible {
  display: inline-flex;
}

.ie-search-clear:hover {
  background: var(--ie-surface-hover);
  color: var(--ie-text);
}

/* ---------- Category Tabs (Zero-Clip Pill Bar) ---------- */
.ie-tabs {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px 8px;
  background: var(--ie-bg);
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
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--ie-muted);
  font-size: 16.5px;
  cursor: pointer;
  opacity: 0.78;
  transition: opacity 0.14s ease, color 0.14s ease, background-color 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease;
  font-variant-emoji: emoji;
}

.ie-tab:hover {
  opacity: 1;
  color: var(--ie-text);
  background: var(--ie-surface-hover);
}

.ie-tab:focus-visible {
  outline: none;
  opacity: 1;
  box-shadow: inset 0 0 0 2px var(--ie-accent);
}

.ie-tab[aria-selected="true"] {
  opacity: 1;
  color: var(--ie-accent);
  background: color-mix(in srgb, var(--ie-accent) 13%, var(--ie-surface));
  border-color: color-mix(in srgb, var(--ie-accent) 36%, transparent);
}

.ie-tab[aria-selected="true"]::after {
  content: "";
  position: absolute;
  left: 7px;
  right: 7px;
  bottom: 2px;
  height: 2px;
  border-radius: 999px;
  background: var(--ie-accent);
}

/* ---------- Emoji Grid Body (Generous Gutters — Zero Hover Clipping) ---------- */
.ie-body {
  flex: 1;
  overflow-y: auto;
  padding: 8px 14px 14px;
  background: var(--ie-bg);
  scroll-behavior: smooth;
  position: relative;
}

.ie-section-title {
  position: sticky;
  top: -8px;
  z-index: 3;
  padding: 7px 4px 5px;
  margin: 0 -4px 2px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--ie-muted);
  background: var(--ie-bg);
}

.ie-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--ie-cell-size), 1fr));
  gap: 4px;
  padding: 4px 2px 10px;
}

.ie-emoji-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: var(--ie-cell-size);
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  font-size: var(--ie-emoji-size);
  line-height: 1;
  cursor: pointer;
  padding: 0;
  transition: background-color 0.12s ease, border-color 0.12s ease, transform 0.12s ease, box-shadow 0.12s ease;
  font-variant-emoji: emoji;
  touch-action: pan-y;
}

.ie-emoji-btn:hover {
  z-index: 1;
  background: var(--ie-surface-hover);
  border-color: var(--ie-border);
  transform: scale(1.06);
}

.ie-emoji-btn:focus-visible {
  z-index: 2;
  outline: none;
  background: var(--ie-surface-hover);
  border-color: var(--ie-accent);
  box-shadow: inset 0 0 0 1px var(--ie-accent);
}

.ie-variant-corner {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 14px;
  height: 14px;
  display: flex;
  align-items: flex-end;
  justify-content: flex-end;
  padding: 2px;
  border-radius: 4px 0 7px 0;
  cursor: pointer;
}

.ie-variant-corner::after {
  content: "";
  width: 0;
  height: 0;
  border-style: solid;
  border-width: 0 0 6px 6px;
  border-color: transparent transparent color-mix(in srgb, var(--ie-muted) 68%, transparent) transparent;
  transition: border-color 0.12s ease, transform 0.12s ease;
}

.ie-variant-corner:hover::after {
  border-color: transparent transparent var(--ie-accent) transparent;
  transform: scale(1.22);
}

.ie-variant-corner:hover {
  background: color-mix(in srgb, var(--ie-accent) 14%, transparent);
}

.ie-empty {
  text-align: center;
  padding: 40px 16px;
  color: var(--ie-muted);
  font-size: 13.5px;
}

/* ---------- Variant Popover (Viewport-Fixed — Minimal & Zero Clipping) ---------- */
.ie-variant-popover {
  position: fixed;
  z-index: calc(var(--ie-z-index) + 6);
  display: none;
  max-width: min(276px, calc(100vw - 16px));
  padding: 6px;
  background: var(--ie-bg);
  color: var(--ie-text);
  border: 1px solid var(--ie-border);
  border-radius: 12px;
  box-shadow: var(--ie-shadow);
  animation: ie-pop-in 0.12s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.ie-variant-popover.open {
  display: block;
}

.ie-variant-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.ie-variant-btn {
  width: 38px;
  height: 38px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  font-size: 23px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-variant-emoji: emoji;
  transition: background-color 0.12s ease, border-color 0.12s ease, transform 0.12s ease;
}

.ie-variant-btn.active {
  background: color-mix(in srgb, var(--ie-accent) 12%, var(--ie-surface));
  border-color: color-mix(in srgb, var(--ie-accent) 40%, transparent);
}

.ie-variant-btn:hover {
  background: var(--ie-surface-hover);
  border-color: var(--ie-border);
  transform: scale(1.06);
}

/* ---------- Footer: Preview + Skin Tone Selector ---------- */
.ie-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  background: var(--ie-surface);
  border-top: 1px solid var(--ie-border);
  flex-shrink: 0;
  min-height: 48px;
}

.ie-preview {
  display: flex;
  align-items: center;
  gap: 9px;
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
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  color: var(--ie-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ie-skin-bar {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

.ie-skin-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 8px;
  border-radius: 8px;
  border: 1px solid var(--ie-border);
  background: var(--ie-bg);
  color: var(--ie-muted);
  cursor: pointer;
  transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease, box-shadow 0.14s ease;
}

.ie-skin-trigger:hover:not(:disabled) {
  background: var(--ie-surface-hover);
  color: var(--ie-text);
}

.ie-skin-trigger:focus-visible,
.ie-skin-trigger[aria-expanded="true"] {
  outline: none;
  border-color: var(--ie-accent);
  color: var(--ie-text);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--ie-accent) 22%, transparent);
}

.ie-skin-trigger:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.ie-skin-swatch {
  width: 14px;
  height: 14px;
  border-radius: 999px;
  border: 1px solid rgba(128, 128, 128, 0.32);
  flex-shrink: 0;
}

.ie-skin-chevron {
  transition: transform 0.15s ease;
}

.ie-skin-trigger[aria-expanded="true"] .ie-skin-chevron {
  transform: rotate(180deg);
}

/* ---------- Skin Tone Popover Menu (Viewport-Fixed — Zero Clipping) ---------- */
.ie-skin-menu {
  position: fixed;
  z-index: calc(var(--ie-z-index) + 6);
  display: none;
  flex-direction: column;
  gap: 2px;
  min-width: 156px;
  padding: 5px;
  background: var(--ie-bg);
  color: var(--ie-text);
  border: 1px solid var(--ie-border);
  border-radius: 10px;
  box-shadow: var(--ie-shadow);
  font-family: var(--ie-font-family);
  animation: ie-pop-in 0.12s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.ie-skin-menu.open {
  display: flex;
}

.ie-skin-option {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 7px 9px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--ie-text);
  font-family: var(--ie-font-family);
  font-size: 12.5px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.1s ease;
}

.ie-skin-option:hover,
.ie-skin-option:focus-visible {
  outline: none;
  background: var(--ie-surface-hover);
}

.ie-skin-option-label {
  flex: 1;
  white-space: nowrap;
}

.ie-skin-check {
  opacity: 0;
  color: var(--ie-accent);
  flex-shrink: 0;
}

.ie-skin-option[aria-checked="true"] .ie-skin-check {
  opacity: 1;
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
