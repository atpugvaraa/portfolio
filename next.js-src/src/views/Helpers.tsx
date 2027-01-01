const { window, document } = globalThis as any;

export function find(selector: string): any {
  return document.querySelector(selector);
}
export function make(tag: string, text: string = ""): any {
  const element: any = document.createElement(tag);
  element.textContent = text;
  return element;
}
export function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), Math.max(low, high));
}
export function lerp(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}
export function hex(number: number, width: number = 2): string {
  return String(number.toString(16).toUpperCase().padStart(width, "0"));
}
export function character(code: number): string {
  return String(window.String.fromCharCode(code));
}
export function calmMotion(): any {
  return window.matchMedia("(prefers-reduced-motion: reduce)");
}
export function swallowClick() {
  const swallow: any = (click: any) => {
    click.preventDefault();
    click.stopPropagation();
  };
  window.addEventListener("click", swallow, { capture: true, once: true });
  window.setTimeout(
    () => window.removeEventListener("click", swallow, true),
    0,
  );
}
