// Dialogue drawn as paths in the bubble artwork.
const bubbleText = {
  1: "We are in the desert.",
  2: "Why are we in the desert?",
  3: "What do we do now?",
  4: "Let’s explore.",
  5: "Look, a tent! Let’s set up camp before night falls.",
  6: "Oh no! There is a snake in front of the tent!",
  8: "Hah! The snake is no more!",
  10: "Hmm… A branch from that dead tree could be used as a deadly club.",
  11: "Let’s go hit the snake with this heavy branch!",
  12: "There is a scary wolf here!",
  13: "Let’s go back!",
  14: "Let’s go back!",
  15: "How do we make it go away?",
  16: "There is a box of matches in this bag!",
  17: "I bet the wolf is afraid of fire.",
  18: "What do we light on fire?",
  19: "I don’t think hitting the wolf like we did the snake is a good idea…",
  20: "Nice! We use the matches to light a branch on fire!",
  21: "I bet we can scare away the wolf with this torch!",
  23: "I bet we can scare away the wolf with this torch!",
  24: "Excellent! The wolf is afraid of the fire!",
  25: "Now we can finally get some rest!",
  26: "We survived our first day and night in the desert.",
  27: "What do we do now?",
  28: "We cannot sleep before the wolf stops howling!",
};

let returnFocus;

function bubble(id, onComplete) {
  const ids = id instanceof Array ? id : [id];
  let remaining = ids.length;
  if (!document.body.classList.contains("has-bubble")) {
    returnFocus = document.activeElement;
  }
  document.getElementById(dayOrNight).inert = true;
  document.body.classList.add("has-bubble");
  ids.forEach((bubbleId) =>
    bubbleOnce(bubbleId, () => {
      remaining -= 1;
      if (remaining === 0 && onComplete) {
        onComplete();
      }
    })
  );
  document.querySelector(".bubble").focus();
}
// Bubble art is referenced by number ("05", 28, ...). Any non-numeric id is a
// plain-text hint (e.g. story `locked: "It´s a tree."`) and must be rendered as
// text: building `url(bubbles/bubble-It´s a tree..svg)` yields an invalid,
// space-containing url the CSS parser drops, plus a `100 - "It´s a tree."` = NaN
// z-index — leaving an invisible, art-less bubble and never showing the hint.
function isBubbleArtId(id) {
  return typeof id === "number" || /^\d+$/.test(String(id));
}

function bubbleOnce(id, onDismissed) {
  const el = document.createElement("button");
  el.inert = !!document.querySelector(".bubble");
  el.className = "bubble";
  el.addEventListener("click", () => {
    el.remove();
    onDismissed();
    const next = document.querySelector(".bubble");
    if (next) {
      next.inert = false;
      next.focus();
    } else {
      document.body.classList.remove("has-bubble");
      document.getElementById(dayOrNight).inert = false;
      returnFocus?.focus();
    }
  });

  if (isBubbleArtId(id)) {
    el.setAttribute("aria-label", bubbleText[Number(id)]);
    el.style.zIndex = String(100 - Number(id));
    el.style.backgroundImage = `url(bubbles/bubble-${id}.svg)`;
  } else {
    el.classList.add("bubble--text");
    el.style.zIndex = "60";
    const text = document.createElement("span");
    text.className = "bubble__text";
    text.textContent = String(id);
    el.appendChild(text);
  }

  document.body.appendChild(el);
}
