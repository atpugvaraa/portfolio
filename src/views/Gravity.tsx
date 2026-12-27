import { calmMotion, clamp, find, lerp, swallowClick } from "@/views/Helpers";

import { place } from "@/views/Stack";

import * as Matter from "matter-js";

import * as Motion from "motion";

const { window, document } = globalThis as any;

export class Tile {
  link: any;
  picture: any;
  body: any;
  size: number;
  homeX = 0;
  homeY = 0;
  isLoose = false;
  trip: any = null;
  constructor(link: any) {
    this.link = link;
    this.picture = link.querySelector("img");
    this.size = Number(link.querySelector("img").offsetWidth);
    const side = Number(link.querySelector("img").offsetWidth);
    this.body = Matter.Bodies.rectangle(0, 0, side, side, {
      chamfer: { radius: side * 0.24 },
      restitution: 0.42,
      friction: 0.35,
      frictionAir: 0.008,
    });
    Matter.Body.setStatic(this.body, true);
  }
  get x(): number {
    return Number(this.body.position.x);
  }
  get y(): number {
    return Number(this.body.position.y);
  }
  get angle(): number {
    return Number(this.body.angle);
  }
  draw() {
    this.picture.style.translate = `${this.x - this.homeX}px ${this.y - this.homeY}px`;
    this.picture.style.rotate = `${this.angle}rad`;
  }
}
export class Gravity {
  engine: any = Matter.Engine.create();
  button: any = find("#shake");
  row: any = find(".apps");
  still: any = calmMotion();
  tiles: Tile[] = [];
  walls: any[] = [];
  held: Tile | null = null;
  hook: any = null;
  pointer = -1;
  startX = 0;
  startY = 0;
  hasMoved = false;
  frame: any = null;
  last = 0;
  quiet = 0;
  hasTilt = false;
  lastShake = 0;
  step = 1000 / 120;
  constructor() {
    this.engine.gravity.y = 1.5;
    for (const link of Array.from<any>(this.row.querySelectorAll("a"))) {
      const tile = new Tile(link);
      this.tiles = this.tiles.concat([tile]);
      Matter.Composite.add(this.engine.world, tile.body);
    }
    this.listen();
  }
  listen() {
    this.row.addEventListener("pointerdown", (e: any) => this.press(e));
    window.addEventListener("pointermove", (e: any) => this.move(e));
    window.addEventListener("pointerup", (e: any) => this.release(e));
    window.addEventListener("pointercancel", (e: any) => this.release(e));
    document.addEventListener("visibilitychange", () => this.wake());
    this.button.addEventListener("click", () => {
      if (this.isAnyLoose()) {
        this.tidy();
      } else {
        this.shake();
        (async () => await this.feelTilt())();
      }
    });
    Matter.Events.on(this.engine, "collisionStart", (e: any) => {
      for (const pair of Array.from<any>(e.pairs)) {
        for (const tile of this.tiles) {
          if (!(!tile.isLoose && tile.trip == null)) {
            continue;
          }
          const other: any =
            pair.bodyA === tile.body
              ? pair.bodyB
              : pair.bodyB === tile.body
                ? pair.bodyA
                : null;
          if (other != null && Number(other.speed) > 3) {
            this.loosen(tile);
          }
        }
      }
    });
  }
  press(e: any) {
    if (
      this.still.matches === true ||
      this.held != null ||
      Number(e.button) !== 0 ||
      document.body.classList.contains("open") === true
    ) {
      return;
    }
    const link: any = e.target.closest("a");
    let tile;
    if (!(
      link != null &&
      (tile = this.tiles.find(($0) => $0.link === link) ?? null) != null
    )) {
      return;
    }
    e.stopPropagation();
    this.held = tile;
    this.pointer = Number(e.pointerId);
    this.startX = Number(e.clientX);
    this.startY = Number(e.clientY);
    this.hasMoved = false;
    if (tile.isLoose || tile.trip != null) {
      this.grip(tile, this.startX, this.startY);
    }
  }
  move(e: any) {
    const tile = this.held;
    if (!(tile != null && Number(e.pointerId) === this.pointer)) {
      return;
    }
    const x = Number(e.clientX);
    const y = Number(e.clientY);
    if (!this.hasMoved && Math.hypot(x - this.startX, y - this.startY) < 6) {
      return;
    }
    this.hasMoved = true;
    if (this.hook == null) {
      this.grip(tile, this.startX, this.startY);
    }
    this.hook.pointA = { x: x, y: y };
    this.wake();
  }
  release(e: any) {
    const tile = this.held;
    if (!(tile != null && Number(e.pointerId) === this.pointer)) {
      return;
    }
    this.held = null;
    if (this.hook != null) {
      Matter.Composite.remove(this.engine.world, this.hook);
      this.hook = null;
      const speed = Number(tile.body.speed);
      if (speed > 40) {
        Matter.Body.setSpeed(tile.body, 40);
      }
    }
    if (this.hasMoved) {
      swallowClick();
    }
    this.wake();
  }
  grip(tile: Tile, x: number, y: number) {
    this.loosen(tile);
    const reach = tile.size / 2;
    const point: any = {
      x: clamp(x - tile.x, -reach, reach),
      y: clamp(y - tile.y, -reach, reach),
    };
    this.hook = Matter.Constraint.create({
      pointA: { x: x, y: y },
      bodyB: tile.body,
      pointB: point,
      length: 0,
      stiffness: 0.35,
      damping: 0.12,
    });
    Matter.Composite.add(this.engine.world, this.hook);
    this.wake();
  }
  isAnyLoose(): boolean {
    return this.tiles.some(($0) => $0.isLoose);
  }
  loosen(tile: Tile) {
    if (tile.trip != null) {
      tile.trip.stop();
      tile.trip = null;
    }
    if (tile.isLoose) {
      return;
    }
    tile.isLoose = true;
    Matter.Body.setStatic(tile.body, false);
    tile.link.classList.add("loose");
    this.button.textContent = "Put back";
    this.wake();
  }
  shake() {
    if (this.still.matches === true) {
      return;
    }
    for (const tile of this.tiles) {
      this.loosen(tile);
      Matter.Body.setVelocity(tile.body, {
        x: (this.chance() - 0.5) * 22,
        y: -10 - this.chance() * 12,
      });
      Matter.Body.setAngularVelocity(tile.body, (this.chance() - 0.5) * 0.4);
    }
    this.wake();
  }
  chance(): number {
    return Number(window.Math.random());
  }
  tidy() {
    if (!this.isAnyLoose()) {
      return;
    }
    if (this.hook != null) {
      Matter.Composite.remove(this.engine.world, this.hook);
      this.hook = null;
    }
    this.held = null;
    this.button.textContent = "Shake them";
    for (const [i, tile] of this.tiles.entries()) {
      if (!tile.isLoose) {
        continue;
      }
      tile.isLoose = false;
      Matter.Body.setStatic(tile.body, true);
      const x = tile.x;
      const y = tile.y;
      const turns = Math.round(tile.angle / (2 * Math.PI)) * 2 * Math.PI;
      const angle = tile.angle - turns;
      tile.trip = Motion.animate(0, 1, {
        type: "spring",
        bounce: 0.18,
        duration: 0.6,
        delay: i * 0.03,
        onUpdate: (now: any) => {
          const t = Number(now);
          Matter.Body.setPosition(tile.body, {
            x: lerp(x, tile.homeX, t),
            y: lerp(y, tile.homeY, t),
          });
          Matter.Body.setAngle(tile.body, angle * (1 - t));
          tile.draw();
        },
        onComplete: () => this.land(tile),
      });
    }
  }
  land(tile: Tile) {
    tile.trip = null;
    Matter.Body.setPosition(tile.body, { x: tile.homeX, y: tile.homeY });
    Matter.Body.setAngle(tile.body, 0);
    tile.link.classList.remove("loose");
    tile.picture.style.removeProperty("translate");
    tile.picture.style.removeProperty("rotate");
  }
  async feelTilt() {
    if (
      this.hasTilt ||
      window.matchMedia("(pointer: coarse)").matches !== true ||
      window.DeviceOrientationEvent == null
    ) {
      return;
    }
    try {
      if (window.DeviceOrientationEvent.requestPermission != null) {
        const answer: any =
          await window.DeviceOrientationEvent.requestPermission();
        if (answer !== "granted") {
          return;
        }
      }
    } catch {
      return;
    }
    this.hasTilt = true;
    window.addEventListener("deviceorientation", (e: any) => {
      if (e.beta == null || e.gamma == null) {
        return;
      }
      const forward = (Number(e.beta) * Math.PI) / 180;
      const sideways = (Number(e.gamma) * Math.PI) / 180;
      const turned =
        ((window.screen.orientation == null
          ? 0
          : Number(window.screen.orientation.angle)) *
          Math.PI) /
        180;
      const x = Math.cos(forward) * Math.sin(sideways);
      const y = Math.sin(forward);
      this.engine.gravity.x =
        (x * Math.cos(turned) + y * Math.sin(turned)) * 1.5;
      this.engine.gravity.y =
        (y * Math.cos(turned) - x * Math.sin(turned)) * 1.5;
      this.wake();
    });
    window.addEventListener("devicemotion", (e: any) => {
      if (e.acceleration == null || e.acceleration.x == null) {
        return;
      }
      const force = Math.hypot(
        Number(e.acceleration.x),
        Number(e.acceleration.y),
      );
      const now = Number(e.timeStamp);
      if (
        force < 16 ||
        now - this.lastShake < 300 ||
        document.body.classList.contains("open") === true
      ) {
        return;
      }
      this.lastShake = now;
      this.shake();
    });
  }
  measure() {
    const pixels: any = find("#pixels");
    for (const tile of this.tiles) {
      const corner = place(tile.picture, pixels);
      const size = Number(tile.picture.offsetWidth);
      tile.homeX = corner.x + size / 2;
      tile.homeY = corner.y + size / 2;
      if (size !== tile.size) {
        Matter.Body.scale(tile.body, size / tile.size, size / tile.size);
        tile.size = size;
      }
      if (tile.isLoose) {
        tile.draw();
      } else if (tile.trip == null) {
        this.land(tile);
      }
    }
    for (const wall of this.walls) {
      Matter.Composite.remove(this.engine.world, wall);
    }
    const width = Number(window.innerWidth);
    const height = Number(window.innerHeight);
    const floor = height - Number(find("#bar").offsetHeight);
    const thick = 2000;
    this.walls = [
      Matter.Bodies.rectangle(
        width / 2,
        floor + thick / 2,
        width + thick * 2,
        thick,
        { isStatic: true, friction: 0.6 },
      ),
      Matter.Bodies.rectangle(width / 2, -thick / 2, width + thick * 2, thick, {
        isStatic: true,
      }),
      Matter.Bodies.rectangle(
        -thick / 2,
        height / 2,
        thick,
        height + thick * 2,
        { isStatic: true },
      ),
      Matter.Bodies.rectangle(
        width + thick / 2,
        height / 2,
        thick,
        height + thick * 2,
        { isStatic: true },
      ),
    ];
    if (this.still.matches !== true) {
      const ledge = place(this.button, pixels);
      const w = Number(this.button.offsetWidth);
      const h = Number(this.button.offsetHeight);
      this.walls = this.walls.concat([
        Matter.Bodies.rectangle(ledge.x + w / 2, ledge.y + h / 2, w, h, {
          isStatic: true,
        }),
      ]);
    }
    if (document.body.classList.contains("music") === true) {
      const record: any = find("#song a");
      const radius = Number(record.offsetWidth) / 2;
      const corner = place(record, pixels);
      this.walls = this.walls.concat([
        Matter.Bodies.circle(corner.x + radius, corner.y + radius, radius, {
          isStatic: true,
          restitution: 0.6,
        }),
      ]);
    }
    for (const wall of this.walls) {
      Matter.Composite.add(this.engine.world, wall);
    }
    this.wake();
  }
  wake() {
    this.quiet = 0;
    if (this.frame != null || document.hidden === true || !this.isAnyLoose()) {
      return;
    }
    this.last = Number(window.performance.now());
    this.frame = window.requestAnimationFrame((now: any) =>
      this.tick(Number(now)),
    );
  }
  tick(now: number) {
    this.frame = null;
    let count = 0;
    while (now - this.last >= this.step && count < 6) {
      Matter.Engine.update(this.engine, this.step);
      this.last += this.step;
      count += 1;
    }
    if (count === 6) {
      this.last = now;
    }
    let fastest = 0;
    for (const tile of this.tiles) {
      if (!tile.isLoose) {
        continue;
      }
      tile.draw();
      fastest = Math.max(
        fastest,
        Number(tile.body.speed) + Math.abs(Number(tile.body.angularSpeed)) * 20,
      );
    }
    this.quiet = fastest < 0.12 && this.held == null ? this.quiet + 1 : 0;
    if (this.quiet > 60 || !this.isAnyLoose() || document.hidden === true) {
      return;
    }
    this.frame = window.requestAnimationFrame((next: any) =>
      this.tick(Number(next)),
    );
  }
}
