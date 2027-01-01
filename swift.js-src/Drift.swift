import Foundation

struct DriftLink {
    let from: String
    let to: String
}

/// One floating thought.
final class Floater {
    let id: String
    let element: JS
    let weight: Double
    let beat: Double
    let isFixed: Bool
    var x = 0.0
    var y = 0.0
    var vx = 0.0
    var vy = 0.0
    var w = 0.0
    var h = 0.0

    init(_ element: JS, beat: Double) {
        self.id = String(element.dataset.body)
        self.element = element
        self.weight = element.dataset.kind == "deep" ? 3 : element.dataset.kind == "idea" ? 0.8 : 1.4
        self.beat = beat
        self.isFixed = element.dataset.body == "title"
    }
}

struct Pair {
    let a: Floater
    let b: Floater
}

private struct Grab {
    let pointer: Double
    let floater: Floater?
    let x: Double
    let y: Double
    let startX: Double
    let startY: Double
    var hasMoved = false
    var vx = 0.0
    var vy = 0.0
    var time: Double
}

private let space = 20.0
private let edge = 18.0

/// Thoughts as floating bodies: they drift, bump into each other, and fly when thrown.
final class Drift {
    private let stage = find(".brain")
    private let canvas = find(".brain canvas")
    private let pen = find(".brain canvas").getContext("2d")
    private let calm = calmMotion()
    private let listening = window.AbortController()
    private let onOpen: (String) -> Void
    private var floaters: [Floater] = []
    private var pairs: [Pair] = []

    private var viewWidth = 0.0
    private var viewHeight = 0.0
    private var bar = 0.0
    private var worldWidth = 0.0
    private var worldHeight = 0.0
    private var time = 0.0
    private var last = 0.0
    private var spare = 0.0
    private var queued: JS = nil
    private var isPlaced = false
    private var isStill = false
    private var active = ""
    private var resting: Floater? = nil
    private var shiftX = 0.0
    private var shiftY = 0.0
    private var camX = 0.0
    private var camY = 0.0
    private var aimX = 0.0
    private var aimY = 0.0
    private var grab: Grab? = nil
    private var wasDragged = false

    init(links: [DriftLink], onOpen: @escaping (String) -> Void) {
        self.onOpen = onOpen
        for (i, element) in Array(stage.querySelectorAll("[data-body]")).enumerated() {
            floaters.append(Floater(element, beat: Double(i) * 2.4))
        }
        for link in links {
            let from = floaters.first { $0.id == link.from }
            let to = floaters.first { $0.id == link.to }
            if let from, let to { pairs.append(Pair(a: from, b: to)) }
        }
        listen()
        document.fonts.ready.then { if self.listening.signal.aborted != true { self.measure() } }
        measure()
    }

    func hold(_ next: Bool) {
        isStill = next
        wake()
    }

    /// The panel covers part of the screen, so keep the open thought in the part that is left.
    func focus(_ id: String, _ panel: JS) {
        active = id
        let isPhone = viewWidth < 720
        shiftX = id.isEmpty || isPhone ? 0 : Double(panel.offsetWidth)
        shiftY = id.isEmpty || !isPhone ? 0 : Double(panel.offsetHeight) - bar
        if id.isEmpty { aim(aimX, aimY) } else { look(at: id) }
    }

    func stop() {
        listening.abort()
        window.cancelAnimationFrame(queued)
    }

    // MARK: Room

    private func centreTitle() {
        for floater in floaters where floater.isFixed {
            floater.x = worldWidth / 2
            floater.y = worldHeight / 2
        }
    }

    private func measure() {
        viewWidth = Double(stage.clientWidth)
        viewHeight = Double(stage.clientHeight)
        bar = Double(stage.querySelector(".brain-bar").offsetHeight)
        let ratio = min(Double(window.devicePixelRatio), 2)
        canvas.width = JS(viewWidth * ratio)
        canvas.height = JS(viewHeight * ratio)
        pen.setTransform(ratio, 0, 0, ratio, 0, 0)
        // Room for everything to float. A phone gets a taller head, a bigger screen grows both ways.
        var needed = 0.0
        for floater in floaters {
            floater.w = Double(floater.element.offsetWidth)
            floater.h = Double(floater.element.offsetHeight)
            needed += (floater.w + space) * (floater.h + space) * 1.9
        }
        let free = viewHeight - bar
        let isPhone = viewWidth < 720
        let grow = max(1, sqrt(needed / (viewWidth * free)))
        worldWidth = isPhone ? viewWidth : viewWidth * grow
        worldHeight = isPhone ? max(free, needed / viewWidth) : free * grow
        centreTitle()
        if !isPlaced {
            let loose = floaters.filter { !$0.isFixed }
            for (i, floater) in loose.enumerated() {  // a spiral out from the title
                let turn = Double(i) * 2.39996
                let far = sqrt((Double(i) + 1.5) / Double(loose.count + 1))
                floater.x = worldWidth / 2 + cos(turn) * far * worldWidth * 0.48
                floater.y = worldHeight / 2 + sin(turn) * far * worldHeight * 0.48
            }
        }
        // Untangle before anyone sees it, and make more room if they still don't fit.
        for _ in 0..<8 {
            for _ in 0..<200 { settle(1) }
            if !isCrowded() { break }
            let wider = isPhone ? 1 : 1.08
            worldWidth *= wider
            worldHeight *= 1.1
            for floater in floaters {
                floater.x *= wider
                floater.y *= 1.1
            }
            centreTitle()
        }
        if !isPlaced {
            isPlaced = true
            camX = (worldWidth - viewWidth) / 2
            camY = (worldHeight - free) / 2
            aimX = camX
            aimY = camY
        }
        for floater in floaters {
            floater.vx = 0
            floater.vy = 0
        }
        wake()
    }

    private func isCrowded() -> Bool {
        for (i, a) in floaters.enumerated() {
            for (j, b) in floaters.enumerated() where j > i {
                if abs(b.x - a.x) < (a.w + b.w) / 2 + 4 && abs(b.y - a.y) < (a.h + b.h) / 2 + 4 { return true }
            }
        }
        return false
    }

    private func isHeld(_ floater: Floater) -> Bool {
        guard let grab else { return false }
        return grab.hasMoved && grab.floater === floater
    }

    /// Pushes overlapping thoughts apart and keeps them inside.
    private func settle(_ strength: Double) {
        for i in 0..<floaters.count {
            for j in 0..<floaters.count where j > i { separate(floaters[i], floaters[j], strength) }
        }
        for floater in floaters {
            if floater.isFixed || isHeld(floater) { continue }
            let x = clamp(floater.x, floater.w / 2 + edge, worldWidth - floater.w / 2 - edge)
            let y = clamp(floater.y, floater.h / 2 + edge, worldHeight - floater.h / 2 - edge)
            if x != floater.x {
                floater.x = x
                floater.vx *= -0.55
            }
            if y != floater.y {
                floater.y = y
                floater.vy *= -0.55
            }
        }
    }

    private func separate(_ a: Floater, _ b: Floater, _ strength: Double) {
        let dx = b.x - a.x
        let dy = b.y - a.y
        let overX = (a.w + b.w) / 2 + space - abs(dx)
        let overY = (a.h + b.h) / 2 + space - abs(dy)
        if overX <= 0 || overY <= 0 { return }
        let firmA = a.isFixed || isHeld(a) || a === resting
        let firmB = b.isFixed || isHeld(b) || b === resting
        if firmA && firmB { return }
        let share = firmA ? 0 : firmB ? 1 : b.weight / (a.weight + b.weight)

        // Only go side by side where both fit. Otherwise go above or below.
        var fitsBeside = a.w + b.w + space + edge * 2 <= worldWidth
        var fitsAbove = true
        if a.isFixed || b.isFixed {
            let wall = a.isFixed ? a : b
            let other = a.isFixed ? b : a
            fitsBeside = (worldWidth - wall.w) / 2 >= other.w + space + edge
            fitsAbove = (worldHeight - wall.h) / 2 >= other.h + space + edge
        }
        let top = dy < 0 ? b : a
        let low = dy < 0 ? a : b
        // Pinned to an edge, so up and down won't help
        let isPinned = top.y - top.h / 2 <= edge + 1 || low.y + low.h / 2 >= worldHeight - edge - 1
        let push = 0.12 * strength
        if fitsBeside && (overX < overY || !fitsAbove || isPinned) {
            let d = overX * push * (dx < 0 ? -1 : 1)
            a.x -= d * share
            b.x += d * (1 - share)
            if strength < 1 {
                a.vx -= d * share * 0.6
                b.vx += d * (1 - share) * 0.6
            }
        } else {
            let d = overY * push * (dy < 0 ? -1 : 1)
            a.y -= d * share
            b.y += d * (1 - share)
            if strength < 1 {
                a.vy -= d * share * 0.6
                b.vy += d * (1 - share) * 0.6
            }
        }
    }

    // MARK: Time

    /// One sixtieth of a second.
    private func step() {
        time += 1 / 60.0
        let isCalm = calm.matches == true
        let isQuiet = isStill || isCalm
        for floater in floaters {
            if floater.isFixed || isHeld(floater) { continue }
            if !isQuiet && !(floater === resting) && floater.id != active {
                floater.vx += sin(time * 0.31 + floater.beat) * 0.007 / floater.weight
                floater.vy += cos(time * 0.27 + floater.beat * 1.7) * 0.007 / floater.weight
            }
            floater.x += floater.vx
            floater.y += floater.vy
            floater.vx *= 0.975
            floater.vy *= 0.975
        }
        if !isQuiet {
            for pair in pairs {  // linked thoughts stay in earshot of each other
                let dx = pair.b.x - pair.a.x
                let dy = pair.b.y - pair.a.y
                let distance = max(hypot(dx, dy), 0.001)
                let pull = max(0, distance - 320) * 0.00002 / distance
                pair.a.vx += dx * pull / pair.a.weight
                pair.a.vy += dy * pull / pair.a.weight
                pair.b.vx -= dx * pull / pair.b.weight
                pair.b.vy -= dy * pull / pair.b.weight
            }
        }
        settle(0.5)
        if !active.isEmpty && grab == nil { look(at: active) }  // it can still get nudged while you read
        if let grab, grab.floater == nil, grab.hasMoved { return }
        let ease = isCalm ? 1 : 0.14
        camX += (aimX - camX) * ease
        camY += (aimY - camY) * ease
    }

    private func draw() {
        pen.clearRect(0, 0, viewWidth, viewHeight)
        pen.lineWidth = 2
        for pair in pairs {
            let a = pair.a
            let b = pair.b
            let bend = 0.16
            pen.strokeStyle = active == a.id || active == b.id ? "#d81f2a" : "rgba(59, 9, 18, .2)"
            pen.beginPath()
            pen.moveTo(a.x - camX, a.y - camY)
            pen.quadraticCurveTo((a.x + b.x) / 2 - (b.y - a.y) * bend - camX, (a.y + b.y) / 2 + (b.x - a.x) * bend - camY, b.x - camX, b.y - camY)
            pen.stroke()
        }
        for floater in floaters {
            floater.element.style.transform = JS("translate3d(\(floater.x - floater.w / 2 - camX)px, \(floater.y - floater.h / 2 - camY)px, 0)")
        }
    }

    private func frame(_ now: Double) {
        queued = nil
        spare = min(spare + (now - last) / 1000, 0.05)
        last = now
        var hasStepped = false
        while spare >= 1 / 60.0 {
            spare -= 1 / 60.0
            step()
            hasStepped = true
        }
        if hasStepped || grab != nil { draw() }
        let isMoving = grab != nil || hypot(aimX - camX, aimY - camY) > 0.2 || floaters.contains { hypot($0.vx, $0.vy) > 0.02 }
        if isMoving || !(isStill || calm.matches == true) { wake() }
    }

    private func wake() {
        if queued != nil || listening.signal.aborted == true { return }
        queued = window.requestAnimationFrame({ (now: JS) in self.frame(Double(now)) })
        let now = Double(window.performance.now())
        if now - last > 100 { last = now }
    }

    private func aim(_ x: Double, _ y: Double) {
        aimX = clamp(x, min(0, shiftX), worldWidth - viewWidth + max(0, shiftX))
        aimY = clamp(y, 0, worldHeight - (viewHeight - bar) + max(0, shiftY))
        wake()
    }

    private func look(at id: String) {
        for floater in floaters where floater.id == id {
            aim(floater.x - viewWidth / 2 + shiftX / 2, floater.y - (viewHeight - bar) / 2 + shiftY / 2)
        }
    }

    // MARK: Hands

    private func floater(under target: JS) -> Floater? {
        let element = target.closest("[data-body]")
        if element == nil { return nil }
        return floaters.first { !$0.isFixed && $0.id == String(element.dataset.body) }
    }

    private func listen() {
        let signal = listening.signal
        stage.addEventListener("pointerdown", signal: signal) { (e: JS) in self.press(e) }
        window.addEventListener("pointermove", signal: signal) { (e: JS) in self.move(e) }
        window.addEventListener("pointerup", signal: signal) { (e: JS) in self.release(e) }
        window.addEventListener("pointercancel", signal: signal) { (e: JS) in self.release(e) }
        stage.addEventListener("wheel", signal: signal, passive: false) { (e: JS) in
            if e.target.closest("dialog") != nil { return }
            e.preventDefault()
            self.aim(self.aimX + Double(e.deltaX), self.aimY + Double(e.deltaY))
        }
        stage.addEventListener("click", signal: signal) { (e: JS) in
            let isDrag = self.wasDragged && Double(e.detail) > 0
            self.wasDragged = false
            if isDrag { return }
            if let floater = self.floater(under: e.target) { self.onOpen(floater.id) }
        }
        // A thought waits while you point at it, and comes into view when you tab to it.
        stage.addEventListener("pointerover", signal: signal) { (e: JS) in
            self.resting = e.pointerType == "mouse" ? self.floater(under: e.target) : nil
            if let resting = self.resting, self.grab == nil {
                resting.vx = 0
                resting.vy = 0
            }
        }
        stage.addEventListener("focusin", signal: signal) { (e: JS) in
            if let floater = self.floater(under: e.target), e.target.matches(":focus-visible") == true { self.look(at: floater.id) }
        }
        window.addEventListener("resize", signal: signal) { self.measure() }
        calm.addEventListener("change", signal: signal) { self.wake() }
    }

    private func press(_ e: JS) {
        wasDragged = false
        if grab != nil || Double(e.button) != 0 || e.target.closest("dialog, .brain-bar") != nil { return }
        let floater = floater(under: e.target)
        grab = Grab(pointer: Double(e.pointerId), floater: floater, x: Double(e.clientX), y: Double(e.clientY),
                    startX: floater?.x ?? camX, startY: floater?.y ?? camY, time: Double(e.timeStamp))
    }

    private func move(_ e: JS) {
        guard var held = grab, Double(e.pointerId) == held.pointer else { return }
        let dx = Double(e.clientX) - held.x
        let dy = Double(e.clientY) - held.y
        if !held.hasMoved {
            if hypot(dx, dy) < 6 { return }
            held.hasMoved = true
            wasDragged = true
            stage.classList.add("held")
            stage.setPointerCapture(e.pointerId)
        }
        let now = Double(e.timeStamp)
        let elapsed = max(1, now - held.time)
        var movedX = 0.0
        var movedY = 0.0
        if let floater = held.floater {
            movedX = held.startX + dx - floater.x
            movedY = held.startY + dy - floater.y
            floater.x += movedX
            floater.y += movedY
        } else {
            let oldX = camX
            let oldY = camY
            aim(held.startX - dx, held.startY - dy)
            // Past the edge it follows, but only a little
            camX = lerp(aimX, held.startX - dx, 0.2)
            camY = lerp(aimY, held.startY - dy, 0.2)
            movedX = camX - oldX
            movedY = camY - oldY
        }
        // Speed over the last few moves, in pixels per sixtieth of a second.
        let mix = min(1, elapsed / 40)
        held.vx += (movedX / elapsed * 16.7 - held.vx) * mix
        held.vy += (movedY / elapsed * 16.7 - held.vy) * mix
        held.time = now
        grab = held
        wake()
    }

    private func release(_ e: JS) {
        guard let held = grab, Double(e.pointerId) == held.pointer else { return }
        grab = nil
        stage.classList.remove("held")
        if !held.hasMoved { return }
        let isFlung = calm.matches != true && Double(e.timeStamp) - held.time < 80 && e.type == "pointerup"
        if let floater = held.floater {
            floater.vx = isFlung ? clamp(held.vx, -45, 45) : 0
            floater.vy = isFlung ? clamp(held.vy, -45, 45) : 0
        } else {
            aim(camX + (isFlung ? held.vx * 9 : 0), camY + (isFlung ? held.vy * 9 : 0))
        }
        wake()
    }
}
