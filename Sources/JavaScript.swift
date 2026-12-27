// Written by swift.js. Changes here are overwritten.
//
//     let THREE = JS.import("three")
//     let scene = THREE.Scene()
//
// Any npm package, called like Swift. It runs in the browser, so nothing here does anything.
import SwiftUI

/// A JavaScript value. Members, calls and subscripts go straight through to JavaScript;
/// labelled arguments become an options object: `f(x, passive: true)` is `f(x, { passive: true })`.
@dynamicMemberLookup @dynamicCallable
struct JS: Sendable, Equatable, ExpressibleByStringLiteral, ExpressibleByStringInterpolation,
    ExpressibleByIntegerLiteral, ExpressibleByFloatLiteral, ExpressibleByBooleanLiteral,
    ExpressibleByNilLiteral, ExpressibleByArrayLiteral, ExpressibleByDictionaryLiteral {
    /// An npm package, or a file such as "@/app/style.css".
    nonisolated static func `import`(_ package: String) -> JS { nil }
    /// The Swift that declares these names in this file, to show on a page: `JS.source("HomePage")`
    nonisolated static func source(_ names: String...) -> String { "" }

    nonisolated init(_ value: Any?) {}
    nonisolated init(stringLiteral value: String) {}
    nonisolated init(integerLiteral value: Int) {}
    nonisolated init(floatLiteral value: Double) {}
    nonisolated init(booleanLiteral value: Bool) {}
    nonisolated init(nilLiteral: ()) {}
    nonisolated init(arrayLiteral elements: Any?...) {}
    nonisolated init(dictionaryLiteral elements: (String, Any?)...) {}

    subscript(dynamicMember name: String) -> JS { get { nil } nonmutating set {} }
    subscript(key: Any) -> JS { get { nil } nonmutating set {} }
    @discardableResult
    func dynamicallyCall(withKeywordArguments arguments: KeyValuePairs<String, Any?>) -> JS { nil }

    /// Waits for a promise: `let answer = try await window.fetch("/api").value`
    var value: JS { get async throws { nil } }
    /// Nil when JavaScript has null or undefined here
    var orNil: JS? { nil }

    nonisolated static func == (a: JS, b: JS) -> Bool { true }
}

extension Double { init(_ value: JS) { self = 0 } }
extension Int { init(_ value: JS) { self = 0 } }
extension String { init(_ value: JS) { self = "" } }
extension Bool { init(_ value: JS) { self = false } }
extension Array where Element == JS { init(_ value: JS) { self = [] } }

let window: JS = nil
let document: JS = nil

extension ViewBuilder {
    /// A React component from a package, used as a view: `Fiber.Canvas(shadows: true) { Scene() }`
    static func buildExpression(_ component: JS) -> EmptyView { EmptyView() }
    static func buildExpression<Content: View>(_ content: Content) -> Content { content }
}

extension View {
    /// Draws this view as a plain HTML element that your stylesheet styles.
    func html(_ tag: String? = nil, id: String? = nil, class: String? = nil, _ attributes: [String: Any?] = [:]) -> some View { self }
}

/// What a page tells browsers and search engines: `let metadata = Metadata(title: "Home")`
struct Metadata {
    var title: String
    var description: String? = nil
    var themeColor: String? = nil
}
