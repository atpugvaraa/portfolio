import SwiftUI

private let metadata = Metadata(
    title: "Inside my head, Aarav Gupta",
    description: "Ideas, thoughts and deep thoughts, floating around. Pick one up and answer back.",
    themeColor: "#ffc9cc")

private let styles = JS.import("@/app/brain/brain.css")

struct BrainPage: View {
    var body: some View {
        Brain()
    }
}
