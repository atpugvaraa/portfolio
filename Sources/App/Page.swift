import SwiftUI

private let depths = ["Pixels", "Views", "Code", "Machine", "Below"]

/// The whole front page. Stack.swift lifts the layers into 3D once they are on screen.
struct Page: View {
    var body: some View {
        Group {
            VStack {}.html("canvas", id: "workers", ["aria-hidden": true])
            VStack {
                Pixels()
                VStack {}.html("section", id: "views", class: "layer views", ["aria-hidden": true])
                VStack {
                    Text("").html("pre")
                    Text("").html("pre", class: "playing")
                }
                .html("section", id: "code", class: "layer code", ["aria-hidden": true])
                MachineLayer()
                BelowLayer()
            }
            .html("main", id: "stage")
            HStack {
                Link("See inside my head", destination: URL(string: "/brain")!).html("a", id: "brain")
                HStack {
                    ForEach(depths, id: \.self) { depth in
                        Button(depth) {}
                    }
                }
                .html("div", id: "depths", ["role": "group", "aria-label": "Layers"])
                Button("Pull this page apart") {}.html("button", id: "toggle")
            }
            .html("footer", id: "bar")
            VStack {
                Text("You broke it").html("h2", id: "crash-title")
                Text("").html("p", id: "crash-text")
                Button("Restart the page") {}.html("button", id: "restart")
            }
            .html("div", id: "crash", ["role": "alertdialog", "aria-labelledby": "crash-title", "hidden": true])
        }
        .onAppear { startStack() }
    }
}
