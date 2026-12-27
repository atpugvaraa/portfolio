import SwiftUI

private let metadata = Metadata(
    title: "All my work, Aarav Gupta",
    description: "Everything Aarav Gupta has built: apps, tools, iOS research and open source.")

private let styles = JS.import("@/app/work/work.css")

struct WorkPage: View {
    var body: some View {
        VStack {
            VStack {
                Text("All my work").html("h1")
                HStack {
                    Link("Back to the page", destination: URL(string: "/")!)
                    Link("Resume", destination: URL(string: "/resume")!)
                    Link("GitHub", destination: URL(string: "https://github.com/atpugvaraa")!)
                    Link("LinkedIn", destination: URL(string: "https://www.linkedin.com/in/atpugvaraa")!)
                    Link("X", destination: URL(string: "https://x.com/atpugvaraa")!)
                }
                .html("nav", ["aria-label": "Elsewhere"])
            }
            .html("header")
            Experience()
            ForEach(projectGroups, id: \.title) { group in
                VStack {
                    Text(group.title).html("h2")
                    ProjectList(projects: group.projects, style: group.isSmall ? "rest" : "")
                }
                .html("section")
            }
        }
        .html("main", class: "work")
    }
}
