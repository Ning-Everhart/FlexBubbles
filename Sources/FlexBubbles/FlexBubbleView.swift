import SwiftUI

/// Pure native SwiftUI parametric vector bubble renderer (Canvas + Path + destinationOut charm knockout).
public struct FlexBubbleGeometry {
    public var fillPath: Path
    public var strokePaths: [Path]
    public var innerEars: [Path]
    public var whiskers: [(CGPoint, CGPoint)]
    public var secondaryRules: [Path]

    public static func build(
        in rect: CGRect,
        recipe: FlexBubbleRecipe,
        occludeLeftEar: Bool,
        occludeRightEar: Bool,
        isSender: Bool
    ) -> FlexBubbleGeometry {
        let x0 = rect.minX, y0 = rect.minY, x1 = rect.maxX, y1 = rect.maxY
        let W = max(44, rect.width), H = max(34, rect.height)
        let sil = recipe.silhouette
        let brd = recipe.border
        let r = min(max(sil.cornerRadius, 2), min(W * 0.42, min(H * 0.42, 30)))
        let curv = min(max(sil.curvature, -0.18), 0.28)
        let bx = min(max(H * curv * 0.26, -10), 14)
        let by = min(max(W * curv * 0.14, -8), 10)
        let midX = (x0 + x1) * 0.5
        let midY = (y0 + y1) * 0.5

        var fillPath = Path()
        var strokePaths: [Path] = []
        var innerEars: [Path] = []
        var whiskers: [(CGPoint, CGPoint)] = []
        var secondaryRules: [Path] = []

        switch sil.shape {
        case .cat, .bunny, .bear, .fox, .koala, .piggy, .lion, .devilCute:
            let isBunny = sil.shape == .bunny
            let isBear = sil.shape == .bear || sil.shape == .koala || sil.shape == .lion
            let baseEarH = min(max(sil.earSize, 8), 22)
            let eH = isBunny ? baseEarH * 1.32 : (isBear ? baseEarH * 0.88 : baseEarH)
            let rawEarW = min(max(baseEarH * 1.48, 14), max(15, (W - 2 * r) * 0.42))
            let earW = isBear ? rawEarW * 0.92 : rawEarW
            let inset = min(max(r * 0.55, 5), 14)

            let lxA = x0 + inset
            let lxB = min(x0 + W * 0.46, lxA + earW)
            let lxMid = (lxA + lxB) * 0.5

            let rxB = x1 - inset
            let rxA = max(x0 + W * 0.54, rxB - earW)
            let rxMid = (rxA + rxB) * 0.5

            func addLeftEar(to p: inout Path, reverse: Bool) {
                let endX = reverse ? lxA : lxB
                if occludeLeftEar {
                    p.addLine(to: CGPoint(x: endX, y: y0))
                } else if isBunny {
                    let c1 = CGPoint(x: reverse ? lxB + 2 : lxA - 2, y: y0 - eH * 1.08)
                    let c2 = CGPoint(x: reverse ? lxA - 2 : lxB + 2, y: y0 - eH * 1.08)
                    p.addCurve(to: CGPoint(x: endX, y: y0), control1: c1, control2: c2)
                } else if isBear {
                    let c1 = CGPoint(x: reverse ? lxB + 3.5 : lxA - 3.5, y: y0 - eH * 0.98)
                    let c2 = CGPoint(x: reverse ? lxA - 3.5 : lxB + 3.5, y: y0 - eH * 0.98)
                    p.addCurve(to: CGPoint(x: endX, y: y0), control1: c1, control2: c2)
                } else {
                    p.addQuadCurve(to: CGPoint(x: endX, y: y0), control: CGPoint(x: lxMid - 1.5, y: y0 - eH * 1.18))
                }
            }

            func addRightEar(to p: inout Path) {
                if occludeRightEar {
                    p.addLine(to: CGPoint(x: rxB, y: y0))
                } else if isBunny {
                    p.addCurve(
                        to: CGPoint(x: rxB, y: y0),
                        control1: CGPoint(x: rxA - 2, y: y0 - eH * 1.08),
                        control2: CGPoint(x: rxB + 2, y: y0 - eH * 1.08)
                    )
                } else if isBear {
                    p.addCurve(
                        to: CGPoint(x: rxB, y: y0),
                        control1: CGPoint(x: rxA - 3.5, y: y0 - eH * 0.98),
                        control2: CGPoint(x: rxB + 3.5, y: y0 - eH * 0.98)
                    )
                } else {
                    p.addQuadCurve(to: CGPoint(x: rxB, y: y0), control: CGPoint(x: rxMid + 1.5, y: y0 - eH * 1.18))
                }
            }

            fillPath.move(to: CGPoint(x: x0, y: y0 + r))
            fillPath.addQuadCurve(to: CGPoint(x: lxA, y: y0), control: CGPoint(x: x0, y: y0))
            addLeftEar(to: &fillPath, reverse: false)
            fillPath.addQuadCurve(to: CGPoint(x: rxA, y: y0), control: CGPoint(x: midX, y: y0 - by * 0.45))
            addRightEar(to: &fillPath)
            fillPath.addQuadCurve(to: CGPoint(x: x1, y: y0 + r), control: CGPoint(x: x1, y: y0))
            fillPath.addQuadCurve(to: CGPoint(x: x1, y: y1 - r), control: CGPoint(x: x1 + bx, y: midY))
            fillPath.addQuadCurve(to: CGPoint(x: x1 - r, y: y1), control: CGPoint(x: x1, y: y1))
            fillPath.addQuadCurve(to: CGPoint(x: x0 + r, y: y1), control: CGPoint(x: midX, y: y1 + by * 0.6))
            fillPath.addQuadCurve(to: CGPoint(x: x0, y: y1 - r), control: CGPoint(x: x0, y: y1))
            fillPath.addQuadCurve(to: CGPoint(x: x0, y: y0 + r), control: CGPoint(x: x0 - bx, y: midY))
            fillPath.closeSubpath()

            if sil.innerEar {
                if !occludeLeftEar {
                    var ie = Path()
                    let iw = (lxB - lxA) * 0.24
                    ie.move(to: CGPoint(x: lxA + iw, y: y0 - 1.2))
                    ie.addQuadCurve(to: CGPoint(x: lxB - iw, y: y0 - 1.2), control: CGPoint(x: lxMid - 0.8, y: y0 - eH * 0.72))
                    ie.closeSubpath()
                    innerEars.append(ie)
                }
                if !occludeRightEar {
                    var ie = Path()
                    let iw = (rxB - rxA) * 0.24
                    ie.move(to: CGPoint(x: rxA + iw, y: y0 - 1.2))
                    ie.addQuadCurve(to: CGPoint(x: rxB - iw, y: y0 - 1.2), control: CGPoint(x: rxMid + 0.8, y: y0 - eH * 0.72))
                    ie.closeSubpath()
                    innerEars.append(ie)
                }
            }

            if brd.continuity == .breathing {
                let gapTop = max(0, (rxA - lxB) * 0.26)
                let gapBot = max(8, (W - 2 * r) * 0.22)
                var lp = Path()
                lp.move(to: CGPoint(x: lxB + gapTop, y: y0))
                lp.addLine(to: CGPoint(x: lxB, y: y0))
                addLeftEar(to: &lp, reverse: true)
                lp.addQuadCurve(to: CGPoint(x: x0, y: y0 + r), control: CGPoint(x: x0, y: y0))
                lp.addQuadCurve(to: CGPoint(x: x0, y: y1 - r), control: CGPoint(x: x0 - bx, y: midY))
                lp.addQuadCurve(to: CGPoint(x: x0 + r, y: y1), control: CGPoint(x: x0, y: y1))
                lp.addLine(to: CGPoint(x: midX - gapBot, y: y1 + by * 0.3))

                var rp = Path()
                rp.move(to: CGPoint(x: rxA - gapTop, y: y0))
                rp.addLine(to: CGPoint(x: rxA, y: y0))
                addRightEar(to: &rp)
                rp.addQuadCurve(to: CGPoint(x: x1, y: y0 + r), control: CGPoint(x: x1, y: y0))
                rp.addQuadCurve(to: CGPoint(x: x1, y: y1 - r), control: CGPoint(x: x1 + bx, y: midY))
                rp.addQuadCurve(to: CGPoint(x: x1 - r, y: y1), control: CGPoint(x: x1, y: y1))
                rp.addLine(to: CGPoint(x: midX + gapBot, y: y1 + by * 0.3))
                strokePaths = [lp, rp]
            } else {
                strokePaths = [fillPath]
            }

            if sil.whiskers {
                let wy = y0 + min(28, max(15, H * 0.45))
                whiskers.append((CGPoint(x: x0 - 5.5, y: wy - 2.6), CGPoint(x: x0 + 1.8, y: wy - 2.0)))
                whiskers.append((CGPoint(x: x0 - 5.8, y: wy + 2.8), CGPoint(x: x0 + 1.8, y: wy + 2.3)))
                whiskers.append((CGPoint(x: x1 - 1.8, y: wy - 2.0), CGPoint(x: x1 + 5.5, y: wy - 2.6)))
                whiskers.append((CGPoint(x: x1 - 1.8, y: wy + 2.3), CGPoint(x: x1 + 5.8, y: wy + 2.8)))
            }

        case .cloud, .scallop, .stamp:
            let isScallop = sil.shape == .scallop || sil.shape == .stamp
            let nTop = max(isScallop ? 4 : 3, Int(round(W / (isScallop ? 16.0 : 28.0))))
            let nSide = max(2, Int(round(H / (isScallop ? 16.0 : 24.0))))
            let puffH: CGFloat = isScallop ? 3.4 : 5.5
            fillPath.move(to: CGPoint(x: x0, y: y0 + 8))
            for i in 0..<nTop {
                let xa = x0 + W * CGFloat(i) / CGFloat(nTop)
                let xb = x0 + W * CGFloat(i + 1) / CGFloat(nTop)
                let flat = (i == 0 && occludeLeftEar) || (i == nTop - 1 && occludeRightEar)
                fillPath.addQuadCurve(
                    to: CGPoint(x: xb, y: y0 + (i == nTop - 1 ? 8 : 2)),
                    control: CGPoint(x: (xa + xb) * 0.5, y: flat ? y0 + 1 : y0 - puffH)
                )
            }
            for j in 0..<nSide {
                let ya = y0 + 8 + (H - 16) * CGFloat(j) / CGFloat(nSide)
                let yb = y0 + 8 + (H - 16) * CGFloat(j + 1) / CGFloat(nSide)
                fillPath.addQuadCurve(to: CGPoint(x: x1, y: yb), control: CGPoint(x: x1 + puffH, y: (ya + yb) * 0.5))
            }
            for i in stride(from: nTop, to: 0, by: -1) {
                let xb = x0 + W * CGFloat(i) / CGFloat(nTop)
                let xa = x0 + W * CGFloat(i - 1) / CGFloat(nTop)
                fillPath.addQuadCurve(
                    to: CGPoint(x: xa, y: y1 - (i == 1 ? 8 : 2)),
                    control: CGPoint(x: (xa + xb) * 0.5, y: y1 + puffH)
                )
            }
            for j in stride(from: nSide, to: 0, by: -1) {
                let yb = y0 + 8 + (H - 16) * CGFloat(j) / CGFloat(nSide)
                let ya = y0 + 8 + (H - 16) * CGFloat(j - 1) / CGFloat(nSide)
                fillPath.addQuadCurve(to: CGPoint(x: x0, y: ya), control: CGPoint(x: x0 - puffH, y: (ya + yb) * 0.5))
            }
            fillPath.closeSubpath()
            strokePaths = [fillPath]

        case .ticket:
            let cr = min(max(r * 0.85, 6), 18)
            fillPath.move(to: CGPoint(x: x0 + cr, y: y0))
            fillPath.addQuadCurve(to: CGPoint(x: x1 - cr, y: y0), control: CGPoint(x: midX, y: y0 - by * 0.5))
            fillPath.addQuadCurve(to: CGPoint(x: x1, y: y0 + cr), control: CGPoint(x: x1 - cr * 0.15, y: y0 + cr * 0.15))
            fillPath.addQuadCurve(to: CGPoint(x: x1, y: y1 - cr), control: CGPoint(x: x1 + bx * 0.5, y: midY))
            fillPath.addQuadCurve(to: CGPoint(x: x1 - cr, y: y1), control: CGPoint(x: x1 - cr * 0.15, y: y1 - cr * 0.15))
            fillPath.addQuadCurve(to: CGPoint(x: x0 + cr, y: y1), control: CGPoint(x: midX, y: y1 + by * 0.5))
            fillPath.addQuadCurve(to: CGPoint(x: x0, y: y1 - cr), control: CGPoint(x: x0 + cr * 0.15, y: y1 - cr * 0.15))
            fillPath.addQuadCurve(to: CGPoint(x: x0, y: y0 + cr), control: CGPoint(x: x0 - bx * 0.5, y: midY))
            fillPath.addQuadCurve(to: CGPoint(x: x0 + cr, y: y0), control: CGPoint(x: x0 + cr * 0.15, y: y0 + cr * 0.15))
            fillPath.closeSubpath()
            strokePaths = [fillPath]

        case .manuscript:
            let c = min(max(r * 0.75, 4), 14)
            fillPath.move(to: CGPoint(x: x0 + c, y: y0))
            fillPath.addQuadCurve(to: CGPoint(x: x1 - c, y: y0), control: CGPoint(x: midX, y: y0 - by * 0.5))
            fillPath.addLine(to: CGPoint(x: x1, y: y0 + c))
            fillPath.addQuadCurve(to: CGPoint(x: x1, y: y1 - c), control: CGPoint(x: x1 + bx * 0.5, y: midY))
            fillPath.addLine(to: CGPoint(x: x1 - c, y: y1))
            fillPath.addQuadCurve(to: CGPoint(x: x0 + c, y: y1), control: CGPoint(x: midX, y: y1 + by * 0.5))
            fillPath.addLine(to: CGPoint(x: x0, y: y1 - c))
            fillPath.addQuadCurve(to: CGPoint(x: x0, y: y0 + c), control: CGPoint(x: x0 - bx * 0.5, y: midY))
            fillPath.closeSubpath()
            strokePaths = [fillPath]

            if brd.doubleLine {
                let ins: CGFloat = 3.2
                let ic = max(2, c - 1.5)
                var sr = Path()
                sr.move(to: CGPoint(x: x0 + ins + ic, y: y0 + ins))
                sr.addLine(to: CGPoint(x: x0 + ins, y: y0 + ins + ic))
                sr.addLine(to: CGPoint(x: x0 + ins, y: y1 - ins - ic * 2))
                sr.move(to: CGPoint(x: x1 - ins - ic * 2.5, y: y1 - ins))
                sr.addLine(to: CGPoint(x: x1 - ins - ic, y: y1 - ins))
                sr.addLine(to: CGPoint(x: x1 - ins, y: y1 - ins - ic))
                sr.addLine(to: CGPoint(x: x1 - ins, y: y0 + ins + ic * 2))
                secondaryRules.append(sr)
            }

        case .rounded, .chick, .crown, .ribbon, .catPaw, .loafCat, .loafCorgi:
            fillPath.move(to: CGPoint(x: x0 + r, y: y0))
            fillPath.addQuadCurve(to: CGPoint(x: x1 - r, y: y0), control: CGPoint(x: midX, y: y0 - by))
            fillPath.addQuadCurve(to: CGPoint(x: x1, y: y0 + r), control: CGPoint(x: x1, y: y0))
            fillPath.addQuadCurve(to: CGPoint(x: x1, y: y1 - r), control: CGPoint(x: x1 + bx, y: midY))
            fillPath.addQuadCurve(to: CGPoint(x: x1 - r, y: y1), control: CGPoint(x: x1, y: y1))
            if sil.tail != .none {
                if isSender {
                    let tx = max(x0 + r + 14, x1 - r - 4)
                    fillPath.addLine(to: CGPoint(x: tx + 6, y: y1))
                    fillPath.addQuadCurve(to: CGPoint(x: tx + 13, y: y1 + 8.5), control: CGPoint(x: tx + 10, y: y1 + 8))
                    fillPath.addQuadCurve(to: CGPoint(x: tx - 2, y: y1), control: CGPoint(x: tx + 4, y: y1 + 7))
                } else {
                    let tx = min(x1 - r - 14, x0 + r + 4)
                    fillPath.addQuadCurve(to: CGPoint(x: tx + 2, y: y1), control: CGPoint(x: midX, y: y1 + by))
                    fillPath.addQuadCurve(to: CGPoint(x: tx - 13, y: y1 + 8.5), control: CGPoint(x: tx - 4, y: y1 + 7))
                    fillPath.addQuadCurve(to: CGPoint(x: tx - 6, y: y1), control: CGPoint(x: tx - 10, y: y1 + 8))
                }
            }
            fillPath.addQuadCurve(to: CGPoint(x: x0 + r, y: y1), control: CGPoint(x: midX, y: y1 + by))
            fillPath.addQuadCurve(to: CGPoint(x: x0, y: y1 - r), control: CGPoint(x: x0, y: y1))
            fillPath.addQuadCurve(to: CGPoint(x: x0, y: y0 + r), control: CGPoint(x: x0 - bx, y: midY))
            fillPath.addQuadCurve(to: CGPoint(x: x0 + r, y: y0), control: CGPoint(x: x0, y: y0))
            fillPath.closeSubpath()

            if brd.continuity == .breathing {
                let gapX = max(8, (W - 2 * r) * 0.24)
                var lp = Path()
                lp.move(to: CGPoint(x: midX - gapX, y: y0 - by * 0.5))
                lp.addLine(to: CGPoint(x: x0 + r, y: y0))
                lp.addQuadCurve(to: CGPoint(x: x0, y: y0 + r), control: CGPoint(x: x0, y: y0))
                lp.addQuadCurve(to: CGPoint(x: x0, y: y1 - r), control: CGPoint(x: x0 - bx, y: midY))
                lp.addQuadCurve(to: CGPoint(x: x0 + r, y: y1), control: CGPoint(x: x0, y: y1))
                lp.addLine(to: CGPoint(x: midX - gapX, y: y1 + by * 0.5))

                var rp = Path()
                rp.move(to: CGPoint(x: midX + gapX, y: y0 - by * 0.5))
                rp.addLine(to: CGPoint(x: x1 - r, y: y0))
                rp.addQuadCurve(to: CGPoint(x: x1, y: y0 + r), control: CGPoint(x: x1, y: y0))
                rp.addQuadCurve(to: CGPoint(x: x1, y: y1 - r), control: CGPoint(x: x1 + bx, y: midY))
                rp.addQuadCurve(to: CGPoint(x: x1 - r, y: y1), control: CGPoint(x: x1, y: y1))
                rp.addLine(to: CGPoint(x: midX + gapX, y: y1 + by * 0.5))
                strokePaths = [lp, rp]
            } else {
                strokePaths = [fillPath]
            }
        }

        return FlexBubbleGeometry(
            fillPath: fillPath,
            strokePaths: strokePaths,
            innerEars: innerEars,
            whiskers: whiskers,
            secondaryRules: secondaryRules
        )
    }
}

/// Background Canvas View rendering the parametric silhouette, destinationOut charm knockout, and corner charms.
public struct FlexBubbleBackground: View {
    public var recipe: FlexBubbleRecipe
    public var isSender: Bool
    public var mirrorForSender: Bool

    private let margin: CGFloat = 24

    public init(recipe: FlexBubbleRecipe, isSender: Bool = false, mirrorForSender: Bool = true) {
        self.recipe = recipe
        self.isSender = isSender
        self.mirrorForSender = mirrorForSender
    }

    public var body: some View {
        GeometryReader { geo in
            let boxW = max(44, geo.size.width)
            let boxH = max(34, geo.size.height)
            Canvas { ctx, _ in
                let boxRect = CGRect(x: margin, y: margin, width: boxW, height: boxH)
                let mirrored = isSender && mirrorForSender
                let tlID = mirrored ? recipe.charms.topRight : recipe.charms.topLeft
                let trID = mirrored ? recipe.charms.topLeft : recipe.charms.topRight
                let blID = mirrored ? recipe.charms.bottomRight : recipe.charms.bottomLeft
                let brID = mirrored ? recipe.charms.bottomLeft : recipe.charms.bottomRight

                let geom = FlexBubbleGeometry.build(
                    in: boxRect,
                    recipe: recipe,
                    occludeLeftEar: FlexBubbleRecipe.Charms.occludesTopCorner(tlID),
                    occludeRightEar: FlexBubbleRecipe.Charms.occludesTopCorner(trID),
                    isSender: isSender
                )

                // 1. Fill Layer (with optional soft jelly drop shadow for borderless / plush bubbles)
                if recipe.fill.enabled {
                    let c1 = Color.fromHex(recipe.fill.color, opacity: recipe.fill.opacity)
                    let c2 = Color.fromHex(recipe.fill.secondaryColor ?? recipe.fill.color, opacity: recipe.fill.opacity)
                    let useShadow = recipe.fill.softShadow ?? (!recipe.border.enabled)
                    ctx.drawLayer { fillLayer in
                        if useShadow {
                            fillLayer.addFilter(.shadow(color: Color.black.opacity(recipe.border.enabled ? 0.05 : 0.09), radius: recipe.border.enabled ? 3.5 : 5.5, x: 0, y: 2.5))
                        }
                        switch recipe.fill.style {
                        case .blush:
                            let center = CGPoint(x: boxRect.midX, y: boxRect.midY)
                            let rad = max(boxW, boxH) * 0.68
                            fillLayer.fill(
                                geom.fillPath,
                                with: .radialGradient(
                                    Gradient(colors: [Color.white.opacity(recipe.fill.opacity * 0.92), c1, c2]),
                                    center: center,
                                    startRadius: 2,
                                    endRadius: rad
                                )
                            )
                        case .linear:
                            fillLayer.fill(
                                geom.fillPath,
                                with: .linearGradient(
                                    Gradient(colors: [c1, c2]),
                                    startPoint: CGPoint(x: boxRect.minX, y: boxRect.minY),
                                    endPoint: CGPoint(x: boxRect.maxX, y: boxRect.maxY)
                                )
                            )
                        case .silverSheen:
                            fillLayer.fill(
                                geom.fillPath,
                                with: .linearGradient(
                                    Gradient(colors: [c1, Color.white.opacity(recipe.fill.opacity * 0.98), c2, c1]),
                                    startPoint: CGPoint(x: boxRect.minX, y: boxRect.minY),
                                    endPoint: CGPoint(x: boxRect.maxX, y: boxRect.maxY)
                                )
                            )
                        case .solid, .paper:
                            fillLayer.fill(geom.fillPath, with: .color(c1))
                        }
                    }
                }

                // Inner ear blush
                let ieColor = Color.fromHex(recipe.silhouette.innerEarColor, opacity: 0.85)
                for ie in geom.innerEars {
                    ctx.fill(ie, with: .color(ieColor))
                }

                // Active corner charms list
                let cornerSlots: [(String, CGPoint)] = [
                    (tlID, CGPoint(x: boxRect.minX, y: boxRect.minY)),
                    (trID, CGPoint(x: boxRect.maxX, y: boxRect.minY)),
                    (blID, CGPoint(x: boxRect.minX, y: boxRect.maxY)),
                    (brID, CGPoint(x: boxRect.maxX, y: boxRect.maxY))
                ]

                // 2. Border Layer inside isolated transparency sublayer so active charms punch a clean destinationOut halo!
                if recipe.border.enabled {
                    ctx.drawLayer { layer in
                        let sc1 = Color.fromHex(recipe.border.color, opacity: recipe.border.opacity)
                        let sc2 = Color.fromHex(recipe.border.secondaryColor ?? recipe.border.color, opacity: recipe.border.opacity)
                        let shading = GraphicsContext.Shading.linearGradient(
                            Gradient(colors: [sc1, sc2, sc1]),
                            startPoint: CGPoint(x: boxRect.minX, y: boxRect.minY),
                            endPoint: CGPoint(x: boxRect.maxX, y: boxRect.maxY)
                        )

                        let dash: [CGFloat]
                        switch recipe.border.continuity {
                        case .solid, .breathing:
                            dash = []
                        case .dotted:
                            dash = [0.2, max(4.5, recipe.border.width * 2.55)]
                        case .dashed:
                            dash = [max(4, recipe.border.width * 2.8), max(3.5, recipe.border.width * 2.2)]
                        case .inkBroken:
                            dash = [26, 3.5, 11, 2.8, 38, 4.2, 7, 2.5, 19, 3.2]
                        }
                        let strokeStyle = StrokeStyle(lineWidth: recipe.border.width, lineCap: .round, lineJoin: .round, dash: dash)

                        for sp in geom.strokePaths {
                            layer.stroke(sp, with: shading, style: strokeStyle)
                        }
                        for (p1, p2) in geom.whiskers {
                            var wp = Path()
                            wp.move(to: p1); wp.addLine(to: p2)
                            layer.stroke(wp, with: shading, style: StrokeStyle(lineWidth: max(1.5, recipe.border.width * 0.92), lineCap: .round))
                        }
                        for sr in geom.secondaryRules {
                            layer.stroke(sr, with: .color(sc2.opacity(0.52)), style: StrokeStyle(lineWidth: max(0.5, recipe.border.width * 0.52), lineCap: .round, dash: [16, 3, 6, 2.5]))
                        }

                        // Knockout halo under active charms! Removing any charm ("none") skips knockout, leaving underlying frame 100% intact!
                        layer.blendMode = .destinationOut
                        for (cid, anchor) in cornerSlots where cid != "none" {
                            let haloRect = CGRect(x: anchor.x - 14, y: anchor.y - 13, width: 28, height: 26)
                            layer.fill(Path(ellipseIn: haloRect), with: .color(.black))
                        }
                    }
                }

                // 3. Vector Corner Charms Layer
                let mainStroke = Color.fromHex(recipe.border.color)
                let accent = Color.fromHex(recipe.border.secondaryColor ?? recipe.silhouette.innerEarColor)
                for (cid, anchor) in cornerSlots where cid != "none" {
                    Self.drawCharm(id: cid, at: anchor, in: &ctx, stroke: mainStroke, accent: accent, bg: Color.fromHex(recipe.fill.color))
                }
            }
            .frame(width: boxW + margin * 2, height: boxH + margin * 2)
            .offset(x: -margin, y: -margin)
            .allowsHitTesting(false)
        }
    }

    private static func drawCharm(
        id: String,
        at anchor: CGPoint,
        in ctx: inout GraphicsContext,
        stroke: Color,
        accent: Color,
        bg: Color
    ) {
        ctx.drawLayer { c in
            c.translateBy(x: anchor.x, y: anchor.y)
            switch id {
            case "sleeping-kitty", "mochi-wink-cat":
                var body = Path()
                body.addRoundedRect(in: CGRect(x: -13, y: -10, width: 26, height: 18), cornerSize: CGSize(width: 9, height: 9))
                body.move(to: CGPoint(x: -11, y: -7))
                body.addQuadCurve(to: CGPoint(x: -4, y: -10), control: CGPoint(x: -9, y: -15))
                body.move(to: CGPoint(x: 4, y: -10))
                body.addQuadCurve(to: CGPoint(x: 11, y: -7), control: CGPoint(x: 9, y: -15))
                c.fill(body, with: .color(.white))
                c.stroke(body, with: .color(stroke), style: StrokeStyle(lineWidth: 1.7, lineCap: .round, lineJoin: .round))
                var eyes = Path()
                eyes.move(to: CGPoint(x: -6, y: -1)); eyes.addLine(to: CGPoint(x: -3, y: -0.5))
                eyes.move(to: CGPoint(x: 3, y: -0.5)); eyes.addLine(to: CGPoint(x: 6, y: -1))
                c.stroke(eyes, with: .color(stroke), style: StrokeStyle(lineWidth: 1.5, lineCap: .round))

            case "mini-fish":
                var fish = Path()
                fish.move(to: CGPoint(x: -11, y: 0))
                fish.addQuadCurve(to: CGPoint(x: 5, y: -3), control: CGPoint(x: -3, y: -8))
                fish.addLine(to: CGPoint(x: 11, y: -6))
                fish.addLine(to: CGPoint(x: 10, y: 0))
                fish.addLine(to: CGPoint(x: 11, y: 6))
                fish.addLine(to: CGPoint(x: 5, y: 3))
                fish.addQuadCurve(to: CGPoint(x: -11, y: 0), control: CGPoint(x: -3, y: 8))
                fish.closeSubpath()
                c.fill(fish, with: .color(.white))
                c.stroke(fish, with: .color(stroke), style: StrokeStyle(lineWidth: 1.65, lineJoin: .round))

            case "hanging-star", "twin-stars":
                if id == "hanging-star" {
                    var thread = Path()
                    thread.move(to: CGPoint(x: 0, y: -6)); thread.addLine(to: CGPoint(x: 0, y: 5))
                    c.stroke(thread, with: .color(stroke), style: StrokeStyle(lineWidth: 1.3, lineCap: .round, dash: [2, 2]))
                }
                let cy: CGFloat = id == "hanging-star" ? 11 : 0
                var star = Path()
                for i in 0..<10 {
                    let ang = CGFloat(i) * .pi / 5.0 - .pi / 2.0
                    let rad: CGFloat = (i % 2 == 0) ? 8.5 : 4.2
                    let pt = CGPoint(x: cos(ang) * rad, y: cy + sin(ang) * rad)
                    if i == 0 { star.move(to: pt) } else { star.addLine(to: pt) }
                }
                star.closeSubpath()
                c.fill(star, with: .color(Color(red: 1.0, green: 0.96, blue: 0.84)))
                c.stroke(star, with: .color(stroke), style: StrokeStyle(lineWidth: 1.55, lineJoin: .round))

            case "juicy-strawberry":
                var berry = Path()
                berry.move(to: CGPoint(x: 0, y: -7))
                berry.addCurve(to: CGPoint(x: 0, y: 10), control1: CGPoint(x: 11, y: -7), control2: CGPoint(x: 9, y: 7))
                berry.addCurve(to: CGPoint(x: 0, y: -7), control1: CGPoint(x: -9, y: 7), control2: CGPoint(x: -11, y: -7))
                c.fill(berry, with: .color(Color(red: 1.0, green: 0.72, blue: 0.78)))
                c.stroke(berry, with: .color(stroke), style: StrokeStyle(lineWidth: 1.55, lineJoin: .round))
                var calyx = Path()
                calyx.move(to: CGPoint(x: -6, y: -7)); calyx.addLine(to: CGPoint(x: 0, y: -4)); calyx.addLine(to: CGPoint(x: 6, y: -7))
                c.stroke(calyx, with: .color(stroke), style: StrokeStyle(lineWidth: 1.4, lineCap: .round, lineJoin: .round))

            case "crescent-pillow":
                var moon = Path()
                moon.addArc(center: .zero, radius: 9.5, startAngle: .degrees(35), endAngle: .degrees(315), clockwise: false)
                moon.addQuadCurve(to: CGPoint(x: cos(35 * .pi / 180) * 9.5, y: sin(35 * .pi / 180) * 9.5), control: CGPoint(x: -2, y: -1))
                c.fill(moon, with: .color(Color(red: 1.0, green: 0.95, blue: 0.80)))
                c.stroke(moon, with: .color(stroke), style: StrokeStyle(lineWidth: 1.5, lineCap: .round, lineJoin: .round))

            case "bubble-shell":
                var shell = Path()
                shell.move(to: CGPoint(x: 0, y: 8))
                shell.addCurve(to: CGPoint(x: -10, y: -2), control1: CGPoint(x: -6, y: 8), control2: CGPoint(x: -10, y: 3))
                shell.addCurve(to: CGPoint(x: 10, y: -2), control1: CGPoint(x: -10, y: -10), control2: CGPoint(x: 10, y: -10))
                shell.addCurve(to: CGPoint(x: 0, y: 8), control1: CGPoint(x: 10, y: 3), control2: CGPoint(x: 6, y: 8))
                c.fill(shell, with: .color(.white))
                c.stroke(shell, with: .color(stroke), style: StrokeStyle(lineWidth: 1.5, lineJoin: .round))
                let pearl = Path(ellipseIn: CGRect(x: -2.8, y: 0.5, width: 5.6, height: 5.6))
                c.fill(pearl, with: .color(accent))

            case "sprout-leaf":
                var stem = Path()
                stem.move(to: CGPoint(x: 0, y: 7)); stem.addQuadCurve(to: CGPoint(x: 0, y: -3), control: CGPoint(x: 1, y: 2))
                c.stroke(stem, with: .color(stroke), style: StrokeStyle(lineWidth: 1.6, lineCap: .round))
                let leafL = Path(ellipseIn: CGRect(x: -10, y: -8, width: 9.5, height: 6))
                let leafR = Path(ellipseIn: CGRect(x: 0.5, y: -8, width: 9.5, height: 6))
                c.fill(leafL, with: .color(Color(red: 0.82, green: 0.94, blue: 0.76)))
                c.fill(leafR, with: .color(Color(red: 0.82, green: 0.94, blue: 0.76)))
                c.stroke(leafL, with: .color(stroke), style: StrokeStyle(lineWidth: 1.4))
                c.stroke(leafR, with: .color(stroke), style: StrokeStyle(lineWidth: 1.4))

            case "mini-gears":
                let g1 = Path(ellipseIn: CGRect(x: -9.5, y: -9.5, width: 14, height: 14))
                let g2 = Path(ellipseIn: CGRect(x: 1.5, y: 0.5, width: 9, height: 9))
                c.fill(g1, with: .color(bg))
                c.stroke(g1, with: .color(stroke), style: StrokeStyle(lineWidth: 1.35, dash: [2.4, 1.8]))
                c.fill(g2, with: .color(bg))
                c.stroke(g2, with: .color(accent), style: StrokeStyle(lineWidth: 1.25, dash: [2.0, 1.6]))

            case "pearl-tassel":
                var cord = Path()
                cord.move(to: CGPoint(x: 0, y: -5)); cord.addLine(to: CGPoint(x: 0, y: 12))
                c.stroke(cord, with: .color(accent), style: StrokeStyle(lineWidth: 1.2, lineCap: .round))
                let p1 = Path(ellipseIn: CGRect(x: -3.5, y: -4, width: 7, height: 7))
                let p2 = Path(ellipseIn: CGRect(x: -2.8, y: 4.5, width: 5.6, height: 5.6))
                c.fill(p1, with: .color(.white)); c.stroke(p1, with: .color(stroke), style: StrokeStyle(lineWidth: 1.2))
                c.fill(p2, with: .color(.white)); c.stroke(p2, with: .color(stroke), style: StrokeStyle(lineWidth: 1.1))

            case "crescent-orbit", "brass-telescope", "mini-harp", "astrolabe-corner":
                let ring = Path(ellipseIn: CGRect(x: -9, y: -9, width: 18, height: 18))
                c.fill(ring, with: .color(bg))
                c.stroke(ring, with: .color(stroke), style: StrokeStyle(lineWidth: 1.15, lineCap: .round, dash: [14, 2.5, 8, 2]))
                var hands = Path()
                hands.move(to: .zero); hands.addLine(to: CGPoint(x: 4.5, y: -3.2))
                hands.move(to: .zero); hands.addLine(to: CGPoint(x: -2.0, y: -5.2))
                c.stroke(hands, with: .color(accent), style: StrokeStyle(lineWidth: 1.1, lineCap: .round))

            default:
                let badge = Path(ellipseIn: CGRect(x: -9, y: -9, width: 18, height: 18))
                c.fill(badge, with: .color(.white))
                c.stroke(badge, with: .color(stroke), style: StrokeStyle(lineWidth: 1.5))
                let core = Path(ellipseIn: CGRect(x: -4, y: -4, width: 8, height: 8))
                c.fill(core, with: .color(accent))
            }
        }
    }
}

/// ViewModifier to turn any SwiftUI Text or content view into a customizable FlexBubble!
public struct FlexBubbleModifier: ViewModifier {
    public var recipe: FlexBubbleRecipe
    public var isSender: Bool
    public var mirrorForSender: Bool

    public func body(content: Content) -> some View {
        content
            .foregroundStyle(Color.fromHex(recipe.text.color))
            .padding(recipe.resolvedPadding(isSender: isSender, mirrorForSender: mirrorForSender))
            .frame(minWidth: 44, minHeight: recipe.resolvedMinHeight)
            .background {
                FlexSharedBubbleBackground(recipe: recipe, isSender: isSender, mirrorForSender: mirrorForSender)
            }
    }
}

extension View {
    public func flexBubble(
        _ recipe: FlexBubbleRecipe,
        isSender: Bool = false,
        mirrorForSender: Bool = true
    ) -> some View {
        modifier(FlexBubbleModifier(recipe: recipe, isSender: isSender, mirrorForSender: mirrorForSender))
    }
}
