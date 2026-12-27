import SwiftUI

struct Comment: Equatable {
    let id: String
    let name: String
    let body: String
    let reply: String
}

struct Thought: Equatable {
    let id: String
    let body: String
    let kind: String
    let from: String
    let date: String
    let comments: [Comment]
}

private var head: Drift? = nil

private func loadThoughts() async throws -> [Thought] {
    let answer = try await window.fetch("/api/thoughts").value
    let found = try await answer.json().value
    return Array(found.thoughts).map { thought in
        Thought(id: String(thought.id), body: String(thought.body), kind: String(thought.kind),
                from: thought.from_id == nil ? "" : String(thought.from_id), date: String(thought.created_at),
                comments: Array(thought.comments).map { comment in
                    Comment(id: String(comment.id), name: comment.name == nil ? "Someone" : String(comment.name),
                            body: String(comment.body), reply: comment.reply == nil ? "" : String(comment.reply))
                })
    }
}

/// Everything falls back towards the middle, then the front page zooms out of the hole you came in by.
private func leave(_ e: JS) {
    if calmMotion().matches == true || e.metaKey == true || e.ctrlKey == true || e.shiftKey == true { return }
    e.preventDefault()
    find(".brain").classList.add("leaving")
    window.setTimeout({ window.location.assign("/") }, 220)
}

/// The front page asks for this to know where you came from. See Dive.swift and layout.tsx.
private func rememberBrain() {
    window.addEventListener("pagehide") { window.sessionStorage.setItem("brain", "1") }
    window.addEventListener("pageshow") { find(".brain").classList.remove("leaving") }
}

struct Brain: View {
    @State private var thoughts: [Thought] = []
    @State private var status = "Thinking…"
    @State private var hasFailed = false
    @State private var openID = ""
    @State private var isStill = false

    var body: some View {
        VStack {
            VStack {}.html("canvas", ["aria-hidden": true])
            VStack {
                Text("Inside\nmy head").html("h1")
                Text(status).html("p", ["role": "status"])
                if hasFailed {
                    Button("Try again") { Task { await load() } }.html("button", class: "plain")
                }
            }
            .html("div", class: "title", ["data-body": "title"])
            List {
                ForEach(thoughts, id: \.id) { thought in
                    VStack {
                        Button {} label: { Text(thought.body).html("span") }.html("button", ["aria-haspopup": "dialog"])
                    }
                    .html("li", class: thought.id == openID ? "active" : "", ["data-body": thought.id, "data-kind": thought.kind])
                }
            }
            HStack {
                Link("Back to the page", destination: URL(string: "/")!)
                    .html("a", ["onClick": { (e: JS) in leave(e) }])
                if !thoughts.isEmpty {
                    Button(isStill ? "Let them drift" : "Hold still") { isStill.toggle() }
                    Button("Distract me") {
                        let others = thoughts.filter { $0.id != openID }
                        if !others.isEmpty { openID = others.randomElement()!.id }
                    }
                }
            }
            .html("footer", class: "brain-bar")
            VStack {
                ForEach(thoughts.filter { $0.id == openID }, id: \.id) { thought in
                    Reading(thought: thought, all: thoughts, onOpen: { id in openID = id })
                }
            }
            .html("dialog", [
                "aria-labelledby": "open-thought",
                "onClose": {
                    find("[data-body=\"\(openID)\"] button").focus(preventScroll: true)
                    openID = ""
                },
                "onClick": { (e: JS) in if e.target == e.currentTarget { e.currentTarget.close() } },
            ])
        }
        .html("main", class: openID.isEmpty ? "brain" : "brain reading")
        .onAppear { rememberBrain() }
        .task { await load() }
        .onDisappear { head?.stop() }
        .onChange(of: thoughts, initial: true) {
            head?.stop()
            head = Drift(links: thoughts.filter { !$0.from.isEmpty }.map { DriftLink(from: $0.from, to: $0.id) },
                         onOpen: { id in openID = id })
            head!.hold(isStill)
        }
        .onChange(of: isStill) { head?.hold(isStill) }
        .onChange(of: openID) {
            let panel = find("dialog")
            if !openID.isEmpty && panel.open != true { panel.showModal() }
            if openID.isEmpty && panel.open == true { panel.close() }
            head?.focus(openID, panel)
        }
    }

    func load() async {
        hasFailed = false
        do {
            let loaded = try await loadThoughts()
            thoughts = loaded
            status = loaded.isEmpty ? "Nothing in here right now. Rare." : "Throw them around. Tap one to answer back."
        } catch {
            status = "My thoughts didn’t load."
            hasFailed = true
        }
    }
}

private func day(_ date: String) -> String {
    String(window.Date(date).toLocaleDateString(window.undefined, day: "numeric", month: "long", year: "numeric"))
}

private func short(_ text: String) -> String {
    text.count > 90 ? "\(String(text.prefix(88)))…" : text
}

struct Reading: View {
    let thought: Thought
    let all: [Thought]
    let onOpen: (String) -> Void

    var body: some View {
        VStack {
            Button("Close") { find("dialog").close() }.html("button", class: "close")
            Text(thought.body)
                .html("h2", id: "open-thought", ["tabIndex": -1, "data-long": thought.body.count > 140 ? true : nil])
            Text(day(thought.date)).html("time", ["dateTime": thought.date])
            if all.contains(where: { $0.id == thought.from || $0.from == thought.id }) {
                VStack {
                    ForEach(all.filter { $0.id == thought.from }, id: \.id) { other in
                        VStack {
                            Text("I got here from ")
                            Button(short(other.body)) { onOpen(other.id) }
                        }
                        .html("p")
                    }
                    ForEach(all.filter { $0.from == thought.id }, id: \.id) { other in
                        VStack {
                            Text("Which made me think of ")
                            Button(short(other.body)) { onOpen(other.id) }
                        }
                        .html("p")
                    }
                }
                .html("nav", ["aria-label": "Linked thoughts"])
            }
            if !thought.comments.isEmpty {
                List {
                    ForEach(thought.comments, id: \.id) { comment in
                        VStack {
                            Text(comment.name).html("b")
                            Text(comment.body).html("p")
                            if !comment.reply.isEmpty {
                                VStack {
                                    Text("Aarav").html("b")
                                    Text(comment.reply).html("p")
                                }
                            }
                        }
                        .html("li")
                    }
                }
                .html("ol")
            }
            Answer(id: thought.id)
        }
        .html("article", class: "reading-panel")
        .onAppear {
            find("#open-thought").focus()
            find("dialog").scrollTo(0, 0)
        }
    }
}

struct Answer: View {
    let id: String
    @State private var text = ""
    @State private var name = ""
    @State private var website = ""  // people never see this one, so only a bot fills it in
    @State private var note = ""
    @State private var isSending = false
    @State private var isSent = false

    var body: some View {
        VStack {
            if !isSent {
                VStack {
                    Text("Answer back")
                    TextEditor(text: $text).html("textarea", ["required": true, "maxLength": 1000, "rows": 3])
                }
                .html("label")
                VStack {
                    Text("Your name, if you want")
                    TextField("", text: $name).html("input", ["maxLength": 40, "autoComplete": "nickname"])
                }
                .html("label")
                TextField("", text: $website)
                    .html("input", class: "trap", ["name": "website", "tabIndex": -1, "autoComplete": "off", "aria-hidden": true])
                Button(isSending ? "Sending" : "Send") {}.html("button", class: "solid", ["type": "submit", "disabled": isSending])
            }
            Text(note).html("p", ["role": "status"])
        }
        .html("form", ["onSubmit": { (e: JS) in
            e.preventDefault()
            Task { await send() }
        }])
    }

    func send() async {
        isSending = true
        note = ""
        do {
            let answer = try await window.fetch("/api/thoughts/\(id)/comments", method: "POST", headers: ["Content-Type": "application/json"] as JS,
                                                body: window.JSON.stringify(["body": text, "name": name, "website": website] as JS)).value
            let result = try await answer.json().value
            isSent = answer.ok == true
            note = String(answer.ok == true ? result.message : result.error)
        } catch {
            note = "That didn’t send. Check your connection and try again."
        }
        isSending = false
    }
}
