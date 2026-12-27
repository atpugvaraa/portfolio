import { calmMotion, find } from "@/views/Helpers";

const { window } = globalThis as any;

export type Floor = { y: number; from: number; to: number; isShort: boolean };
export const Floor = (init: {
  y: number;
  from: number;
  to: number;
  isShort: boolean;
}): Floor => ({ ...init });
export class Worker {
  floor: Floor;
  x: number;
  way: number;
  beat: number;
  job = "walk";
  until = 0;
  constructor(floor: Floor, x: number) {
    this.floor = floor;
    this.x = x;
    this.way = Math.random() < 0.5 ? 1 : -1;
    this.beat = Math.floor(0 + Math.random() * (40 - 0));
  }
  next(frame: number) {
    const jobs = this.floor.isShort
      ? ["carry", "walk", "wave"]
      : ["carry", "carry", "walk", "hammer", "wave"];
    this.job = jobs[Math.floor(Math.random() * jobs.length)]!;
    this.until = frame + (40 + Math.random() * (110 - 40));
    if (
      (this.job === "walk" || this.job === "carry") &&
      0 + Math.random() * (1 - 0) < 0.4
    ) {
      this.way *= -1;
    }
  }
}
export class Crew {
  panic = false;
  canvas: any = find("#workers");
  pen: any = find("#workers").getContext("2d");
  still: any = calmMotion();
  width = 0;
  height = 0;
  floors: Floor[] = [];
  workers: Worker[] = [];
  isOn = false;
  isQueued = false;
  last = 0;
  frame = 0;
  constructor() {
    window.addEventListener("resize", () => this.resize());
    this.resize();
  }
  show(next: boolean) {
    this.isOn = next && this.still.matches !== true;
    if (this.isOn) {
      this.queue();
    }
  }
  queue() {
    if (this.isQueued) {
      return;
    }
    this.isQueued = true;
    window.requestAnimationFrame((now: any) => this.tick(Number(now)));
  }
  dot(x: number, y: number, colour: string, w: number = 1, h: number = 1) {
    this.pen.fillStyle = colours[colour]!;
    this.pen.fillRect(Math.round(x), Math.round(y), w, h);
  }
  resize() {
    this.width = Math.ceil(Number(window.innerWidth) / pixel);
    this.height = Math.ceil(Number(window.innerHeight) / pixel);
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    const isPhone = Number(window.innerWidth) <= 720;
    const heights = isPhone ? [0.09, 0.17, 0.84] : [0.115, 0.46, 0.8];
    this.floors = heights.map(($0) =>
      Floor({
        y: Math.round(this.height * $0),
        from: 0,
        to: this.width,
        isShort: false,
      }),
    );
    if (!isPhone) {
      this.floors = this.floors.concat([
        Floor({
          y: Math.round(this.height * 0.985),
          from: this.width * 0.25,
          to: this.width * 0.62,
          isShort: true,
        }),
      ]);
    }
    this.workers = [];
    for (const floor of this.floors) {
      const count = isPhone || floor.isShort ? 2 : 4;
      for (let i = 0; i < count; i += 1) {
        const place = (i + (0.2 + Math.random() * (0.8 - 0.2))) / count;
        const worker = new Worker(
          floor,
          floor.from + (floor.to - floor.from - wide) * place,
        );
        worker.next(this.frame);
        this.workers = this.workers.concat([worker]);
      }
    }
    this.draw();
  }
  drawWorker(worker: Worker) {
    const n = this.frame + worker.beat;
    const isWalking =
      worker.job === "walk" || worker.job === "carry" || this.panic;
    const isStepping =
      isWalking && (this.panic ? n : Math.trunc(n / 2)) % 2 === 1;
    const x = worker.x;
    const y = worker.floor.y - tall - (isStepping ? 1 : 0);
    for (const [j, row] of shape.entries()) {
      for (const [i, colour] of Array.from(row).entries()) {
        if (!(colour !== ".")) {
          continue;
        }
        this.dot(x + i, y + j, String(colour));
      }
    }
    const look = isWalking ? worker.way : 0;
    const isHappy = worker.job === "wave" || n % 38 < 3;
    if (this.panic) {
      this.drawFear(x, y, look, n);
    } else {
      this.drawFace(x, y, look, isHappy);
    }
    const isUp = worker.job === "carry" || this.panic;
    const isWaving = worker.job === "wave" && n % 6 < 3;
    const isSwinging = worker.job === "hammer" && n % 8 < 4;
    this.dot(x, y + (isUp ? 1 : 6), "b", 2, isUp ? 5 : 2);
    this.dot(
      x + 12,
      y + (isUp || isSwinging || isWaving ? 2 : 6),
      "b",
      2,
      isUp || isSwinging ? 4 : 2,
    );
    const legs = worker.floor.y - 2;
    this.dot(x + 3, legs - (isStepping ? 1 : 0), "b", 2, 2);
    this.dot(x + 9, legs - (isWalking && !isStepping ? 1 : 0), "b", 2, 2);
    if (this.panic) {
      return;
    }
    if (worker.job === "carry") {
      this.dot(x + 2, y - 6, "c", 10, 6);
      this.dot(x + 6, y - 6, "t", 2, 6);
    }
    if (worker.job === "hammer") {
      this.dot(x + 17, worker.floor.y - 5, "c", 7, 5);
      if (isSwinging) {
        this.dot(x + 14, y - 1, "t", 4, 3);
        this.dot(x + 13, y + 1, "t");
      } else {
        this.dot(x + 14, y + 5, "t", 4, 3);
        if (n % 8 === 4) {
          this.dot(x + 16, y + 3, "h");
          this.dot(x + 20, y + 2, "h");
          this.dot(x + 23, y + 4, "h");
        }
      }
    }
  }
  drawFace(x: number, y: number, look: number, isHappy: boolean) {
    for (const eye of [4, 9]) {
      const at = x + eye + look;
      if (isHappy) {
        this.dot(at, y + 4, "e");
        this.dot(at - 1, y + 5, "e");
        this.dot(at + 1, y + 5, "e");
      } else {
        this.dot(at, y + 4, "e", 1, 2);
      }
    }
    this.dot(x + 6 + look, y + 7, "e", 2, 1);
    this.dot(x + 5 + look, y + 6, "e");
    this.dot(x + 8 + look, y + 6, "e");
  }
  drawFear(x: number, y: number, look: number, n: number) {
    for (const eye of [3, 9]) {
      this.dot(x + eye + look, y + 3, "t", 2, 3);
      this.dot(x + eye + look + (look > 0 ? 1 : 0), y + 4, "e", 1, 1);
    }
    this.dot(x + 6 + look, y + 6, "e", 2, n % 4 < 2 ? 3 : 2);
    const drop = n % 4;
    this.dot(x - 1 - drop, y - 1 - drop, "t");
    this.dot(x + 14 + drop, y - 1 - drop, "t");
  }
  draw() {
    this.pen.clearRect(0, 0, this.width, this.height);
    for (const floor of this.floors) {
      let x = Math.round(floor.from);
      while (x < floor.to) {
        this.dot(x, floor.y, "f", 3, 1);
        x += 6;
      }
    }
    for (const worker of this.workers) {
      this.drawWorker(worker);
    }
  }
  tick(now: number) {
    this.isQueued = false;
    if (!this.isOn) {
      return;
    }
    if (now - this.last > 82) {
      this.last = now;
      this.frame += 1;
      for (const worker of this.workers) {
        if (this.panic || worker.job === "walk" || worker.job === "carry") {
          worker.x +=
            worker.way * (this.panic ? 3 : worker.job === "carry" ? 0.5 : 0.75);
          if (worker.x < worker.floor.from) {
            worker.x = worker.floor.from;
            worker.way = 1;
          }
          if (worker.x > worker.floor.to - wide) {
            worker.x = worker.floor.to - wide;
            worker.way = -1;
          }
        }
        if (this.frame > worker.until) {
          worker.next(this.frame);
        }
      }
      this.draw();
    }
    this.queue();
  }
}
const shape = [
  "...hhhhhhhh...",
  "..hhhhhhhhhh..",
  ".hhhhhhhhhhhh.",
  "..bbbbbbbbbb..",
  "..bbbbbbbbbb..",
  "..bbbbbbbbbb..",
  "..bbbbbbbbbb..",
  "..bbbbbbbbbb..",
  "..bbbbbbbbbb..",
];
const colours: Record<string, string> = {
  h: "#f2c14e",
  b: "#e58a6b",
  e: "#23130f",
  c: "#8fc7b0",
  t: "#dfe9e3",
  f: "#7fae9c",
};
const pixel = 3;
const wide = 14;
const tall = 11;
