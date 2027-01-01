import { character, find, hex, make } from "@/views/Helpers";

const { document } = globalThis as any;

export type Word = { id: string; text: string };
export const Word = (init: { id: string; text: string }): Word => ({ ...init });
export class Memory {
  onCrash: (a: string) => void = (_) => {};
  hint: any = find("#hint");
  opening: any = find("#hint").textContent;
  constructor() {
    let address = 0x40000000;
    for (const word of words) {
      for (let i = 0; i <= word.text.length; i += 1) {
        const isEnd = i === word.text.length;
        this.add(
          word,
          isEnd ? 0 : Math.trunc(word.text.charCodeAt(i)),
          address,
          word.id === "bookmarkd" && i === word.text.length - 1,
        );
        address += 1;
      }
    }
  }
  add(word: Word, code: number, address: number, isBroken: boolean) {
    const value = isBroken ? code ^ 1 : code;
    const button: any = make("button", hex(value));
    button.append(
      make(
        "small",
        value === 0 ? "." : value === 32 ? "\u{00A0}" : character(value),
      ),
    );
    button.dataset.id = word.id;
    button.setAttribute(
      "aria-label",
      `${hex(value)}, ${value > 32 ? character(value) : value > 0 ? "space" : "end of word"}`,
    );
    button.addEventListener("click", () => {
      if (isBroken) {
        this.onCrash(
          `0x${hex(address)} held ${hex(value)}, “${character(value)}”. It should have been ${hex(code)}, “${character(code)}”. One flipped bit, and the whole page came down.`,
        );
      } else {
        button.classList.add("fine");
        this.hint.textContent = `${hex(value)} is fine. Keep looking.`;
      }
    });
    find("#dump").append(button);
  }
  reset() {
    this.hint.textContent = this.opening;
    for (const button of Array.from<any>(
      document.querySelectorAll("#dump .fine"),
    )) {
      button.classList.remove("fine");
    }
  }
}
const words = [
  Word({ id: "name", text: "Aarav Gupta" }),
  Word({ id: "cisum", text: "cisum" }),
  Word({ id: "bookmarkd", text: "Bookmarkd" }),
  Word({ id: "ringo", text: "ringo" }),
  Word({ id: "venn", text: "Venn" }),
];
