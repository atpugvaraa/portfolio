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

/// Every other public repo I have, straight from GitHub.
struct Rest: View {
    @State private var projects: [Project] = []

    var body: some View {
        Group {
            if !projects.isEmpty {
                VStack {
                    Text("And the rest").html("h2")
                    ProjectList(projects: projects, style: "rest")
                }
                .html("section")
            }
        }
        .task { projects = await otherProjects() }
    }
}

private func otherProjects() async -> [Project] {
    var listed = ["atpugvaraa", "portfolio"]
    for group in projectGroups {
        for project in group.projects { listed.append(project.name.lowercased()) }
    }
    do {
        let answer = try await window.fetch("/api/repos").value
        let found = try await answer.json().value
        return Array(found.repos)
            .map { Project(name: String($0.name), url: String($0.url), text: String($0.text)) }
            .filter { !listed.contains($0.name.lowercased()) }
    } catch {
        return []
    }
}
