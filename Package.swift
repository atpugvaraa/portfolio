// swift-tools-version: 6.2
import PackageDescription

let package = Package(
    name: "Portfolio",
    platforms: [.macOS(.v14)],
    targets: [.target(name: "Portfolio", path: "Sources", swiftSettings: [.defaultIsolation(MainActor.self)])]
)
