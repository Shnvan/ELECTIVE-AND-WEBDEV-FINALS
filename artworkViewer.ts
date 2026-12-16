export function openArtworkViewer(images: readonly [string, string], restoreFocus: () => void) {
  const dialog = document.createElement("dialog");
  dialog.className = "artwork-viewer";
  dialog.setAttribute("aria-labelledby", "artwork-viewer-title");
  dialog.innerHTML = `
    <div class="artwork-viewer-top">
      <h2 id="artwork-viewer-title">Quiz artwork</h2>
      <button type="button" data-art-close autofocus>Close</button>
    </div>
    <div class="artwork-frame"></div>
    <div class="artwork-viewer-nav">
      <button type="button" data-art-prev>Previous</button>
      <span role="status"></span>
      <button type="button" data-art-next>Next</button>
    </div>`;
  const frame = dialog.querySelector<HTMLElement>(".artwork-frame")!;
  const status = dialog.querySelector<HTMLElement>('[role="status"]')!;
  const previous = dialog.querySelector<HTMLButtonElement>("[data-art-prev]")!;
  const next = dialog.querySelector<HTMLButtonElement>("[data-art-next]")!;
  let current = 0;

  function show(index: number) {
    current = index;
    const image = new Image();
    image.alt = index === 0 ? "Left quiz illustration" : "Right quiz illustration";
    image.referrerPolicy = "no-referrer";
    image.onerror = () => {
      if (image.parentElement !== frame) return;
      const message = document.createElement("p");
      message.setAttribute("role", "status");
      message.textContent = "This illustration could not load.";
      image.replaceWith(message);
    };
    frame.replaceChildren(image);
    image.src = images[index];
    status.textContent = (index + 1) + " / " + images.length;
    previous.disabled = index === 0;
    next.disabled = index === images.length - 1;
  }

  function move(offset: number) {
    const index = current + offset;
    if (index < 0 || index >= images.length) return;
    const focused = document.activeElement;
    show(index);
    if (focused === previous && previous.disabled) next.focus();
    if (focused === next && next.disabled) previous.focus();
  }

  previous.onclick = () => move(-1);
  next.onclick = () => move(1);
  dialog.querySelector<HTMLButtonElement>("[data-art-close]")!.onclick = () => dialog.close();
  dialog.onkeydown = event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  };

  let swipe: { id: number; x: number; y: number } | undefined;
  frame.onpointerdown = event => {
    if (event.pointerType !== "touch" || !event.isPrimary) return;
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    frame.setPointerCapture(event.pointerId);
  };
  frame.onpointerup = event => {
    if (swipe?.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = undefined;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
  };
  frame.onpointercancel = () => { swipe = undefined; };
  dialog.onclose = () => {
    dialog.remove();
    restoreFocus();
  };
  document.body.append(dialog);
  show(0);
  dialog.showModal();
}
