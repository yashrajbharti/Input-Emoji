# Input-Emoji

Cross-platform, zero-dependency **`<input-emoji>` Web Component** with Shadow DOM encapsulation, full theming, floating/fixed drawer modes, live `:shortcode:` and ASCII emoticon conversion, skin-tone variants, LRU frequently-used cache, pluggable storage, customizable keyboard shortcuts, and desktop + touch drag & drop.

## Features

- **3 Display & Input Modes**
  - `emojiDrawerWithInput` *(default)* — Full text input + emoji drawer toggle + live `:balloon:` / `:rose:` / `:D` conversion + inline `:shortcode` autocomplete + mobile `inputmode` keyboard switching
  - `emojiDrawerWithIcon` — Standalone trigger icon button (optionally bound to an external input via `target="#selector"`)
  - `emojiDrawerFunction` — Headless / programmatic mode (`open()`, `close()`, `toggle()`, `createEmojiDrawer()`)
- **Flexible Drawer Positioning**
  - `floating` — Viewport-clamped draggable panel with a dedicated drag handle (mouse & touch)
  - `fixed` — Mobile-friendly bottom sheet docked to the bottom of the screen
- **Full Customization**
  - `accent-color`, `theme-color` (`light`, `dark`, `auto`, or any custom CSS color), `font-color`, `typography` / `font-family`, and `size` (`sm`, `md`, `lg`, `xl`)
  - CSS Custom Properties (`--ie-accent`, `--ie-bg`, `--ie-text`, `--ie-font-family`, `--ie-emoji-size`) and `::part(...)` selectors
- **Search & Keyboard Switching**
  - Search 1,910 emojis across 9 categories by emoji glyph, name, slug, tags, ASCII emoticon, or Unicode code point
  - Clicking the search input explicitly reopens the virtual keyboard (`inputmode="search"`) on mobile devices
- **Skin Tones & Variants**
  - Configurable `default-skin-tone` (`0`–`5` or `"default"`..`"dark"`) with optional `lock-skin-tone` to fix the tone
  - Right-click or long-press emojis with multiple variants (e.g. `👍`, `🙇`) to choose any skin-tone or gender variant
- **Frequently Used (🕒) with LRU Cache & Pluggable Storage**
  - Built-in `EmojiLRUCache` tracks frequently/recently used emojis without writing directly to `localStorage` by default
  - Expose persistence via `el.storage`, `exportState()` / `importState()`, `recent-change` events, or opt-in `createLocalStorageAdapter()` / `persist` attribute
- **Customizable Keyboard Shortcuts**
  - Disabled by default (`isShortCut` = `false`); enable with `isShortCut` and customize via `shortcut="ctrl+e"` (or comma-separated combos like `"ctrl+e, meta+."`)
  - Displays OS-aware native emoji picker hints (`Ctrl + Cmd + Space` on macOS, `Win + .` on Windows)
- **Desktop & Touch Drag & Drop**
  - Drag emojis onto the `<input-emoji>` input, any `<input>`, `<textarea>`, `[contenteditable]`, or `[data-emoji-dropzone]`

---

## Installation & Usage

### ES Module (npm / bundlers / modern browsers)

```js
import "input-emoji";
```

```html
<input-emoji
  emojiDrawerWithInput
  floating
  accent-color="#3b82f6"
  theme-color="light"
  size="md"
  isShortCut
  shortcut="ctrl+e"
></input-emoji>
```

### Browser Script Bundle (IIFE)

```html
<script src="./dist/input-emoji.min.js"></script>
<input-emoji emojiDrawerWithInput fixed theme-color="dark"></input-emoji>
```

### Programmatic / Function-Only Mode

```js
import {
  createEmojiDrawer,
  createLocalStorageAdapter,
  convertShortcodes,
  convertEmoticons,
  searchEmojis,
} from "input-emoji";

const drawer = createEmojiDrawer({
  position: "floating",
  themeColor: "dark",
  accentColor: "#8b5cf6",
  closeOnSelect: true,
  storage: createLocalStorageAdapter("my-app:"),
  onSelect: (emojiJson) => {
    console.log(emojiJson.selectedEmoji, emojiJson);
  },
});

drawer.open();

convertShortcodes("Party :balloon: :rose:"); // "Party 🎈 🌹"
convertEmoticons("Hello :D <3");             // "Hello 😃 ❤️"
searchEmojis("thumbs up");                   // [ { slug: "+1", emoji: "👍", ... } ]
```

---

## Attributes

| Attribute | Values | Default | Description |
| --- | --- | --- | --- |
| `mode` | `emojiDrawerWithInput` \| `emojiDrawerWithIcon` \| `emojiDrawerFunction` | `emojiDrawerWithInput` | Component display mode (boolean shorthands `emojiDrawerWithInput`, `emojiDrawerWithIcon`, `emojiDrawerFunction` also supported) |
| `position` | `floating` \| `fixed` | `floating` | Drawer layout (boolean shorthands `floating`, `fixed` also supported) |
| `accent-color` | Any CSS color | `#3b82f6` | Active tab indicator, focus rings, highlight color |
| `theme-color` | `light` \| `dark` \| `auto` \| CSS color | `light` | Drawer & input theme color |
| `font-color` | Any CSS color | Theme default | Text color override |
| `typography` / `font-family` | CSS font-family | System UI | Custom typography |
| `size` | `sm` \| `md` \| `lg` \| `xl` | `md` | Emoji glyph & grid cell size |
| `default-skin-tone` | `0`–`5` \| `default` \| `light` \| `medium-light` \| `medium` \| `medium-dark` \| `dark` | `0` | Default skin tone for tone-supporting emojis |
| `lock-skin-tone` | boolean | `false` | Locks the default skin tone so users cannot change it |
| `isShortCut` / `is-shortcut` | boolean | `false` | Enables keyboard shortcut to toggle the drawer |
| `shortcut` | string | `ctrl+e` | Custom shortcut combo(s), comma-separated |
| `auto-convert` | `true` \| `false` | `true` *(input mode only)* | Live `:shortcode:` and ASCII emoticon conversion |
| `max-recent` | number | `32` | LRU cache capacity for Frequently Used emojis |
| `persist` | boolean | `false` | Opt-in persistence via `localStorage` (off by default) |
| `storage-key` | string | `input-emoji:` | Key prefix when `persist` is enabled |
| `target` | CSS selector | — | External input/textarea target for icon or function mode |
| `placeholder` | string | — | Input placeholder text |
| `inputmode` | string | `text` | Native input mode for the text input |
| `show-unicode` | boolean | `false` | Display `U+...` Unicode code points in the drawer footer preview |

---

## Methods & Events

### Methods on `<input-emoji>`

- `open()`, `close()`, `toggle()`, `focus()`, `blur()`
- `search(query)` — Filter emojis and return matching entries
- `insertEmoji(emojiOrEntry)` — Insert an emoji or `:shortcode:` programmatically
- `setSkinTone(tone)` — Set skin tone (`0`–`5` or name; no-op when `lock-skin-tone` is set)
- `getRecentEmojis()`, `setRecentEmojis(list)`, `clearRecentEmojis()`
- `exportState()`, `importState(state)` — Externalize LRU cache & skin-tone state to any storage backend
- `getEmojiData()` — Returns the full structured emoji JSON array

### Events & Callbacks

- `emoji-select` (`detail`: full emoji JSON entry + `selectedEmoji`)
- `emoji-drop` (`detail`: `{ emoji, entry, target, x, y }`)
- `drawer-open` / `drawer-close`
- `recent-change` (`detail`: `{ recent, entries }`)
- `skin-tone-change` (`detail`: `{ skinTone, id }`)
- `input` / `change`
- `element.onEmojiClick = (detail, event) => {}`

---

## Structured JSON Schema (`json/*.json`)

```json
{
  "slug": "+1",
  "unicode": ["U+1F44D"],
  "htmlEntity": ["&#128077;", "&#x1F44D;"],
  "emoticon": "",
  "emoji": "👍",
  "name": "thumbs up",
  "tags": ["hand fingers closed", "+1", "good", "hand", "like", "thumb", "up", "yes"],
  "variant": ["👍", "👍🏻", "👍🏼", "👍🏽", "👍🏾", "👍🏿"],
  "group": "Smileys and emotions"
}
```

---

## Development Scripts

```bash
npm install           # Install build devDependencies (emojibase-data, esbuild)
npm run build:data    # Regenerate json/*.json and src/emoji-data.js from data/*.txt + Unicode metadata
npm run build         # Bundle dist/input-emoji.esm.js, dist/input-emoji.min.js, and dist/index.d.ts
npm run dev           # Launch interactive playground at http://127.0.0.1:4173
npm test              # Run unit & integration test suite
```

---

## References

- https://github.com/jmadler/emoji-picker
- https://github.com/joeattardi/picmo
- https://emojipedia.org
- https://github.com/w3c/html/issues/495
- https://discourse.wicg.io/t/invoke-emoji-input/1030/
- https://www.npmjs.com/package/react-input-emoji
- https://stackoverflow.com/questions/66261433/add-emojis-to-input
