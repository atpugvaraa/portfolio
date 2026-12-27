"use client";

import { Record } from "@/views/Record";

import { Roles } from "@/views/Roles";

export type AppIcon = {
  name: string;
  icon: string;
  isCut: boolean;
  url: string | null;
};
export const AppIcon = (init: {
  name: string;
  icon: string;
  isCut?: boolean;
  url?: string | null;
}): AppIcon => ({ isCut: false, url: null, ...init });
export type Research = {
  name: string;
  url: string;
  text: string;
  isMine: boolean;
};
export const Research = (init: {
  name: string;
  url: string;
  text: string;
  isMine?: boolean;
}): Research => ({ isMine: false, ...init });
export const apps = [
  AppIcon({ name: "cisum", icon: "cisum.jpg", url: "https://cisum.studio" }),
  AppIcon({ name: "Bookmarkd", icon: "bookmarkd.png", isCut: true }),
  AppIcon({ name: "ringo", icon: "ringo.png" }),
  AppIcon({ name: "Venn", icon: "venn.png", isCut: true }),
  AppIcon({ name: "We-Ate", icon: "we-ate.png" }),
  AppIcon({ name: "ARMd", icon: "armd.png" }),
  AppIcon({ name: "desarray", icon: "desarray.png" }),
];
export const pixelsSource =
  'let apps = [\n    AppIcon(name: "cisum", icon: "cisum.jpg", url: "https:\/\/cisum.studio"),\n    AppIcon(name: "Bookmarkd", icon: "bookmarkd.png", isCut: true),\n    AppIcon(name: "ringo", icon: "ringo.png"),\n    AppIcon(name: "Venn", icon: "venn.png", isCut: true),\n    AppIcon(name: "We-Ate", icon: "we-ate.png"),\n    AppIcon(name: "ARMd", icon: "armd.png"),\n    AppIcon(name: "desarray", icon: "desarray.png"),\n]\n\nstruct Pixels: View {\n    var body: some View {\n        VStack {\n            Text("Aarav\\nGupta")\n                .html("h1", ["data-id": "name"])\n            Text("I build for Apple platforms, and learn how they break.")\n                .html("p", ["data-id": "line"])\n            Links()\n            Roles()\n            MadeWith()\n            HStack {\n                ForEach(apps, id: \\.name) { app in\n                    AppLink(app: app)\n                }\n                Button("Shake them") {}\n                    .html("button", id: "shake")\n            }\n            .html("nav", class: "apps", ["data-id": "apps", "aria-label": "Apps"])\n            Record()\n        }\n        .html("section", id: "pixels", class: "layer pixels")\n    }\n}';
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
  Research({
    name: "oxytocin",
    url: "https://github.com/atpugvaraa/oxytocin",
    text: "Slips a tweak into an iPhone app’s binary, signs it and opens it on the phone.",
    isMine: true,
  }),
  Research({
    name: "maccelerometer",
    url: "https://github.com/atpugvaraa/maccelerometer",
    text: "Reads the motion sensor inside a MacBook. In launchtap, four taps on the laptop run a command.",
    isMine: true,
  }),
  Research({
    name: "We-Ate",
    url: "https://github.com/atpugvaraa/We-Ate",
    text: "Takes over my MacBook’s real fan and revs it like a V8.",
    isMine: true,
  }),
  Research({
    name: "portless",
    url: "https://github.com/atpugvaraa/portless",
    text: "Asks the macOS kernel who is listening, and gives each dev server a name.",
    isMine: true,
  }),
  Research({
    name: "swan",
    url: "https://github.com/atpugvaraa/swan",
    text: "Java can’t run a Swift class, so this writes the Java one that can.",
    isMine: true,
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
      <Links />
      <Roles />
      <MadeWith />
      <nav className={"apps"} data-id={"apps"} aria-label={"Apps"}>
        {apps.map((app) => (
          <AppLink key={app.name} app={app} />
        ))}
        <button id={"shake"} onClick={() => {}}>
          {"Shake them"}
        </button>
      </nav>
      <Record />
    </section>
  );
};

export const Links = () => {
  return (
    <nav className={"links"} aria-label={"More about me"}>
      <a href={"/work"}>{"All my work"}</a>
      <a href={"/resume"}>{"Resume"}</a>
      <a href={"https://github.com/atpugvaraa"}>{"GitHub"}</a>
      <a href={"https://www.linkedin.com/in/atpugvaraa"}>{"LinkedIn"}</a>
      <a href={"https://x.com/atpugvaraa"}>{"X"}</a>
    </nav>
  );
};

export const MadeWith = () => {
  return (
    <p className={"made"}>
      {"Every page here is SwiftUI, turned into a website by "}
      <a href={"https://github.com/atpugvaraa/swift.js"}>{"swift.js"}</a>
      {", which I made"}
    </p>
  );
};

export const AppLink = ({ app }: { app: AppIcon }) => {
  return (
    <a
      href={app.url ?? `https://github.com/atpugvaraa/${app.name}`}
      data-id={app.name}
    >
      <img
        src={`/icons/${app.icon}`}
        className={app.isCut ? "cut" : ""}
        alt={""}
      />
      <span>{app.name}</span>
    </a>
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
            <li key={item.name} className={item.isMine ? "mine" : ""}>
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
