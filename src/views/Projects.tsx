export type Project = { name: string; url: string; text: string };
export const Project = (init: {
  name: string;
  url: string;
  text: string;
}): Project => ({ ...init });
export type ProjectGroup = {
  title: string;
  isSmall: boolean;
  projects: Project[];
};
export const ProjectGroup = (init: {
  title: string;
  isSmall?: boolean;
  projects: Project[];
}): ProjectGroup => ({ isSmall: false, ...init });
function mine(repo: string): string {
  return `https://github.com/atpugvaraa/${repo}`;
}
export const projectGroups: ProjectGroup[] = [
  ProjectGroup({
    title: "Shipped",
    projects: [
      Project({
        name: "cisum",
        url: "https://cisum.studio",
        text: "Music client for iOS, macOS and Android, built on my own Swift SDKs. 300+ users, and rebuilt from the ground up as v2.0 in June 2026.",
      }),
      Project({
        name: "swan",
        url: mine("swan"),
        text: "Swift for Android and the JVM, from one CLI. It builds, installs and launches an app with no Gradle project and no hand-written Java or Kotlin.",
      }),
      Project({
        name: "swift.js",
        url: mine("swift.js"),
        text: "Write SwiftUI, ship to the web: a SwiftUI to Next.js transpiler. Every page of this site is written with it.",
      }),
      Project({
        name: "Saturnalia",
        url: "https://apps.apple.com/in/app/saturnalia-26/id6781696325",
        text: "Official app for Thapar’s techno-cultural fest. I published the 2025 and 2026 editions: 1,800+ iOS downloads, then 2,600+.",
      }),
      Project({
        name: "Zyber",
        url: "https://apps.apple.com/in/app/zyber-social-networking/id6762185716",
        text: "Social app. I’ve handled its App Store builds and releases from 2.0.1 to 3.0.5, plus iOS fixes like the move to UIScene that stopped it crashing on iOS 27.",
      }),
      Project({
        name: "paperwait",
        url: mine("paperwait"),
        text: "Turns an iPad into a drawing tablet and trackpad for a Mac, in Objective-C.",
      }),
    ],
  }),
  ProjectGroup({
    title: "Building",
    projects: [
      Project({
        name: "Spool",
        url: mine("Spool"),
        text: "Open-source design editor in Rust, where a project is plain HTML, CSS and SVG. I lead the 30-student team building it at GDG TIET.",
      }),
      Project({
        name: "We-Ate",
        url: mine("We-Ate"),
        text: "My MacBook as a V8: the trackpad is the throttle, the real cooling fan revs, and the engine sound is synthesized live from crank angle.",
      }),
      Project({
        name: "desarray",
        url: mine("desarray"),
        text: "Menu-bar x-ray for the Mac: drag a frame over any app or website to see its element boxes, spacing and sizes, live.",
      }),
      Project({
        name: "ringo",
        url: mine("ringo"),
        text: "Tell it what you want and it taps through your iPhone’s apps to do it. The AI runs on the phone’s own GPU. Proof of concept.",
      }),
      Project({
        name: "Bookmarkd",
        url: mine("Bookmarkd"),
        text: "An iPhone and iPad app for reading more: one shelf of 3D books, a built-in EPUB and PDF reader, and a search for where to get a book.",
      }),
      Project({
        name: "Venn",
        url: mine("Venn"),
        text: "Shows which tasks are worth doing first: answer four yes/no questions and each task lands on a Venn diagram.",
      }),
      Project({
        name: "hosmas",
        url: mine("hosmas"),
        text: "One native SwiftUI client for my hostel and canteen apps, on a pure-Swift package that also compiles for Android.",
      }),
      Project({
        name: "addictshun",
        url: mine("addictshun"),
        text: "Makes doom-scrolling cost something: it blocks the apps you pick, and 1,000 steps earn five minutes back. Built on Apple’s Screen Time.",
      }),
      Project({
        name: "Verdant",
        url: mine("Verdant"),
        text: "Flowers bloom on the grass where you walk. A Minecraft mod written in Swift, with no Gradle.",
      }),
      Project({
        name: "ARMd",
        url: mine("ARMd"),
        text: "Write and run Keil-style ARM7 assembly on a Mac, as native code on Apple Silicon.",
      }),
      Project({
        name: "portless",
        url: mine("portless"),
        text: "Gives every local dev server a name instead of a port. Plain C, zero config.",
      }),
    ],
  }),
  ProjectGroup({
    title: "Taking things apart",
    projects: [
      Project({
        name: "pois0nSword",
        url: "https://github.com/GenericCoding/pois0nSword/pull/8",
        text: "By @GenericCoding. I contributed the JSON offset loader and the iPhone 14 offsets for iOS 26.1.",
      }),
      Project({
        name: "shinobu",
        url: mine("shinobu"),
        text: "Running the iOS 26.1 proof of concept by @GenericCoding and @zeroxjf on my own iPhone 14.",
      }),
      Project({
        name: "heavykatana",
        url: mine("heavykatana"),
        text: "Notes on the DarkSword WebKit chain, from @zeroxjf’s work.",
      }),
      Project({
        name: "oxytocin",
        url: mine("oxytocin"),
        text: "One command that adds a tweak to an iPhone app, signs it and opens it on the phone.",
      }),
      Project({
        name: "maccelerometer",
        url: mine("maccelerometer"),
        text: "Reads the motion sensor inside a MacBook, in plain C. My launchtap uses it to run a command when I tap the laptop four times.",
      }),
      Project({
        name: "YouTubeSDK",
        url: mine("YouTubeSDK"),
        text: "Swift SDK for YouTube’s InnerTube API, as interoperability research.",
      }),
    ],
  }),
  ProjectGroup({
    title: "Open source",
    projects: [
      Project({
        name: "Portal",
        url: "https://github.com/Aeastr/Portal/pull/84",
        text: "A 1.3k-star SwiftUI package for shared element transitions. I fixed elements falling behind the page when you swipe back, and it shipped in 7.3.0.",
      }),
      Project({
        name: "Ora Browser",
        url: "https://github.com/the-ora/browser/pulls?q=is%3Apr+author%3Aatpugvaraa+is%3Amerged",
        text: "7 merged pull requests to a macOS browser, including a macOS 14 window-dragging backport and a favicon crash fix.",
      }),
    ],
  }),
  ProjectGroup({
    title: "Smaller things",
    isSmall: true,
    projects: [
      Project({
        name: "Smriti",
        url: mine("Smriti"),
        text: "A GitHub client that can also take notes.",
      }),
      Project({
        name: "DheetCode",
        url: mine("DheetCode"),
        text: "Locks the screen until you solve a LeetCode problem.",
      }),
      Project({
        name: "forbidden-pasta",
        url: mine("forbidden-pasta"),
        text: "Blocks pasting into AI chats, so I write the code myself.",
      }),
      Project({
        name: "quickly",
        url: mine("quickly"),
        text: "A package manager for Swift, written in Swift. Being rebuilt.",
      }),
      Project({
        name: "QuickUI",
        url: mine("QuickUI"),
        text: "A SwiftUI-style API on top of Raylib.",
      }),
      Project({
        name: "NodeJS.swift",
        url: mine("NodeJS.swift"),
        text: "Runs a Node server inside an iOS app.",
      }),
      Project({
        name: "Aesthetics",
        url: mine("Aesthetics"),
        text: "My SwiftUI component kit.",
      }),
      Project({
        name: "Project: Arise",
        url: mine("Project-Arise"),
        text: "A game in Go and Raylib, written by hand with no AI.",
      }),
    ],
  }),
];
