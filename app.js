const urls = [
  "./data/Animals and Nature.txt",
  "./data/Flags.txt",
  "./data/Food and Drink.txt",
  "./data/Objects.txt",
  "./data/People.txt",
  "./data/Smileys and emotions.txt",
  "./data/Symbols.txt",
  "./data/Travel and Places.txt",
];
const fetchData = async () => {
  const res = await fetch(urls[5]);
  const text = await res.text();
  generateEmoji([...text]);
};

const generateEmoji = (emojis) => {
  const container = document.createElement("div");
  let joinEmoji = false;
  let variantEmoji = "";

  for (let i = 0; i < emojis.length; i++) {
    const emoji = emojis[i];
    if (emoji === "(") joinEmoji = true;
    if (emoji === ")") joinEmoji = false;
    if (emoji === "(" || emoji === ")") continue;
    let lastEmoji;
    if (joinEmoji) {
      lastEmoji = container.lastChild.textContent;
      variantEmoji += emoji;
    } else {
      let span = document.createElement("span");
      span.textContent = `{
     "slug": "",
     "unicode": "",
     "htmlEntity": [],
     "emoticon": "",
     "emoji": "${emoji}",
     "name": "thumbs up",
     "tags": [],
     "variant": ${variantEmoji},
     "group": ""
    },`;
      variantEmoji = "";
      container.appendChild(span);
    }
  }
  document.body.appendChild(container);
};

fetchData();
