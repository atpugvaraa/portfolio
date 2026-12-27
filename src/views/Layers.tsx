"use client";

import { Record } from "@/views/Record";

export type AppIcon = {
  id: string;
  name: string;
  url: string;
  icon: string;
  isCut: boolean;
};
export const AppIcon = (init: {
  id: string;
  name: string;
  url: string;
  icon: string;
  isCut?: boolean;
}): AppIcon => ({ isCut: false, ...init });
export type Research = { name: string; url: string; text: string };
export const Research = (init: {
  name: string;
  url: string;
  text: string;
}): Research => ({ ...init });
const apps = [
  AppIcon({
    id: "cisum",
    name: "cisum",
    url: "https://cisum.studio",
    icon: "/icons/cisum.jpg",
  }),
  AppIcon({
    id: "bookmarkd",
    name: "Bookmarkd",
    url: "https://github.com/atpugvaraa/Bookmarkd",
    icon: "/icons/bookmarkd.png",
    isCut: true,
  }),
  AppIcon({
    id: "ringo",
    name: "ringo",
    url: "https://github.com/atpugvaraa/ringo",
    icon: "/icons/ringo.png",
  }),
  AppIcon({
    id: "venn",
    name: "Venn",
    url: "https://github.com/atpugvaraa/Venn",
    icon: "/icons/venn.png",
    isCut: true,
  }),
  AppIcon({
    id: "weate",
    name: "We-Ate",
    url: "https://github.com/atpugvaraa/We-Ate",
    icon: "/icons/we-ate.png",
  }),
  AppIcon({
    id: "armd",
    name: "ARMd",
    url: "https://github.com/atpugvaraa/ARMd",
    icon: "/icons/armd.png",
  }),
  AppIcon({
    id: "desarray",
    name: "desarray",
    url: "https://github.com/atpugvaraa/desarray",
    icon: "/icons/desarray.png",
  }),
];
const research = [
  Research({
    name: "pois0nSword",
    url: "https://github.com/GenericCoding/pois0nSword/pull/8",
    text: "My iPhone 14 offsets and per-device offset loader, merged into the iOS 26.1 WebKit research by @GenericCoding and varik.",
  }),
  Research({
    name: "shinobu",
    url: "https://github.com/atpugvaraa/shinobu",
    text: "Running that proof of concept, by @GenericCoding and @zeroxjf, on my own iPhone 14.",
  }),
  Research({
    name: "heavykatana",
    url: "https://github.com/atpugvaraa/heavykatana",
    text: "Notes on the DarkSword WebKit chain, from @zeroxjf’s work.",
  }),
];

export const Pixels = () => {
  return (
    <section id={"pixels"} className={"layer pixels"}>
      <h1 data-id={"name"}>
        {"Aarav"}
        <br />
        {"Gupta"}
      </h1>
      <p data-id={"line"}>
        {"I build for Apple platforms, and learn how they break."}
      </p>
      <nav className={"links"} aria-label={"More about me"}>
        <a href={"/work"}>{"All my work"}</a>
        <a href={"https://github.com/atpugvaraa"}>{"GitHub"}</a>
        <a href={"https://www.linkedin.com/in/atpugvaraa"}>{"LinkedIn"}</a>
        <a href={"https://x.com/atpugvaraa"}>{"X"}</a>
      </nav>
      <p className={"made"}>
        {"Every page here is SwiftUI, turned into a website by "}
        <a href={"https://github.com/atpugvaraa/swift.js"}>{"swift.js"}</a>
        {", which I made"}
      </p>
      <nav className={"apps"} data-id={"apps"} aria-label={"Apps"}>
        {apps.map((app) => (
          <a key={app.id} href={app.url} data-id={app.id}>
            <img src={app.icon} className={app.isCut ? "cut" : ""} alt={""} />
            {app.name}
          </a>
        ))}
      </nav>
      <Record />
    </section>
  );
};

export const MachineLayer = () => {
  return (
    <section id={"machine"} className={"layer machine"} aria-label={"Machine"}>
      <div className={"inner"} inert={true}>
        <h2>{"My name, one byte at a time"}</h2>
        <div className={"listing"}>
          <div>
            <h3>{"A small ARM7 program"}</h3>
            <pre id={"arm7"}>{""}</pre>
          </div>
          <div>
            <h3>{"The current line, on Apple Silicon"}</h3>
            <pre id={"arm64"}>{""}</pre>
          </div>
        </div>
        <dl id={"registers"} />
        <ol id={"memory"} data-id={"name"} />
        <div className={"foot"}>
          <p>
            {"This is a real run from "}
            <a href={"https://github.com/atpugvaraa/ARMd"}>{"ARMd"}</a>
            {", my ARM7 assembler and debugger for Apple Silicon. "}
            <a href={"https://github.com/atpugvaraa/We-Ate"}>{"We-Ate"}</a>
            {
              " goes for the hardware itself: it revs your MacBook’s fan like a V8."
            }
          </p>
          <div className={"controls"}>
            <button id={"step"} onClick={() => {}}>
              {"Step"}
            </button>
            <button id={"run"} onClick={() => {}}>
              {"Run again"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export const BelowLayer = () => {
  return (
    <section id={"below"} className={"layer below"} aria-label={"Below"}>
      <div className={"inner"} inert={true}>
        <h2 className={"torn"}>
          {"Then I learn"}
          <br />
          {"how it breaks"}
          <span aria-hidden={true}>
            {"Then I learn"}
            <br />
            {"how it breaks"}
          </span>
        </h2>
        <ul>
          {research.map((item) => (
            <li key={item.name}>
              <a href={item.url}>{item.name}</a>
              <p>{item.text}</p>
            </li>
          ))}
        </ul>
        <div className={"hunt"}>
          <p id={"hint"} role={"status"}>
            {"One bit in this page’s memory is wrong. Find it."}
          </p>
          <div
            id={"dump"}
            role={"group"}
            aria-label={"This page’s memory, in bytes"}
          />
        </div>
      </div>
    </section>
  );
};
