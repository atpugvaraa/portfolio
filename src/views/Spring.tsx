import { calmMotion } from "@/views/Helpers";

import * as Motion from "motion";

export class Spring {
  target = 0;
  value: any;
  stiffness: number;
  damping: number;
  still: any = calmMotion();
  constructor(stiffness: number, damping: number, onChange: () => void) {
    this.stiffness = stiffness;
    this.damping = damping;
    this.value = Motion.motionValue(0);
    this.value.on("change", onChange);
  }
  get now(): number {
    return Number(this.value.get());
  }
  go(next: number) {
    if (next === this.target) {
      return;
    }
    this.target = next;
    if (this.still.matches === true) {
      this.value.jump(next);
    } else {
      Motion.animate(this.value, next, {
        type: "spring",
        stiffness: this.stiffness,
        damping: this.damping,
        restDelta: 0.0004,
        restSpeed: 0.002,
      });
    }
  }
  jump(next: number) {
    this.target = next;
    this.value.jump(next);
  }
}
