import { calmMotion, clamp, find, lerp } from "@/views/Helpers";

const { window, document } = globalThis as any;

export type DriftLink = { from: string; to: string };
export const DriftLink = (init: { from: string; to: string }): DriftLink => ({
  ...init,
});
export type Pair = { a: Floater; b: Floater };
export const Pair = (init: { a: Floater; b: Floater }): Pair => ({ ...init });
export type Grab = {
  pointer: number;
  floater: Floater | null;
  x: number;
  y: number;
  startX: number;
  startY: number;
  hasMoved: boolean;
  vx: number;
  vy: number;
  time: number;
};
export const Grab = (init: {
  pointer: number;
  floater: Floater | null;
  x: number;
  y: number;
  startX: number;
  startY: number;
  hasMoved?: boolean;
  vx?: number;
  vy?: number;
  time: number;
}): Grab => ({ hasMoved: false, vx: 0, vy: 0, ...init });
export class Floater {
  id: string;
  element: any;
  weight: number;
  beat: number;
  isFixed: boolean;
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  w = 0;
  h = 0;
  constructor(element: any, beat: number) {
    this.id = String(element.dataset.body);
    this.element = element;
    this.weight =
      element.dataset.kind === "deep"
        ? 3
        : element.dataset.kind === "idea"
          ? 0.8
          : 1.4;
    this.beat = beat;
    this.isFixed = element.dataset.body === "title";
  }
}
export class Drift {
  stage: any = find(".brain");
  canvas: any = find(".brain canvas");
  pen: any = find(".brain canvas").getContext("2d");
  calm: any = calmMotion();
  listening: any = new window.AbortController();
  onOpen: (a: string) => void;
  floaters: Floater[] = [];
  pairs: Pair[] = [];
  viewWidth = 0;
  viewHeight = 0;
  bar = 0;
  worldWidth = 0;
  worldHeight = 0;
  time = 0;
  last = 0;
  spare = 0;
  queued: any = null;
  isPlaced = false;
  isStill = false;
  active = "";
  resting: Floater | null = null;
  shiftX = 0;
  shiftY = 0;
  camX = 0;
  camY = 0;
  aimX = 0;
  aimY = 0;
  grab: Grab | null = null;
  wasDragged = false;
  constructor(links: DriftLink[], onOpen: (a: string) => void) {
    this.onOpen = onOpen;
    for (const [i, element] of Array.from<any>(
      this.stage.querySelectorAll("[data-body]"),
    ).entries()) {
      this.floaters = this.floaters.concat([new Floater(element, i * 2.4)]);
    }
    for (const link of links) {
      const from = this.floaters.find(($0) => $0.id === link.from) ?? null;
      const to = this.floaters.find(($0) => $0.id === link.to) ?? null;
      if (from != null && to != null) {
        this.pairs = this.pairs.concat([Pair({ a: from, b: to })]);
      }
    }
    this.listen();
    document.fonts.ready.then(() => {
      if (this.listening.signal.aborted !== true) {
        this.measure();
      }
    });
    this.measure();
  }
  hold(next: boolean) {
    this.isStill = next;
    this.wake();
  }
  focus(id: string, panel: any) {
    this.active = id;
    const isPhone = this.viewWidth < 720;
    this.shiftX = id.length === 0 || isPhone ? 0 : Number(panel.offsetWidth);
    this.shiftY =
      id.length === 0 || !isPhone ? 0 : Number(panel.offsetHeight) - this.bar;
    if (id.length === 0) {
      this.aim(this.aimX, this.aimY);
    } else {
      this.look(id);
    }
  }
  stop() {
    this.listening.abort();
    window.cancelAnimationFrame(this.queued);
  }
  centreTitle() {
    for (const floater of this.floaters) {
      if (!floater.isFixed) {
        continue;
      }
      floater.x = this.worldWidth / 2;
      floater.y = this.worldHeight / 2;
    }
  }
  measure() {
    this.viewWidth = Number(this.stage.clientWidth);
    this.viewHeight = Number(this.stage.clientHeight);
    this.bar = Number(this.stage.querySelector(".brain-bar").offsetHeight);
    const ratio = Math.min(Number(window.devicePixelRatio), 2);
    this.canvas.width = this.viewWidth * ratio;
    this.canvas.height = this.viewHeight * ratio;
    this.pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    let needed = 0;
    for (const floater of this.floaters) {
      floater.w = Number(floater.element.offsetWidth);
      floater.h = Number(floater.element.offsetHeight);
      needed += (floater.w + space) * (floater.h + space) * 1.9;
    }
    const free = this.viewHeight - this.bar;
    const isPhone = this.viewWidth < 720;
    const grow = Math.max(1, Math.sqrt(needed / (this.viewWidth * free)));
    this.worldWidth = isPhone ? this.viewWidth : this.viewWidth * grow;
    this.worldHeight = isPhone
      ? Math.max(free, needed / this.viewWidth)
      : free * grow;
    this.centreTitle();
    if (!this.isPlaced) {
      const loose = this.floaters.filter(($0) => !$0.isFixed);
      for (const [i, floater] of loose.entries()) {
        const turn = i * 2.39996;
        const far = Math.sqrt((i + 1.5) / (loose.length + 1));
        floater.x =
          this.worldWidth / 2 + Math.cos(turn) * far * this.worldWidth * 0.48;
        floater.y =
          this.worldHeight / 2 + Math.sin(turn) * far * this.worldHeight * 0.48;
      }
    }
    for (let _ = 0; _ < 8; _ += 1) {
      for (let _ = 0; _ < 200; _ += 1) {
        this.settle(1);
      }
      if (!this.isCrowded()) {
        break;
      }
      const wider = isPhone ? 1 : 1.08;
      this.worldWidth *= wider;
      this.worldHeight *= 1.1;
      for (const floater of this.floaters) {
        floater.x *= wider;
        floater.y *= 1.1;
      }
      this.centreTitle();
    }
    if (!this.isPlaced) {
      this.isPlaced = true;
      this.camX = (this.worldWidth - this.viewWidth) / 2;
      this.camY = (this.worldHeight - free) / 2;
      this.aimX = this.camX;
      this.aimY = this.camY;
    }
    for (const floater of this.floaters) {
      floater.vx = 0;
      floater.vy = 0;
    }
    this.wake();
  }
  isCrowded(): boolean {
    for (const [i, a] of this.floaters.entries()) {
      for (const [j, b] of this.floaters.entries()) {
        if (!(j > i)) {
          continue;
        }
        if (
          Math.abs(b.x - a.x) < (a.w + b.w) / 2 + 4 &&
          Math.abs(b.y - a.y) < (a.h + b.h) / 2 + 4
        ) {
          return true;
        }
      }
    }
    return false;
  }
  isHeld(floater: Floater): boolean {
    const grab = this.grab;
    if (!(grab != null)) {
      return false;
    }
    return grab.hasMoved && grab.floater === floater;
  }
  settle(strength: number) {
    for (let i = 0; i < this.floaters.length; i += 1) {
      for (let j = 0; j < this.floaters.length; j += 1) {
        if (!(j > i)) {
          continue;
        }
        this.separate(this.floaters[i], this.floaters[j], strength);
      }
    }
    for (const floater of this.floaters) {
      if (floater.isFixed || this.isHeld(floater)) {
        continue;
      }
      const x = clamp(
        floater.x,
        floater.w / 2 + edge,
        this.worldWidth - floater.w / 2 - edge,
      );
      const y = clamp(
        floater.y,
        floater.h / 2 + edge,
        this.worldHeight - floater.h / 2 - edge,
      );
      if (x !== floater.x) {
        floater.x = x;
        floater.vx *= -0.55;
      }
      if (y !== floater.y) {
        floater.y = y;
        floater.vy *= -0.55;
      }
    }
  }
  separate(a: Floater, b: Floater, strength: number) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const overX = (a.w + b.w) / 2 + space - Math.abs(dx);
    const overY = (a.h + b.h) / 2 + space - Math.abs(dy);
    if (overX <= 0 || overY <= 0) {
      return;
    }
    const firmA = a.isFixed || this.isHeld(a) || a === this.resting;
    const firmB = b.isFixed || this.isHeld(b) || b === this.resting;
    if (firmA && firmB) {
      return;
    }
    const share = firmA ? 0 : firmB ? 1 : b.weight / (a.weight + b.weight);
    let fitsBeside = a.w + b.w + space + edge * 2 <= this.worldWidth;
    let fitsAbove = true;
    if (a.isFixed || b.isFixed) {
      const wall = a.isFixed ? a : b;
      const other = a.isFixed ? b : a;
      fitsBeside = (this.worldWidth - wall.w) / 2 >= other.w + space + edge;
      fitsAbove = (this.worldHeight - wall.h) / 2 >= other.h + space + edge;
    }
    const top = dy < 0 ? b : a;
    const low = dy < 0 ? a : b;
    const isPinned =
      top.y - top.h / 2 <= edge + 1 ||
      low.y + low.h / 2 >= this.worldHeight - edge - 1;
    const push = 0.12 * strength;
    if (fitsBeside && (overX < overY || !fitsAbove || isPinned)) {
      const d = overX * push * (dx < 0 ? -1 : 1);
      a.x -= d * share;
      b.x += d * (1 - share);
      if (strength < 1) {
        a.vx -= d * share * 0.6;
        b.vx += d * (1 - share) * 0.6;
      }
    } else {
      const d = overY * push * (dy < 0 ? -1 : 1);
      a.y -= d * share;
      b.y += d * (1 - share);
      if (strength < 1) {
        a.vy -= d * share * 0.6;
        b.vy += d * (1 - share) * 0.6;
      }
    }
  }
  step() {
    this.time += 1 / 60;
    const isCalm = this.calm.matches === true;
    const isQuiet = this.isStill || isCalm;
    for (const floater of this.floaters) {
      if (floater.isFixed || this.isHeld(floater)) {
        continue;
      }
      if (
        !isQuiet &&
        !(floater === this.resting) &&
        floater.id !== this.active
      ) {
        floater.vx +=
          (Math.sin(this.time * 0.31 + floater.beat) * 0.007) / floater.weight;
        floater.vy +=
          (Math.cos(this.time * 0.27 + floater.beat * 1.7) * 0.007) /
          floater.weight;
      }
      floater.x += floater.vx;
      floater.y += floater.vy;
      floater.vx *= 0.975;
      floater.vy *= 0.975;
    }
    if (!isQuiet) {
      for (const pair of this.pairs) {
        const dx = pair.b.x - pair.a.x;
        const dy = pair.b.y - pair.a.y;
        const distance = Math.max(Math.hypot(dx, dy), 0.001);
        const pull = (Math.max(0, distance - 320) * 2e-5) / distance;
        pair.a.vx += (dx * pull) / pair.a.weight;
        pair.a.vy += (dy * pull) / pair.a.weight;
        pair.b.vx -= (dx * pull) / pair.b.weight;
        pair.b.vy -= (dy * pull) / pair.b.weight;
      }
    }
    this.settle(0.5);
    if (!(this.active.length === 0) && this.grab == null) {
      this.look(this.active);
    }
    {
      const grab = this.grab;
      if (grab != null && grab.floater == null && grab.hasMoved) {
        return;
      }
    }
    const ease = isCalm ? 1 : 0.14;
    this.camX += (this.aimX - this.camX) * ease;
    this.camY += (this.aimY - this.camY) * ease;
  }
  draw() {
    this.pen.clearRect(0, 0, this.viewWidth, this.viewHeight);
    this.pen.lineWidth = 2;
    for (const pair of this.pairs) {
      const a = pair.a;
      const b = pair.b;
      const bend = 0.16;
      this.pen.strokeStyle =
        this.active === a.id || this.active === b.id
          ? "#d81f2a"
          : "rgba(59, 9, 18, .2)";
      this.pen.beginPath();
      this.pen.moveTo(a.x - this.camX, a.y - this.camY);
      this.pen.quadraticCurveTo(
        (a.x + b.x) / 2 - (b.y - a.y) * bend - this.camX,
        (a.y + b.y) / 2 + (b.x - a.x) * bend - this.camY,
        b.x - this.camX,
        b.y - this.camY,
      );
      this.pen.stroke();
    }
    for (const floater of this.floaters) {
      floater.element.style.transform = `translate3d(${floater.x - floater.w / 2 - this.camX}px, ${floater.y - floater.h / 2 - this.camY}px, 0)`;
    }
  }
  frame(now: number) {
    this.queued = null;
    this.spare = Math.min(this.spare + (now - this.last) / 1000, 0.05);
    this.last = now;
    let hasStepped = false;
    while (this.spare >= 1 / 60) {
      this.spare -= 1 / 60;
      this.step();
      hasStepped = true;
    }
    if (hasStepped || this.grab != null) {
      this.draw();
    }
    const isMoving =
      this.grab != null ||
      Math.hypot(this.aimX - this.camX, this.aimY - this.camY) > 0.2 ||
      this.floaters.some(($0) => Math.hypot($0.vx, $0.vy) > 0.02);
    if (isMoving || !(this.isStill || this.calm.matches === true)) {
      this.wake();
    }
  }
  wake() {
    if (this.queued != null || this.listening.signal.aborted === true) {
      return;
    }
    this.queued = window.requestAnimationFrame((now: any) =>
      this.frame(Number(now)),
    );
    const now = Number(window.performance.now());
    if (now - this.last > 100) {
      this.last = now;
    }
  }
  aim(x: number, y: number) {
    this.aimX = clamp(
      x,
      Math.min(0, this.shiftX),
      this.worldWidth - this.viewWidth + Math.max(0, this.shiftX),
    );
    this.aimY = clamp(
      y,
      0,
      this.worldHeight -
        (this.viewHeight - this.bar) +
        Math.max(0, this.shiftY),
    );
    this.wake();
  }
  look(id: string) {
    for (const floater of this.floaters) {
      if (!(floater.id === id)) {
        continue;
      }
      this.aim(
        floater.x - this.viewWidth / 2 + this.shiftX / 2,
        floater.y - (this.viewHeight - this.bar) / 2 + this.shiftY / 2,
      );
    }
  }
  floater(target: any): Floater | null {
    const element: any = target.closest("[data-body]");
    if (element == null) {
      return null;
    }
    return (
      this.floaters.find(
        ($0) => !$0.isFixed && $0.id === String(element.dataset.body),
      ) ?? null
    );
  }
  listen() {
    const signal: any = this.listening.signal;
    this.stage.addEventListener("pointerdown", (e: any) => this.press(e), {
      signal: signal,
    });
    window.addEventListener("pointermove", (e: any) => this.move(e), {
      signal: signal,
    });
    window.addEventListener("pointerup", (e: any) => this.release(e), {
      signal: signal,
    });
    window.addEventListener("pointercancel", (e: any) => this.release(e), {
      signal: signal,
    });
    this.stage.addEventListener(
      "wheel",
      (e: any) => {
        if (e.target.closest("dialog") != null) {
          return;
        }
        e.preventDefault();
        this.aim(this.aimX + Number(e.deltaX), this.aimY + Number(e.deltaY));
      },
      { signal: signal, passive: false },
    );
    this.stage.addEventListener(
      "click",
      (e: any) => {
        const isDrag = this.wasDragged && Number(e.detail) > 0;
        this.wasDragged = false;
        if (isDrag) {
          return;
        }
        {
          const floater = this.floater(e.target);
          if (floater != null) {
            this.onOpen(floater.id);
          }
        }
      },
      { signal: signal },
    );
    this.stage.addEventListener(
      "pointerover",
      (e: any) => {
        this.resting =
          e.pointerType === "mouse" ? this.floater(e.target) : null;
        {
          const resting = this.resting;
          if (resting != null && this.grab == null) {
            resting.vx = 0;
            resting.vy = 0;
          }
        }
      },
      { signal: signal },
    );
    this.stage.addEventListener(
      "focusin",
      (e: any) => {
        {
          const floater = this.floater(e.target);
          if (floater != null && e.target.matches(":focus-visible") === true) {
            this.look(floater.id);
          }
        }
      },
      { signal: signal },
    );
    window.addEventListener("resize", () => this.measure(), { signal: signal });
    this.calm.addEventListener("change", () => this.wake(), { signal: signal });
  }
  press(e: any) {
    this.wasDragged = false;
    if (
      this.grab != null ||
      Number(e.button) !== 0 ||
      e.target.closest("dialog, .brain-bar") != null
    ) {
      return;
    }
    const floater = this.floater(e.target);
    this.grab = Grab({
      pointer: Number(e.pointerId),
      floater: floater,
      x: Number(e.clientX),
      y: Number(e.clientY),
      startX: floater?.x ?? this.camX,
      startY: floater?.y ?? this.camY,
      time: Number(e.timeStamp),
    });
  }
  move(e: any) {
    const held = this.grab;
    if (!(held != null && Number(e.pointerId) === held.pointer)) {
      return;
    }
    const dx = Number(e.clientX) - held.x;
    const dy = Number(e.clientY) - held.y;
    if (!held.hasMoved) {
      if (Math.hypot(dx, dy) < 6) {
        return;
      }
      held.hasMoved = true;
      this.wasDragged = true;
      this.stage.classList.add("held");
      this.stage.setPointerCapture(e.pointerId);
    }
    const now = Number(e.timeStamp);
    const elapsed = Math.max(1, now - held.time);
    let movedX = 0;
    let movedY = 0;
    {
      const floater = held.floater;
      if (floater != null) {
        movedX = held.startX + dx - floater.x;
        movedY = held.startY + dy - floater.y;
        floater.x += movedX;
        floater.y += movedY;
      } else {
        const oldX = this.camX;
        const oldY = this.camY;
        this.aim(held.startX - dx, held.startY - dy);
        this.camX = lerp(this.aimX, held.startX - dx, 0.2);
        this.camY = lerp(this.aimY, held.startY - dy, 0.2);
        movedX = this.camX - oldX;
        movedY = this.camY - oldY;
      }
    }
    const mix = Math.min(1, elapsed / 40);
    held.vx += ((movedX / elapsed) * 16.7 - held.vx) * mix;
    held.vy += ((movedY / elapsed) * 16.7 - held.vy) * mix;
    held.time = now;
    this.grab = held;
    this.wake();
  }
  release(e: any) {
    const held = this.grab;
    if (!(held != null && Number(e.pointerId) === held.pointer)) {
      return;
    }
    this.grab = null;
    this.stage.classList.remove("held");
    if (!held.hasMoved) {
      return;
    }
    const isFlung =
      this.calm.matches !== true &&
      Number(e.timeStamp) - held.time < 80 &&
      e.type === "pointerup";
    {
      const floater = held.floater;
      if (floater != null) {
        floater.vx = isFlung ? clamp(held.vx, -45, 45) : 0;
        floater.vy = isFlung ? clamp(held.vy, -45, 45) : 0;
      } else {
        this.aim(
          this.camX + (isFlung ? held.vx * 9 : 0),
          this.camY + (isFlung ? held.vy * 9 : 0),
        );
      }
    }
    this.wake();
  }
}
const space = 20;
const edge = 18;
