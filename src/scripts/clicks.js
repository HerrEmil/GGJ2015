function clickHandler(id) {
  for (const key in story) {
    const obj = story[key];
    if (obj.id === id) {
      if (obj.sound) {
        const a = new Audio(obj.sound);
        a.play();
      }
      // One success path, guarded once: `fulfilled` is what stops a step re-firing
      // its success set or re-arming `nextScene` on a repeat click. Locked hints
      // still repeat — `fulfilled` can only be set once the premise is met.
      if (obj.premise && !story[obj.premise].fulfilled) {
        bubble(obj.locked);
      } else if (!obj.fulfilled) {
        bubble(obj.success, obj.nextScene ? () => switchScene(obj.nextScene) : undefined);
        obj.fulfilled = true;
      }
    }
  }
}

const targetNames = {
  tent: "Tent", tent_2_: "Tent",
  dead_x5F_tree_3_: "Dead tree", dead_x5F_tree_4_: "Dead tree",
  wolf_1_: "Wolf", wolf_2_: "Wolf",
  bag: "Bag",
};

function handleClicks(f, ids) {
  ids.forEach((id) => {
    if (!targetNames[id]) return;
    const target = f.select(`#${id}`).node;
    target.setAttribute("role", "button");
    target.setAttribute("aria-label", targetNames[id]);
    target.setAttribute("tabindex", "0");
    target.addEventListener("click", () => clickHandler(id));
    target.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) clickHandler(id);
    });
    target.addEventListener("focus", () => {
      if (!target.matches(":focus-visible")) return;
      const rect = target.getBoundingClientRect();
      const scene = _sceneState.container.getBoundingClientRect();
      if (rect.left < scene.left || rect.right > scene.right) {
        panScene(scene.left + scene.width / 2 - rect.left - rect.width / 2);
      }
    });
  });
}
