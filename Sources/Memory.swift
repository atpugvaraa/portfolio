struct Word {
    let id: String
    let text: String
}

private let words = [
    Word(id: "name", text: "Aarav Gupta"), Word(id: "cisum", text: "cisum"), Word(id: "bookmarkd", text: "Bookmarkd"),
    Word(id: "ringo", text: "ringo"), Word(id: "venn", text: "Venn"),
]

/// The page's own words as bytes, with one bit flipped: the "d" ending Bookmarkd (64) reads "e" (65).
final class Memory {
    /// Called with what went wrong, when the broken byte is found.
    var onCrash: (String) -> Void = { _ in }
    private let hint = find("#hint")
    private let opening = find("#hint").textContent

    init() {
        var address = 0x40000000
        for word in words {
            for i in 0...word.text.count {
                let isEnd = i == word.text.count
                add(word, code: isEnd ? 0 : Int(JS(word.text).charCodeAt(i)), address: address,
                    isBroken: word.id == "bookmarkd" && i == word.text.count - 1)
                address += 1
            }
        }
    }

    private func add(_ word: Word, code: Int, address: Int, isBroken: Bool) {
        let value = isBroken ? code ^ 1 : code
        let button = make("button", hex(value))
        button.append(make("small", value == 0 ? "." : value == 32 ? "\u{00A0}" : character(value)))
        button.dataset.id = JS(word.id)
        button.setAttribute("aria-label", "\(hex(value)), \(value > 32 ? character(value) : value > 0 ? "space" : "end of word")")
        button.addEventListener("click") {
            if isBroken {
                self.onCrash("0x\(hex(address)) held \(hex(value)), “\(character(value))”. It should have been \(hex(code)), “\(character(code))”. One flipped bit, and the whole page came down.")
            } else {
                button.classList.add("fine")
                self.hint.textContent = JS("\(hex(value)) is fine. Keep looking.")
            }
        }
        find("#dump").append(button)
    }

    func reset() {
        hint.textContent = opening
        for button in Array(document.querySelectorAll("#dump .fine")) { button.classList.remove("fine") }
    }
}
