import SwiftUI

private let metadata = Metadata(
    title: "Resume, Aarav Gupta",
    description: "Aarav Gupta’s resume: iOS development, Apple platforms and mobile security. Read it here or save it as a PDF or Word file.")

private let styles = JS.import("@/app/resume/resume.css")
private let resume = JS.import("@/resume.json")

private let file = "/resume/Aarav_Gupta_Resume"

/// resume/resume.tex, as a page. `bun run resume` makes this and the files from the same LaTeX.
struct ResumePage: View {
    var body: some View {
        VStack {
            HStack {
                Link("Back to the page", destination: URL(string: "/")!)
                HStack {
                    Text("Save as").html("span")
                    SaveLink(name: "PDF", type: "pdf")
                    SaveLink(name: "Word", type: "docx")
                    SaveLink(name: "Plain text", type: "txt")
                }
                .html("div", ["role": "group", "aria-label": "Save as"])
            }
            .html("nav")
            VStack {}
                .html("article", ["dangerouslySetInnerHTML": ["__html": resume.html]])
        }
        .html("main", class: "resume")
    }
}

private struct SaveLink: View {
    let name: String
    let type: String

    var body: some View {
        Link(name, destination: URL(string: "\(file).\(type)")!)
            .html("a", ["download": true])
    }
}
