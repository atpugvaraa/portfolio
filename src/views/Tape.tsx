import { calmMotion, character, find, hex, make } from "@/views/Helpers";

import { traceARM64, traceSource, traceSteps } from "@/views/Trace";

const { window } = globalThis as any;

export type TapeLine = { number: number; element: any };
export const TapeLine = (init: { number: number; element: any }): TapeLine => ({
  ...init,
});
export type TapeCell = { box: any; letter: any; code: any };
export const TapeCell = (init: {
  box: any;
  letter: any;
  code: any;
}): TapeCell => ({ ...init });
function flags(status: number): string {
  return ["N", "Z", "C", "V"]
    .map((flag, place) =>
      ((status >> (31 - place)) & 1) === 1 ? flag : flag.toLowerCase(),
    )
    .join("");
}
function registerValues(step: number[]): string[] {
  return [
    hex(step[1], 8),
    hex(step[2], 8),
    hex(step[3], 8),
    hex(step[4], 8),
    flags(step[5]),
  ];
}
export class Tape {
  still: any = calmMotion();
  lines: TapeLine[] = [];
  registers: any[] = [];
  cells: TapeCell[] = [];
  at = 0;
  timer: any = null;
  playing = false;
  constructor() {
    for (const [number, text] of traceSource.entries()) {
      if (!!(text.length === 0)) {
        continue;
      }
      const element: any = make("span", text);
      find("#arm7").append(element);
      this.lines = this.lines.concat([
        TapeLine({ number: number, element: element }),
      ]);
    }
    for (const name of ["R0", "R1", "R2", "R3", "Flags"]) {
      const row: any = make("div");
      const value: any = make("dd");
      row.append(make("dt", name), value);
      find("#registers").append(row);
      this.registers = this.registers.concat([value]);
    }
    for (let _ = 0; _ < 12; _ += 1) {
      const box: any = make("li");
      const letter: any = make("span");
      const code: any = make("small");
      box.append(letter, code);
      find("#memory").append(box);
      this.cells = this.cells.concat([
        TapeCell({ box: box, letter: letter, code: code }),
      ]);
    }
    find("#step").addEventListener("click", () => {
      this.stop();
      this.show((this.at + 1) % traceSteps.length);
    });
    find("#run").addEventListener("click", () => this.run());
    this.show(traceSteps.length - 1);
  }
  play(next: boolean) {
    if (next === this.playing) {
      return;
    }
    this.playing = next;
    if (this.playing) {
      this.run();
    } else {
      this.stop();
      this.show(traceSteps.length - 1);
    }
  }
  show(index: number) {
    this.at = index;
    const step = traceSteps[index];
    const now = registerValues(step);
    const before = index > 0 ? registerValues(traceSteps[index - 1]) : now;
    for (const line of this.lines) {
      line.element.classList.toggle("now", line.number === step[0]);
    }
    find("#arm64").textContent = (traceARM64[step[0]] ?? []).join("\n");
    for (const [i, register] of this.registers.entries()) {
      register.textContent = now[i];
      register.classList.toggle("changed", now[i] !== before[i]);
    }
    for (const [i, cell] of this.cells.entries()) {
      let byte: number | null = null;
      for (const past of traceSteps.slice(0, index + 1)) {
        if (!(past[8] > 0 && past[6] - memoryStart === i)) {
          continue;
        }
        byte = past[7];
      }
      if (byte != null) {
        cell.letter.textContent = byte > 32 ? character(byte) : "\u{00A0}";
        cell.code.textContent = hex(byte);
      } else {
        cell.letter.textContent = "\u{00A0}";
        cell.code.textContent = "··";
      }
      cell.box.classList.toggle(
        "new",
        step[8] > 0 && step[6] - memoryStart === i,
      );
    }
  }
  stop() {
    window.clearInterval(this.timer);
    this.timer = null;
  }
  run() {
    this.stop();
    if (this.still.matches === true) {
      this.show(traceSteps.length - 1);
      return;
    }
    this.show(0);
    this.timer = window.setInterval(() => {
      if (this.at < traceSteps.length - 1) {
        this.show(this.at + 1);
      } else {
        this.stop();
      }
    }, 110);
  }
}
const memoryStart = 0x40000000;
