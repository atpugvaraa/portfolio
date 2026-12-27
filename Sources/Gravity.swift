import Foundation

let Matter = JS.import("matter-js")

/// One app icon. The link stays in its row; the picture is what comes loose.
final class Tile {
    let link: JS
    let picture: JS
    let body: JS
    var size: Double
    var homeX = 0.0
    var homeY = 0.0
    var isLoose = false
    var trip: JS = nil  // the way back home

    init(_ link: JS) {
        self.link = link
        self.picture = link.querySelector("img")
        self.size = Double(link.querySelector("img").offsetWidth)
        let side = Double(link.querySelector("img").offsetWidth)
        self.body = Matter.Bodies.rectangle(0, 0, side, side, chamfer: ["radius": side * 0.24] as JS, restitution: 0.42, friction: 0.35, frictionAir: 0.008)
        Matter.Body.setStatic(self.body, true)
    }

    var x: Double { Double(body.position.x) }
    var y: Double { Double(body.position.y) }
    var angle: Double { Double(body.angle) }

    func draw() {
        picture.style.translate = JS("\(x - homeX)px \(y - homeY)px")
        picture.style.rotate = JS("\(angle)rad")
    }
}

/// The old jailbreak trick: pull an app out of its row and it has weight. Throw it, knock the others loose, or shake them all.
final class Gravity {
    private let engine = Matter.Engine.create()
    private let button = find("#shake")
    private let row = find(".apps")
    private let still = calmMotion()
    private var tiles: [Tile] = []
    private var walls: [JS] = []

    private var held: Tile? = nil
    private var hook: JS = nil
    private var pointer = -1.0
    private var startX = 0.0
    private var startY = 0.0
    private var hasMoved = false

    private var frame: JS = nil
    private var last = 0.0
    private var quiet = 0
    private var hasTilt = false
    private var lastShake = 0.0
    private let step = 1000 / 120.0

    init() {
        engine.gravity.y = 1.5
        for link in Array(row.querySelectorAll("a")) {
            let tile = Tile(link)
            tiles.append(tile)
            Matter.Composite.add(engine.world, tile.body)
        }
        listen()
    }

    // MARK: Hands

    private func listen() {
        row.addEventListener("pointerdown") { (e: JS) in self.press(e) }
        window.addEventListener("pointermove") { (e: JS) in self.move(e) }
        window.addEventListener("pointerup") { (e: JS) in self.release(e) }
        window.addEventListener("pointercancel") { (e: JS) in self.release(e) }
        document.addEventListener("visibilitychange") { self.wake() }
        button.addEventListener("click") {
            if self.isAnyLoose() {
                self.tidy()
            } else {
                self.shake()
                Task { await self.feelTilt() }
            }
        }
        // Hit one hard enough and it comes loose too
        Matter.Events.on(engine, "collisionStart") { (e: JS) in
            for pair in Array(e.pairs) {
                for tile in self.tiles where !tile.isLoose && tile.trip == nil {
                    let other = pair.bodyA == tile.body ? pair.bodyB : pair.bodyB == tile.body ? pair.bodyA : nil
                    if other != nil && Double(other.speed) > 3 { self.loosen(tile) }
                }
            }
        }
    }

    private func press(_ e: JS) {
        // Pulled apart, the page keeps the drag for itself.
        if still.matches == true || held != nil || Double(e.button) != 0 || document.body.classList.contains("open") == true { return }
        let link = e.target.closest("a")
        guard link != nil, let tile = tiles.first(where: { $0.link == link }) else { return }
        e.stopPropagation()
        held = tile
        pointer = Double(e.pointerId)
        startX = Double(e.clientX)
        startY = Double(e.clientY)
        hasMoved = false
        if tile.isLoose || tile.trip != nil { grip(tile, startX, startY) }  // caught in the air
    }

    private func move(_ e: JS) {
        guard let tile = held, Double(e.pointerId) == pointer else { return }
        let x = Double(e.clientX)
        let y = Double(e.clientY)
        if !hasMoved && hypot(x - startX, y - startY) < 6 { return }
        hasMoved = true
        if hook == nil { grip(tile, startX, startY) }
        hook.pointA = ["x": x, "y": y] as JS
        wake()
    }

    private func release(_ e: JS) {
        guard let tile = held, Double(e.pointerId) == pointer else { return }
        held = nil
        if hook != nil {
            Matter.Composite.remove(engine.world, hook)
            hook = nil
            let speed = Double(tile.body.speed)
            if speed > 40 { Matter.Body.setSpeed(tile.body, 40) }
        }
        if hasMoved { swallowClick() }
        wake()
    }

    /// Hangs the icon from the finger by the point it was grabbed at, so it swings.
    private func grip(_ tile: Tile, _ x: Double, _ y: Double) {
        loosen(tile)
        // Its name is below the picture; grabbing that still takes the picture.
        let reach = tile.size / 2
        let point = ["x": clamp(x - tile.x, -reach, reach), "y": clamp(y - tile.y, -reach, reach)] as JS
        hook = Matter.Constraint.create(pointA: ["x": x, "y": y] as JS, bodyB: tile.body, pointB: point, length: 0, stiffness: 0.35, damping: 0.12)
        Matter.Composite.add(engine.world, hook)
        wake()
    }

    // MARK: Loose and home

    private func isAnyLoose() -> Bool { tiles.contains { $0.isLoose } }

    private func loosen(_ tile: Tile) {
        if tile.trip != nil {
            tile.trip.stop()
            tile.trip = nil
        }
        if tile.isLoose { return }
        tile.isLoose = true
        Matter.Body.setStatic(tile.body, false)
        tile.link.classList.add("loose")
        button.textContent = "Put back"
        wake()
    }

    private func shake() {
        if still.matches == true { return }
        for tile in tiles {
            loosen(tile)
            Matter.Body.setVelocity(tile.body, ["x": (chance() - 0.5) * 22, "y": -10 - chance() * 12] as JS)
            Matter.Body.setAngularVelocity(tile.body, (chance() - 0.5) * 0.4)
        }
        wake()
    }

    private func chance() -> Double { Double(window.Math.random()) }

    /// Everything springs back into the row. Catch one on the way and it is yours again.
    func tidy() {
        if !isAnyLoose() { return }
        if hook != nil {
            Matter.Composite.remove(engine.world, hook)
            hook = nil
        }
        held = nil
        button.textContent = "Shake them"
        for (i, tile) in tiles.enumerated() where tile.isLoose {
            tile.isLoose = false
            Matter.Body.setStatic(tile.body, true)
            let x = tile.x
            let y = tile.y
            // The short way round
            let turns = (tile.angle / (2 * Double.pi)).rounded() * 2 * Double.pi
            let angle = tile.angle - turns
            tile.trip = Motion.animate(0, 1, type: "spring", bounce: 0.18, duration: 0.6, delay: Double(i) * 0.03,
                                       onUpdate: { (now: JS) in
                let t = Double(now)
                Matter.Body.setPosition(tile.body, ["x": lerp(x, tile.homeX, t), "y": lerp(y, tile.homeY, t)] as JS)
                Matter.Body.setAngle(tile.body, angle * (1 - t))
                tile.draw()
            }, onComplete: { self.land(tile) })
        }
    }

    private func land(_ tile: Tile) {
        tile.trip = nil
        Matter.Body.setPosition(tile.body, ["x": tile.homeX, "y": tile.homeY] as JS)
        Matter.Body.setAngle(tile.body, 0)
        tile.link.classList.remove("loose")
        tile.picture.style.removeProperty("translate")
        tile.picture.style.removeProperty("rotate")
    }

    // MARK: Tilt

    /// On a phone, down is wherever down really is, and shaking it shakes them. iPhones ask first.
    private func feelTilt() async {
        if hasTilt || window.matchMedia("(pointer: coarse)").matches != true || window.DeviceOrientationEvent == nil { return }
        do {
            if window.DeviceOrientationEvent.requestPermission != nil {
                let answer = try await window.DeviceOrientationEvent.requestPermission().value
                if answer != "granted" { return }
            }
        } catch {
            return  // They said no: gravity still points down the screen
        }
        hasTilt = true
        window.addEventListener("deviceorientation") { (e: JS) in
            if e.beta == nil || e.gamma == nil { return }
            let forward = Double(e.beta) * Double.pi / 180
            let sideways = Double(e.gamma) * Double.pi / 180
            let turned = (window.screen.orientation == nil ? 0 : Double(window.screen.orientation.angle)) * Double.pi / 180
            let x = cos(forward) * sin(sideways)
            let y = sin(forward)
            self.engine.gravity.x = JS((x * cos(turned) + y * sin(turned)) * 1.5)
            self.engine.gravity.y = JS((y * cos(turned) - x * sin(turned)) * 1.5)
            self.wake()
        }
        window.addEventListener("devicemotion") { (e: JS) in
            if e.acceleration == nil || e.acceleration.x == nil { return }
            let force = hypot(Double(e.acceleration.x), Double(e.acceleration.y))
            let now = Double(e.timeStamp)
            if force < 16 || now - self.lastShake < 300 || document.body.classList.contains("open") == true { return }
            self.lastShake = now
            self.shake()
        }
    }

    // MARK: The room

    /// The page has a new size or a new song. Stack calls this whenever it measures itself.
    func measure() {
        let pixels = find("#pixels")
        for tile in tiles {
            let corner = place(tile.picture, in: pixels)
            let size = Double(tile.picture.offsetWidth)
            tile.homeX = corner.x + size / 2
            tile.homeY = corner.y + size / 2
            if size != tile.size {
                Matter.Body.scale(tile.body, size / tile.size, size / tile.size)
                tile.size = size
            }
            if tile.isLoose { tile.draw() } else if tile.trip == nil { land(tile) }
        }
        for wall in walls { Matter.Composite.remove(engine.world, wall) }
        let width = Double(window.innerWidth)
        let height = Double(window.innerHeight)
        let floor = height - Double(find("#bar").offsetHeight)
        let thick = 2000.0
        walls = [
            Matter.Bodies.rectangle(width / 2, floor + thick / 2, width + thick * 2, thick, isStatic: true, friction: 0.6),
            Matter.Bodies.rectangle(width / 2, -thick / 2, width + thick * 2, thick, isStatic: true),
            Matter.Bodies.rectangle(-thick / 2, height / 2, thick, height + thick * 2, isStatic: true),
            Matter.Bodies.rectangle(width + thick / 2, height / 2, thick, height + thick * 2, isStatic: true),
        ]
        // The button is solid too, so nothing can come to rest on top of it
        if still.matches != true {
            let ledge = place(button, in: pixels)
            let w = Double(button.offsetWidth)
            let h = Double(button.offsetHeight)
            walls.append(Matter.Bodies.rectangle(ledge.x + w / 2, ledge.y + h / 2, w, h, isStatic: true))
        }
        // Things land on the record while it plays
        if document.body.classList.contains("music") == true {
            let record = find("#song a")
            let radius = Double(record.offsetWidth) / 2
            let corner = place(record, in: pixels)
            walls.append(Matter.Bodies.circle(corner.x + radius, corner.y + radius, radius, isStatic: true, restitution: 0.6))
        }
        for wall in walls { Matter.Composite.add(engine.world, wall) }
        wake()
    }

    private func wake() {
        quiet = 0
        if frame != nil || document.hidden == true || !isAnyLoose() { return }
        last = Double(window.performance.now())
        frame = window.requestAnimationFrame({ (now: JS) in self.tick(Double(now)) })
    }

    private func tick(_ now: Double) {
        frame = nil
        // Steps of one size, so it falls the same on every screen
        var count = 0
        while now - last >= step && count < 6 {
            Matter.Engine.update(engine, step)
            last += step
            count += 1
        }
        if count == 6 { last = now }
        var fastest = 0.0
        for tile in tiles where tile.isLoose {
            tile.draw()
            fastest = max(fastest, Double(tile.body.speed) + abs(Double(tile.body.angularSpeed)) * 20)
        }
        quiet = fastest < 0.12 && held == nil ? quiet + 1 : 0
        if quiet > 60 || !isAnyLoose() || document.hidden == true { return }
        frame = window.requestAnimationFrame({ (next: JS) in self.tick(Double(next)) })
    }
}
