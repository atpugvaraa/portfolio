import SwiftUI

struct AppIcon {
    let id: String
    let name: String
    let url: String
    let icon: String
    var isCut = false
}

private let apps = [
    AppIcon(id: "cisum", name: "cisum", url: "https://cisum.studio", icon: "/icons/cisum.jpg"),
    AppIcon(id: "bookmarkd", name: "Bookmarkd", url: "https://github.com/atpugvaraa/Bookmarkd", icon: "/icons/bookmarkd.png", isCut: true),
    AppIcon(id: "ringo", name: "ringo", url: "https://github.com/atpugvaraa/ringo", icon: "/icons/ringo.png"),
    AppIcon(id: "venn", name: "Venn", url: "https://github.com/atpugvaraa/Venn", icon: "/icons/venn.png", isCut: true),
    AppIcon(id: "weate", name: "We-Ate", url: "https://github.com/atpugvaraa/We-Ate", icon: "/icons/we-ate.png"),
    AppIcon(id: "armd", name: "ARMd", url: "https://github.com/atpugvaraa/ARMd", icon: "/icons/armd.png"),
    AppIcon(id: "desarray", name: "desarray", url: "https://github.com/atpugvaraa/desarray", icon: "/icons/desarray.png"),
]

/// What everyone sees first. The other four layers wait behind it.
struct Pixels: View {
    var body: some View {
        VStack {
            Text("Aarav\nGupta").html("h1", ["data-id": "name"])
            Text("I build for Apple platforms, and learn how they break.").html("p", ["data-id": "line"])
            HStack {
                Link("All my work", destination: URL(string: "/work")!)
                Link("GitHub", destination: URL(string: "https://github.com/atpugvaraa")!)
                Link("LinkedIn", destination: URL(string: "https://www.linkedin.com/in/atpugvaraa")!)
                Link("X", destination: URL(string: "https://x.com/atpugvaraa")!)
            }
            .html("nav", class: "links", ["aria-label": "More about me"])
            VStack {
                Text("Every page here is SwiftUI, turned into a website by ")
                Link("swift.js", destination: URL(string: "https://github.com/atpugvaraa/swift.js")!)
                Text(", which I made")
            }
            .html("p", class: "made")
            HStack {
                ForEach(apps, id: \.id) { app in
                    Link(destination: URL(string: app.url)!) {
                        Image(app.icon).html("img", class: app.isCut ? "cut" : "")
                        Text(app.name)
                    }
                    .html("a", ["data-id": app.id])
                }
            }
            .html("nav", class: "apps", ["data-id": "apps", "aria-label": "Apps"])
            Record()
        }
        .html("section", id: "pixels", class: "layer pixels")
    }
}

/// My name in assembly, a byte at a time.
struct MachineLayer: View {
    var body: some View {
        VStack {
            VStack {
                Text("My name, one byte at a time").html("h2")
                HStack {
                    VStack {
                        Text("A small ARM7 program").html("h3")
                        Text("").html("pre", id: "arm7")
                    }
                    VStack {
                        Text("The current line, on Apple Silicon").html("h3")
                        Text("").html("pre", id: "arm64")
                    }
                }
                .html("div", class: "listing")
                VStack {}.html("dl", id: "registers")
                List {}.html("ol", id: "memory", ["data-id": "name"])
                HStack {
                    VStack {
                        Text("This is a real run from ")
                        Link("ARMd", destination: URL(string: "https://github.com/atpugvaraa/ARMd")!)
                        Text(", my ARM7 assembler and debugger for Apple Silicon. ")
                        Link("We-Ate", destination: URL(string: "https://github.com/atpugvaraa/We-Ate")!)
                        Text(" goes for the hardware itself: it revs your MacBook’s fan like a V8.")
                    }
                    .html("p")
                    HStack {
                        Button("Step") {}.html("button", id: "step")
                        Button("Run again") {}.html("button", id: "run")
                    }
                    .html("div", class: "controls")
                }
                .html("div", class: "foot")
            }
            .html("div", class: "inner", ["inert": true])
        }
        .html("section", id: "machine", class: "layer machine", ["aria-label": "Machine"])
    }
}

struct Research {
    let name: String
    let url: String
    let text: String
}

private let research = [
    Research(name: "pois0nSword", url: "https://github.com/GenericCoding/pois0nSword/pull/8",
             text: "My iPhone 14 offsets and per-device offset loader, merged into the iOS 26.1 WebKit research by @GenericCoding and varik."),
    Research(name: "shinobu", url: "https://github.com/atpugvaraa/shinobu",
             text: "Running that proof of concept, by @GenericCoding and @zeroxjf, on my own iPhone 14."),
    Research(name: "heavykatana", url: "https://github.com/atpugvaraa/heavykatana",
             text: "Notes on the DarkSword WebKit chain, from @zeroxjf’s work."),
]

/// The page's own memory, with one bug in it.
struct BelowLayer: View {
    var body: some View {
        VStack {
            VStack {
                VStack {
                    Text("Then I learn\nhow it breaks")
                    Text("Then I learn\nhow it breaks").html("span", ["aria-hidden": true])
                }
                .html("h2", class: "torn")
                List {
                    ForEach(research, id: \.name) { item in
                        VStack {
                            Link(item.name, destination: URL(string: item.url)!)
                            Text(item.text).html("p")
                        }
                        .html("li")
                    }
                }
                VStack {
                    Text("One bit in this page’s memory is wrong. Find it.").html("p", id: "hint", ["role": "status"])
                    VStack {}.html("div", id: "dump", ["role": "group", "aria-label": "This page’s memory, in bytes"])
                }
                .html("div", class: "hunt")
            }
            .html("div", class: "inner", ["inert": true])
        }
        .html("section", id: "below", class: "layer below", ["aria-label": "Below"])
    }
}
