# Input-Emoji

## input mode emoji  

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

    ```json
    {
     "slug": "smiley",
     "unicode": "U+1F603",
     "htmlEntity": ["&#128515;", "&#x1F603;"],
     "emoticon": ":D",
     "emoji": "😃",
     "name": "smiley",
     "tags": ["Smiling & Affectionate","face", "smile", "happy"],
     "variant": ["😃"],
     "group": "Smileys and emotions"
    }
    ```

    ```json
    {
     "slug": "thumbs_up",
     "unicode": "U+1F44D",
     "htmlEntity": ["&#128077;", "&#x1F44D;"],
     "emoticon": "",
     "emoji": "👍",
     "name": "thumbs up",
     "tags": ["hand", "thumb", "approval", "like"],
     "variant": ["👍", "👍🏻", "👍🏼", "👍🏽", "👍🏾", "👍🏿"],
     "group": "Smileys and emotions"
    }
    ```
