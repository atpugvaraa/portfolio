func find(_ selector: String) -> JS { document.querySelector(selector) }

func make(_ tag: String, _ text: String = "") -> JS {
    let element = document.createElement(tag)
    element.textContent = JS(text)
    return element
}

func clamp(_ value: Double, _ low: Double, _ high: Double) -> Double { min(max(value, low), max(low, high)) }

func lerp(_ from: Double, _ to: Double, _ amount: Double) -> Double { from + (to - from) * amount }

func hex(_ number: Int, _ width: Int = 2) -> String {
    String(JS(number).toString(16).toUpperCase().padStart(width, "0"))
}

func character(_ code: Int) -> String { String(window.String.fromCharCode(code)) }

/// People who asked their device for less motion.
func calmMotion() -> JS { window.matchMedia("(prefers-reduced-motion: reduce)") }
