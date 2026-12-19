import Foundation
import SwiftUI

/// Cross-platform parametric chat bubble recipe (100% JSON-compatible with Web & Android FlexBubbles).
public struct FlexBubbleRecipe: Codable, Equatable, Sendable, Identifiable {
    public var version: Int = 1
    public var id: String
    public var name: String
    public var pack: String
    public var silhouette: Silhouette
    public var fill: Fill
    public var border: Border
    public var text: TextStyle
    public var charms: Charms

    public enum ShapeKind: String, Codable, CaseIterable, Sendable {
        case rounded
        case cat
        case bunny
        case bear
        case fox
        case koala
        case piggy
        case lion
        case scallop
        case stamp
        case chick
        case devilCute = "devil-cute"
        case crown
        case ribbon
        case catPaw = "cat-paw"
        case loafCat = "loaf-cat"
        case loafCorgi = "loaf-corgi"
        case cloud
        case ticket
        case manuscript
    }

    public enum TailStyle: String, Codable, CaseIterable, Sendable {
        case none
        case corner
        case soft
    }

    public enum FillStyle: String, Codable, CaseIterable, Sendable {
        case solid
        case blush
        case linear
        case silverSheen = "silver-sheen"
        case paper
    }

    public enum StrokeContinuity: String, Codable, CaseIterable, Sendable {
        case solid
        case breathing
        case dotted
        case dashed
        case inkBroken = "ink-broken"
    }

    public struct Silhouette: Codable, Equatable, Sendable {
        public var shape: ShapeKind
        public var cornerRadius: CGFloat
        public var curvature: CGFloat
        public var earSize: CGFloat
        public var innerEar: Bool
        public var innerEarColor: String
        public var whiskers: Bool
        public var tail: TailStyle

        public init(
            shape: ShapeKind = .cat,
            cornerRadius: CGFloat = 16,
            curvature: CGFloat = 0.08,
            earSize: CGFloat = 15,
            innerEar: Bool = true,
            innerEarColor: String = "#FADCE4",
            whiskers: Bool = true,
            tail: TailStyle = .none
        ) {
            self.shape = shape
            self.cornerRadius = cornerRadius
            self.curvature = curvature
            self.earSize = earSize
            self.innerEar = innerEar
            self.innerEarColor = innerEarColor
            self.whiskers = whiskers
            self.tail = tail
        }
    }

    public struct Fill: Codable, Equatable, Sendable {
        public var enabled: Bool
        public var style: FillStyle
        public var color: String
        public var secondaryColor: String?
        public var metallicSilver: Bool?
        public var opacity: Double
        public var softShadow: Bool?

        public init(
            enabled: Bool = true,
            style: FillStyle = .blush,
            color: String = "#FFF3F6",
            secondaryColor: String? = "#FFE3EC",
            opacity: Double = 0.94,
            softShadow: Bool? = nil
        ) {
            self.enabled = enabled
            self.style = style
            self.color = color
            self.secondaryColor = secondaryColor
            self.opacity = opacity
            self.softShadow = softShadow
        }
    }

    public struct Border: Codable, Equatable, Sendable {
        public var enabled: Bool
        public var color: String
        public var secondaryColor: String?
        public var metallicSilver: Bool?
        public var opacity: Double
        public var width: CGFloat
        public var continuity: StrokeContinuity
        public var doubleLine: Bool
        public var wobble: CGFloat

        public init(
            enabled: Bool = true,
            color: String = "#A89B9E",
            secondaryColor: String? = "#DFB8C4",
            opacity: Double = 0.95,
            width: CGFloat = 2.2,
            continuity: StrokeContinuity = .breathing,
            doubleLine: Bool = false,
            wobble: CGFloat = 0.1
        ) {
            self.enabled = enabled
            self.color = color
            self.secondaryColor = secondaryColor
            self.opacity = opacity
            self.width = width
            self.continuity = continuity
            self.doubleLine = doubleLine
            self.wobble = wobble
        }
    }

    public struct PaddingInsets: Codable, Equatable, Sendable {
        public var top: CGFloat
        public var bottom: CGFloat
        public var leading: CGFloat
        public var trailing: CGFloat

        public init(top: CGFloat = 13, bottom: CGFloat = 13, leading: CGFloat = 18, trailing: CGFloat = 18) {
            self.top = top
            self.bottom = bottom
            self.leading = leading
            self.trailing = trailing
        }
    }

    public struct TextStyle: Codable, Equatable, Sendable {
        public var color: String
        public var padding: PaddingInsets

        public init(color: String = "#6E5D63", padding: PaddingInsets = PaddingInsets()) {
            self.color = color
            self.padding = padding
        }
    }

    public struct CharmOffset: Codable, Equatable, Sendable {
        public var x: CGFloat
        public var y: CGFloat
        public init(x: CGFloat = 0, y: CGFloat = 0) {
            self.x = x
            self.y = y
        }
    }

    public struct Charms: Codable, Equatable, Sendable {
        public var topLeft: String
        public var topRight: String
        public var bottomLeft: String
        public var bottomRight: String
        public var eyeStyle: String?
        public var topLeftEye: String?
        public var topRightEye: String?
        public var bottomLeftEye: String?
        public var bottomRightEye: String?
        public var customText: String?
        public var customTextColor: String?
        public var customTextBgColor: String?
        public var offsets: [String: CharmOffset]?
        public var accentScatter: String

        public init(
            topLeft: String = "none",
            topRight: String = "none",
            bottomLeft: String = "none",
            bottomRight: String = "none",
            accentScatter: String = "none"
        ) {
            self.topLeft = topLeft
            self.topRight = topRight
            self.bottomLeft = bottomLeft
            self.bottomRight = bottomRight
            self.accentScatter = accentScatter
        }

        private static let earOccludingIDs: Set<String> = [
            "sleeping-kitty", "rainy-cloud", "sleepy-astronaut", "clown-bear-balloon",
            "mochi-fox", "mochi-lion", "mochi-koala", "mochi-piggy", "mochi-bear",
            "mochi-bunny", "mochi-snowman", "mochi-chick", "mochi-frog",
            "mochi-hedgehog", "mochi-ghost"
        ]

        public static func occludesTopCorner(_ charmID: String) -> Bool {
            earOccludingIDs.contains(charmID)
        }
    }

    public init(
        version: Int = 1,
        id: String = "custom",
        name: String = "自定义气泡",
        pack: String = "custom",
        silhouette: Silhouette = Silhouette(),
        fill: Fill = Fill(),
        border: Border = Border(),
        text: TextStyle = TextStyle(),
        charms: Charms = Charms()
    ) {
        self.version = version
        self.id = id
        self.name = name
        self.pack = pack
        self.silhouette = silhouette
        self.fill = fill
        self.border = border
        self.text = text
        self.charms = charms
    }

    public static func fromJSON(_ jsonString: String) throws -> FlexBubbleRecipe {
        let data = Data(jsonString.utf8)
        return try JSONDecoder().decode(FlexBubbleRecipe.self, from: data)
    }

    public func toJSON(prettyPrinted: Bool = true) throws -> String {
        let enc = JSONEncoder()
        if prettyPrinted {
            enc.outputFormatting = [.prettyPrinted, .sortedKeys]
        }
        let data = try enc.encode(self)
        return String(decoding: data, as: UTF8.self)
    }

    /// Computes adaptive safe content padding matching Web (`mountBubble`) & Android (`FlexBubble`) identically.
    public func resolvedPadding(isSender: Bool, mirrorForSender: Bool) -> EdgeInsets {
        let p = text.padding
        let isLoaf = silhouette.shape.rawValue.hasPrefix("loaf-")
        let hasLeft = charms.topLeft != "none" || charms.bottomLeft != "none"
        let hasRight = charms.topRight != "none" || charms.bottomRight != "none"
        let hasTopBig = Charms.occludesTopCorner(charms.topLeft) || Charms.occludesTopCorner(charms.topRight)
        let baseL = (isLoaf ? max(p.leading, 24) : p.leading) + (hasLeft ? 3 : 0)
        let baseR = p.trailing + (hasRight ? 3 : 0)
        let baseT = isLoaf ? min(p.top, 8) : (p.top + (hasTopBig ? 3 : 0))
        let baseB = isLoaf ? min(p.bottom, 8) : p.bottom
        let mirrored = isSender && mirrorForSender
        return EdgeInsets(
            top: baseT,
            leading: mirrored ? baseR : baseL,
            bottom: baseB,
            trailing: mirrored ? baseL : baseR
        )
    }

    public var resolvedMinHeight: CGFloat {
        silhouette.shape.rawValue.hasPrefix("loaf-") ? 30 : 36
    }
}

// MARK: - Built-in Starter Presets
extension FlexBubbleRecipe {
    public static let pinkBrownStarCat = FlexBubbleRecipe(
        id: "pink-brown-star-cat",
        name: "粉棕星星猫",
        pack: "mochi-kitty",
        silhouette: .init(shape: .cat, cornerRadius: 16, curvature: 0.08, earSize: 15, innerEar: true, innerEarColor: "#FADCE4", whiskers: true, tail: .none),
        fill: .init(enabled: true, style: .blush, color: "#FFF3F6", secondaryColor: "#FFE3EC", opacity: 0.94),
        border: .init(enabled: true, color: "#A89B9E", secondaryColor: "#DFB8C4", opacity: 0.95, width: 2.3, continuity: .breathing, doubleLine: false, wobble: 0.12),
        text: .init(color: "#6E5D63"),
        charms: .init(topLeft: "none", topRight: "none", bottomLeft: "twin-stars", bottomRight: "mochi-wink-cat", accentScatter: "sparkles")
    )

    public static let mochiKittyFish = FlexBubbleRecipe(
        id: "mochi-kitty-fish",
        name: "粉萌喵吃鱼",
        pack: "mochi-kitty",
        silhouette: .init(shape: .cat, cornerRadius: 17, curvature: 0.10, earSize: 15, innerEar: true, innerEarColor: "#F9D6E2", whiskers: true, tail: .none),
        fill: .init(enabled: true, style: .blush, color: "#FFF4F7", secondaryColor: "#FDE0EA", opacity: 0.95),
        border: .init(enabled: true, color: "#C8A6B2", secondaryColor: "#E8C3D0", opacity: 0.95, width: 2.2, continuity: .breathing, doubleLine: false, wobble: 0.15),
        text: .init(color: "#785E68"),
        charms: .init(topLeft: "sleeping-kitty", topRight: "ribbon-ear", bottomLeft: "kaomoji-puff", bottomRight: "mini-fish", accentScatter: "paws")
    )

    public static let cloudWingChime = FlexBubbleRecipe(
        id: "cloud-wing-chime",
        name: "晴云羽翼风铃",
        pack: "cloud-critters",
        silhouette: .init(shape: .rounded, cornerRadius: 18, curvature: 0.11, earSize: 13, innerEar: false, innerEarColor: "#DDF0FF", whiskers: false, tail: .soft),
        fill: .init(enabled: true, style: .linear, color: "#F5FAFF", secondaryColor: "#E1EFFF", opacity: 0.94),
        border: .init(enabled: true, color: "#9DB9D8", secondaryColor: "#C3D8F0", opacity: 0.95, width: 2.0, continuity: .solid, doubleLine: false, wobble: 0.10),
        text: .init(color: "#435970"),
        charms: .init(topLeft: "angel-wing", topRight: "rainy-cloud", bottomLeft: "wind-chime", bottomRight: "clover-blossom", accentScatter: "sparkles")
    )

    public static let moonlitParchment = FlexBubbleRecipe(
        id: "moonlit-parchment",
        name: "星图手稿 · 暖米星笺",
        pack: "moonlit-ink",
        silhouette: .init(shape: .manuscript, cornerRadius: 10, curvature: 0.02, earSize: 12, innerEar: false, innerEarColor: "#EAE4D7", whiskers: false, tail: .none),
        fill: .init(enabled: true, style: .paper, color: "#F4F1EA", secondaryColor: "#ECE6DA", opacity: 0.96),
        border: .init(enabled: true, color: "#474F4A", secondaryColor: "#8C704D", opacity: 0.90, width: 1.15, continuity: .inkBroken, doubleLine: true, wobble: 0.05),
        text: .init(color: "#3D4440"),
        charms: .init(topLeft: "crescent-orbit", topRight: "none", bottomLeft: "none", bottomRight: "astrolabe-corner", accentScatter: "stardust")
    )

    public static let moonlitNocturne = FlexBubbleRecipe(
        id: "moonlit-nocturne",
        name: "星图手稿 · 墨蓝夜航",
        pack: "moonlit-ink",
        silhouette: .init(shape: .manuscript, cornerRadius: 10, curvature: 0.02, earSize: 12, innerEar: false, innerEarColor: "#1D2432", whiskers: false, tail: .none),
        fill: .init(enabled: true, style: .linear, color: "#0F1521", secondaryColor: "#182032", opacity: 0.94),
        border: .init(enabled: true, color: "#D1D6D9", secondaryColor: "#CCB087", opacity: 0.88, width: 1.10, continuity: .inkBroken, doubleLine: true, wobble: 0.05),
        text: .init(color: "#E8E1CA"),
        charms: .init(topLeft: "none", topRight: "brass-telescope", bottomLeft: "mini-harp", bottomRight: "none", accentScatter: "stardust")
    )

    public static let peachJellyBorderless = FlexBubbleRecipe(
        id: "peach-jelly-borderless",
        name: "无边框 · 蜜桃果冻猫团",
        pack: "mochi-kitty",
        silhouette: .init(shape: .cat, cornerRadius: 18, curvature: 0.11, earSize: 15, innerEar: true, innerEarColor: "#FFC4D6", whiskers: false, tail: .none),
        fill: .init(enabled: true, style: .blush, color: "#FFF0F5", secondaryColor: "#FFD4E2", opacity: 0.96, softShadow: true),
        border: .init(enabled: false, color: "#C88B9E", secondaryColor: "#EDAEC2", opacity: 0.95, width: 2.0, continuity: .solid, doubleLine: false, wobble: 0.08),
        text: .init(color: "#6B4C56"),
        charms: .init(topLeft: "juicy-strawberry", topRight: "ribbon-ear", bottomLeft: "paw-beans", bottomRight: "mochi-wink-cat", accentScatter: "sparkles")
    )

    public static let mintCloudBorderless = FlexBubbleRecipe(
        id: "mint-cloud-borderless",
        name: "无边框 · 海盐薄荷软云",
        pack: "cloud-critters",
        silhouette: .init(shape: .cloud, cornerRadius: 18, curvature: 0.10, earSize: 14, innerEar: false, innerEarColor: "#DDF0FF", whiskers: false, tail: .none),
        fill: .init(enabled: true, style: .linear, color: "#EEFAFF", secondaryColor: "#D2EEFA", opacity: 0.96, softShadow: true),
        border: .init(enabled: false, color: "#6E9AB8", secondaryColor: "#A9CEE8", opacity: 0.95, width: 2.0, continuity: .solid, doubleLine: false, wobble: 0.06),
        text: .init(color: "#36566B"),
        charms: .init(topLeft: "angel-wing", topRight: "bubble-shell", bottomLeft: "clover-blossom", bottomRight: "wind-chime", accentScatter: "sparkles")
    )

    public static let taroBunnyBorderless = FlexBubbleRecipe(
        id: "taro-bunny-borderless",
        name: "无边框 · 香芋晚安兔团",
        pack: "cloud-critters",
        silhouette: .init(shape: .bunny, cornerRadius: 18, curvature: 0.10, earSize: 16, innerEar: true, innerEarColor: "#DECFF7", whiskers: false, tail: .none),
        fill: .init(enabled: true, style: .blush, color: "#F6F2FF", secondaryColor: "#E4D9FC", opacity: 0.96, softShadow: true),
        border: .init(enabled: false, color: "#8B7BB5", secondaryColor: "#BEB0E6", opacity: 0.95, width: 2.0, continuity: .solid, doubleLine: false, wobble: 0.08),
        text: .init(color: "#4B3E6B"),
        charms: .init(topLeft: "crescent-pillow", topRight: "twin-stars", bottomLeft: "kaomoji-puff", bottomRight: "hanging-star", accentScatter: "sparkles")
    )

    public static let velvetNightBorderless = FlexBubbleRecipe(
        id: "velvet-night-borderless",
        name: "无边框 · 夜航四角星器",
        pack: "moonlit-ink",
        silhouette: .init(shape: .manuscript, cornerRadius: 12, curvature: 0.03, earSize: 12, innerEar: false, innerEarColor: "#1D2432", whiskers: false, tail: .none),
        fill: .init(enabled: true, style: .linear, color: "#121928", secondaryColor: "#1D273D", opacity: 0.95, softShadow: true),
        border: .init(enabled: false, color: "#D6DCE0", secondaryColor: "#CFB386", opacity: 0.90, width: 1.15, continuity: .inkBroken, doubleLine: false, wobble: 0.04),
        text: .init(color: "#EAE3CE"),
        charms: .init(topLeft: "crescent-orbit", topRight: "mini-gears", bottomLeft: "pearl-tassel", bottomRight: "astrolabe-corner", accentScatter: "stardust")
    )

    public static let matchaSproutBear = FlexBubbleRecipe(
        id: "matcha-sprout-bear",
        name: "抹茶奶盖嫩芽熊",
        pack: "cloud-critters",
        silhouette: .init(shape: .bear, cornerRadius: 16, curvature: 0.09, earSize: 15, innerEar: true, innerEarColor: "#D9ECCB", whiskers: false, tail: .none),
        fill: .init(enabled: true, style: .blush, color: "#F7FCF4", secondaryColor: "#E4F3DC", opacity: 0.95, softShadow: true),
        border: .init(enabled: true, color: "#73946B", secondaryColor: "#A5C49D", opacity: 0.95, width: 2.2, continuity: .breathing, doubleLine: false, wobble: 0.09),
        text: .init(color: "#3F543A"),
        charms: .init(topLeft: "sprout-leaf", topRight: "none", bottomLeft: "clover-blossom", bottomRight: "kaomoji-puff", accentScatter: "sparkles")
    )

    public static let everhartClockworkPearl = FlexBubbleRecipe(
        id: "everhart-clockwork-pearl",
        name: "古典机芯与骨瓷珠丝",
        pack: "moonlit-ink",
        silhouette: .init(shape: .manuscript, cornerRadius: 11, curvature: 0.02, earSize: 12, innerEar: false, innerEarColor: "#EAE4D7", whiskers: false, tail: .none),
        fill: .init(enabled: true, style: .paper, color: "#F7F3EC", secondaryColor: "#EDE5D6", opacity: 0.96, softShadow: true),
        border: .init(enabled: true, color: "#555049", secondaryColor: "#A68556", opacity: 0.92, width: 1.2, continuity: .inkBroken, doubleLine: true, wobble: 0.05),
        text: .init(color: "#3A3631"),
        charms: .init(topLeft: "mini-gears", topRight: "brass-telescope", bottomLeft: "pearl-tassel", bottomRight: "astrolabe-corner", accentScatter: "stardust")
    )

    public static let chocoBerryKitty = FlexBubbleRecipe(
        id: "choco-berry-kitty",
        name: "黑巧草莓甜酷喵",
        pack: "mochi-kitty",
        silhouette: .init(shape: .cat, cornerRadius: 16, curvature: 0.08, earSize: 15, innerEar: true, innerEarColor: "#F5B8CB", whiskers: true, tail: .none),
        fill: .init(enabled: true, style: .linear, color: "#2D2427", secondaryColor: "#3B2E33", opacity: 0.95, softShadow: true),
        border: .init(enabled: true, color: "#F2B6C8", secondaryColor: "#FFD9E4", opacity: 0.94, width: 2.1, continuity: .breathing, doubleLine: false, wobble: 0.10),
        text: .init(color: "#FCEEF2"),
        charms: .init(topLeft: "juicy-strawberry", topRight: "ribbon-ear", bottomLeft: "twin-stars", bottomRight: "mini-fish", accentScatter: "paws")
    )

    public static let builtInPresets: [FlexBubbleRecipe] = [
        .pinkBrownStarCat,
        .mochiKittyFish,
        .peachJellyBorderless,
        .mintCloudBorderless,
        .taroBunnyBorderless,
        .velvetNightBorderless,
        .matchaSproutBear,
        .everhartClockworkPearl,
        .chocoBerryKitty,
        .cloudWingChime,
        .moonlitParchment,
        .moonlitNocturne
    ]
}

// MARK: - Hex Color Helper
extension Color {
    static func fromHex(_ hex: String, opacity: Double = 1.0) -> Color {
        var cleaned = hex.trimmingCharacters(in: .whitespacesAndNewlines)
        if cleaned.hasPrefix("#") { cleaned.removeFirst() }
        var rgb: UInt64 = 0
        guard Scanner(string: cleaned).scanHexInt64(&rgb) else {
            return Color.gray.opacity(opacity)
        }
        let r, g, b: Double
        if cleaned.count == 6 {
            r = Double((rgb >> 16) & 0xFF) / 255.0
            g = Double((rgb >> 8) & 0xFF) / 255.0
            b = Double(rgb & 0xFF) / 255.0
        } else {
            r = 0.5; g = 0.5; b = 0.5
        }
        return Color(.sRGB, red: r, green: g, blue: b, opacity: opacity)
    }
}
