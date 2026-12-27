function enableArrowKeyPanning(panCallback) {
  setInterval(isKeyPressed, 16);
  function isKeyPressed() {
    keys.forEach((key) => {
      if (key.isPressed() === 37) panCallback(3);
      if (key.isPressed() === 39) panCallback(-3);
    });
  }
}

// A TouchEvent has no coordinates of its own: they are on its touch point.
// clientX is in page pixels, like the layer offsets, so the scene follows the
// finger even when a phone draws the page scaled down (screenX would not).
function pointerX(e) {
  return e.touches ? e.touches[0].clientX : e.screenX;
}

// A press that moves further than this is a pan, not a click.
const PAN_CLICK_SLOP = 5;

function onMouseDrag(callback) {
  const body = document.body;
  let startX;
  let panned = 0;
  body.addEventListener(normalizedEvents.down, mouseDown);
  // The middle layer follows the pointer 1:1, so a mouse pan that starts on the
  // tent or a tree also ends on it and the browser reports a click there. Only
  // the scene is guarded: bubbles and the layer arrows keep every click. A
  // finger needs no guard, the browser sends no click after a touch that moved.
  window.addEventListener("click", swallowClickAfterPan, true);
  function swallowClickAfterPan(e) {
    if (panned > PAN_CLICK_SLOP && e.target.closest(".layer")) e.stopPropagation();
  }
  function mouseDown(e) {
    startX = pointerX(e);
    panned = 0;
    e.stopPropagation();
    e.cancelBubble = true;
    window.addEventListener(normalizedEvents.move, drag);
    window.addEventListener(normalizedEvents.up, mouseUp);
  }
  function mouseUp() {
    window.removeEventListener(normalizedEvents.move, drag);
    window.removeEventListener(normalizedEvents.up, mouseUp);
  }
  function drag(e) {
    const x = pointerX(e);
    const diffX = x - startX;
    startX = x;
    if (!e.touches) panned += Math.abs(diffX);
    callback(diffX, e);
  }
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

// `layers` defaults to the container's active triple; switchLayer overrides it
// because during its fade the leaving layer still carries its old type class,
// so a re-query mid-transition would grab the wrong element.
function makeSceneMovable(container, layers = activeLayers(container)) {
  if (!_sceneState) {
    // Position stored as ratio of container width (-2 to 0), resize-independent
    _sceneState = { positionRatio: -1, layers, container, width: container.offsetWidth };

    function drag(diffX) {
      const state = _sceneState;
      state.positionRatio = Math.max(-2, Math.min(0, state.positionRatio + diffX / state.width));
      applyPosition();
    }
    onMouseDrag(drag);
    enableArrowKeyPanning(drag);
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
