import SwiftUI

// Where I've worked. The words come from resume/resume.tex, so they can't disagree with the PDF.
private let resume = JS.import("@/resume.json")

struct Role {
    let title: String
    let company: String
    let dates: String
    let points: [String]
}

let roles = Array(resume.roles).map {
    Role(title: String($0.title), company: String($0.company), dates: String($0.dates), points: Array($0.points).map { String($0) })
}

/// The short version, for the front page.
struct Roles: View {
    var body: some View {
        List {
            ForEach(roles, id: \.title) { role in
                VStack {
                    Text(role.title).html("b")
                    Text(role.company).html("span")
                    Text(role.dates).html("small")
                }
                .html("li")
            }
        }
        .html("ul", class: "roles", ["aria-label": "Experience"])
    }
}

/// With what I did in each, for the work page.
struct Experience: View {
    var body: some View {
        VStack {
            Text("Experience").html("h2")
            List {
                ForEach(roles, id: \.title) { role in
                    VStack {
                        Text(role.title).html("b")
                        Text("\(role.company), \(role.dates)").html("span", class: "when")
                        ForEach(role.points, id: \.self) { point in
                            Text(point).html("span")
                        }
                    }
                    .html("li")
                }
            }
            .html("ul", class: "jobs")
        }
        .html("section")
    }
}
