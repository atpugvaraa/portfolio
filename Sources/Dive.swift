import Foundation

/// The way into my head: the hole in the "p" of Gupta turns pink, and the page falls through it.
/// Coming back is the same trip in reverse.
final class Dive {
    private let stage = find("#stage")
    private let bar = find("#bar")
    private let link = find("#brain")
    private let portal = make("div")
    private let still = calmMotion()

    // `glow` 1 fills the hole. `depth` 1 is all the way through it.
    private var glow: Spring!
    private var depth: Spring!
    private var isLeaving = false

    // The hole on the flat page, and how much it has to grow to cover the screen
    private var x = 0.0
    private var y = 0.0
    private var w = 0.0
    private var h = 0.0
    private var full = 1.0

    init() {
        portal.id = "portal"
        document.body.append(portal)
        glow = Spring(stiffness: 420, damping: 34) { self.draw() }
        depth = Spring(stiffness: 60, damping: 15.5) { self.draw() }

        // Point at the link and the way in lights up
        link.addEventListener("pointerenter") { self.peek(1) }
        link.addEventListener("pointerleave") { self.peek(0) }
        link.addEventListener("click") { (e: JS) in self.enter(e) }
        // Changed your mind halfway? Touch anything and it comes back out.
        window.addEventListener("pointerdown", capture: true) { (e: JS) in
            if self.depth.target == 1 && !self.isLeaving {
                e.stopPropagation()
                swallowClick()
                self.surface()
            }
        }
        window.addEventListener("resize") { if self.depth.now > 0 { self.measure(); self.draw() } }
        // The browser's Back button can bring this page back exactly as it was left: inside the hole
        window.addEventListener("pageshow") { (e: JS) in
            if e.persisted == true { self.comeBack() }
        }
        if document.documentElement.dataset.from == "brain" {
            document.fonts.ready.then { self.comeBack() }
        }
    }

    private func peek(_ next: Double) {
        if depth.target == 1 || still.matches == true { return }
        measure()
        glow.go(to: next)
    }

    private func enter(_ e: JS) {
        if still.matches == true || e.metaKey == true || e.ctrlKey == true || e.shiftKey == true { return }
        e.preventDefault()
        if depth.target == 1 { return }
        if depth.now < 0.001 { measure() }
        glow.go(to: 1)
        depth.go(to: 1)
    }

    private func surface() {
        depth.go(to: 0)
        glow.go(to: 0)
    }

    private func comeBack() {
        isLeaving = true  // starting deep inside must not count as going in
        window.sessionStorage.removeItem("brain")
        depth.jump(to: 0)
        measure()
        if still.matches != true {
            glow.jump(to: 1)
            depth.jump(to: 1)
        }
        document.documentElement.removeAttribute("data-from")
        surface()
        isLeaving = false
    }

    /// Finds the hole. The letter's strokes are thick, so the pink can reach a little under them.
    private func measure() {
        stage.style.transform = ""
        let name = find("#pixels h1")
        let words = document.createTreeWalker(name, 4)
        var text = words.nextNode()
        while text != nil && text.data.includes("p") != true { text = words.nextNode() }
        let letter = document.createRange()
        let at = Double(text.data.indexOf("p"))
        letter.setStart(text, at)
        letter.setEnd(text, at + 1)
        let box = letter.getBoundingClientRect()
        let size = Double(window.parseFloat(window.getComputedStyle(name).fontSize)) * Double(name.getBoundingClientRect().height) / Double(name.offsetHeight)
        let middle = Double(box.top) + Double(box.height) / 2
        w = Double(box.width) * 0.365
        h = size * 0.37
        x = Double(box.left) + Double(box.width) * 0.533
        y = middle - size * 0.014
        full = max(Double(window.innerWidth) / w, Double(window.innerHeight) / h) * 1.5
    }

    private func draw() {
        let t = clamp(depth.now, 0, 1)
        let g = clamp(glow.now, 0, 1)
        portal.style.visibility = g > 0.01 || t > 0 ? "visible" : "hidden"
        // Growing by the same factor every moment is what makes it feel like falling
        let zoom = pow(full, t)
        let width = Double(window.innerWidth)
        let height = Double(window.innerHeight)
        // Drift the hole to the middle of the screen on the way in
        let pan = clamp(t * 1.6, 0, 1)
        let cx = lerp(x, width / 2, pan * pan * (3 - 2 * pan))
        let cy = lerp(y, height / 2, pan * pan * (3 - 2 * pan))
        let halfW = w / 2 * zoom * max(g, t)
        let halfH = h / 2 * zoom * max(g, t)
        let round = min(halfW, halfH) 
        portal.style.clipPath = JS("inset(\(cy - halfH)px \(width - cx - halfW)px \(height - cy - halfH)px \(cx - halfW)px round \(round * 0.5)px \(round)px \(round)px \(round * 0.5)px)")
        if t > 0 {
            stage.style.transformOrigin = "0 0"
            stage.style.transform = JS("translate(\(cx - x * zoom)px, \(cy - y * zoom)px) scale(\(zoom))")
            bar.style.opacity = JS(1 - clamp(t * 4, 0, 1))
        } else {
            stage.style.transform = ""
            bar.style.opacity = ""
        }
        if t > 0.97 && depth.target == 1 && !isLeaving {
            isLeaving = true
            window.location.assign("/brain")
        }
    }
}
