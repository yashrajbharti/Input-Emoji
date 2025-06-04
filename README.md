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
    ```![Screenshot_20240911-004022](https://github.com/user-attachments/assets/270d6923-a5a9-47ad-b75b-9df83718cdcb)
![Screenshot_20240911-003600](https://github.com/user-attachments/assets/c775324a-815d-4207-a1f3-19fcaa3fbe72)
![Screenshot_20240911-003556](https://github.com/user-attachments/assets/f16cd470-70b5-4fb1-9c34-6892e506d050)
![Screenshot 2024-09-11 at 12 36 59 AM](https://github.com/user-attachments/assets/44f84a33-dd62-483b-b00d-703b386e6e1c)


### References

https://github.com/jmadler/emoji-picker

https://github.com/joeattardi/picmo

https://emojipedia.org

https://github.com/w3c/html/issues/495

https://discourse.wicg.io/t/invoke-emoji-input/1030/

https://www.npmjs.com/package/react-input-emoji

https://stackoverflow.com/questions/66261433/add-emojis-to-input

    
