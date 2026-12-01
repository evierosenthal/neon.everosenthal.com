import UIKit
import NitroEngine

// The Christmas level's drawing (game.js traceSnowCrystal, drawSnowAsteroid,
// drawDriftingSnowflake, drawPresent, drawSantaSleigh,
// drawShipIce, drawIceShards). No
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
    /// radii (the rocket's nose is 1.6 R): Rudolph flies 2.3 R ahead, and
    /// the ice bar's corners end about 2.9 R out.
    static let sleighReach = CGFloat(SleighArt.reach)

    /// The sleigh picture for a ship radius and fire, kept so the string
    /// paths are only parsed once per look (game.js sleighShapeCache).
    func sleighShapes(_ R: CGFloat, flame: Flame?, wink: Bool = false,
                      team: Int = SleighArt.reindeerCount, solo: Int? = nil, trot: Bool = false) -> [SleighShape] {
        let key = "\(R)|\(flame?.id ?? "")|\(wink)|\(team)|\(solo ?? -1)|\(trot)"
        if let hit = sleighShapeCache[key] { return hit }
        if sleighShapeCache.count >= 40 { sleighShapeCache.removeAll() }
        let shapes = SleighArt.shapes(R: Double(R), flame: flame, wink: wink, team: team, solo: solo, trot: trot)
        sleighShapeCache[key] = shapes
        return shapes
    }

    /// One sleigh shape's outline as a CGPath.
    static func sleighPath(_ shape: SleighShape) -> CGPath {
        let path = CGMutablePath()
        for op in shape.d {
            switch op {
            case .move(let x, let y):
                path.move(to: CGPoint(x: x, y: y))
            case .line(let x, let y):
                path.addLine(to: CGPoint(x: x, y: y))
            case .quad(let cx, let cy, let x, let y):
                path.addQuadCurve(to: CGPoint(x: x, y: y), control: CGPoint(x: cx, y: cy))
            case .close:
                path.closeSubpath()
            case .circle(let cx, let cy, let r):
                path.addEllipse(in: CGRect(x: cx - r, y: cy - r, width: r * 2, height: r * 2))
            case .ellipse(let cx, let cy, let rx, let ry, let rotation):
                path.addEllipse(in: CGRect(x: -rx, y: -ry, width: rx * 2, height: ry * 2),
                                transform: CGAffineTransform(translationX: cx, y: cy).rotated(by: rotation))
            }
        }
        return path
    }

    /// The Santa Sleigh skin's body, drawn in place of the rocket (local ship
    /// coordinates, R = ship radius): a side view flying up and to the
    /// right, with Santa waving from a red and gold sleigh behind Rudolph
    /// and two pairs of reindeer. There is no exhaust: the reindeer wear the
    /// pilot's fire instead (SleighArt, shared with the web's game.js).
    func drawSantaSleigh(_ R: CGFloat, flame: Flame?, wink: Bool = false,
                         team: Int = SleighArt.reindeerCount, solo: Int? = nil, trot: Bool = false, _ ctx: CGContext) {
        ctx.saveGState()
        ctx.setLineCap(.round)
        ctx.setLineJoin(.round)
        for shape in sleighShapes(R, flame: flame, wink: wink, team: team, solo: solo, trot: trot) {
            let path = Renderer.sleighPath(shape)
            if let fill = shape.fill {
                if let grad = shape.grad, grad.stops.count >= 2 {
                    // shaded like a rocket's hull (and glowing, when it glows)
                    let last = Double(grad.stops.count - 1)
                    ctx.fillLinearGradient(path: path, from: CGPoint(x: grad.x0, y: grad.y0), to: CGPoint(x: grad.x1, y: grad.y1),
                                           stops: grad.stops.enumerated().map { (Double($0.offset) / last, Colors.rgba($0.element)) },
                                           shadow: shape.glow.map { (blur: CGFloat(shape.blur), color: Colors.rgba($0)) })
                } else {
                    if let glow = shape.glow { ctx.canvasShadow(blur: CGFloat(shape.blur), color: glow) }
                    ctx.setFill(fill)
                    ctx.fill(path)
                    if shape.glow != nil { ctx.clearShadow() }
                }
            }
            if let stroke = shape.stroke {
                ctx.setStroke(stroke)
                ctx.stroke(path, lineWidth: max(0.7, CGFloat(shape.w)))
            }
        }
        ctx.restoreGState()
    }

    // MARK: Frozen ship

    /// Ice over a part-frozen ship, in the ship's local coordinates (drawn on
    /// top of the hull, so it tilts with it). The ship freezes from the tail
    /// up, one step per snowflake hit: a pale translucent block with a jagged
    /// frost line on top, icicles underneath and a few cracks. The Santa
    /// Sleigh's block is longer and lies along the team, so it creeps from
    /// the back of the sleigh to Rudolph. The shape comes from
    /// GameConstants.ice* and SleighArt.ice* — nothing random.
    func drawShipIce(_ R: CGFloat, frozen: Int, sleigh: Bool, _ ctx: CGContext) {
        let halfW = R * (sleigh ? CGFloat(SleighArt.iceHalfWidth) : 1.3)
        let top = R * (sleigh ? CGFloat(SleighArt.iceFront) : -1.75)
        let bottom = R * (sleigh ? CGFloat(SleighArt.iceBack) : 1.3)
        let edge = bottom - (bottom - top) * min(1, CGFloat(frozen) / CGFloat(GameConstants.freezeStages))
        let frost = GameConstants.iceFrostLine, bulge = GameConstants.iceSideBulge

        let block = CGMutablePath()
        // frost line, left to right
        for (k, dy) in frost.enumerated() {
            let pt = CGPoint(x: -halfW + 2 * halfW * CGFloat(k) / CGFloat(frost.count - 1), y: edge + CGFloat(dy) * R)
            if k == 0 { block.move(to: pt) } else { block.addLine(to: pt) }
        }
        // right side down, icicles along the bottom, left side up
        for k in 1..<bulge.count {
            let y = edge + (bottom - edge) * CGFloat(k) / CGFloat(bulge.count - 1)
            block.addLine(to: CGPoint(x: halfW + CGFloat(bulge[k]) * R, y: y))
        }
        for icicle in GameConstants.iceIcicles {
            block.addLine(to: CGPoint(x: halfW * CGFloat(icicle.0), y: bottom + CGFloat(icicle.1) * R))
        }
        for k in stride(from: bulge.count - 1, through: 1, by: -1) {
            let y = edge + (bottom - edge) * CGFloat(k) / CGFloat(bulge.count - 1)
            block.addLine(to: CGPoint(x: -halfW - CGFloat(bulge[k]) * R, y: y))
        }
        block.closeSubpath()

        ctx.saveGState()
        if sleigh {
            ctx.rotate(by: CGFloat(SleighArt.iceTurn))
            ctx.translateBy(x: R * CGFloat(SleighArt.iceShift), y: 0)
        }
        ctx.setLineJoin(.round)
        ctx.fillLinearGradient(path: block, from: CGPoint(x: 0, y: edge), to: CGPoint(x: 0, y: bottom),
                               stops: [(0, Colors.rgba("rgba(240, 249, 255, 0.82)")),
                                       (0.45, Colors.rgba("rgba(186, 230, 253, 0.55)")),
                                       (1, Colors.rgba("rgba(56, 189, 248, 0.5)"))],
                               shadow: (12, Colors.rgba(Renderer.snowGlow)))
        ctx.setStroke("rgba(240, 249, 255, 0.95)")
        ctx.stroke(block, lineWidth: 1.4)

        let cracks = CGMutablePath()
        for crack in GameConstants.iceCracks {
            for (c, pt) in crack.enumerated() {
                let q = CGPoint(x: halfW * CGFloat(pt.0), y: edge + (bottom - edge) * CGFloat(pt.1))
                if c == 0 { cracks.move(to: q) } else { cracks.addLine(to: q) }
            }
        }
        ctx.setStroke("rgba(255, 255, 255, 0.8)")
        ctx.stroke(cracks, lineWidth: 1)
        ctx.restoreGState()
    }

    /// The ice chunks of a ship that froze solid: pale angular shards with a
    /// white rim and one facet line, fading out over their last half second.
    /// Reindeer (and, at the end, the sleigh) that dropped out of the sky.
    func drawSleighFallers(_ f: RenderFrame, _ ctx: CGContext) {
        for faller in f.state.fallers {
            ctx.saveGState()
            ctx.translateBy(x: CGFloat(faller.x), y: CGFloat(faller.y))
            ctx.rotate(by: CGFloat(faller.rotation))
            drawSantaSleigh(CGFloat(faller.radius), flame: faller.pilot == .player1 ? f.config.flame : f.config.flame2,
                            solo: faller.kind, ctx)
            ctx.restoreGState()
        }
    }

    /// Reindeer running back to the sleigh, and eating their treats there:
    /// little pink donuts in front of the nose, one fewer every bite.
    func drawSleighReturners(_ f: RenderFrame, _ ctx: CGContext) {
        for r in f.state.returners {
            let R = CGFloat(r.radius)
            let frame = Double(f.state.frame)
            ctx.saveGState()
            // trotting: the two leg poses in turn, with a hop on every step
            let running = r.eating < 0
            let step = running ? frame / Double(SleighArt.returnStep) : 0
            let hop = running ? abs(sin(step * .pi)) * Double(R) * SleighArt.returnHop : 0
            ctx.translateBy(x: CGFloat(r.x), y: CGFloat(r.y - hop))
            if running {
                ctx.rotate(by: CGFloat(SleighArt.returnLean + 0.08 * sin(step * .pi * 2)))
            } else {
                ctx.rotate(by: CGFloat(0.1 * sin(frame * 0.7))) // munching nods
            }
            drawSantaSleigh(R, flame: r.pilot == .player1 ? f.config.flame : f.config.flame2, solo: r.kind,
                            trot: running && Int(step.rounded(.down)) % 2 == 1, ctx)
            if r.eating > 0 {
                let treats = (r.eating + SleighArt.returnBite - 1) / SleighArt.returnBite
                for t in 0..<treats {
                    let cx = R * (1.25 + CGFloat(t) * 0.42), cy = R * -0.42
                    ctx.fillCircle(cx, cy, R * 0.17, color: "#f9a8d4" as CSSColor)
                    ctx.fillCircle(cx, cy, R * 0.06, color: "#831843" as CSSColor)
                }
            }
            ctx.restoreGState()
        }
    }

    func drawIceShards(_ f: RenderFrame, _ ctx: CGContext) {
        for sh in f.state.shards {
            let size = CGFloat(sh.size)
            let chunk = CGMutablePath()
            for i in 0..<sh.sides {
                let ang = CGFloat(i) / CGFloat(sh.sides) * 2 * .pi
                let r = size * CGFloat(GameConstants.iceShardRadii[i])
                let pt = CGPoint(x: cos(ang) * r, y: sin(ang) * r)
                if i == 0 { chunk.move(to: pt) } else { chunk.addLine(to: pt) }
            }
            chunk.closeSubpath()

            ctx.saveGState()
            ctx.translateBy(x: CGFloat(sh.x), y: CGFloat(sh.y))
            ctx.rotate(by: CGFloat(sh.rotation))
            ctx.setCanvasAlpha(max(0, min(1, CGFloat(sh.life) / 30)))
            ctx.setFill("rgba(186, 230, 253, 0.88)")
            ctx.canvasShadow(blur: 10, color: Renderer.snowGlow)
            ctx.fill(chunk)
            ctx.clearShadow()
            ctx.setStroke(Renderer.snowWhite)
            ctx.stroke(chunk, lineWidth: 1.2)
            // facet: from the first corner through the middle
            let back = 2 / CGFloat(sh.sides) * 2 * .pi
            let facet = CGMutablePath()
            facet.move(to: CGPoint(x: size, y: 0))
            facet.addLine(to: CGPoint(x: cos(back) * size * 0.35, y: sin(back) * size * 0.35))
            ctx.setStroke("rgba(255, 255, 255, 0.7)")
            ctx.stroke(facet, lineWidth: 1)
            ctx.restoreGState()
        }
    }
}
