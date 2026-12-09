/**
 * Dev-only sliders for the five tuning numbers at the top of menuBackdrop.css, shown by ?tune=heaps.
 * Drag the panel by its header to move it out of the way. A slider sets its number on #menu-backdrop as an inline style, so a reload goes back to the CSS.
 */
const KNOBS = [
  { name: "--knee", label: "Knee height", hint: "Below this height the heaps stop keeping their share of the screen", min: 300, max: 1500, step: 10, unit: "px" },
  { name: "--front-shrink", label: "Front shrink", hint: "Below the knee: 1 shrinks the front heaps in step with the height, 0 not at all", min: 0, max: 1, step: 0.05, unit: "" },
  { name: "--mid-shrink", label: "Middle shrink", hint: "The same for the middle heaps", min: 0, max: 1, step: 0.05, unit: "" },
  { name: "--rise-drop", label: "Middle sink rate", hint: "Below the knee: px the middle heaps sink for each px of height lost", min: 0, max: 1.5, step: 0.05, unit: "" },
  { name: "--rise-min", label: "Middle min rise", hint: "The middle heaps stop sinking when their feet are this far above the bottom edge", min: 0, max: 400, step: 5, unit: "px" },
];

const CSS = `
#heap-tuner { position: fixed; top: 8px; right: 8px; z-index: 100; width: 330px; max-height: calc(100vh - 16px); overflow: auto;
  padding: 6px 10px; background: rgb(20 16 12 / 0.9); color: #eee; font: 12px/1.3 system-ui, sans-serif; border-radius: 6px; }
#heap-tuner summary { cursor: grab; font-weight: 600; touch-action: none; user-select: none; }
#heap-tuner.dragging summary { cursor: grabbing; }
#heap-tuner label { display: grid; grid-template-columns: 9.5em 1fr 3.6em; align-items: center; gap: 6px; }
#heap-tuner label span { text-align: right; }
#heap-tuner .readout { color: #aaa; margin-bottom: 2px; }
#heap-tuner .row { display: flex; align-items: center; gap: 8px; margin-top: 4px; }
#heap-tuner pre { margin: 4px 0 0; padding: 4px; background: #000; user-select: all; white-space: pre-wrap; }
body.heap-tuner-bare .overlay { visibility: hidden; }
`;

export function mountHeapTuner(backdrop: HTMLElement): void {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  const panel = document.createElement("details");
  panel.id = "heap-tuner";
  panel.open = true;
  panel.innerHTML = `<summary>Heap tuning</summary><div class="readout"></div>`;
  const readout = panel.querySelector<HTMLElement>(".readout")!;
  const fromCss = getComputedStyle(backdrop);

  const inputs = KNOBS.map((knob) => {
    const label = document.createElement("label");
    label.title = knob.hint;
    const input = document.createElement("input");
    input.type = "range";
    input.min = String(knob.min);
    input.max = String(knob.max);
    input.step = String(knob.step);
    input.value = String(parseFloat(fromCss.getPropertyValue(knob.name)));
    const value = document.createElement("span");
    label.append(knob.label, input, value);
    panel.appendChild(label);
    const apply = () => {
      value.textContent = input.value + knob.unit;
      backdrop.style.setProperty(knob.name, input.value + knob.unit);
    };
    input.addEventListener("input", () => {
      apply();
      update();
    });
    apply();
    return { knob, input };
  });

  const row = document.createElement("div");
  row.className = "row";
  const copy = document.createElement("button");
  copy.type = "button";
  copy.textContent = "Copy values";
  copy.addEventListener("click", () => void navigator.clipboard.writeText(copyText.textContent ?? ""));
  const bareBox = document.createElement("input");
  bareBox.type = "checkbox";
  bareBox.addEventListener("change", () => document.body.classList.toggle("heap-tuner-bare", bareBox.checked));
  const bare = document.createElement("span");
  bare.append(bareBox, " Hide the menu");
  row.append(copy, bare);
  const copyText = document.createElement("pre");
  panel.append(row, copyText);

  const feet = (name: string) => Math.round(parseFloat(getComputedStyle(backdrop.querySelector(`.${name}`)!).bottom));
  function update(): void {
    readout.textContent = `Window ${innerWidth} x ${innerHeight}. Middle heaps' feet ${feet("mg-left")} px and ${feet("mg-right")} px above the bottom.`;
    copyText.textContent = inputs.map(({ knob, input }) => `${knob.name}: ${input.value}${knob.unit};`).join("\n");
  }
  addEventListener("resize", update);
  document.body.appendChild(panel);
  makeDraggable(panel, panel.querySelector("summary")!);
  update();
}

/** Moves the panel while its header is dragged. A press that does not move still opens and closes the panel. */
function makeDraggable(panel: HTMLElement, handle: HTMLElement): void {
  let start: { x: number; y: number; left: number; top: number } | null = null;
  let moved = false;
  handle.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const box = panel.getBoundingClientRect();
    start = { x: event.clientX, y: event.clientY, left: box.left, top: box.top };
    moved = false;
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener("pointermove", (event) => {
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) < 4) return;
    moved = true;
    panel.classList.add("dragging");
    const left = Math.min(Math.max(0, start.left + dx), innerWidth - 40);
    const top = Math.min(Math.max(0, start.top + dy), innerHeight - 20);
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    panel.style.right = "auto";
  });
  const end = () => {
    start = null;
    panel.classList.remove("dragging");
  };
  handle.addEventListener("pointerup", end);
  handle.addEventListener("pointercancel", end);
  handle.addEventListener("click", (event) => {
    if (moved) event.preventDefault();
    moved = false;
  });
}
