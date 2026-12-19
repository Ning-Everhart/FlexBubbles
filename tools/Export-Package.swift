// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "FlexBubbles",
    platforms: [.iOS(.v15), .macOS(.v12)],
    products: [.library(name: "FlexBubbles", targets: ["FlexBubbles"])],
    targets: [
        .target(
            name: "FlexBubbles",
            path: ".",
            exclude: [
                "android",
                "elements",
                "licenses",
                "recipe.json",
                "render.cjs",
                "preview.html",
                "使用说明.md",
                "package.json",
                "prepare-android.cjs"
            ],
            sources: ["ios/Sources/FlexBubbles"],
            resources: [.copy("skin")]
        )
    ]
)
