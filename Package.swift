// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "FlexBubbles",
    platforms: [
        .iOS(.v16),
        .macOS(.v13)
    ],
    products: [
        .library(
            name: "FlexBubbles",
            targets: ["FlexBubbles"]
        )
    ],
    targets: [
        .target(
            name: "FlexBubbles",
            path: "Sources/FlexBubbles",
            resources: [.copy("Resources/FlexSkin")]
        ),
        .testTarget(
            name: "FlexBubblesTests",
            dependencies: ["FlexBubbles"],
            path: "Tests/FlexBubblesTests"
        )
    ]
)
