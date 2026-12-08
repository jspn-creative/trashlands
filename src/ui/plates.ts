// Optional helpers for plates.css. A browser with CSS random() needs this file only for the two light effects.

const NUMBERS = 16;

/** Gives one plate a new set of random numbers, so its corners, chips, and wear change. */
export function roll(plate: HTMLElement): void {
  for (let i = 1; i <= NUMBERS; i++) plate.style.setProperty(`--r${i}`, Math.random().toFixed(4));
}

/** Rolls every plate and every stone heading inside `root`. */
export function rollAll(root: ParentNode = document): void {
  for (const plate of root.querySelectorAll<HTMLElement>(".plate, .stone-text")) roll(plate);
}

/**
 * An element with `data-plate-light` shines on the edge of the plate around it. The light sits at the center of that element and stays there when the plate changes size. The attribute value is the color of the light, and an empty value keeps the color of the plate.
 */
export function watchLights(root: ParentNode = document): void {
  for (const source of root.querySelectorAll<HTMLElement>("[data-plate-light]")) {
    const plate = source.closest<HTMLElement>(".plate");
    if (!plate || plate.hasAttribute("data-lit")) continue;
    const place = () => {
      const box = plate.getBoundingClientRect();
      const at = source.getBoundingClientRect();
      plate.style.setProperty("--light-x", `${at.left + at.width / 2 - box.left}px`);
      plate.style.setProperty("--light-y", `${at.top + at.height / 2 - box.top}px`);
    };
    plate.setAttribute("data-lit", "");
    const color = source.getAttribute("data-plate-light");
    if (color) plate.style.setProperty("--light-color", color);
    new ResizeObserver(place).observe(plate);
    place();
  }
}

let started = false;

/** Call one time after the plates are in the page. */
export function initPlates(root: ParentNode = document): void {
  // Without random(), every plate gets the same shape. Roll them here so each one differs.
  if (!CSS.supports("width", "random(1px, 2px)")) rollAll(root);
  watchLights(root);
  if (started) return;
  started = true;

  // The edge light follows a mouse or a pen. CSS shows the light on hover, and this only reports where the pointer is, at most one time per frame. A device that cannot hover gets no listener.
  if (!matchMedia("(any-hover: hover)").matches) return;
  let pending: PointerEvent | null = null;
  let frame = 0;
  addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      pending = event;
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        const target = pending?.target;
        const plate = target instanceof Element ? target.closest<HTMLElement>(".plate") : null;
        if (!pending || !plate || plate.hasAttribute("data-lit")) return;
        const box = plate.getBoundingClientRect();
        plate.style.setProperty("--light-x", `${pending.clientX - box.left}px`);
        plate.style.setProperty("--light-y", `${pending.clientY - box.top}px`);
      });
    },
    { passive: true },
  );
}
