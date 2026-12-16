export function enableArtworkPull(edge: HTMLElement) {
  const screen = document.body;
  let expanded = false;
  let drag: { id: number; x: number; y: number; limit: number } | undefined;

  function reveal(pixels: number) {
    screen.style.setProperty("--art-reveal", pixels + "px");
  }

  edge.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    const limit = Math.min(140, Math.max(76, window.innerHeight * .15));
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, limit };
    edge.setPointerCapture(event.pointerId);
    screen.classList.add("pulling-art");
  };

  edge.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    const dy = event.clientY - drag.y;
    if (Math.abs(dy) < Math.abs(event.clientX - drag.x)) return;
    const start = expanded ? drag.limit : 0;
    reveal(Math.min(drag.limit, Math.max(0, start + dy)));
  };

  function finish(event: PointerEvent, cancelled = false) {
    if (drag?.id !== event.pointerId) return;
    const dy = event.clientY - drag.y;
    const dx = event.clientX - drag.x;
    if (!cancelled && Math.abs(dy) >= 32 && Math.abs(dy) > Math.abs(dx)) {
      expanded = dy > 0;
    }
    const limit = drag.limit;
    drag = undefined;
    screen.classList.remove("pulling-art");
    screen.classList.toggle("art-revealed", expanded);
    reveal(expanded ? limit : 0);
  }

  edge.onpointerup = event => finish(event);
  edge.onpointercancel = event => finish(event, true);
  edge.onlostpointercapture = event => finish(event, true);
}
