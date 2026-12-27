import {
  calmMotion,
  clamp,
  find,
  lerp,
  make,
  swallowClick,
} from "@/views/Helpers";

import { Spring } from "@/views/Spring";

const { window, document } = globalThis as any;

export class Dive {
  stage: any = find("#stage");
  bar: any = find("#bar");
  link: any = find("#brain");
  portal: any = make("div");
  still: any = calmMotion();
  glow;
  depth;
  isLeaving = false;
  x = 0;
  y = 0;
  w = 0;
  h = 0;
  full = 1;
  constructor() {
    this.portal.id = "portal";
    document.body.append(this.portal);
    this.glow = new Spring(420, 34, () => this.draw());
    this.depth = new Spring(60, 15.5, () => this.draw());
    this.link.addEventListener("pointerenter", () => this.peek(1));
    this.link.addEventListener("pointerleave", () => this.peek(0));
    this.link.addEventListener("click", (e: any) => this.enter(e));
    window.addEventListener(
      "pointerdown",
      (e: any) => {
        if (this.depth.target === 1 && !this.isLeaving) {
          e.stopPropagation();
          swallowClick();
          this.surface();
        }
      },
      { capture: true },
    );
    window.addEventListener("resize", () => {
      if (this.depth.now > 0) {
        this.measure();
        this.draw();
      }
    });
    window.addEventListener("pageshow", (e: any) => {
      if (e.persisted === true) {
        this.comeBack();
      }
    });
    if (document.documentElement.dataset.from === "brain") {
      document.fonts.ready.then(() => this.comeBack());
    }
  }
  peek(next: number) {
    if (this.depth.target === 1 || this.still.matches === true) {
      return;
    }
    this.measure();
    this.glow.go(next);
  }
  enter(e: any) {
    if (
      this.still.matches === true ||
      e.metaKey === true ||
      e.ctrlKey === true ||
      e.shiftKey === true
    ) {
      return;
    }
    e.preventDefault();
    if (this.depth.target === 1) {
      return;
    }
    if (this.depth.now < 0.001) {
      this.measure();
    }
    this.glow.go(1);
    this.depth.go(1);
  }
  surface() {
    this.depth.go(0);
    this.glow.go(0);
  }
  comeBack() {
    this.isLeaving = true;
    window.sessionStorage.removeItem("brain");
    this.depth.jump(0);
    this.measure();
    if (this.still.matches !== true) {
      this.glow.jump(1);
      this.depth.jump(1);
    }
    document.documentElement.removeAttribute("data-from");
    this.surface();
    this.isLeaving = false;
  }
  measure() {
    this.stage.style.transform = "";
    const name: any = find("#pixels h1");
    const words: any = document.createTreeWalker(name, 4);
    let text: any = words.nextNode();
    while (text != null && text.data.includes("p") !== true) {
      text = words.nextNode();
    }
    const letter: any = document.createRange();
    const at = Number(text.data.indexOf("p"));
    letter.setStart(text, at);
    letter.setEnd(text, at + 1);
    const box: any = letter.getBoundingClientRect();
    const size =
      (Number(window.parseFloat(window.getComputedStyle(name).fontSize)) *
        Number(name.getBoundingClientRect().height)) /
      Number(name.offsetHeight);
    const middle = Number(box.top) + Number(box.height) / 2;
    this.w = Number(box.width) * 0.365;
    this.h = size * 0.37;
    this.x = Number(box.left) + Number(box.width) * 0.533;
    this.y = middle - size * 0.014;
    this.full =
      Math.max(
        Number(window.innerWidth) / this.w,
        Number(window.innerHeight) / this.h,
      ) * 1.5;
  }
  draw() {
    const t = clamp(this.depth.now, 0, 1);
    const g = clamp(this.glow.now, 0, 1);
    this.portal.style.visibility = g > 0.01 || t > 0 ? "visible" : "hidden";
    const zoom = Math.pow(this.full, t);
    const width = Number(window.innerWidth);
    const height = Number(window.innerHeight);
    const pan = clamp(t * 1.6, 0, 1);
    const cx = lerp(this.x, width / 2, pan * pan * (3 - 2 * pan));
    const cy = lerp(this.y, height / 2, pan * pan * (3 - 2 * pan));
    const halfW = (this.w / 2) * zoom * Math.max(g, t);
    const halfH = (this.h / 2) * zoom * Math.max(g, t);
    const round = Math.min(halfW, halfH);
    this.portal.style.clipPath = `inset(${cy - halfH}px ${width - cx - halfW}px ${height - cy - halfH}px ${cx - halfW}px round ${round * 0.5}px ${round}px ${round}px ${round * 0.5}px)`;
    if (t > 0) {
      this.stage.style.transformOrigin = "0 0";
      this.stage.style.transform = `translate(${cx - this.x * zoom}px, ${cy - this.y * zoom}px) scale(${zoom})`;
      this.bar.style.opacity = 1 - clamp(t * 4, 0, 1);
    } else {
      this.stage.style.transform = "";
      this.bar.style.opacity = "";
    }
    if (t > 0.97 && this.depth.target === 1 && !this.isLeaving) {
      this.isLeaving = true;
      window.location.assign("/brain");
    }
  }
}
