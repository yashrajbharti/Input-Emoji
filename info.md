# Input Emoji

**The first-ever cross-platform emoji input component with full customization, built to support all devices. Updated regularly with the latest from Emojipedia.**

## Key Features

- **Emoji Drawer**: A flexible emoji drawer that can be:
  - `Fixed` to the bottom of the screen
  - `Floating` as a draggable element
- **Customization**: Customize colors, fonts, and themes:
  - Accent color
  - Font color
  - Theme color
  - Typography options
- **Input Modes**:
  - Just emoji
  - Emoji + keyboard
  - Only functions
- **Skin Tone Selection**: Choose default skin tones for emojis.
- **Search Functionality**: Search emojis by emoji itself, name, or tags.
- **Frequently Used Section**: Automatically populated based on most frequently used emojis.
- **Keyboard Shortcuts**:
  - Open the emoji drawer via customizable shortcuts.
  - Predefined shortcuts include:
    - `Windows logo key + . (period)`
    - `Ctrl + Cmd + Space`
- **Drag & Drop**: Drag and drop emojis on touch devices.
- **Emoji Sizes**: Supports different size modes for emojis.
- **LRU Cache**: Integrated Least Recently Used cache to store frequently used emojis.
- **Local Storage Support**: Exposes support for local storage without directly using it.

## JSON Structure

This component provides a structured JSON object for each emoji, including Unicode, ASCII, name, tags, and variants.

```json
{
  "id": 0,
  "unicode": "",
  "ascii": "",
  "emoticon": ":D",
  "emoji": "😃",
  "name": "smiley",
  "tags": ["face", "smile"],
  "variant": ["😃"]
}
```

## Installation

Install the component via npm:

```bash
npm install input-emoji
```

Then import it into your project:

```javascript
import "input-emoji";
```

## Usage

Using `<input-emoji>` is simple. Add it as a web component like so:

```html
<input-emoji></input-emoji>
```

### Customization

You can customize the component using the following attributes to suit your needs:

- **`emojiDrawerWithIcon`**: Enables drawer with icon support.
- **`emojiDrawerWithInput`**: Allows both emoji input and keyboard input.
- **`emojiDrawerFunction`**: Provides function export only.
- **`floating` | `fixed`**: Determines whether the emoji drawer is floating or fixed in position.
- **`isShortCut`**: Enable shortcuts (default is `false`).
- **`accent-color`**: Customize the accent color of the emoji drawer.
- **`theme-color`**: Set the overall theme color for the emoji drawer.
- **`font-color`**: Change the font color inside the emoji drawer.

## Additional Features

- **Keyboard Toggle**: Automatically reopens the keyboard when clicking the search input.
- **Search Emoji**: Search emojis quickly by name or emoji itself.
- **Drag Handle**: Custom drag handle for the floating drawer to enable easy repositioning.
- **Frequently Used Section**: Automatically shows the most frequently used emojis based on recent usage.
- **Skin Tone Preference**: Choose a default skin tone for emojis that support variations.
- **Drag & Drop**: Support for drag and drop on mobile and touch devices.
- **Emoji Sizes**: Offers different size options for the emoji display.
- **LRU Cache**: Least Recently Used cache to store frequently used emojis, improving performance.
- **Local Storage**: Exposes local storage support for storing emoji preferences.

## Keyboard Shortcuts

You can enable shortcuts for opening the emoji drawer. By default, these include:

- `Windows logo key + . (period)`
- `Ctrl + Cmd + Space` on MacOS

Shortcuts can be customized based on user preference using the `isShortCut` attribute.

## Example Usage

Here’s how you can use the component in an HTML file:

```html
<input-emoji
  emojiDrawerWithInput
  floating
  accent-color="blue"
  theme-color="light"
  font-color="black"
></input-emoji>
```
