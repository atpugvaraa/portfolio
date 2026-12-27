import SwiftUI

struct ProjectList: View {
    let projects: [Project]
    let style: String

    var body: some View {
        List {
            ForEach(projects, id: \.name) { project in
                VStack {
                    Link(destination: URL(string: project.url)!) {
                        Text(project.name).html("b")
                        if !project.text.isEmpty {
                            Text(project.text).html("span")
                        }
                    }
                }
                .html("li")
            }
        }
        .html("ul", class: style)
    }
}
