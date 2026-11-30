import SwiftUI
import NitroEngine

/// The Tailor card art (ui.js skinSvg/trailSvg/flameSvg, L1650-1732),
/// drawn into a GraphicsContext in the SVGs' 40x64 space so the same code
/// serves the cards, the loadout chips, the home rocket and the flybys.
enum GearArt {
    static let box = CGSize(width: 40, height: 64)

    /// Maps the 40x64 art box into `rect` (aspect fit, centred).
    static func transform(fitting rect: CGRect) -> CGAffineTransform {
        let scale = min(rect.width / box.width, rect.height / box.height)
        let w = box.width * scale, h = box.height * scale
        let dx = rect.minX + (rect.width - w) / 2
        let dy = rect.minY + (rect.height - h) / 2
        return CGAffineTransform(translationX: dx, y: dy).scaledBy(x: scale, y: scale)
    }

    // MARK: Paths shared by the three previews

    static let nozzle: Path = {
        var p = Path()
        p.move(to: CGPoint(x: 13, y: 4)); p.addLine(to: CGPoint(x: 27, y: 4))
        p.addLine(to: CGPoint(x: 29, y: 10)); p.addLine(to: CGPoint(x: 11, y: 10)); p.closeSubpath()
        return p
    }()

    private static func polygon(_ pts: [(CGFloat, CGFloat)]) -> Path {
        var p = Path()
        for (i, pt) in pts.enumerated() {
            if i == 0 { p.move(to: CGPoint(x: pt.0, y: pt.1)) } else { p.addLine(to: CGPoint(x: pt.0, y: pt.1)) }
        }
        p.closeSubpath()
        return p
    }

    private static func color(_ css: CSSColor) -> Color { Color(css) }

    // MARK: skinSvg (ui.js:1712-1732)

    static func drawSkin(_ skin: Skin, in ctx: inout GraphicsContext, rect: CGRect) {
        if skin.shape == .sleigh {
            drawSantaSleigh(in: &ctx, rect: rect)
            return
        }
        let t = transform(fitting: rect)
        let hull = skin.hull ?? ["#94a3b8", "#f1f5f9", "#e2e8f0", "#64748b"]
        let win = (skin.window ?? ["#e0f2fe", "#67e8f9", "#0e7490"])[1]
        let gradStops: [CSSColor]? = skin.accentGradient ?? (skin.animated ? ["#f472b6", "#a855f7", "#22d3ee"] : nil)

        func accentShading() -> GraphicsContext.Shading {
            if let stops = gradStops {
                return .linearGradient(Gradient(colors: stops.map(color)),
                                       startPoint: CGPoint(x: 0, y: 0).applying(t),
                                       endPoint: CGPoint(x: 0, y: 64).applying(t))
            }
            return .color(color(skin.accent))
        }

        // Fins
        ctx.fill(polygon([(12, 34), (3, 52), (13, 48)]).applying(t), with: accentShading())
        ctx.fill(polygon([(28, 34), (37, 52), (27, 48)]).applying(t), with: accentShading())
        // Body
        var body = Path()
        body.move(to: CGPoint(x: 12, y: 48)); body.addLine(to: CGPoint(x: 12, y: 22))
        body.addQuadCurve(to: CGPoint(x: 20, y: 4), control: CGPoint(x: 12, y: 6))
        body.addQuadCurve(to: CGPoint(x: 28, y: 22), control: CGPoint(x: 28, y: 6))
        body.addLine(to: CGPoint(x: 28, y: 48)); body.closeSubpath()
        let bodyT = body.applying(t)
        ctx.fill(bodyT, with: .color(color(hull[1])))
        ctx.stroke(bodyT, with: .color(.white), lineWidth: 0.8 * t.a)
        // Nose
        var nose = Path()
        nose.move(to: CGPoint(x: 12.5, y: 18))
        nose.addQuadCurve(to: CGPoint(x: 20, y: 4), control: CGPoint(x: 13, y: 7))
        nose.addQuadCurve(to: CGPoint(x: 27.5, y: 18), control: CGPoint(x: 27, y: 7))
        nose.addQuadCurve(to: CGPoint(x: 12.5, y: 18), control: CGPoint(x: 20, y: 13))
        nose.closeSubpath()
        ctx.fill(nose.applying(t), with: accentShading())
        // Stripe
        ctx.fill(Path(CGRect(x: 12, y: 38, width: 16, height: 3.5)).applying(t), with: accentShading())
        // Window
        let window = Path(ellipseIn: CGRect(x: 20 - 4.6, y: 26 - 4.6, width: 9.2, height: 9.2)).applying(t)
        ctx.fill(window, with: .color(color(win)))
        ctx.stroke(window, with: .color(Color(css: "#cbd5e1")), lineWidth: 1.6 * t.a)
        // Engine + flame
        ctx.fill(polygon([(14, 48), (26, 48), (28, 53), (12, 53)]).applying(t), with: .color(Color(css: "#475569")))
        var flame = Path()
        flame.move(to: CGPoint(x: 16, y: 54))
        flame.addQuadCurve(to: CGPoint(x: 24, y: 54), control: CGPoint(x: 20, y: 63))
        flame.addQuadCurve(to: CGPoint(x: 16, y: 54), control: CGPoint(x: 20, y: 57))
        flame.closeSubpath()
        ctx.fill(flame.applying(t), with: .color(Color(css: "#fb923c")))
    }

    // MARK: santaSleighSvg / reindeerSvg (ui.js)

    /// One reindeer seen from above, heading up the card (ui.js reindeerSvg).
    private static func drawReindeer(cx: CGFloat, cy: CGFloat, size s: CGFloat, redNose: Bool,
                                     in ctx: inout GraphicsContext, t: CGAffineTransform) {
        func circle(_ x: CGFloat, _ y: CGFloat, _ r: CGFloat) -> Path {
            Path(ellipseIn: CGRect(x: x - r, y: y - r, width: 2 * r, height: 2 * r)).applying(t)
        }
        var legs = Path()
        var antlers = Path()
        for side in [CGFloat(-1), 1] {
            legs.move(to: CGPoint(x: cx + side * 0.12 * s, y: cy - 0.2 * s))
            legs.addLine(to: CGPoint(x: cx + side * 0.3 * s, y: cy - 0.36 * s))
            legs.move(to: CGPoint(x: cx + side * 0.12 * s, y: cy + 0.2 * s))
            legs.addLine(to: CGPoint(x: cx + side * 0.3 * s, y: cy + 0.4 * s))
            antlers.move(to: CGPoint(x: cx + side * 0.08 * s, y: cy - 0.56 * s))
            antlers.addLine(to: CGPoint(x: cx + side * 0.28 * s, y: cy - 0.72 * s))
            antlers.move(to: CGPoint(x: cx + side * 0.18 * s, y: cy - 0.64 * s))
            antlers.addLine(to: CGPoint(x: cx + side * 0.33 * s, y: cy - 0.58 * s))
        }
        ctx.stroke(legs.applying(t), with: .color(Color(css: "#5b3a1e")),
                   style: StrokeStyle(lineWidth: max(1, s * 0.09) * t.a, lineCap: .round))
        let body = Path(ellipseIn: CGRect(x: cx - 0.2 * s, y: cy - 0.4 * s, width: 0.4 * s, height: 0.8 * s)).applying(t)
        ctx.fill(body, with: .color(Color(css: "#8b5a2b")))
        ctx.fill(circle(cx, cy + 0.4 * s, 0.07 * s), with: .color(Color(css: "#f8fafc")))
        ctx.stroke(antlers.applying(t), with: .color(Color(css: "#e7cfa3")),
                   style: StrokeStyle(lineWidth: max(1, s * 0.07) * t.a, lineCap: .round))
        ctx.fill(circle(cx, cy - 0.5 * s, 0.15 * s), with: .color(Color(css: "#a9744a")))
        ctx.fill(circle(cx, cy - 0.66 * s, max(1, 0.06 * s)), with: .color(Color(css: redNose ? "#ef4444" : "#3f2a1a")))
    }

    /// The Santa Sleigh skin's card art: the game's sleigh in the 40x64 card
    /// space (ship centre (20, 32), 17 units per ship radius).
    static func drawSantaSleigh(in ctx: inout GraphicsContext, rect: CGRect) {
        let t = transform(fitting: rect)
        func circle(_ x: CGFloat, _ y: CGFloat, _ r: CGFloat) -> Path {
            Path(ellipseIn: CGRect(x: x - r, y: y - r, width: 2 * r, height: 2 * r)).applying(t)
        }
        // Reins
        var reins = Path()
        reins.move(to: CGPoint(x: 14.9, y: 35.4)); reins.addLine(to: CGPoint(x: 13.5, y: 24.9))
        reins.addLine(to: CGPoint(x: 20, y: 11.6)); reins.addLine(to: CGPoint(x: 26.5, y: 24.9))
        reins.addLine(to: CGPoint(x: 25.1, y: 35.4))
        ctx.stroke(reins.applying(t), with: .color(Color(css: "#fbbf24")), lineWidth: 0.9 * t.a)
        // Rudolph out front, a pair behind him
        drawReindeer(cx: 20, cy: 11.6, size: 15.3, redNose: true, in: &ctx, t: t)
        drawReindeer(cx: 13.5, cy: 24.9, size: 14.45, redNose: false, in: &ctx, t: t)
        drawReindeer(cx: 26.5, cy: 24.9, size: 14.45, redNose: false, in: &ctx, t: t)
        // Runners
        var runners = Path()
        for (edge, curl, strut) in [(CGFloat(6.7), CGFloat(11.5), CGFloat(9.8)), (33.3, 28.5, 30.2)] {
            runners.move(to: CGPoint(x: edge, y: 52.4)); runners.addLine(to: CGPoint(x: edge, y: 37.1))
            runners.addQuadCurve(to: CGPoint(x: curl, y: 32), control: CGPoint(x: edge, y: 32.3))
            runners.move(to: CGPoint(x: edge, y: 40.5)); runners.addLine(to: CGPoint(x: strut, y: 40.5))
            runners.move(to: CGPoint(x: edge, y: 48.2)); runners.addLine(to: CGPoint(x: strut, y: 48.2))
        }
        ctx.stroke(runners.applying(t), with: .color(Color(css: "#fde68a")),
                   style: StrokeStyle(lineWidth: 1.5 * t.a, lineCap: .round))
        // Sleigh body
        var body = Path()
        body.move(to: CGPoint(x: 9.8, y: 51)); body.addLine(to: CGPoint(x: 9.8, y: 38.8))
        body.addQuadCurve(to: CGPoint(x: 20, y: 33.4), control: CGPoint(x: 9.8, y: 33.4))
        body.addQuadCurve(to: CGPoint(x: 30.2, y: 38.8), control: CGPoint(x: 30.2, y: 33.4))
        body.addLine(to: CGPoint(x: 30.2, y: 51)); body.closeSubpath()
        let bodyT = body.applying(t)
        ctx.fill(bodyT, with: .color(Color(css: "#dc2626")))
        ctx.stroke(bodyT, with: .color(Color(css: "#fbbf24")), lineWidth: 0.9 * t.a)
        // Sack of presents and its gold tie
        ctx.fill(circle(20, 47, 5.1), with: .color(Color(css: "#15803d")))
        ctx.stroke(circle(20, 47, 5.1), with: .color(Color(css: "#14532d")), lineWidth: 0.6 * t.a)
        ctx.fill(circle(20, 43.2, 1), with: .color(Color(css: "#fbbf24")))
        // Santa: shoulders, mittens, beard, hat brim, hat, pom-pom
        let shoulders = Path(ellipseIn: CGRect(x: 20 - 6.8, y: 39.1 - 4.1, width: 13.6, height: 8.2)).applying(t)
        ctx.fill(shoulders, with: .color(Color(css: "#dc2626")))
        ctx.stroke(shoulders, with: .color(.white), lineWidth: 0.6 * t.a)
        ctx.fill(circle(13.9, 36.1, 1.4), with: .color(Color(css: "#166534")))
        ctx.fill(circle(26.1, 36.1, 1.4), with: .color(Color(css: "#166534")))
        ctx.fill(circle(20, 37.1, 2.9), with: .color(Color(css: "#f8fafc")))
        ctx.fill(circle(20, 39.1, 3.6), with: .color(Color(css: "#f8fafc")))
        ctx.fill(circle(20, 39.1, 2.55), with: .color(Color(css: "#ef4444")))
        ctx.fill(circle(21.7, 40.5, 1.2), with: .color(Color(css: "#f8fafc")))
        // Flame
        var flame = Path()
        flame.move(to: CGPoint(x: 16, y: 52.5))
        flame.addQuadCurve(to: CGPoint(x: 24, y: 52.5), control: CGPoint(x: 20, y: 62))
        flame.addQuadCurve(to: CGPoint(x: 16, y: 52.5), control: CGPoint(x: 20, y: 56))
        flame.closeSubpath()
        ctx.fill(flame.applying(t), with: .color(Color(css: "#fb923c")))
    }

    // MARK: trailSvg (ui.js:1692-1710)

    static func drawTrail(_ trail: Trail, in ctx: inout GraphicsContext, rect: CGRect) {
        let t = transform(fitting: rect)
        ctx.fill(nozzle.applying(t), with: .color(Color(css: "#475569")))
        let ys: [CGFloat] = [16, 26, 36, 46, 56]
        let n = trail.colors.count
        for (i, y) in ys.enumerated() {
            let r = 4.5 - CGFloat(i) * 0.6
            let cx: CGFloat = 20 + (i % 2 == 1 ? 2.5 : -2.5)
            let dot = Path(ellipseIn: CGRect(x: cx - r, y: y - r, width: 2 * r, height: 2 * r)).applying(t)
            ctx.fill(dot, with: .color(color(trail.colors[i % n]).opacity(1 - Double(i) * 0.14)))
            if trail.count > 1 {
                let r2 = r * 0.6
                let cx2: CGFloat = 20 + (i % 2 == 1 ? -4 : 4)
                let dot2 = Path(ellipseIn: CGRect(x: cx2 - r2, y: y + 4 - r2, width: 2 * r2, height: 2 * r2)).applying(t)
                ctx.fill(dot2, with: .color(color(trail.colors[(i + 1) % n]).opacity(0.8 - Double(i) * 0.13)))
            }
        }
    }

    // MARK: flameSvg (ui.js:1650-1689)

    static func drawFlame(_ flame: Flame, in ctx: inout GraphicsContext, rect: CGRect) {
        let t = transform(fitting: rect)
        ctx.fill(nozzle.applying(t), with: .color(Color(css: "#475569")))
        func circle(_ cx: CGFloat, _ cy: CGFloat, _ r: CGFloat) -> Path {
            Path(ellipseIn: CGRect(x: cx - r, y: cy - r, width: 2 * r, height: 2 * r)).applying(t)
        }
        switch flame.style {
        case .rings:
            let rc = flame.ringColors ?? ["#fb923c", "#fbbf24", "#fde68a"]
            ctx.stroke(circle(20, 22, 9), with: .color(color(rc[0])), lineWidth: 3 * t.a)
            ctx.stroke(circle(20, 40, 6.5), with: .color(color(rc[1 % rc.count]).opacity(0.75)), lineWidth: 2.5 * t.a)
            ctx.stroke(circle(20, 54, 4), with: .color(color(rc[2 % rc.count]).opacity(0.5)), lineWidth: 2 * t.a)
        case .smoke:
            let sc = flame.smokeColors ?? ["#94a3b8", "#cbd5e1", "#e2e8f0"]
            ctx.fill(circle(20, 20, 9), with: .color(color(sc[0]).opacity(0.9)))
            ctx.fill(circle(14, 36, 7), with: .color(color(sc[1]).opacity(0.65)))
            ctx.fill(circle(26, 50, 5.5), with: .color(color(sc[2]).opacity(0.45)))
        case .stars:
            let stc = color(flame.starColor ?? "#fde047")
            func star(_ x: CGFloat, _ y: CGFloat, _ r: CGFloat, _ o: Double) {
                var p = Path()
                p.move(to: CGPoint(x: x - r, y: y)); p.addLine(to: CGPoint(x: x + r, y: y))
                p.move(to: CGPoint(x: x, y: y - r)); p.addLine(to: CGPoint(x: x, y: y + r))
                ctx.stroke(p.applying(t), with: .color(stc.opacity(o)),
                           style: StrokeStyle(lineWidth: 2.5 * t.a, lineCap: .round))
            }
            star(20, 20, 8, 1); star(14, 38, 6, 0.7); star(26, 52, 4.5, 0.5)
        case .classic, .blue, .jet:
            let cols: [CSSColor]
            if flame.animatedPal {
                cols = ["#f472b6", "#a855f7", "#22d3ee"] // rainbow snapshot for the card
            } else if let pal = flame.pal {
                cols = pal
            } else if flame.style == .blue {
                cols = ["#2563eb", "#60a5fa", "#e0f2fe"]
            } else if flame.style == .jet {
                cols = ["#22d3ee", "#a5f3fc", "#ffffff"]
            } else {
                cols = ["#f97316", "#fbbf24", "#fef9c3"]
            }
            let w: CGFloat = flame.style == .jet ? 6 : 11
            let len: CGFloat = flame.style == .jet ? 60 : 50
            func tongue(_ hw: CGFloat, _ l: CGFloat, _ back: CGFloat) -> Path {
                var p = Path()
                p.move(to: CGPoint(x: 20 - hw, y: 12))
                p.addQuadCurve(to: CGPoint(x: 20 + hw, y: 12), control: CGPoint(x: 20, y: l))
                p.addQuadCurve(to: CGPoint(x: 20 - hw, y: 12), control: CGPoint(x: 20, y: back))
                p.closeSubpath()
                return p.applying(t)
            }
            ctx.fill(tongue(w, len, 22), with: .color(color(cols[0])))
            ctx.fill(tongue(w * 0.62, len * 0.75, 20), with: .color(color(cols[1])))
            ctx.fill(tongue(w * 0.3, len * 0.5, 18), with: .color(color(cols[2])))
        }
    }
}

/// A card-sized preview of one item on any rack.
struct GearPreview: View {
    let tab: TailorTab
    let id: String

    var body: some View {
        Canvas { ctx, size in
            let rect = CGRect(origin: .zero, size: size)
            switch tab {
            case .skins: GearArt.drawSkin(GearCatalog.skin(id: id), in: &ctx, rect: rect)
            case .trails: GearArt.drawTrail(GearCatalog.trail(id: id), in: &ctx, rect: rect)
            case .flames: GearArt.drawFlame(GearCatalog.flame(id: id), in: &ctx, rect: rect)
            }
        }
        .aspectRatio(GearArt.box, contentMode: .fit)
        .accessibilityHidden(true)
    }
}
