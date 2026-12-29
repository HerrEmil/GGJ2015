// The middle layer follows the pointer, so a drag can start and end on
// the same story target. Suppress that click while allowing small slips.
const PAN_CLICK_SLOP = 5;

function onPointerDrag(pan) {
  let pointer;
  let lastX;
  let panned = 0;
  document.body.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    pointer = e.pointerId;
    lastX = e.clientX;
    panned = 0;
  });
  window.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pointer) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    panned += Math.abs(dx);
    pan(dx);
  });
  function stop(e) {
    if (e.pointerId === pointer) pointer = undefined;
  }
  window.addEventListener("pointerup", stop);
  window.addEventListener("pointercancel", stop);
  window.addEventListener("blur", () => { pointer = undefined; });
  window.addEventListener("click", (e) => {
    if (panned > PAN_CLICK_SLOP && e.target.closest(".layer")) e.stopPropagation();
  }, true);
}

let _sceneState = null;
const layerFactors = [0.5, 1, 2];

// A scene's three currently-visible layers, in the same background -> foreground
// order as layerFactors. This is makeSceneMovable's default layer set; only a
// caller whose layer classes are mid-transition needs to pass its own.
function activeLayers(container) {
  return [
    container.querySelector(".layer--half"),
    container.querySelector(".layer--normal"),
    container.querySelector(".layer--twice"),
  ];
}

function applyPosition() {
  const { layers, width, positionRatio } = _sceneState;
  for (let i = 0; i < 3; i++) {
    layers[i].style.left = `${positionRatio * width * layerFactors[i]}px`;
  }
}

function panScene(diffX) {
  const state = _sceneState;
  state.positionRatio = Math.max(-2, Math.min(0, state.positionRatio + diffX / state.width));
  applyPosition();
}

// `layers` defaults to the container's active triple; switchLayer overrides it
// because during its fade the leaving layer still carries its old type class,
// so a re-query mid-transition would grab the wrong element.
function makeSceneMovable(container, layers = activeLayers(container)) {
  // Only the middle layer is playable. Pointer-events alone doesn't stop Tab.
  container.querySelectorAll(".layer").forEach((layer) => {
    layer.inert = layer !== layers[1];
  });
  if (!_sceneState) {
    // Position stored as ratio of container width (-2 to 0), resize-independent
    _sceneState = { positionRatio: -1, layers, container, width: container.offsetWidth };

    onPointerDrag(panScene);
    enableArrowKeyPanning(panScene);
    window.addEventListener('resize', function() {
      _sceneState.width = _sceneState.container.offsetWidth;
      applyPosition();
    });
  } else {
    _sceneState.layers = layers;
    _sceneState.container = container;
    _sceneState.width = container.offsetWidth;
  }

  applyPosition();
}
