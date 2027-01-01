import Foundation

let THREE = JS.import("three")
let CSS3D = JS.import("three/addons/renderers/CSS3DRenderer.js")

struct Point {
    let x: Double
    let y: Double
}

/// One element, found again on every layer below it.
struct Strand {
    let id: String
    let corners: [Point]
    let down: [Point]
}

struct Turn {
    let yaw: Double
    let pitch: Double
}

struct Hold {
    let id: Double
    let x: Double
    let y: Double
    let isOpen: Bool
    let depth: Double
    let yaw: Double
    let pitch: Double
    var moved = 0.0
    var speed = 0.0
    var lastX: Double
    var lastTime: Double
}

private let kinds = ["name": "Text", "line": "Text", "apps": "HStack", "record": "Vinyl"]
private var stack: Stack? = nil
private var dive: Dive? = nil

func startStack() {
    if stack != nil { return }
    stack = Stack()
    dive = Dive()
}

/// The Code layer: this page's own Swift, coloured in. Each tagged piece shares its id with the element it makes.
private func coloured(_ source: String) -> String {
    let parts = window.RegExp("(\"(?:[^\"\\\\]|\\\\.)*\")|\\b(struct|var|let|some|in|true)\\b|\\b([A-Z]\\w*)\\b", "g")
    let lines = Array(JS(source).split("\n")).map { (line: JS) in
        let text = String(line)
        let code = String(line.trimStart())
        let indent = String(line).count - code.count
        let words = String(line.trimStart().replace(parts, { (word: JS, quote: JS, keyword: JS) in
            "<span class=\"\(quote != nil ? "s" : keyword != nil ? "k" : "t")\">\(String(word))</span>"
        }))
        let app = apps.first { text.contains("name: \"\($0.name)\"") }
        let id = app?.name ?? (code.hasPrefix("Text(\"Aarav") ? "name" : code.hasPrefix("Text(\"I build") ? "line" : code.hasPrefix("HStack") ? "apps" : code.hasPrefix("Record()") || code.hasPrefix("Link(") ? "record" : "")
        let piece = id.isEmpty ? words : "<span data-id=\"\(id)\">\(words)</span>"
        return "<span class=\"row\">\(String(JS(" ").repeat(indent)))\(piece)</span>"
    }
    return lines.joined(separator: "")
}

/// Position inside its layer, ignoring every transform.
func place(_ element: JS, in layer: JS) -> Point {
    var x = 0.0
    var y = 0.0
    var node = element
    while node != nil && node != layer {
        x += Double(node.offsetLeft)
        y += Double(node.offsetTop)
        node = node.offsetParent
    }
    return Point(x: x, y: y)
}

private func radians(_ degrees: Double) -> Double { degrees * Double.pi / 180 }

/// The page as five sheets in space. Springs decide where everything is; draw() puts it there.
final class Stack {
    private let stage = find("#stage")
    private let toggle = find("#toggle")
    private let wreck = find("#crash")
    private let restart = find("#restart")
    private let pixels = find("#pixels")
    private let views = find("#views")
    private let code = find("#code")
    private let layers = [find("#pixels"), find("#views"), find("#code"), find("#machine"), find("#below")]
    private let depthButtons = Array(document.querySelectorAll("#depths button"))
    private let deepest = 4.0

    private let camera = THREE.PerspectiveCamera(34, 1, 10, 30000)
    private let css = CSS3D.CSS3DRenderer()
    private let gl = THREE.WebGLRenderer(alpha: true, antialias: true)
    private let cssScene = THREE.Scene()
    private let glScene = THREE.Scene()
    private let cssStack = THREE.Group()
    private let glStack = THREE.Group()
    private var sheets: [JS] = []
    private var masks: [JS] = []
    private let threadMaterial = THREE.LineBasicMaterial(vertexColors: true, transparent: true)
    private let threads: JS
    private let grounds = ["#0f3a30", "#0f3a30", "#0c3129", "#1c2f2b", "#1d0409"].map { THREE.Color($0) }
    private let mixed = THREE.Color()
    private let calm = THREE.Color("#5fa78d")
    private let alarm = THREE.Color("#ff3b46")

    private let crew = Crew()
    private let tape = Tape()
    private let memory = Memory()
    private let gravity = Gravity()

    // `pull` 0 is the flat page, 1 is fully apart. `depth` 0 shows the stack, 1 to 4 travel into it.
    // `crash` 1 is wreckage.
    private var pull: Spring!
    private var depth: Spring!
    private var yaw: Spring!
    private var pitch: Spring!
    private var crash: Spring!

    private var width = 0.0
    private var height = 0.0
    private var home = 0.0
    private var gap = 0.0
    private var strands: [Strand] = []
    private var hot = ""
    private var side = 1.0
    private var isOpen = false
    private var hold: Hold? = nil
    private var isDrawing = false
    private var settle: JS = nil
    private var lastScroll = 0.0
    private var isAtTop = false  // where this scroll began

    init() {
        code.firstElementChild.innerHTML = JS(coloured(pixelsSource))
        code.lastElementChild.innerHTML = JS(coloured(recordSource))
        threads = THREE.LineSegments(THREE.BufferGeometry(), threadMaterial)
        threads.frustumCulled = false
        glStack.add(threads)
        cssScene.add(cssStack)
        glScene.add(glStack)

        // Invisible planes, so threads disappear behind the opaque sheets.
        let mask = THREE.MeshBasicMaterial(colorWrite: false, side: THREE.DoubleSide)
        for layer in layers {
            let sheet = CSS3D.CSS3DObject(layer)
            cssStack.add(sheet)
            sheets.append(sheet)
            let plane = THREE.Mesh(THREE.PlaneGeometry(1, 1), mask)
            plane.renderOrder = -1
            glStack.add(plane)
            masks.append(plane)
        }
        stage.append(css.domElement, gl.domElement)

        pull = Spring(stiffness: 150, damping: 19) { self.redraw() }
        depth = Spring(stiffness: 120, damping: 21) { self.redraw() }
        yaw = Spring(stiffness: 130, damping: 18) { self.redraw() }
        pitch = Spring(stiffness: 130, damping: 18) { self.redraw() }
        crash = Spring(stiffness: 9, damping: 5) { self.redraw() }
        memory.onCrash = { text in self.fall(text) }

        listen()
        document.fonts.ready.then { self.measure() }
        measure()
    }

    // MARK: Input

    private func listen() {
        // One gesture: pulling opens the page, and once it is open the same drag turns it.
        stage.addEventListener("pointerdown") { (e: JS) in self.press(e) }
        window.addEventListener("pointermove") { (e: JS) in self.move(e) }
        window.addEventListener("pointerup") { (e: JS) in self.release(e) }
        window.addEventListener("pointercancel") { (e: JS) in self.release(e) }
        stage.addEventListener("wheel", passive: false) { (e: JS) in self.scroll(e) }
        stage.addEventListener("dragstart") { (e: JS) in e.preventDefault() }

        // Point at anything and it lights up on every layer.
        stage.addEventListener("pointerover") { (e: JS) in
            if !self.isOpen || self.hold != nil { return }
            let piece = e.target.closest("[data-id]")
            self.light(piece == nil ? "" : String(piece.dataset.id))
        }
        stage.addEventListener("pointerleave") { self.light("") }

        toggle.addEventListener("click") { self.open(!self.isOpen) }
        for (i, button) in depthButtons.enumerated() {
            button.addEventListener("click") { self.travel(to: Double(i)) }
        }
        window.addEventListener("keydown") { (e: JS) in
            if e.key == "Escape" && self.isOpen && self.crash.target == 0 { self.open(false) }
        }
        restart.addEventListener("click") { self.recover() }
        window.addEventListener("resize") { self.measure() }
        window.addEventListener("music") { self.measure() }  // the record moves everything
    }

    private func press(_ e: JS) {
        if Double(e.button) != 0 || hold != nil || crash.target > 0 { return }
        // Let people select the code
        if depth.target >= 2 && e.pointerType == "mouse" && e.target.closest("pre") != nil { return }
        hold = Hold(id: Double(e.pointerId), x: Double(e.clientX), y: Double(e.clientY), isOpen: isOpen, depth: depth.target,
                    yaw: yaw.target, pitch: pitch.target, lastX: Double(e.clientX), lastTime: Double(e.timeStamp))
    }

    private func move(_ e: JS) {
        guard var held = hold, Double(e.pointerId) == held.id else { return }
        let x = Double(e.clientX)
        let time = Double(e.timeStamp)
        let dx = x - held.x
        let dy = Double(e.clientY) - held.y
        held.moved = max(held.moved, hypot(dx, dy))
        if held.moved >= 6 {
            stage.classList.add("held")
            gravity.tidy()
            held.speed = (x - held.lastX) / max(1, time - held.lastTime)
            held.lastX = x
            held.lastTime = time
            if held.isOpen && held.depth >= 1 {
                depth.go(to: clamp(held.depth - dy / (height * 0.45), 0, deepest))  // swipe up to go deeper
            } else if held.isOpen {
                yaw.go(to: clamp(held.yaw + dx * 0.22, -68, 68))
                pitch.go(to: clamp(held.pitch + dy * 0.18, -35, 55))
            } else {
                if abs(dx) > 8 { side = dx > 0 ? 1 : -1 }
                let rest = restingTurn()
                let amount = 1 - exp(-hypot(dx, dy) / (min(width, 900) * 0.5) * 1.7)
                pull.go(to: amount)
                yaw.go(to: rest.yaw * side * amount)
                pitch.go(to: rest.pitch * amount)
            }
        }
        hold = held
    }

    private func release(_ e: JS) {
        guard let held = hold, Double(e.pointerId) == held.id else { return }
        let isCancelled = e.type == "pointercancel"
        hold = nil
        stage.classList.remove("held")
        if held.moved < 6 {  // a tap on a sheet in the stack goes to it
            let layer = e.target.closest(".layer")
            for (i, one) in layers.enumerated() where one == layer {
                if !held.isOpen || held.depth != 0 || isCancelled { continue }
                if i > 0 {
                    travel(to: Double(i))
                } else {  // the front one puts the page back together, even on a link
                    swallowClick()
                    open(false)
                }
            }
            return
        }
        // Swallow the click that ends a drag, so letting go over an app never opens it.
        swallowClick()
        if held.isOpen && held.depth >= 1 {
            let next = (held.depth + clamp((depth.target - held.depth) * 1.8, -1, 1)).rounded()
            travel(to: isCancelled ? held.depth : next)
        } else if held.isOpen {
            yaw.go(to: clamp(yaw.target + held.speed * 14, -68, 68))
        } else {
            open(!isCancelled && pull.target > 0.3)
        }
    }

    private func scroll(_ e: JS) {
        e.preventDefault()
        if crash.target > 0 { return }
        let amount = Double(e.deltaY)
        if !isOpen {
            if amount > 4 { open(true) }
            return
        }
        // Scrolling up from the stack closes it. The end of a longer scroll up from below only gets you to the stack.
        let time = Double(e.timeStamp)
        if time - lastScroll > 180 { isAtTop = depth.target == 0 }
        lastScroll = time
        if isAtTop && amount < -4 {
            open(false)
            return
        }
        depth.go(to: clamp(depth.target + amount * 0.0022, 0, deepest))
        window.clearTimeout(settle)
        settle = window.setTimeout({ self.travel(to: self.depth.target.rounded()) }, 160)
    }

    private func light(_ id: String) {
        if id == hot { return }
        hot = id
        for element in Array(stage.querySelectorAll("[data-id]")) {
            element.classList.toggle("hot", !id.isEmpty && element.dataset.id == JS(id))
        }
        redraw()
    }

    // MARK: Moves

    private func restingTurn() -> Turn { width < height ? Turn(yaw: 30, pitch: 24) : Turn(yaw: 36, pitch: 16) }

    private func open(_ next: Bool) {
        isOpen = next
        let rest = restingTurn()
        if next { gravity.tidy() }
        pull.go(to: next ? 1 : 0)
        if !next { depth.go(to: 0) }
        yaw.go(to: next ? rest.yaw * side : 0)
        pitch.go(to: next ? rest.pitch : 0)
        sync()
    }

    private func travel(to next: Double) {
        if !isOpen { open(true) }
        depth.go(to: next)
        sync()
    }

    private func sync() {
        document.body.classList.toggle("open", isOpen)
        toggle.textContent = JS(isOpen ? "Put it back together" : "Pull this page apart")
        let at = isOpen ? Int(depth.target.rounded()) : 0
        for (i, button) in depthButtons.enumerated() {
            button.setAttribute("aria-pressed", isOpen && at == i ? "true" : "false")
        }
        pixels.inert = JS(at > 0)
        layers[3].firstElementChild.inert = JS(at != 3)
        layers[4].firstElementChild.inert = JS(at != 4)
        tape.play(at == 3)
        crew.show(isOpen)
        redraw()
    }

    /// Finding the bug brings the page down.
    private func fall(_ text: String) {
        find("#crash-text").textContent = JS(text)
        crash.go(to: 1)
        depth.go(to: 0)
        light("")
        sync()
        tape.play(false)
        pixels.inert = true
        layers[4].firstElementChild.inert = true
        crew.panic = true
        document.body.classList.add("crashed")
        wreck.hidden = false
        restart.focus(preventScroll: true)
    }

    /// Restarting puts everything back.
    private func recover() {
        crash.jump(to: 0)
        pull.jump(to: 0)
        depth.jump(to: 0)
        crew.panic = false
        document.body.classList.remove("crashed")
        wreck.hidden = true
        memory.reset()
        open(false)
        toggle.focus(preventScroll: true)
    }

    // MARK: Drawing

    private func measure() {
        // Layers out of sight aren't laid out, and would measure as nothing
        for layer in layers { layer.style.display = "" }
        width = Double(window.innerWidth)
        height = Double(window.innerHeight)
        camera.aspect = JS(width / height)
        camera.updateProjectionMatrix()
        home = height / 2 / tan(radians(34 / 2))  // here 1 unit is exactly 1px
        gap = clamp(max(width, height) * 0.42, 300, 640)
        css.setSize(width, height)
        gl.setPixelRatio(min(Double(window.devicePixelRatio), 2))
        gl.setSize(width, height)
        for mask in masks { mask.scale.set(width, height, 1) }

        document.documentElement.style.setProperty("--pull", 0)
        gravity.measure()
        views.replaceChildren()
        strands = []
        for element in Array(pixels.querySelectorAll("[data-id]")) {
            let id = String(element.dataset.id)
            let isRecord = id == "record"
            if isRecord && document.body.classList.contains("music") != true { continue }
            let corner = place(element, in: pixels)
            let w = Double(element.offsetWidth)
            let h = Double(element.offsetHeight)
            let isChild = element.tagName == "A" && !isRecord
            let size = "\(Int(w)) × \(Int(h))"
            let box = make("div")
            box.className = JS(isChild ? "box child" : isRecord ? "box round" : "box")
            box.dataset.id = JS(id)
            box.style.cssText = JS("left:\(corner.x)px;top:\(corner.y)px;width:\(w)px;height:\(h)px")
            box.append(make("span", isChild ? size : "\(kinds[id] ?? "") \(size)"))
            views.append(box)

            var down = [middle(id, in: code)]
            // The name goes all the way down: code, then the bytes ARMd copies, then the same bytes in Below.
            if id == "name" {
                down.append(middle(id, in: layers[3]))
                down.append(middle(id, in: layers[4]))
            }
            // A record has no corners, so its threads leave from its left and its top.
            let corners = isRecord
                ? [centred(corner.x, corner.y + h / 2), centred(corner.x + w / 2, corner.y)]
                : [centred(corner.x, corner.y), centred(corner.x + w, corner.y + h)]
            strands.append(Strand(id: id, corners: corners, down: down))
        }
        threads.geometry.dispose()
        threads.geometry = THREE.BufferGeometry()
        for name in ["position", "color"] {
            threads.geometry.setAttribute(name, THREE.BufferAttribute(window.Float32Array(strands.count * 30), 3))
        }
        redraw()
    }

    private func centred(_ x: Double, _ y: Double) -> Point { Point(x: x - width / 2, y: height / 2 - y) }

    private func middle(_ id: String, in layer: JS) -> Point {
        let piece = layer.querySelector("[data-id=\"\(id)\"]")
        let corner = place(piece, in: layer)
        return centred(corner.x, corner.y + Double(piece.offsetHeight) / 2)
    }

    private func redraw() {
        if isDrawing { return }
        isDrawing = true
        Motion.frame.render {
            self.isDrawing = false
            self.draw()
        }
    }

    private func draw() {
        let p = pull.now
        let d = depth.now
        let into = clamp(d, 0, 1)
        let isPhone = width <= 720
        document.documentElement.style.setProperty("--pull", String(JS(p * (1 - into)).toFixed(4)))

        // The whole stack sits closer together than the layers you travel between.
        let focus = d < 1 ? lerp(deepest / 2, 1, d) : d
        let spacing = gap * lerp(0.56, 1, into) * p
        for group in [cssStack, glStack] {
            group.rotation.set(radians(pitch.now * (1 - into * 0.94)), radians(yaw.now * (1 - into * 0.94)), 0)
            // The front sheet looks bigger than the back one, so nudge the stack to look centred.
            // Phones leave room for a taller bar.
            group.position.set(-side * width * 0.05 * p * (1 - into), p * (height * 0.06 * (1 - into * 0.5) + (isPhone ? 14 * into : 0)), 0)
        }
        // At rest the front sheet must sit exactly at the home distance.
        camera.position.z = JS(home * (1 + p * lerp(width < height ? 1.05 : 1, isPhone ? 0.24 : 0.16, into)))

        let falling = crash.now
        for (i, sheet) in sheets.enumerated() {
            let n = Double(i)
            let z = (focus - n) * spacing
            // Layers behind you are gone, and the ones ahead stay faint until you reach them.
            let ahead = n - d
            let faint = ahead < 1 ? lerp(1, 0.16, ahead) : 0.16 * clamp(2 - ahead, 0, 1)
            let fade = n <= d ? clamp(1 + ahead * 1.7, 0, 1) : lerp(1, faint, into)
            sheet.position.set(0, 0, z - n * 0.5)
            sheet.rotation.set(0, 0, 0)
            masks[i].position.z = JS(z - 1.5)
            if falling > 0 {  // each sheet tumbles its own way
                let way = i % 2 == 1 ? 1.0 : -1.0
                sheet.position.x = JS(way * width * 0.35 * falling)
                sheet.position.y = JS(-height * (1.5 + n * 0.35) * falling * falling - height * 0.1 * falling)
                sheet.rotation.set(falling * (0.5 + n * 0.2), way * falling * 0.6, way * falling * (0.5 + n * 0.13))
            }
            sheet.visible = JS(fade > 0.01 && (i == 0 || p > 0.004))
            layers[i].style.opacity = JS(fade == 1 ? "" : "\(fade)")
            layers[i].style.pointerEvents = JS(fade < 0.5 ? "none" : "auto")
            masks[i].visible = JS(i != 1 && fade > 0.5 && falling == 0)
        }

        drawThreads(focus: focus, spacing: spacing)
        let threadOpacity = falling > 0 ? 0 : clamp(p * 1.4 - 0.3, 0, 1) * (1 - into)
        threadMaterial.opacity = JS(threadOpacity)
        threads.visible = JS(threadOpacity > 0.01)

        let shade = d * min(1, p)
        let from = Int(clamp(floor(shade), 0, deepest - 1))
        let ground = mixed.lerpColors(grounds[from], grounds[from + 1], clamp(shade - Double(from), 0, 1))
        document.body.style.backgroundColor = ground.getStyle()
        css.render(cssScene, camera)
        gl.render(glScene, camera)
    }

    private func drawThreads(focus: Double, spacing: Double) {
        let positions = threads.geometry.attributes.position
        let colours = threads.geometry.attributes.color
        var n = 0
        let put = { (point: Point, layer: Double, nudge: Double, colour: JS) in
            positions.setXYZ(n, point.x, point.y, (focus - layer) * spacing + nudge)
            colours.setXYZ(n, colour.r, colour.g, colour.b)
            n += 1
        }
        for strand in strands {
            let colour = strand.id == hot ? alarm : calm
            for corner in strand.corners {
                put(corner, 0, -2, colour)
                put(corner, 1, 0, colour)
            }
            put(strand.corners[0], 1, 0, colour)
            put(strand.down[0], 2, 1, colour)
            for i in 1..<strand.down.count {
                put(strand.down[i - 1], Double(i) + 1, -2, colour)
                put(strand.down[i], Double(i) + 2, 1, colour)
            }
        }
        threads.geometry.setDrawRange(0, n)
        positions.needsUpdate = true
        colours.needsUpdate = true
    }
}
