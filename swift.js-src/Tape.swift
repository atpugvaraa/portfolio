struct TapeLine {
    let number: Int
    let element: JS
}

struct TapeCell {
    let box: JS
    let letter: JS
    let code: JS
}

private let memoryStart = 0x40000000

private func flags(_ status: Int) -> String {
    ["N", "Z", "C", "V"].enumerated()
        .map { place, flag in (status >> (31 - place)) & 1 == 1 ? flag : flag.lowercased() }
        .joined()
}

private func registerValues(_ step: [Int]) -> [String] {
    [hex(step[1], 8), hex(step[2], 8), hex(step[3], 8), hex(step[4], 8), flags(step[5])]
}

/// Replays the recorded ARMd run: ARM7 on the left, what this Mac really executes on the right.
final class Tape {
    private let still = calmMotion()
    private var lines: [TapeLine] = []
    private var registers: [JS] = []
    private var cells: [TapeCell] = []
    private var at = 0
    private var timer: JS = nil
    private var playing = false

    init() {
        for (number, text) in traceSource.enumerated() where !text.isEmpty {
            let element = make("span", text)
            find("#arm7").append(element)
            lines.append(TapeLine(number: number, element: element))
        }
        for name in ["R0", "R1", "R2", "R3", "Flags"] {
            let row = make("div")
            let value = make("dd")
            row.append(make("dt", name), value)
            find("#registers").append(row)
            registers.append(value)
        }
        for _ in 0..<12 {
            let box = make("li")
            let letter = make("span")
            let code = make("small")
            box.append(letter, code)
            find("#memory").append(box)
            cells.append(TapeCell(box: box, letter: letter, code: code))
        }
        find("#step").addEventListener("click") {
            self.stop()
            self.show((self.at + 1) % traceSteps.count)
        }
        find("#run").addEventListener("click") { self.run() }
        show(traceSteps.count - 1)
    }

    func play(_ next: Bool) {
        if next == playing { return }
        playing = next
        if playing {
            run()
        } else {
            stop()
            show(traceSteps.count - 1)
        }
    }

    private func show(_ index: Int) {
        at = index
        let step = traceSteps[index]
        let now = registerValues(step)
        let before = index > 0 ? registerValues(traceSteps[index - 1]) : now
        for line in lines { line.element.classList.toggle("now", line.number == step[0]) }
        find("#arm64").textContent = JS((traceARM64[step[0]] ?? []).joined(separator: "\n"))
        for (i, register) in registers.enumerated() {
            register.textContent = JS(now[i])
            register.classList.toggle("changed", now[i] != before[i])
        }
        for (i, cell) in cells.enumerated() {
            // The last byte stored here so far, if there is one
            var byte: Int? = nil
            for past in traceSteps[0...index] where past[8] > 0 && past[6] - memoryStart == i { byte = past[7] }
            if let byte {
                cell.letter.textContent = JS(byte > 32 ? character(byte) : "\u{00A0}")
                cell.code.textContent = JS(hex(byte))
            } else {
                cell.letter.textContent = "\u{00A0}"
                cell.code.textContent = "··"
            }
            cell.box.classList.toggle("new", step[8] > 0 && step[6] - memoryStart == i)
        }
    }

    private func stop() {
        window.clearInterval(timer)
        timer = nil
    }

    private func run() {
        stop()
        if still.matches == true {
            show(traceSteps.count - 1)
            return
        }
        show(0)
        timer = window.setInterval({
            if self.at < traceSteps.count - 1 { self.show(self.at + 1) } else { self.stop() }
        }, 110)
    }
}
