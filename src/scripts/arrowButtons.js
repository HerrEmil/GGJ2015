function enableArrowKeyPanning(pan) {
  const held = new Set();
  document.addEventListener("keydown", ({ key }) => {
    if (key === "ArrowLeft" || key === "ArrowRight") held.add(key);
  });
  document.addEventListener("keyup", ({ key }) => held.delete(key));
  window.addEventListener("blur", () => held.clear());

  setInterval(() => {
    if (held.size === 1) pan(held.has("ArrowLeft") ? 3 : -3);
  }, 16);
}

document.addEventListener("keyup", ({ key }) => {
  // Same rule as the on-screen nav arrows: no layer switching behind a bubble.
  if (document.body.classList.contains("has-bubble")) return;
  if (key === "ArrowUp") switchLayer("up");
  if (key === "ArrowDown") switchLayer("down");
});
