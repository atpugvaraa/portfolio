# portfolio

[aaravgupta.xyz](https://aaravgupta.xyz), a page you can pull apart to see how it works, all the way down to the bit that breaks it.

Every page here is SwiftUI. [swift.js](https://github.com/atpugvaraa/swift.js) turns it into React, and Three.js and Motion are imported straight into the `.swift` files:

```swift
let THREE = JS.import("three")
let Motion = JS.import("motion")
```

| Folder | What's in it |
| --- | --- |
| [`swift.js-src`](swift.js-src) | The website, in Swift. Start here. |
| [`next.js-src`](next.js-src) | The Next.js project swift.js writes into. It runs on its own, without Swift. |
| [`resume`](resume) | My resume, in LaTeX. |

In `next.js-src`, swift.js owns `src/views` and every `page.tsx`, so don't edit those. The API (`src/app/api`, `src/lib`) and the styles are still TypeScript and CSS, written by hand.

## Run it

```sh
cd next.js-src
bun install
bun dev
```

Without a `DATABASE_URL` it uses a local database in `.data`.

To change a page, edit the Swift and run `swiftjs build` from the top folder. `swiftjs.json` tells it where things go.

> [!NOTE]
> Library imports and `swiftjs.json` aren't in the released swift.js yet, so for now that last command needs my development build.

## Put it online

`next.js-src` is a normal Next.js project, so any host that runs Next.js can build it. Set the root directory to `next.js-src` and add the variables from `.env.example`.

- **Vercel** runs the real site.
- **Cloudflare Pages** has a spare at [atpugvaraa.pages.dev](https://atpugvaraa.pages.dev). `bun run backup` in `next.js-src` updates it.

## Update my resume

Change the words in `resume/resume.tex`, then:

```sh
brew install tectonic pandoc # once
bun resume/build.ts
```

That makes the PDF, Word and plain text files, the [/resume](https://aaravgupta.xyz/resume) page, and the experience on the other pages, all from the same LaTeX. How the PDF looks is in `resume/print.tex`.
