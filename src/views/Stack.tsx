import { Crew } from "@/views/Crew";

import { Dive } from "@/views/Dive";

import { Gravity } from "@/views/Gravity";

import { clamp, find, lerp, make, swallowClick } from "@/views/Helpers";

import { apps, pixelsSource } from "@/views/Layers";

import { Memory } from "@/views/Memory";

import { recordSource } from "@/views/Record";

import { Spring } from "@/views/Spring";

import { Tape } from "@/views/Tape";

import * as CSS3D from "three/addons/renderers/CSS3DRenderer.js";

import * as Motion from "motion";

import * as THREE from "three";

const { window, document } = globalThis as any;

export type Point = { x: number; y: number };
export const Point = (init: { x: number; y: number }): Point => ({ ...init });
export type Strand = { id: string; corners: Point[]; down: Point[] };
export const Strand = (init: {
  id: string;
  corners: Point[];
  down: Point[];
}): Strand => ({ ...init });
export type Turn = { yaw: number; pitch: number };
export const Turn = (init: { yaw: number; pitch: number }): Turn => ({
  ...init,
});
export type Hold = {
  id: number;
  x: number;
  y: number;
  isOpen: boolean;
  depth: number;
  yaw: number;
  pitch: number;
  moved: number;
  speed: number;
  lastX: number;
  lastTime: number;
};
export const Hold = (init: {
  id: number;
  x: number;
  y: number;
  isOpen: boolean;
  depth: number;
  yaw: number;
  pitch: number;
  moved?: number;
  speed?: number;
  lastX: number;
  lastTime: number;
}): Hold => ({ moved: 0, speed: 0, ...init });
export function startStack() {
  if (stack != null) {
    return;
  }
  stack = new Stack();
  dive = new Dive();
}
function coloured(source: string): string {
  const parts: any = new window.RegExp(
    '("(?:[^"\\\\]|\\\\.)*")|\\b(struct|var|let|some|in|true)\\b|\\b([A-Z]\\w*)\\b',
    "g",
  );
  const lines = Array.from<any>(source.split("\n")).map((line: any) => {
    const text = String(line);
    const code = String(line.trimStart());
    const indent = String(line).length - code.length;
    const words = String(
      line
        .trimStart()
        .replace(
          parts,
          (word: any, quote: any, keyword: any) =>
            `<span class=\"${quote != null ? "s" : keyword != null ? "k" : "t"}\">${String(word)}</span>`,
        ),
    );
    const app =
      apps.find(($0) => text.includes(`name: \"${$0.name}\"`)) ?? null;
    const id =
      app?.name ??
      (code.startsWith('Text("Aarav')
        ? "name"
        : code.startsWith('Text("I build')
          ? "line"
          : code.startsWith("HStack")
            ? "apps"
            : code.startsWith("Record()") || code.startsWith("Link(")
              ? "record"
              : "");
    const piece =
      id.length === 0 ? words : `<span data-id=\"${id}\">${words}</span>`;
    return `<span class=\"row\">${String(" ".repeat(indent))}${piece}</span>`;
  });
  return lines.join("");
}
export function place(element: any, layer: any): Point {
  let x = 0;
  let y = 0;
  let node: any = element;
  while (node != null && node !== layer) {
    x += Number(node.offsetLeft);
    y += Number(node.offsetTop);
    node = node.offsetParent;
  }
  return Point({ x: x, y: y });
}
function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}
export class Stack {
  stage: any = find("#stage");
  toggle: any = find("#toggle");
  wreck: any = find("#crash");
  restart: any = find("#restart");
  pixels: any = find("#pixels");
  views: any = find("#views");
  code: any = find("#code");
  layers = [
    find("#pixels"),
    find("#views"),
    find("#code"),
    find("#machine"),
    find("#below"),
  ];
  depthButtons = Array.from<any>(document.querySelectorAll("#depths button"));
  deepest = 4;
  camera: any = new THREE.PerspectiveCamera(34, 1, 10, 30000);
  css: any = new CSS3D.CSS3DRenderer();
  gl: any = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  cssScene: any = new THREE.Scene();
  glScene: any = new THREE.Scene();
  cssStack: any = new THREE.Group();
  glStack: any = new THREE.Group();
  sheets: any[] = [];
  masks: any[] = [];
  threadMaterial: any = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
  });
  threads: any;
  grounds = ["#0f3a30", "#0f3a30", "#0c3129", "#1c2f2b", "#1d0409"].map(
    ($0) => new THREE.Color($0),
  );
  mixed: any = new THREE.Color();
  calm: any = new THREE.Color("#5fa78d");
  alarm: any = new THREE.Color("#ff3b46");
  crew = new Crew();
  tape = new Tape();
  memory = new Memory();
  gravity = new Gravity();
  pull;
  depth;
  yaw;
  pitch;
  crash;
  width = 0;
  height = 0;
  home = 0;
  gap = 0;
  strands: Strand[] = [];
  hot = "";
  side = 1;
  isOpen = false;
  hold: Hold | null = null;
  isDrawing = false;
  settle: any = null;
  lastScroll = 0;
  isAtTop = false;
  constructor() {
    this.code.firstElementChild.innerHTML = coloured(pixelsSource);
    this.code.lastElementChild.innerHTML = coloured(recordSource);
    this.threads = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      this.threadMaterial,
    );
    this.threads.frustumCulled = false;
    this.glStack.add(this.threads);
    this.cssScene.add(this.cssStack);
    this.glScene.add(this.glStack);
    const mask: any = new THREE.MeshBasicMaterial({
      colorWrite: false,
      side: THREE.DoubleSide,
    });
    for (const layer of this.layers) {
      const sheet: any = new CSS3D.CSS3DObject(layer);
      this.cssStack.add(sheet);
      this.sheets = this.sheets.concat([sheet]);
      const plane: any = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mask);
      plane.renderOrder = -1;
      this.glStack.add(plane);
      this.masks = this.masks.concat([plane]);
    }
    this.stage.append(this.css.domElement, this.gl.domElement);
    this.pull = new Spring(150, 19, () => this.redraw());
    this.depth = new Spring(120, 21, () => this.redraw());
    this.yaw = new Spring(130, 18, () => this.redraw());
    this.pitch = new Spring(130, 18, () => this.redraw());
    this.crash = new Spring(9, 5, () => this.redraw());
    this.memory.onCrash = (text) => this.fall(text);
    this.listen();
    document.fonts.ready.then(() => this.measure());
    this.measure();
  }
  listen() {
    this.stage.addEventListener("pointerdown", (e: any) => this.press(e));
    window.addEventListener("pointermove", (e: any) => this.move(e));
    window.addEventListener("pointerup", (e: any) => this.release(e));
    window.addEventListener("pointercancel", (e: any) => this.release(e));
    this.stage.addEventListener("wheel", (e: any) => this.scroll(e), {
      passive: false,
    });
    this.stage.addEventListener("dragstart", (e: any) => e.preventDefault());
    this.stage.addEventListener("pointerover", (e: any) => {
      if (!this.isOpen || this.hold != null) {
        return;
      }
      const piece: any = e.target.closest("[data-id]");
      this.light(piece == null ? "" : String(piece.dataset.id));
    });
    this.stage.addEventListener("pointerleave", () => this.light(""));
    this.toggle.addEventListener("click", () => this.open(!this.isOpen));
    for (const [i, button] of this.depthButtons.entries()) {
      button.addEventListener("click", () => this.travel(i));
    }
    window.addEventListener("keydown", (e: any) => {
      if (e.key === "Escape" && this.isOpen && this.crash.target === 0) {
        this.open(false);
      }
    });
    this.restart.addEventListener("click", () => this.recover());
    window.addEventListener("resize", () => this.measure());
    window.addEventListener("music", () => this.measure());
  }
  press(e: any) {
    if (Number(e.button) !== 0 || this.hold != null || this.crash.target > 0) {
      return;
    }
    if (
      this.depth.target >= 2 &&
      e.pointerType === "mouse" &&
      e.target.closest("pre") != null
    ) {
      return;
    }
    this.hold = Hold({
      id: Number(e.pointerId),
      x: Number(e.clientX),
      y: Number(e.clientY),
      isOpen: this.isOpen,
      depth: this.depth.target,
      yaw: this.yaw.target,
      pitch: this.pitch.target,
      lastX: Number(e.clientX),
      lastTime: Number(e.timeStamp),
    });
  }
  move(e: any) {
    const held = this.hold;
    if (!(held != null && Number(e.pointerId) === held.id)) {
      return;
    }
    const x = Number(e.clientX);
    const time = Number(e.timeStamp);
    const dx = x - held.x;
    const dy = Number(e.clientY) - held.y;
    held.moved = Math.max(held.moved, Math.hypot(dx, dy));
    if (held.moved >= 6) {
      this.stage.classList.add("held");
      this.gravity.tidy();
      held.speed = (x - held.lastX) / Math.max(1, time - held.lastTime);
      held.lastX = x;
      held.lastTime = time;
      if (held.isOpen && held.depth >= 1) {
        this.depth.go(
          clamp(held.depth - dy / (this.height * 0.45), 0, this.deepest),
        );
      } else if (held.isOpen) {
        this.yaw.go(clamp(held.yaw + dx * 0.22, -68, 68));
        this.pitch.go(clamp(held.pitch + dy * 0.18, -35, 55));
      } else {
        if (Math.abs(dx) > 8) {
          this.side = dx > 0 ? 1 : -1;
        }
        const rest = this.restingTurn();
        const amount =
          1 -
          Math.exp(
            (-Math.hypot(dx, dy) / (Math.min(this.width, 900) * 0.5)) * 1.7,
          );
        this.pull.go(amount);
        this.yaw.go(rest.yaw * this.side * amount);
        this.pitch.go(rest.pitch * amount);
      }
    }
    this.hold = held;
  }
  release(e: any) {
    const held = this.hold;
    if (!(held != null && Number(e.pointerId) === held.id)) {
      return;
    }
    const isCancelled = e.type === "pointercancel";
    this.hold = null;
    this.stage.classList.remove("held");
    if (held.moved < 6) {
      const layer: any = e.target.closest(".layer");
      for (const [i, one] of this.layers.entries()) {
        if (!(one === layer)) {
          continue;
        }
        if (!held.isOpen || held.depth !== 0 || isCancelled) {
          continue;
        }
        if (i > 0) {
          this.travel(i);
        } else {
          swallowClick();
          this.open(false);
        }
      }
      return;
    }
    swallowClick();
    if (held.isOpen && held.depth >= 1) {
      const next = Math.round(
        held.depth + clamp((this.depth.target - held.depth) * 1.8, -1, 1),
      );
      this.travel(isCancelled ? held.depth : next);
    } else if (held.isOpen) {
      this.yaw.go(clamp(this.yaw.target + held.speed * 14, -68, 68));
    } else {
      this.open(!isCancelled && this.pull.target > 0.3);
    }
  }
  scroll(e: any) {
    e.preventDefault();
    if (this.crash.target > 0) {
      return;
    }
    const amount = Number(e.deltaY);
    if (!this.isOpen) {
      if (amount > 4) {
        this.open(true);
      }
      return;
    }
    const time = Number(e.timeStamp);
    if (time - this.lastScroll > 180) {
      this.isAtTop = this.depth.target === 0;
    }
    this.lastScroll = time;
    if (this.isAtTop && amount < -4) {
      this.open(false);
      return;
    }
    this.depth.go(clamp(this.depth.target + amount * 0.0022, 0, this.deepest));
    window.clearTimeout(this.settle);
    this.settle = window.setTimeout(
      () => this.travel(Math.round(this.depth.target)),
      160,
    );
  }
  light(id: string) {
    if (id === this.hot) {
      return;
    }
    this.hot = id;
    for (const element of Array.from<any>(
      this.stage.querySelectorAll("[data-id]"),
    )) {
      element.classList.toggle(
        "hot",
        !(id.length === 0) && element.dataset.id === id,
      );
    }
    this.redraw();
  }
  restingTurn(): Turn {
    return this.width < this.height
      ? Turn({ yaw: 30, pitch: 24 })
      : Turn({ yaw: 36, pitch: 16 });
  }
  open(next: boolean) {
    this.isOpen = next;
    const rest = this.restingTurn();
    if (next) {
      this.gravity.tidy();
    }
    this.pull.go(next ? 1 : 0);
    if (!next) {
      this.depth.go(0);
    }
    this.yaw.go(next ? rest.yaw * this.side : 0);
    this.pitch.go(next ? rest.pitch : 0);
    this.sync();
  }
  travel(next: number) {
    if (!this.isOpen) {
      this.open(true);
    }
    this.depth.go(next);
    this.sync();
  }
  sync() {
    document.body.classList.toggle("open", this.isOpen);
    this.toggle.textContent = this.isOpen
      ? "Put it back together"
      : "Pull this page apart";
    const at = this.isOpen ? Math.trunc(Math.round(this.depth.target)) : 0;
    for (const [i, button] of this.depthButtons.entries()) {
      button.setAttribute(
        "aria-pressed",
        this.isOpen && at === i ? "true" : "false",
      );
    }
    this.pixels.inert = at > 0;
    this.layers[3].firstElementChild.inert = at !== 3;
    this.layers[4].firstElementChild.inert = at !== 4;
    this.tape.play(at === 3);
    this.crew.show(this.isOpen);
    this.redraw();
  }
  fall(text: string) {
    find("#crash-text").textContent = text;
    this.crash.go(1);
    this.depth.go(0);
    this.light("");
    this.sync();
    this.tape.play(false);
    this.pixels.inert = true;
    this.layers[4].firstElementChild.inert = true;
    this.crew.panic = true;
    document.body.classList.add("crashed");
    this.wreck.hidden = false;
    this.restart.focus({ preventScroll: true });
  }
  recover() {
    this.crash.jump(0);
    this.pull.jump(0);
    this.depth.jump(0);
    this.crew.panic = false;
    document.body.classList.remove("crashed");
    this.wreck.hidden = true;
    this.memory.reset();
    this.open(false);
    this.toggle.focus({ preventScroll: true });
  }
  measure() {
    for (const layer of this.layers) {
      layer.style.display = "";
    }
    this.width = Number(window.innerWidth);
    this.height = Number(window.innerHeight);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.home = this.height / 2 / Math.tan(radians(Math.trunc(34 / 2)));
    this.gap = clamp(Math.max(this.width, this.height) * 0.42, 300, 640);
    this.css.setSize(this.width, this.height);
    this.gl.setPixelRatio(Math.min(Number(window.devicePixelRatio), 2));
    this.gl.setSize(this.width, this.height);
    for (const mask of this.masks) {
      mask.scale.set(this.width, this.height, 1);
    }
    document.documentElement.style.setProperty("--pull", 0);
    this.gravity.measure();
    this.views.replaceChildren();
    this.strands = [];
    for (const element of Array.from<any>(
      this.pixels.querySelectorAll("[data-id]"),
    )) {
      const id = String(element.dataset.id);
      const isRecord = id === "record";
      if (isRecord && document.body.classList.contains("music") !== true) {
        continue;
      }
      const corner = place(element, this.pixels);
      const w = Number(element.offsetWidth);
      const h = Number(element.offsetHeight);
      const isChild = element.tagName === "A" && !isRecord;
      const size = `${Math.trunc(w)} × ${Math.trunc(h)}`;
      const box: any = make("div");
      box.className = isChild ? "box child" : isRecord ? "box round" : "box";
      box.dataset.id = id;
      box.style.cssText = `left:${corner.x}px;top:${corner.y}px;width:${w}px;height:${h}px`;
      box.append(make("span", isChild ? size : `${kinds[id] ?? ""} ${size}`));
      this.views.append(box);
      let down = [this.middle(id, this.code)];
      if (id === "name") {
        down = down.concat([this.middle(id, this.layers[3])]);
        down = down.concat([this.middle(id, this.layers[4])]);
      }
      const corners = isRecord
        ? [
            this.centred(corner.x, corner.y + h / 2),
            this.centred(corner.x + w / 2, corner.y),
          ]
        : [
            this.centred(corner.x, corner.y),
            this.centred(corner.x + w, corner.y + h),
          ];
      this.strands = this.strands.concat([
        Strand({ id: id, corners: corners, down: down }),
      ]);
    }
    this.threads.geometry.dispose();
    this.threads.geometry = new THREE.BufferGeometry();
    for (const name of ["position", "color"]) {
      this.threads.geometry.setAttribute(
        name,
        new THREE.BufferAttribute(
          new window.Float32Array(this.strands.length * 30),
          3,
        ),
      );
    }
    this.redraw();
  }
  centred(x: number, y: number): Point {
    return Point({ x: x - this.width / 2, y: this.height / 2 - y });
  }
  middle(id: string, layer: any): Point {
    const piece: any = layer.querySelector(`[data-id=\"${id}\"]`);
    const corner = place(piece, layer);
    return this.centred(corner.x, corner.y + Number(piece.offsetHeight) / 2);
  }
  redraw() {
    if (this.isDrawing) {
      return;
    }
    this.isDrawing = true;
    Motion.frame.render(() => {
      this.isDrawing = false;
      this.draw();
    });
  }
  draw() {
    const p = this.pull.now;
    const d = this.depth.now;
    const into = clamp(d, 0, 1);
    const isPhone = this.width <= 720;
    document.documentElement.style.setProperty(
      "--pull",
      String((p * (1 - into)).toFixed(4)),
    );
    const focus = d < 1 ? lerp(this.deepest / 2, 1, d) : d;
    const spacing = this.gap * lerp(0.56, 1, into) * p;
    for (const group of [this.cssStack, this.glStack]) {
      group.rotation.set(
        radians(this.pitch.now * (1 - into * 0.94)),
        radians(this.yaw.now * (1 - into * 0.94)),
        0,
      );
      group.position.set(
        -this.side * this.width * 0.05 * p * (1 - into),
        p * (this.height * 0.06 * (1 - into * 0.5) + (isPhone ? 14 * into : 0)),
        0,
      );
    }
    this.camera.position.z =
      this.home *
      (1 +
        p *
          lerp(
            this.width < this.height ? 1.05 : 1,
            isPhone ? 0.24 : 0.16,
            into,
          ));
    const falling = this.crash.now;
    for (const [i, sheet] of this.sheets.entries()) {
      const n = i;
      const z = (focus - n) * spacing;
      const ahead = n - d;
      const faint =
        ahead < 1 ? lerp(1, 0.16, ahead) : 0.16 * clamp(2 - ahead, 0, 1);
      const fade = n <= d ? clamp(1 + ahead * 1.7, 0, 1) : lerp(1, faint, into);
      sheet.position.set(0, 0, z - n * 0.5);
      sheet.rotation.set(0, 0, 0);
      this.masks[i].position.z = z - 1.5;
      if (falling > 0) {
        const way = i % 2 === 1 ? 1 : -1;
        sheet.position.x = way * this.width * 0.35 * falling;
        sheet.position.y =
          -this.height * (1.5 + n * 0.35) * falling * falling -
          this.height * 0.1 * falling;
        sheet.rotation.set(
          falling * (0.5 + n * 0.2),
          way * falling * 0.6,
          way * falling * (0.5 + n * 0.13),
        );
      }
      sheet.visible = fade > 0.01 && (i === 0 || p > 0.004);
      this.layers[i].style.opacity = fade === 1 ? "" : `${fade}`;
      this.layers[i].style.pointerEvents = fade < 0.5 ? "none" : "auto";
      this.masks[i].visible = i !== 1 && fade > 0.5 && falling === 0;
    }
    this.drawThreads(focus, spacing);
    const threadOpacity =
      falling > 0 ? 0 : clamp(p * 1.4 - 0.3, 0, 1) * (1 - into);
    this.threadMaterial.opacity = threadOpacity;
    this.threads.visible = threadOpacity > 0.01;
    const shade = d * Math.min(1, p);
    const from = Math.trunc(clamp(Math.floor(shade), 0, this.deepest - 1));
    const ground: any = this.mixed.lerpColors(
      this.grounds[from],
      this.grounds[from + 1],
      clamp(shade - from, 0, 1),
    );
    document.body.style.backgroundColor = ground.getStyle();
    this.css.render(this.cssScene, this.camera);
    this.gl.render(this.glScene, this.camera);
  }
  drawThreads(focus: number, spacing: number) {
    const positions: any = this.threads.geometry.attributes.position;
    const colours: any = this.threads.geometry.attributes.color;
    let n = 0;
    const put = (point: Point, layer: number, nudge: number, colour: any) => {
      positions.setXYZ(n, point.x, point.y, (focus - layer) * spacing + nudge);
      colours.setXYZ(n, colour.r, colour.g, colour.b);
      n += 1;
    };
    for (const strand of this.strands) {
      const colour: any = strand.id === this.hot ? this.alarm : this.calm;
      for (const corner of strand.corners) {
        put(corner, 0, -2, colour);
        put(corner, 1, 0, colour);
      }
      put(strand.corners[0], 1, 0, colour);
      put(strand.down[0], 2, 1, colour);
      for (let i = 1; i < strand.down.length; i += 1) {
        put(strand.down[i - 1], i + 1, -2, colour);
        put(strand.down[i], i + 2, 1, colour);
      }
    }
    this.threads.geometry.setDrawRange(0, n);
    positions.needsUpdate = true;
    colours.needsUpdate = true;
  }
}
const kinds: Record<string, string> = {
  name: "Text",
  line: "Text",
  apps: "HStack",
  record: "Vinyl",
};
let stack: Stack | null = null;
let dive: Dive | null = null;
