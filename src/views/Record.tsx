"use client";
import { useEffect, useState } from "react";

import "@swiftuijs/ui/style/index.css";

import { calmMotion, find, lerp } from "@/views/Helpers";

import { NowPlaying } from "@/views/NowPlaying";

import { Spring } from "@/views/Spring";

import { place } from "@/views/Stack";

import * as Motion from "motion";

const { window, document } = globalThis as any;

export type Song = { title: string; artist: string; cover: string | null };
export const Song = (init: {
  title: string;
  artist: string;
  cover: string | null;
}): Song => ({ ...init });
export type Spot = { x: number; y: number; size: number; stretch: number };
export const Spot = (init: {
  x: number;
  y: number;
  size: number;
  stretch: number;
}): Spot => ({ ...init });
export type Shift = { x: number; y: number; scale: number };
export const Shift = (
  init: { x?: number; y?: number; scale?: number } = {},
): Shift => ({ x: 0, y: 0, scale: 1, ...init });
async function ready(cover: string) {
  const image: any = new window.Image();
  image.referrerPolicy = "no-referrer";
  image.src = cover;
  const late: any = new window.Promise((done: any) =>
    window.setTimeout(done, 2500),
  );
  try {
    await window.Promise.race([image.decode(), late]);
  } catch {}
}
function spot(piece: any): Spot {
  const corner = place(piece, find("#pixels"));
  const style: any = window.getComputedStyle(piece);
  const icon: any = piece.querySelector("img");
  return Spot({
    x: corner.x,
    y: corner.y,
    size:
      icon == null
        ? Number(window.parseFloat(style.fontSize))
        : Number(icon.offsetWidth),
    stretch: Number(window.parseFloat(style.fontStretch)),
  });
}
function rearrange(music: boolean) {
  if (document.body.classList.contains("music") === music) {
    return;
  }
  const pieces = Array.from<any>(
    document.querySelectorAll(
      "#pixels>h1,#pixels>p,#pixels>.links,#pixels>.roles>li,#pixels>.apps>*",
    ),
  );
  const before = pieces.map(($0) => spot($0));
  for (const move of moves) {
    move.stop();
  }
  moves = [];
  document.body.classList.toggle("music", music);
  window.dispatchEvent(new window.Event("music"));
  rollRecord(music);
  if (shifts.length === 0) {
    shifts = pieces.map((_) => Shift());
  }
  if (calmMotion().matches === true) {
    return;
  }
  for (const [i, piece] of pieces.entries()) {
    if (piece.classList.contains("loose") === true) {
      shifts[i] = Shift();
      settle(piece);
      continue;
    }
    const old = { ...before[i] };
    const next = spot(piece);
    const shift = Shift({
      x: old.x + shifts[i].x - next.x,
      y: old.y + shifts[i].y - next.y,
      scale: (shifts[i].scale * old.size) / next.size,
    });
    const show = (t: number) => {
      shifts[i] = Shift({
        x: shift.x * (1 - t),
        y: shift.y * (1 - t),
        scale: lerp(shift.scale, 1, t),
      });
      piece.style.translate = `${shifts[i].x}px ${shifts[i].y}px`;
      piece.style.scale = `${shifts[i].scale}`;
      if (old.stretch !== next.stretch) {
        piece.style.fontStretch = `${lerp(old.stretch, next.stretch, t)}%`;
      }
    };
    show(0);
    piece.style.transformOrigin = "0 0";
    moves = moves.concat([
      Motion.animate(0, 1, {
        type: "spring",
        bounce: 0,
        duration: 0.9,
        delay: i > 7 ? (i - 7) * 0.025 : 0,
        onUpdate: (t: any) => show(Number(t)),
        onComplete: () => settle(piece),
      }),
    ]);
  }
}
function settle(piece: any) {
  for (const name of [
    "translate",
    "scale",
    "font-stretch",
    "transform-origin",
  ]) {
    piece.style.removeProperty(name);
  }
}
function rollRecord(music: boolean) {
  if (roll == null) {
    roll = new Spring(60, 15.5, () => {
      const away = 1 - roll!.now;
      const record: any = find("#song a");
      const isPhone = Number(window.innerWidth) <= 720;
      record.style.translate = isPhone ? `0 ${away * 85}%` : `${away * 85}% 0`;
      record.style.visibility = away > 0.999 ? "hidden" : "visible";
      find("#song .disc").style.rotate = `${away * 200}deg`;
    });
  }
  roll!.go(music ? 1 : 0);
}
function spin(music: boolean) {
  if (calmMotion().matches === true) {
    return;
  }
  if (turning == null) {
    if (!music) {
      return;
    }
    turning = find("#song .disc").animate(
      { transform: ["rotate(0)", "rotate(1turn)"] },
      { duration: Math.trunc(360 / 35) * 1000, iterations: Infinity },
    );
    turning.playbackRate = 0;
  }
  if (speeding != null) {
    speeding.stop();
  }
  if (music) {
    turning.play();
  }
  const settling = music ? 0.6 : 0.67;
  speeding = Motion.animate(Number(turning.playbackRate), music ? 1 : 0, {
    duration: 3.5,
    ease: (t: number) => 1 - Math.exp((-t * 3.5) / settling),
    onUpdate: (rate: any) => (turning.playbackRate = rate),
    onComplete: () => {
      if (!music) {
        turning.pause();
      }
    },
  });
}
let roll: Spring | null = null;
let turning: any = null;
let speeding: any = null;
let shifts: Shift[] = [];
let moves: any[] = [];
let timer: any = null;
let onLook: any = null;
export const recordSource =
  'struct Vinyl: View {\n    let song: Song?\n    @State private var broken = ""  \/\/ a cover that would not load\n\n    var body: some View {\n        Link(destination: URL(string: "https:\/\/cisum.studio")!) {\n            VStack {\n                if let cover = song?.cover, cover != broken {\n                    Image(cover)\n                        .html("img", class: "cover", ["referrerPolicy": "no-referrer", "onError": { broken = cover }])\n                        .id(cover)\n                }\n                Image("\/vinyl\/grooves.avif").html("img", class: "grooves")\n                Image("\/vinyl\/overlay.webp")\n            }\n            .html("div", class: "disc", ["aria-hidden": true])\n            Image("\/vinyl\/center.webp").html("img", class: "center")\n            VStack {\n                if let song {\n                    NowPlaying(title: song.title, artist: song.artist, status: "Playing in cisum")\n                }\n            }\n            .html("div", class: "words")\n        }\n        .html("a", ["data-id": "record"])\n    }\n}';

export const Record = () => {
  const [song, setSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const check = async () => {
    if (document.hidden === true) {
      return;
    }
    try {
      const next: any = (await (await window.fetch("/api/now-playing")).json())
        .song;
      if (next != null && next.playing === true) {
        const cover =
          next.artwork_url == null ? null : String(next.artwork_url);
        if (cover != null) {
          await ready(cover);
        }
        setSong(
          Song({
            title: String(next.title),
            artist: String(next.artist),
            cover: cover,
          }),
        );
      }
      setIsPlaying(next != null && next.playing === true);
    } catch {}
  };
  useEffect(() => {
    onLook = () => (async () => await check())();
    document.addEventListener("visibilitychange", onLook);
    timer = window.setInterval(onLook, 15000);
    (async () => await check())();
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onLook);
      document.body.classList.remove("music");
    };
  }, []);
  useEffect(() => {
    rearrange(isPlaying);
    spin(isPlaying);
  }, [isPlaying]);

  return (
    <div id={"song"} inert={!isPlaying}>
      <Vinyl song={song} />
    </div>
  );
};

export const Vinyl = ({ song }: { song: Song | null }) => {
  const [broken, setBroken] = useState("");

  return (
    <a href={"https://cisum.studio"} data-id={"record"}>
      <div className={"disc"} aria-hidden={true}>
        {song?.cover != null && song?.cover! !== broken && (
          <img
            src={song?.cover!}
            className={"cover"}
            referrerPolicy={"no-referrer"}
            onError={() => setBroken(song?.cover!)}
            alt={""}
            key={song?.cover!}
          />
        )}
        <img src={"/vinyl/grooves.avif"} className={"grooves"} alt={""} />
        <img src={"/vinyl/overlay.webp"} alt={""} />
      </div>
      <img src={"/vinyl/center.webp"} className={"center"} alt={""} />
      <div className={"words"}>
        {song != null && (
          <NowPlaying
            title={song!.title}
            artist={song!.artist}
            status={"Playing in cisum"}
          />
        )}
      </div>
    </a>
  );
};
