import { Container, Graphics, Renderer, Sprite, Texture } from "pixi.js";
import { Rng } from "./rng";

const MAX_FLOWERS = 260;

let flowerTextures: Texture[] | null = null;

/** Flowers that sprout where trash used to be, so a well-played match visibly brings the map back to life. */
export class FlowerLayer {
  readonly container = new Container();
  private count = 0;

  constructor(renderer: Renderer) {
    flowerTextures ??= buildFlowers(renderer);
  }

  /** Sometimes leave a flower where trash used to be. */
  maybeFlower(x: number, y: number, rng: Rng): void {
    if (rng.next() < 0.3) this.flower(x, y, rng);
  }

  /** A cleaned zone bursts into bloom. */
  flowerBurst(x: number, y: number, radius: number, rng: Rng): void {
    for (let i = 0; i < 9; i++) {
      const ang = rng.range(0, Math.PI * 2);
      const d = rng.range(0, radius * 0.85);
      this.flower(x + Math.cos(ang) * d, y + Math.sin(ang) * d, rng);
    }
  }

  private flower(x: number, y: number, rng: Rng): void {
    if (this.count >= MAX_FLOWERS || !flowerTextures) return;
    this.count++;
    const sprite = new Sprite(rng.pick(flowerTextures));
    sprite.anchor.set(0.5);
    sprite.position.set(x + rng.range(-14, 14), y + rng.range(-14, 14));
    sprite.rotation = rng.range(-0.4, 0.4);
    sprite.scale.set(rng.range(0.8, 1.25));
    this.container.addChild(sprite);
  }
}

/** Tiny flowers/sprouts left behind on cleaned ground. */
function buildFlowers(renderer: Renderer): Texture[] {
  const daisy = new Graphics();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    daisy.ellipse(Math.cos(a) * 5.5, Math.sin(a) * 5.5, 4, 2.6).fill(0xfdfaf2);
  }
  daisy.circle(0, 0, 3.2).fill(0xf2c14e);

  const tulip = new Graphics()
    .moveTo(0, 10)
    .lineTo(0, 2)
    .stroke({ width: 2, color: 0x55803c })
    .ellipse(-4, 8, 3.5, 2)
    .fill(0x67994a)
    .poly([-4.5, 2, -3, -7, 0, -3, 3, -7, 4.5, 2])
    .fill(0xe06a86)
    .stroke({ width: 1.5, color: 0xb04a64 });

  const sprout = new Graphics()
    .moveTo(0, 8)
    .quadraticCurveTo(-1, 0, -5, -4)
    .stroke({ width: 2.2, color: 0x67994a })
    .moveTo(0, 8)
    .quadraticCurveTo(1, 0, 5, -5)
    .stroke({ width: 2.2, color: 0x7cb35a })
    .ellipse(-5.5, -4.5, 3, 1.8)
    .fill(0x7cb35a)
    .ellipse(5.5, -5.5, 3.2, 2)
    .fill(0x8fc46b);

  const bloom = new Graphics();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    bloom.circle(Math.cos(a) * 4.2, Math.sin(a) * 4.2, 3.2).fill(0xf4a259);
  }
  bloom.circle(0, 0, 2.6).fill(0xa8631f);

  return [daisy, tulip, sprout, bloom].map((g) => {
    const tex = renderer.generateTexture({ target: g, resolution: 2 });
    g.destroy();
    return tex;
  });
}
