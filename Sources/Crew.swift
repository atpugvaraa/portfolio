import Foundation

private let shape = [
    "...hhhhhhhh...", "..hhhhhhhhhh..", ".hhhhhhhhhhhh.", "..bbbbbbbbbb..", "..bbbbbbbbbb..",
    "..bbbbbbbbbb..", "..bbbbbbbbbb..", "..bbbbbbbbbb..", "..bbbbbbbbbb..",
]
private let colours = ["h": "#f2c14e", "b": "#e58a6b", "e": "#23130f", "c": "#8fc7b0", "t": "#dfe9e3", "f": "#7fae9c"]
private let pixel = 3.0
// A worker's size in pixels, legs included
private let wide = 14.0
private let tall = 11.0

struct Floor {
    let y: Double
    let from: Double
    let to: Double
    let isShort: Bool
}

final class Worker {
    let floor: Floor
    var x: Double
    var way: Double
    let beat: Int
    var job = "walk"
    var until = 0.0

    init(floor: Floor, x: Double) {
        self.floor = floor
        self.x = x
        self.way = Bool.random() ? 1 : -1
        self.beat = Int.random(in: 0..<40)
    }

    func next(_ frame: Int) {
        let jobs = floor.isShort ? ["carry", "walk", "wave"] : ["carry", "carry", "walk", "hammer", "wave"]
        job = jobs.randomElement()!
        until = Double(frame) + Double.random(in: 40...110)
        if job == "walk" || job == "carry", Double.random(in: 0...1) < 0.4 { way *= -1 }
    }
}

/// The little crew that keeps the page running. They live behind the layers, on a coarse pixel grid.
final class Crew {
    var panic = false
    private let canvas = find("#workers")
    private let pen = find("#workers").getContext("2d")
    private let still = calmMotion()
    private var width = 0.0
    private var height = 0.0
    private var floors: [Floor] = []
    private var workers: [Worker] = []
    private var isOn = false
    private var isQueued = false
    private var last = 0.0
    private var frame = 0

    init() {
        window.addEventListener("resize") { self.resize() }
        resize()
    }

    /// Off while the flat page covers them, so they cost nothing.
    func show(_ next: Bool) {
        isOn = next && still.matches != true
        if isOn { queue() }
    }

    private func queue() {
        if isQueued { return }
        isQueued = true
        window.requestAnimationFrame { (now: JS) in self.tick(Double(now)) }
    }

    private func dot(_ x: Double, _ y: Double, _ colour: String, _ w: Double = 1, _ h: Double = 1) {
        pen.fillStyle = JS(colours[colour]!)
        pen.fillRect(x.rounded(), y.rounded(), w, h)
    }

    private func resize() {
        width = ceil(Double(window.innerWidth) / pixel)
        height = ceil(Double(window.innerHeight) / pixel)
        canvas.width = JS(width)
        canvas.height = JS(height)
        let isPhone = Double(window.innerWidth) <= 720
        // The lowest floor sits between the two groups of buttons, so nobody walks behind the words.
        let heights = isPhone ? [0.09, 0.17, 0.84] : [0.115, 0.46, 0.8]
        floors = heights.map { Floor(y: (height * $0).rounded(), from: 0, to: width, isShort: false) }
        if !isPhone {
            floors.append(Floor(y: (height * 0.985).rounded(), from: width * 0.25, to: width * 0.62, isShort: true))
        }
        workers = []
        for floor in floors {
            let count = isPhone || floor.isShort ? 2 : 4
            for i in 0..<count {
                let place = (Double(i) + Double.random(in: 0.2...0.8)) / Double(count)
                let worker = Worker(floor: floor, x: floor.from + (floor.to - floor.from - wide) * place)
                worker.next(frame)
                workers.append(worker)
            }
        }
        draw()
    }

    private func drawWorker(_ worker: Worker) {
        let n = frame + worker.beat
        let isWalking = worker.job == "walk" || worker.job == "carry" || panic
        let isStepping = isWalking && (panic ? n : n / 2) % 2 == 1
        let x = worker.x
        let y = worker.floor.y - tall - (isStepping ? 1 : 0)
        for (j, row) in shape.enumerated() {
            for (i, colour) in Array(row).enumerated() where colour != "." {
                dot(x + Double(i), y + Double(j), String(colour))
            }
        }

        // Eyes look where they are going. Every so often they close into a happy squint.
        let look = isWalking ? worker.way : 0.0
        let isHappy = worker.job == "wave" || n % 38 < 3
        if panic {
            drawFear(x: x, y: y, look: look, n: n)
        } else {
            drawFace(x: x, y: y, look: look, isHappy: isHappy)
        }

        let isUp = worker.job == "carry" || panic
        let isWaving = worker.job == "wave" && n % 6 < 3
        let isSwinging = worker.job == "hammer" && n % 8 < 4
        dot(x, y + (isUp ? 1 : 6), "b", 2, isUp ? 5 : 2)
        dot(x + 12, y + (isUp || isSwinging || isWaving ? 2 : 6), "b", 2, isUp || isSwinging ? 4 : 2)
        let legs = worker.floor.y - 2
        dot(x + 3, legs - (isStepping ? 1 : 0), "b", 2, 2)
        dot(x + 9, legs - (isWalking && !isStepping ? 1 : 0), "b", 2, 2)

        if panic { return }
        if worker.job == "carry" {
            dot(x + 2, y - 6, "c", 10, 6)
            dot(x + 6, y - 6, "t", 2, 6)
        }
        if worker.job == "hammer" {
            dot(x + 17, worker.floor.y - 5, "c", 7, 5)
            if isSwinging {
                dot(x + 14, y - 1, "t", 4, 3)
                dot(x + 13, y + 1, "t")
            } else {
                dot(x + 14, y + 5, "t", 4, 3)
                if n % 8 == 4 {
                    dot(x + 16, y + 3, "h")
                    dot(x + 20, y + 2, "h")
                    dot(x + 23, y + 4, "h")
                }
            }
        }
    }

    private func drawFace(x: Double, y: Double, look: Double, isHappy: Bool) {
        for eye in [4.0, 9.0] {
            let at = x + eye + look
            if isHappy {
                dot(at, y + 4, "e")
                dot(at - 1, y + 5, "e")
                dot(at + 1, y + 5, "e")
            } else {
                dot(at, y + 4, "e", 1, 2)
            }
        }
        dot(x + 6 + look, y + 7, "e", 2, 1)
        dot(x + 5 + look, y + 6, "e")
        dot(x + 8 + look, y + 6, "e")
    }

    /// Wide eyes, a screaming mouth, and sweat flying off.
    private func drawFear(x: Double, y: Double, look: Double, n: Int) {
        for eye in [3.0, 9.0] {
            dot(x + eye + look, y + 3, "t", 2, 3)
            dot(x + eye + look + (look > 0 ? 1 : 0), y + 4, "e", 1, 1)
        }
        dot(x + 6 + look, y + 6, "e", 2, n % 4 < 2 ? 3 : 2)
        let drop = Double(n % 4)
        dot(x - 1 - drop, y - 1 - drop, "t")
        dot(x + 14 + drop, y - 1 - drop, "t")
    }

    private func draw() {
        pen.clearRect(0, 0, width, height)
        for floor in floors {
            var x = floor.from.rounded()
            while x < floor.to {
                dot(x, floor.y, "f", 3, 1)
                x += 6
            }
        }
        for worker in workers { drawWorker(worker) }
    }

    private func tick(_ now: Double) {
        isQueued = false
        if !isOn { return }
        if now - last > 82 {  // twelve drawings a second, like a sprite sheet
            last = now
            frame += 1
            for worker in workers {
                if panic || worker.job == "walk" || worker.job == "carry" {
                    worker.x += worker.way * (panic ? 3 : worker.job == "carry" ? 0.5 : 0.75)
                    if worker.x < worker.floor.from {
                        worker.x = worker.floor.from
                        worker.way = 1
                    }
                    if worker.x > worker.floor.to - wide {
                        worker.x = worker.floor.to - wide
                        worker.way = -1
                    }
                }
                if Double(frame) > worker.until { worker.next(frame) }
            }
            draw()
        }
        queue()
    }
}
