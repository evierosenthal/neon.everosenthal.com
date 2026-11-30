import UIKit
import NitroEngine

// The Christmas level's drawing (game.js traceSnowCrystal, drawSnowAsteroid,
// drawDriftingSnowflake, drawPresent, drawReindeer, drawSantaSleigh). No
// randomness anywhere here. Snowflake asteroids and the sleigh go through the
// sprite cache like every other asteroid and ship; presents are static per
// wrapping and radius, so they are cached too. The doorway snowflake pulses,
// so it is drawn live.
extension Renderer {

    static let snowColor = GameConstants.snowColor
    static let snowWhite = GameConstants.snowWhite
    static let snowGlow = GameConstants.snowGlow

    // MARK: Snow crystal

    /// A six-armed snow crystal of radius R as one path to stroke: every arm
    /// carries two pairs of side branches (45% and 72% of the way out, 60°
    /// off the arm).
    static func snowCrystalPath(_ R: CGFloat) -> CGPath {
        let path = CGMutablePath()
        for i in 0..<6 {
            let a = CGFloat(i) * .pi / 3
            let ux = cos(a), uy = sin(a)
            path.move(to: .zero)
            path.addLine(to: CGPoint(x: ux * R, y: uy * R))
            for b in 0..<2 {
                let at: CGFloat = b == 0 ? 0.45 : 0.72
                let len = (b == 0 ? 0.3 : 0.2) * R
                for s in [CGFloat(-1), 1] {
                    let ba = a + s * .pi / 3
                    path.move(to: CGPoint(x: ux * R * at, y: uy * R * at))
                    path.addLine(to: CGPoint(x: ux * R * at + cos(ba) * len, y: uy * R * at + sin(ba) * len))
                }
            }
        }
        return path
    }

    // MARK: Snowflake asteroid

    /// The Christmas level's hazard: a frosty disc the size of its hitbox
    /// with a white crystal on top (local unrotated coordinates).
    func drawSnowAsteroid(_ a: Asteroid, _ ctx: CGContext) {
        let R = CGFloat(a.radius)
        let P = AsteroidPalette.palette(for: .snow)
        let disc = CGPath(ellipseIn: CGRect(x: -R, y: -R, width: R * 2, height: R * 2), transform: nil)
        ctx.saveGState()
        ctx.setFill("rgba(56, 189, 248, 0.16)")
        ctx.canvasShadow(blur: 12, color: P.glow)
        ctx.fill(disc)
        ctx.clearShadow()
        ctx.setStroke("rgba(186, 230, 253, 0.45)")
        ctx.stroke(disc, lineWidth: 1)

        ctx.setLineCap(.round)
        ctx.setStroke(Renderer.snowWhite)
        ctx.canvasShadow(blur: 8, color: Renderer.snowGlow)
        ctx.stroke(Renderer.snowCrystalPath(R * 0.92), lineWidth: max(2, R * 0.14))
        ctx.clearShadow()
        ctx.fillCircle(0, 0, R * 0.14, color: Renderer.snowColor)
        ctx.restoreGState()
    }

    // MARK: Doorway snowflake

    /// The drifting snowflake (the Christmas level's doorway): a bright
    /// crystal inside a softly pulsing halo, so it reads as "catch me".
    func drawDriftingSnowflake(_ s: DriftingSnowflake, frame: Int, _ ctx: CGContext) {
        let pulse = CGFloat(0.5 + 0.5 * sin(Double(frame) / 12))
        let r = CGFloat(s.radius)
        ctx.saveGState()
        ctx.translateBy(x: CGFloat(s.x), y: CGFloat(s.y))
        let halo = r + 5 + pulse * 3
        let haloPath = CGPath(ellipseIn: CGRect(x: -halo, y: -halo, width: halo * 2, height: halo * 2), transform: nil)
        ctx.setFill("rgba(56, 189, 248, 0.18)")
        ctx.fill(haloPath)
        ctx.setStroke("rgba(240, 249, 255, 0.6)")
        ctx.stroke(haloPath, lineWidth: 1.2)
        ctx.rotate(by: CGFloat(s.rotation))
        ctx.setLineCap(.round)
        ctx.setStroke(Renderer.snowWhite)
        ctx.canvasShadow(blur: 16, color: Renderer.snowGlow)
        ctx.stroke(Renderer.snowCrystalPath(r), lineWidth: 2.4)
        ctx.restoreGState()
    }

    // MARK: Presents

    /// Wrapping-paper looks for the falling presents (game.js PRESENT_LOOKS):
    /// box, bow outline, ribbon.
    static let presentLooks: [(box: CSSColor, bowOutline: CSSColor, ribbon: CSSColor)] = [
        ("#ef4444", "#991b1b", "#fde68a"),
        ("#22c55e", "#166534", "#fecaca"),
        ("#3b82f6", "#1e40af", "#fde68a"),
        ("#f8fafc", "#94a3b8", "#ef4444")
    ]

    /// presentLook(id): the same string hash as the web.
    static func presentLook(for id: String) -> Int {
        var h = 0
        for byte in id.utf8 { h = (h * 31 + Int(byte)) & 0xffff }
        return h % presentLooks.count
    }

    /// A present in local unrotated coordinates: a wrapped box seen from
    /// above with a ribbon cross and a bow.
    func drawPresentBody(radius: CGFloat, look index: Int, _ ctx: CGContext) {
        let look = Renderer.presentLooks[index]
        let h = radius * 0.85
        let box = CGRect(x: -h, y: -h, width: h * 2, height: h * 2)
        ctx.saveGState()
        ctx.setFill(look.box)
        ctx.canvasShadow(blur: 12, color: look.box)
        ctx.fill(box)
        ctx.clearShadow()
        ctx.setFill(look.ribbon) // ribbon cross
        ctx.fill(CGRect(x: -h * 0.2, y: -h, width: h * 0.4, height: h * 2))
        ctx.fill(CGRect(x: -h, y: -h * 0.2, width: h * 2, height: h * 0.4))
        ctx.setStroke("rgba(255, 255, 255, 0.85)")
        ctx.stroke(CGPath(rect: box, transform: nil), lineWidth: 1.2)
        // bow: two loops and a knot
        ctx.setStroke(look.bowOutline)
        for side in [CGFloat(-1), 1] {
            var t = CGAffineTransform(translationX: side * h * 0.4, y: -h * 0.12).rotated(by: side * 0.5)
            let loop = CGPath(ellipseIn: CGRect(x: -h * 0.32, y: -h * 0.2, width: h * 0.64, height: h * 0.4), transform: &t)
            ctx.fill(loop)
            ctx.stroke(loop, lineWidth: 1)
        }
        let knot = CGPath(ellipseIn: CGRect(x: -h * 0.17, y: -h * 0.17, width: h * 0.34, height: h * 0.34), transform: nil)
        ctx.fill(knot)
        ctx.stroke(knot, lineWidth: 1)
        ctx.restoreGState()
    }

    func drawPresent(_ c: QuestCookie, tick: Int, _ ctx: CGContext) {
        let radius = CGFloat(c.radius)
        let look = Renderer.presentLook(for: c.id)
        let x = CGFloat(c.x), y = CGFloat(c.y), rotation = CGFloat(c.rotation)
        if Renderer.useSpriteCache {
            let half = radius * 0.85 + 1 + spritePad(blur: 12)
            let key = "present:\(Int((radius * 10).rounded())):\(look)"
            if let sprite = sprites.sprite(key: key, tick: tick, halfExtent: half, render: { sc in drawPresentBody(radius: radius, look: look, sc) }) {
                ctx.drawSprite(sprite, at: x, y, rotation: rotation)
                return
            }
        }
        ctx.saveGState()
        ctx.translateBy(x: x, y: y)
        ctx.rotate(by: rotation)
        drawPresentBody(radius: radius, look: look, ctx)
        ctx.restoreGState()
    }

    // MARK: Santa's sleigh

    /// How far the sleigh's art reaches from the ship's centre, in ship
    /// radii: Rudolph's antlers end 1.85 R ahead (the rocket's nose is 1.6 R).
    static let sleighReach: CGFloat = 1.9

    /// One reindeer seen from above, heading up the screen: centre (x, y),
    /// size s (nose to tail is about 1.1 s). Rudolph's nose glows red.
    func drawReindeer(x: CGFloat, y: CGFloat, size s: CGFloat, redNose: Bool, _ ctx: CGContext) {
        ctx.setLineCap(.round)
        let legs = CGMutablePath()
        let antlers = CGMutablePath()
        for side in [CGFloat(-1), 1] {
            legs.move(to: CGPoint(x: x + side * 0.12 * s, y: y - 0.2 * s))
            legs.addLine(to: CGPoint(x: x + side * 0.3 * s, y: y - 0.36 * s))
            legs.move(to: CGPoint(x: x + side * 0.12 * s, y: y + 0.2 * s))
            legs.addLine(to: CGPoint(x: x + side * 0.3 * s, y: y + 0.4 * s))
            antlers.move(to: CGPoint(x: x + side * 0.08 * s, y: y - 0.56 * s))
            antlers.addLine(to: CGPoint(x: x + side * 0.28 * s, y: y - 0.72 * s))
            antlers.move(to: CGPoint(x: x + side * 0.18 * s, y: y - 0.64 * s))
            antlers.addLine(to: CGPoint(x: x + side * 0.33 * s, y: y - 0.58 * s))
        }
        ctx.setStroke("#5b3a1e")
        ctx.stroke(legs, lineWidth: max(1, s * 0.09))
        ctx.setFill("#8b5a2b") // body
        ctx.ellipsePath(x, y, 0.2 * s, 0.4 * s, rotation: 0)
        ctx.fillPath()
        ctx.fillCircle(x, y + 0.4 * s, 0.07 * s, color: CSSColor("#f8fafc")) // tail
        ctx.setStroke("#e7cfa3")
        ctx.stroke(antlers, lineWidth: max(1, s * 0.07))
        ctx.fillCircle(x, y - 0.5 * s, 0.15 * s, color: CSSColor("#a9744a")) // head
        if redNose {
            ctx.canvasShadow(blur: 10, color: CSSColor("#ef4444"))
            ctx.fillCircle(x, y - 0.66 * s, 0.06 * s, color: CSSColor("#ef4444"))
            ctx.clearShadow()
        } else {
            ctx.fillCircle(x, y - 0.66 * s, 0.06 * s, color: CSSColor("#3f2a1a"))
        }
    }

    /// The Santa Sleigh skin's body, drawn in place of the rocket (local ship
    /// coordinates, R = ship radius, heading up): Rudolph out front, a pair
    /// of reindeer behind him, gold reins, and Santa in a red sleigh with the
    /// sack of presents at the back. The exhaust still fires from the tail.
    func drawSantaSleigh(_ R: CGFloat, accent: RGBA, _ ctx: CGContext) {
        ctx.saveGState()
        ctx.setLineCap(.round)

        // Reins: sleigh → the pair → Rudolph
        let reins = CGMutablePath()
        for side in [CGFloat(-1), 1] {
            reins.move(to: CGPoint(x: side * R * 0.3, y: R * 0.2))
            reins.addLine(to: CGPoint(x: side * R * 0.38, y: -R * 0.42))
            reins.addLine(to: CGPoint(x: 0, y: -R * 1.2))
        }
        ctx.setStroke("#fbbf24")
        ctx.stroke(reins, lineWidth: max(0.8, R * 0.05))

        drawReindeer(x: 0, y: -R * 1.2, size: R * 0.9, redNose: true, ctx)
        drawReindeer(x: -R * 0.38, y: -R * 0.42, size: R * 0.85, redNose: false, ctx)
        drawReindeer(x: R * 0.38, y: -R * 0.42, size: R * 0.85, redNose: false, ctx)

        // Runners with a curled front and two struts each
        let runners = CGMutablePath()
        for side in [CGFloat(-1), 1] {
            runners.move(to: CGPoint(x: side * R * 0.78, y: R * 1.2))
            runners.addLine(to: CGPoint(x: side * R * 0.78, y: R * 0.3))
            runners.addQuadCurve(to: CGPoint(x: side * R * 0.5, y: 0), control: CGPoint(x: side * R * 0.78, y: R * 0.02))
            runners.move(to: CGPoint(x: side * R * 0.78, y: R * 0.5))
            runners.addLine(to: CGPoint(x: side * R * 0.6, y: R * 0.5))
            runners.move(to: CGPoint(x: side * R * 0.78, y: R * 0.95))
            runners.addLine(to: CGPoint(x: side * R * 0.6, y: R * 0.95))
        }
        ctx.setStroke("#fde68a")
        ctx.stroke(runners, lineWidth: max(1.2, R * 0.09))

        // Sleigh body
        let body = CGMutablePath()
        body.move(to: CGPoint(x: -R * 0.6, y: R * 1.12))
        body.addLine(to: CGPoint(x: -R * 0.6, y: R * 0.4))
        body.addQuadCurve(to: CGPoint(x: 0, y: R * 0.08), control: CGPoint(x: -R * 0.6, y: R * 0.08))
        body.addQuadCurve(to: CGPoint(x: R * 0.6, y: R * 0.4), control: CGPoint(x: R * 0.6, y: R * 0.08))
        body.addLine(to: CGPoint(x: R * 0.6, y: R * 1.12))
        body.closeSubpath()
        ctx.fillLinearGradient(path: body, from: CGPoint(x: -R * 0.6, y: 0), to: CGPoint(x: R * 0.6, y: 0),
                               stops: [(0, Colors.rgba("#7f1d1d")), (0.35, Colors.rgba("#ef4444")),
                                       (0.65, Colors.rgba("#dc2626")), (1, Colors.rgba("#7f1d1d"))],
                               shadow: (14, accent))
        ctx.setStroke("#fbbf24")
        ctx.stroke(body, lineWidth: 1.3)

        // Sack of presents at the back, tied with gold
        let sack = CGPath(ellipseIn: CGRect(x: -R * 0.3, y: R * 0.58, width: R * 0.6, height: R * 0.6), transform: nil)
        ctx.setFill("#15803d")
        ctx.fill(sack)
        ctx.setStroke("#14532d")
        ctx.stroke(sack, lineWidth: 1)
        ctx.fillCircle(0, R * 0.66, R * 0.06, color: CSSColor("#fbbf24"))

        // Santa from above: red shoulders, green mittens on the reins, white
        // beard poking out in front, and the hat (white brim, red top, pom-pom)
        let shoulders = CGPath(ellipseIn: CGRect(x: -R * 0.4, y: R * 0.18, width: R * 0.8, height: R * 0.48), transform: nil)
        ctx.setFill("#dc2626")
        ctx.fill(shoulders)
        ctx.setStroke("rgba(255, 255, 255, 0.85)")
        ctx.stroke(shoulders, lineWidth: 1)
        for side in [CGFloat(-1), 1] {
            ctx.fillCircle(side * R * 0.36, R * 0.24, R * 0.08, color: CSSColor("#166534"))
        }
        ctx.fillCircle(0, R * 0.3, R * 0.17, color: CSSColor("#f8fafc"))
        ctx.fillCircle(0, R * 0.42, R * 0.21, color: CSSColor("#f8fafc"))
        ctx.fillCircle(0, R * 0.42, R * 0.15, color: CSSColor("#ef4444"))
        ctx.fillCircle(R * 0.1, R * 0.5, R * 0.07, color: CSSColor("#f8fafc"))
        ctx.restoreGState()
    }
}
