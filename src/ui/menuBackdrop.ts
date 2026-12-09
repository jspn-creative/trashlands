import "./menuBackdrop.css";

/** Back to front. The files are web copies of the layers of art/menu/apoc-bg.psd. */
const LAYERS = ["bg", "mg-left", "mg-right", "fg-left", "fg-right"];

let mounted = false;

/**
 * Puts the layered junk heap background behind the menus. It shows on the menus and hides during a match.
 * In dev, ?menubg=none leaves it out, and the menus draw the gradient of menu.css. ?tune=heaps adds sliders for the heap placement.
 */
export function mountMenuBackdrop(): void {
  const params = new URLSearchParams(location.search);
  if (import.meta.env.DEV && params.get("menubg") === "none") return;
  const root = document.createElement("div");
  root.id = "menu-backdrop";
  root.setAttribute("aria-hidden", "true");
  const images = LAYERS.map((name) => {
    const img = document.createElement("img");
    img.className = name;
    img.alt = "";
    img.draggable = false;
    img.src = `/menu/${name}.webp`;
    root.appendChild(img);
    return img;
  });
  document.getElementById("vignette")!.after(root);
  mounted = true;
  setMenuBackdrop(true);
  if (import.meta.env.DEV && params.get("tune") === "heaps") void import("./heapTuner").then((m) => m.mountHeapTuner(root));
  // A layer that fails to load draws nothing; the others still show.
  void Promise.allSettled(images.map((img) => img.decode())).then(() => root.classList.add("ready"));
}

export function setMenuBackdrop(visible: boolean): void {
  if (mounted) document.body.classList.toggle("menu-backdrop", visible);
}

/** For the dev capture address, which never shows a menu. Hiding the backdrop fades it out, and a capture frame taken during that fade would show it. */
export function removeMenuBackdrop(): void {
  document.getElementById("menu-backdrop")?.remove();
  document.body.classList.remove("menu-backdrop");
  mounted = false;
}
