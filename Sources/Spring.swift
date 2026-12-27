let Motion = JS.import("motion")

/// A number that Motion moves on a spring. Send it somewhere new halfway and it turns around
/// from where it is, keeping its speed.
final class Spring {
    private(set) var target = 0.0
    private let value: JS
    private let stiffness: Double
    private let damping: Double
    private let still = calmMotion()

    init(stiffness: Double, damping: Double, onChange: @escaping () -> Void) {
        self.stiffness = stiffness
        self.damping = damping
        self.value = Motion.motionValue(0)
        self.value.on("change", onChange)
    }

    var now: Double { Double(value.get()) }

    func go(to next: Double) {
        if next == target { return }
        target = next
        if still.matches == true {
            value.jump(next)
        } else {
            Motion.animate(value, next, type: "spring", stiffness: stiffness, damping: damping, restDelta: 0.0004, restSpeed: 0.002)
        }
    }

    func jump(to next: Double) {
        target = next
        value.jump(next)
    }
}
