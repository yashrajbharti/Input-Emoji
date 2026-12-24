export type EmojiDrawerMode =
  | "emojiDrawerWithInput"
  | "emojiDrawerWithIcon"
  | "emojiDrawerFunction";

export type EmojiDrawerPosition = "floating" | "fixed";
export type EmojiSizeMode = "sm" | "md" | "lg" | "xl";
export type SkinToneValue =
  | 0
  | 1
  | 2
  | 3
  | 4
  | 5
  | "default"
  | "light"
  | "medium-light"
  | "medium"
  | "medium-dark"
  | "dark";

export interface EmojiEntry {
  slug: string;
  shortcodes?: string[];
  unicode: string[];
  htmlEntity: string[];
  emoticon: string;
  emoji: string;
  name: string;
  tags: string[];
  variant: string[];
  group: string;
}

export interface EmojiSelectDetail extends EmojiEntry {
  selectedEmoji: string;
}

export interface EmojiGroup {
  group: string;
  icon: string;
  emojis: EmojiEntry[];
}

export interface EmojiStorageAdapter {
  get(key: string): unknown;
  set(key: string, value: unknown): void;
  remove?(key: string): void;
}

export interface EmojiLRUEntry {
  emoji: string;
  count: number;
  lastUsed: number;
}

export interface InputEmojiState {
  recent: EmojiLRUEntry[];
  skinTone: number;
}

export interface CreateEmojiDrawerOptions {
  mode?: EmojiDrawerMode;
  position?: EmojiDrawerPosition;
  accentColor?: string;
  themeColor?: string;
  fontColor?: string;
  typography?: string;
  size?: EmojiSizeMode;
  defaultSkinTone?: SkinToneValue;
  lockSkinTone?: boolean;
  isShortCut?: boolean;
  shortcut?: string;
  maxRecent?: number;
  target?: string;
  persist?: boolean;
  showUnicode?: boolean;
  storage?: EmojiStorageAdapter;
  emojiData?: EmojiEntry[] | EmojiGroup[];
  container?: HTMLElement;
  closeOnSelect?: boolean;
  onSelect?: (detail: EmojiSelectDetail, event: Event | null) => void;
  onRecentChange?: (detail: { recent: string[]; entries: EmojiLRUEntry[] }) => void;
  onOpen?: (detail: { position: EmojiDrawerPosition; mode: EmojiDrawerMode }) => void;
  onClose?: (detail: { position: EmojiDrawerPosition; mode: EmojiDrawerMode }) => void;
}

export interface EmojiDrawerController {
  element: InputEmojiElement;
  open(): void;
  close(): void;
  toggle(): void;
  focus(): void;
  search(query: string): EmojiEntry[];
  setSkinTone(tone: SkinToneValue): number;
  getRecentEmojis(): string[];
  exportState(): InputEmojiState;
  importState(state: Partial<InputEmojiState>): void;
  destroy(): void;
}

export declare class EmojiLRUCache {
  constructor(maxSize?: number, initialItems?: Array<string | EmojiLRUEntry>);
  readonly maxSize: number;
  readonly size: number;
  setCapacity(maxSize: number): void;
  touch(emoji: string): string[];
  has(emoji: string): boolean;
  getMeta(emoji: string): EmojiLRUEntry | null;
  delete(emoji: string): boolean;
  clear(): void;
  toArray(): string[];
  toEntries(): EmojiLRUEntry[];
  hydrate(items: Array<string | EmojiLRUEntry>): void;
  serialize(): string;
  static deserialize(raw: string | Array<string | EmojiLRUEntry>, maxSize?: number): EmojiLRUCache;
}

export declare class InputEmojiElement extends HTMLElement {
  mode: EmojiDrawerMode;
  position: EmojiDrawerPosition;
  readonly isOpen: boolean;
  value: string;
  readonly selectedEmoji: string;
  skinTone: SkinToneValue;
  readonly isSkinToneLocked: boolean;
  showUnicode: boolean;
  readonly isShortcutEnabled: boolean;
  shortcut: string;
  readonly autoConvert: boolean;
  storage: EmojiStorageAdapter;
  emojiData: EmojiEntry[] | EmojiGroup[];
  onEmojiClick: ((detail: EmojiSelectDetail, event: Event | null) => void) | null;

  open(): void;
  close(): void;
  toggle(): void;
  focus(): void;
  blur(): void;
  search(query: string): EmojiEntry[];
  setSkinTone(tone: SkinToneValue): number;
  insertEmoji(emojiOrEntry: string | EmojiEntry): EmojiSelectDetail | null;
  getRecentEmojis(): string[];
  setRecentEmojis(list: Array<string | EmojiLRUEntry>): void;
  clearRecentEmojis(): void;
  exportState(): InputEmojiState;
  importState(state: Partial<InputEmojiState>): void;
  getEmojiData(): EmojiEntry[];
}

export declare function registerInputEmoji(tagName?: string): typeof InputEmojiElement;
export declare function createEmojiDrawer(options?: CreateEmojiDrawerOptions): EmojiDrawerController;
export declare function createMemoryStorageAdapter(): EmojiStorageAdapter;
export declare function createLocalStorageAdapter(prefix?: string): EmojiStorageAdapter;
export declare function getBuiltInEmojiGroups(): EmojiGroup[];
export declare function getEmojiData(): EmojiEntry[];
export declare function searchEmojis(query: string, options?: { group?: string; limit?: number }): EmojiEntry[];
export declare function convertShortcodes(text: string, skinTone?: SkinToneValue): string;
export declare function convertEmoticons(text: string, skinTone?: SkinToneValue): string;
export declare function convertInlineText(
  text: string,
  options?: { shortcodes?: boolean; emoticons?: boolean; skinTone?: SkinToneValue; caretPosition?: number }
): { text: string; caretPosition: number; changed: boolean };
export declare function applySkinTone(entry: EmojiEntry, toneIndex?: SkinToneValue): string;
export declare function normalizeSkinTone(value: SkinToneValue | string | number): number;
export declare function parseShortcut(shortcutString: string): Array<{
  ctrl: boolean;
  meta: boolean;
  alt: boolean;
  shift: boolean;
  key: string;
  raw: string;
}>;
export declare function matchesShortcut(event: KeyboardEvent, shortcutString: string): boolean;
export declare function getNativeEmojiShortcutHint(platform?: string): string;
export declare function formatShortcutLabel(shortcutString: string): string;

export declare const SKIN_TONES: ReadonlyArray<{
  index: number;
  id: string;
  label: string;
  modifier: string;
  swatch: string;
}>;

export default InputEmojiElement;

declare global {
  interface HTMLElementTagNameMap {
    "input-emoji": InputEmojiElement;
  }
}
