# portfolio

[aaravgupta.xyz](https://aaravgupta.xyz), a page you can pull apart to see how it works, all the way down to the bit that breaks it.

Every page here is SwiftUI. [swift.js](https://github.com/atpugvaraa/swift.js) turns it into React, and Three.js and Motion are imported straight into the `.swift` files:

```swift
let THREE = JS.import("three")
let Motion = JS.import("motion")
```

- `Sources/`: the website, in Swift. Start here.
- `src/views` and `src/app/**/page.tsx`: what swift.js wrote. Don't edit these, they get replaced.
- `src/app/api`, `src/lib`, `src/app/style.css`: the API and the styles, still TypeScript and CSS.

## Run it

```sh
bun install
bun dev
```

Without a `DATABASE_URL` it uses a local database in `.data`. To change a page, edit the Swift and run `swiftjs build --into .`

> [!NOTE]
> Library imports aren't in the released swift.js yet, so for now that last command needs my development build.
