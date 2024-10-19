# Input-Emoji

# input mode emoji

- emoji drawer
- color
- typography
- fixed
- movable
- search
- accent-color
- open()
- focus
- inputmode
- json
- function export
- skin tone
- just emoji, emoji + keyboard, only functions
- accent color
- theme color
- font color

:balloon: - convert to emoji

- LRU cache
- local storage not directly (just expose for storage)

JSON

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

- search by emoji, name
- local storage support
- if default skin tone can be fixed
- LRU cache to local storage
- default tone
- drag & drop emoji (phone touch)
- different size modes
- frequently used section 🕢
- "emojiDrawerWithIcon" | "emojiDrawerWithInput" | "emojiDrawerFunction"
- "floating" | "fixed" - emoji drawer
- isShortCut - ctrl + e (by default false)
- shortcut emoji open in window/mac/linux (Windows logo key + . (period)) , (ctrl + cmd + space)
- shortcut keys can be decided by end user to open drawer
- :D -> 😃 :smiley: , :rose: -> 🌹 only "emojiDrawerWithInput" has this feature
- keyboard show again on search input click
- drag handle
- onclick emoji
