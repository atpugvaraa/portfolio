import "@/app/brain/brain.css";

import { Brain } from "@/views/Brain";

export const metadata = {
  title: "Inside my head, Aarav Gupta",
  description:
    "Ideas, thoughts and deep thoughts, floating around. Pick one up and answer back.",
};

export const viewport = { themeColor: "#ffc9cc" };

export default function BrainPage() {
  return <Brain />;
}
