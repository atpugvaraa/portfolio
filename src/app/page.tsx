"use client";
import { useEffect } from "react";

import { BelowLayer, MachineLayer, Pixels } from "@/views/Layers";

import { startStack } from "@/views/Stack";

const depths = ["Pixels", "Views", "Code", "Machine", "Below"];

export default function Page() {
  useEffect(() => {
    startStack();
  }, []);

  return (
    <>
      <canvas id={"workers"} aria-hidden={true} />
      <main id={"stage"}>
        <Pixels />
        <section id={"views"} className={"layer views"} aria-hidden={true} />
        <section id={"code"} className={"layer code"} aria-hidden={true}>
          <pre>{""}</pre>
          <pre className={"playing"}>{""}</pre>
        </section>
        <MachineLayer />
        <BelowLayer />
      </main>
      <footer id={"bar"}>
        <a href={"/brain"} id={"brain"}>
          {"See inside my head"}
        </a>
        <div id={"depths"} role={"group"} aria-label={"Layers"}>
          {depths.map((depth) => (
            <button key={depth} onClick={() => {}}>
              {depth}
            </button>
          ))}
        </div>
        <button id={"toggle"} onClick={() => {}}>
          {"Pull this page apart"}
        </button>
      </footer>
      <div
        id={"crash"}
        role={"alertdialog"}
        aria-labelledby={"crash-title"}
        hidden={true}
      >
        <h2 id={"crash-title"}>{"You broke it"}</h2>
        <p id={"crash-text"}>{""}</p>
        <button id={"restart"} onClick={() => {}}>
          {"Restart the page"}
        </button>
      </div>
    </>
  );
}
