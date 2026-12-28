// swift-tools-version: 6.0

import Foundation
import PackageDescription

let packageRoot = URL(fileURLWithPath: #filePath).deletingLastPathComponent().path

let package = Package(
    name: "Noter",
    platforms: [
        .iOS(.v17),
        .macOS(.v14),
    ],
    products: [
        // An xtool project should contain exactly one library product,
        // representing the main app.
        .library(
            name: "Noter",
            targets: ["Noter"]
        ),
    ],
    targets: [
        .target(
            name: "CNoterCore",
            path: "Sources/CNoterCore",
            publicHeadersPath: "include",
            linkerSettings: [
                .linkedLibrary("noter_core"),
                .unsafeFlags(["-L\(packageRoot)/Vendor/lib"]),
            ]
        ),
        .target(
            name: "Noter",
            dependencies: ["CNoterCore"],
            resources: [
                .copy("frontend-url.txt"),
            ]
        ),
    ]
)
