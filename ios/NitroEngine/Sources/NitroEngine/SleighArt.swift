import Foundation

// game.js "The Santa Sleigh skin's art" — sleighGearColor, santaSleighShapes.
//
// A side view, flying level to the right: Santa waving from a red and gold
// sleigh, pulled by Rudolph and two pairs of reindeer. The sleigh has no
// exhaust: instead the reindeer wear the equipped fire — armor for Iron
// Forge, winged speed boots for the speed fires, and so on — and a harness
// in the fire's color.
//
// This file is a line-for-line twin of the web's: the same path strings,
// colors, numbers and transform math in the same order, so both platforms
// draw the same picture. SleighArtParityTests runs the real game.js and
// compares the two shape lists for every fire. Change both or neither.

/// One step of a sleigh shape's outline, in the ship's local coordinates
/// (already scaled by the ship radius and turned).
public enum SleighOp: Equatable, Sendable {
    case move(x: Double, y: Double)
    case line(x: Double, y: Double)
    case quad(cx: Double, cy: Double, x: Double, y: Double)
    case close
    case circle(cx: Double, cy: Double, r: Double)
    case ellipse(cx: Double, cy: Double, rx: Double, ry: Double, rotation: Double)
}

/// One painted piece of the sleigh picture: an outline, filled and/or
/// stroked (`w` is the stroke width), with an optional glow under the fill
/// and an optional gradient in it.
public struct SleighShape: Equatable, Sendable {
    public var d: [SleighOp]
    public var fill: CSSColor?
    public var stroke: CSSColor?
    public var w: Double
    public var glow: CSSColor?
    public var blur: Double
    /// Set on shaded shapes: the fill is this gradient (like a rocket's
    /// hull) and `fill` is its middle tone.
    public var grad: SleighGradient?
}

/// A sleigh shape's gradient fill: `stops`, evenly spaced, run from
/// (x0, y0) to (x1, y1) in the ship's local coordinates.
public struct SleighGradient: Equatable, Sendable {
    public var x0: Double, y0: Double, x1: Double, y1: Double
    public var stops: [CSSColor]
}

public enum SleighArt {
    /// The team flies level (negative = climbing to the right).
    public static let tilt = 0.0
    /// The whole picture, against the measures below.
    public static let size = 1.45
    /// How much of a rocket's steering lean the sleigh takes (drawShips).
    public static let lean = 0.35
    /// Sleigh art units -> ship radii.
    public static let sleighScale = 0.78
    /// The ice on a freezing sleigh lies along the team: turned so it creeps
    /// from the back of the sleigh to Rudolph.
    public static let iceTurn = Double.pi / 2 + tilt
    /// The sleigh's ice block in ship radii: half width, front end, back
    /// end, sideways shift (game.js SLEIGH_ICE).
    public static let iceHalfWidth = 1.55
    public static let iceFront = -3.8
    public static let iceBack = 3.5
    public static let iceShift = -0.6
    /// How far the art reaches from the ship's centre, in ship radii (the
    /// rocket's nose is 1.6): every shape, for every fire, stays inside this.
    public static let reach = 4.2
    /// Santa against his sleigh.
    public static let santaZoom = 1.5
    /// Santa winks at a pilot who is getting far: once a run is this many
    /// frames old (30 s), for `winkFrames` out of every `winkEvery`.
    public static let winkAfter = 1800
    public static let winkEvery = 480
    public static let winkFrames = 40
    public static func winks(frame: Int) -> Bool {
        frame >= winkAfter && (frame - winkAfter) % winkEvery < winkFrames
    }
    /// Santa has one reindeer per life (the Christmas level's freezeStages):
    /// the team thins out as the hull is damaged or the ship freezes — a
    /// fifth of the hull, or one frozen part, per reindeer — and each one
    /// lost drops out of the sky. They are numbered back to front: 0 and 2
    /// the far-side partners, 1 and 3 the near ones, 4 Rudolph, who goes
    /// last; `reindeerCount` itself stands for the sleigh with Santa, which
    /// falls when the hull is destroyed.
    public static let reindeerCount = 5
    public static func teamLeft(health: Int, frozen: Int) -> Int {
        let byHull = Int((Double(max(0, health) * reindeerCount) / 100).rounded(.up))
        let byIce = reindeerCount - Int((Double(frozen * reindeerCount) / Double(GameConstants.freezeStages)).rounded(.up))
        return max(0, min(reindeerCount, byHull, byIce))
    }
    /// Where piece `kind` rides, in ship radii from the ship's centre.
    public static func slot(_ kind: Int) -> (x: Double, y: Double) {
        if kind >= reindeerCount { return (-1.45 * size, 0.05 * size) }
        if kind == reindeerCount - 1 { return (team[2].0 * size, team[2].1 * size) }
        let i = kind >> 1, far = kind % 2 == 0
        return ((team[i].0 + (far ? 0.14 : 0)) * size, (team[i].1 - (far ? 0.17 : 0)) * size)
    }
    /// A piece that drops out of the sky: it hops (vy), drifts back (vx, a
    /// little more for each kind), tumbles (spin) and falls (gravity).
    public static let fallVx = -1.2
    public static let fallVxStep = -0.3
    public static let fallVy = -3.2
    public static let fallGravity = 0.22
    public static let fallSpin = 0.09
    /// A reindeer that comes back (enough treats repaired the hull, or the
    /// ship thawed): it runs up from below the screen — starting
    /// `returnStartX` beside its place and `returnStartY` under the bottom
    /// edge, `returnSpeed` pixels a frame, leaning `returnLean` — then eats
    /// treats at its place for `returnEat` frames (one every `returnBite`)
    /// and is back on the reins (game.js SLEIGH_RETURN).
    public static let returnSpeed = 5.0
    public static let returnStartX = -260.0
    public static let returnStartY = 40.0
    public static let returnLean = -0.55
    /// It trots: `returnStep` frames in each pose, hopping `returnHop` ship radii.
    public static let returnStep = 7
    public static let returnHop = 0.22
    public static let returnEat = 54
    public static let returnBite = 18
    /// "HO!" pops up beside Santa when his sleigh loses a reindeer: where
    /// (in ship radii from the ship's centre), its color and size.
    public static let hoX = -2.1
    public static let hoY = -3.0
    public static let hoColor: CSSColor = "#fde68a"
    public static let hoScale = 1.3
    /// Reindeer art units -> ship radii.
    public static let reindeerScale = 0.55
    /// The team, back to front: (x, y, lean) along the flight line (in ship
    /// radii, before `size` and the tilt). The last one is Rudolph, who flies alone.
    static let team: [(Double, Double, Double)] = [(0.15, 0.1, 0.14), (1.02, 0.02, 0.06), (1.9, -0.1, -0.04)]
    /// Hoof positions on one reindeer: far front, far hind, near front, near hind
    static let hooves: [(Double, Double)] = [(0.96, 0.46), (-1.0, 0.5), (0.68, 0.58), (-1.06, 0.34)]
    /// ... and its legs in that leap, in the same order
    static let legs = ["M 0.44 0.1 L 0.88 0.2 L 0.96 0.46", "M -0.44 0.1 L -0.72 0.4 L -1 0.5",
                       "M 0.36 0.14 L 0.74 0.32 L 0.68 0.58", "M -0.38 0.14 L -0.76 0.36 L -1.06 0.34"]
    /// The other step of a trot (legs gathered under the body): a reindeer
    /// coming back to the sleigh switches between the two poses.
    static let trotHooves: [(Double, Double)] = [(0.2, 0.62), (-0.16, 0.6), (0.5, 0.66), (-0.52, 0.66)]
    static let trotLegs = ["M 0.44 0.1 L 0.4 0.4 L 0.2 0.62", "M -0.44 0.1 L -0.24 0.36 L -0.16 0.6",
                           "M 0.36 0.14 L 0.56 0.4 L 0.5 0.66", "M -0.38 0.14 L -0.58 0.4 L -0.52 0.66"]
    static let rainbow: [CSSColor] = ["#ef4444", "#f59e0b", "#fde047", "#22c55e", "#3b82f6", "#a855f7"]
    static let rainbowStripes = [
        "M -0.35 -0.31 L -0.255 -0.33 L -0.255 0.08 L -0.35 0.08 Z",
        "M -0.255 -0.33 L -0.16 -0.34 L -0.16 0.08 L -0.255 0.08 Z",
        "M -0.16 -0.34 L -0.065 -0.35 L -0.065 0.08 L -0.16 0.08 Z",
        "M -0.065 -0.35 L 0.03 -0.34 L 0.03 0.08 L -0.065 0.08 Z",
        "M 0.03 -0.34 L 0.125 -0.33 L 0.125 0.08 L 0.03 0.08 Z",
        "M 0.125 -0.33 L 0.22 -0.31 L 0.22 0.08 L 0.125 0.08 Z"
    ]
    static let blanket = "M -0.35 -0.31 Q -0.06 -0.39 0.22 -0.31 L 0.22 0.08 L -0.35 0.08 Z"
    static let runner = "M -1 0.42 Q -1.04 0.62 -0.8 0.62 L 0.7 0.62 Q 1.2 0.62 1.16 0.2 Q 1.12 0.02 0.96 0.1"
    static let body = "M -0.94 -0.86 Q -1.2 -0.2 -0.72 0.34 L 0.5 0.34 Q 1 0.34 1.04 -0.3 " +
        "Q 1.04 -0.62 0.86 -0.64 Q 0.78 -0.28 0.5 -0.12 L -0.5 -0.12 Q -0.74 -0.16 -0.8 -0.86 Z"

    /// The color a fire lends the reindeer's harness and gear.
    public static func gearColor(_ flame: Flame?) -> CSSColor {
        guard let flame else { return "#dc2626" }
        if flame.animatedPal { return "#a855f7" }
        if let glow = flame.glow { return glow }
        switch flame.style {
        case .blue: return "#60a5fa"
        case .jet: return "#22d3ee"
        case .rings: return flame.ringColors?.first ?? "#fb923c"
        case .smoke: return flame.smokeColors?.first ?? "#94a3b8"
        case .stars: return flame.starColor ?? "#fde047"
        case .classic: return "#dc2626"
        }
    }

    /// The whole picture as a flat list of shapes, back to front, in local
    /// ship coordinates (R = ship radius), dressed for `flame`. `card` asks
    /// for the close-up the Tailor card and the home screen show instead of
    /// the whole team: Santa in his sleigh with Rudolph leaping above, laid
    /// out for a portrait card 4 R wide and 6.4 R tall.
    /// `wink` closes Santa's eye and adds a twinkle beside his hat; `team`
    /// is how many reindeer are left (the rear ones go first); `solo` asks
    /// for one piece alone about its own centre, as it falls (a reindeer by
    /// number, or `reindeerCount` for the sleigh with Santa).
    /// `trot` draws that reindeer in the other step of its trot.
    public static func shapes(R: Double, flame: Flame?, card: Bool = false, wink: Bool = false,
                              team: Int = SleighArt.reindeerCount, solo: Int? = nil, trot: Bool = false) -> [SleighShape] {
        var b = Builder(R: R, flame: flame, wink: wink)
        if trot {
            b.hooves = SleighArt.trotHooves
            b.legs = SleighArt.trotLegs
        }
        b.build(card: card, team: team, solo: solo)
        return b.shapes
    }

    private struct Frame {
        var k: Double, a: Double, x: Double, y: Double
    }

    private struct Builder {
        var shapes: [SleighShape] = []
        var st: Frame
        var stack: [Frame] = []
        let power: FlamePower?
        let rainbow: Bool
        let gear: CSSColor
        let wink: Bool
        var hooves = SleighArt.hooves
        var legs = SleighArt.legs

        init(R: Double, flame: Flame?, wink: Bool) {
            self.wink = wink
            st = Frame(k: R, a: 0, x: 0, y: 0)
            power = flame?.power
            rainbow = flame?.animatedPal ?? false
            gear = SleighArt.gearColor(flame)
        }

        /// Enters a frame at (x, y) of the current one, turned and scaled.
        mutating func push(_ x: Double, _ y: Double, _ rot: Double, _ scale: Double) {
            let c = cos(st.a), s = sin(st.a)
            stack.append(st)
            st = Frame(k: st.k * scale, a: st.a + rot, x: st.x + st.k * (x * c - y * s), y: st.y + st.k * (x * s + y * c))
        }
        mutating func pop() { st = stack.removeLast() }
        /// Enlarges what follows about the point (x, y); unzoom() ends it.
        mutating func zoom(_ x: Double, _ y: Double, _ scale: Double) { push(x, y, 0, scale); push(-x, -y, 0, 1) }
        mutating func unzoom() { pop(); pop() }

        mutating func add(_ fill: CSSColor?, _ stroke: CSSColor?, _ w: Double, _ path: String,
                          _ glow: CSSColor? = nil, _ blur: Double = 0,
                          grad: (Double, Double, Double, Double, [CSSColor])? = nil) {
            let f = st
            let c = cos(f.a), s = sin(f.a)
            func px(_ x: Double, _ y: Double) -> Double { f.x + f.k * (x * c - y * s) }
            func py(_ x: Double, _ y: Double) -> Double { f.y + f.k * (x * s + y * c) }
            let t = path.split(separator: " ")
            var d: [SleighOp] = []
            var n = 0
            while n < t.count {
                let op = t[n]
                let argc: Int
                switch op {
                case "M", "L": argc = 2
                case "Q": argc = 4
                case "C": argc = 3
                case "E": argc = 5
                default: argc = 0 // Z
                }
                var v: [Double] = []
                for j in 0..<argc { v.append(Double(t[n + 1 + j]) ?? 0) }
                n += argc + 1
                switch op {
                case "Z": d.append(.close)
                case "C": d.append(.circle(cx: px(v[0], v[1]), cy: py(v[0], v[1]), r: v[2] * f.k))
                case "E": d.append(.ellipse(cx: px(v[0], v[1]), cy: py(v[0], v[1]), rx: v[2] * f.k, ry: v[3] * f.k, rotation: v[4] + f.a))
                case "Q": d.append(.quad(cx: px(v[0], v[1]), cy: py(v[0], v[1]), x: px(v[2], v[3]), y: py(v[2], v[3])))
                case "M": d.append(.move(x: px(v[0], v[1]), y: py(v[0], v[1])))
                default: d.append(.line(x: px(v[0], v[1]), y: py(v[0], v[1])))
                }
            }
            let gradient = grad.map {
                SleighGradient(x0: px($0.0, $0.1), y0: py($0.0, $0.1), x1: px($0.2, $0.3), y1: py($0.2, $0.3), stops: $0.4)
            }
            shapes.append(SleighShape(d: d, fill: fill, stroke: stroke, w: w * f.k, glow: glow, blur: blur, grad: gradient))
        }
        /// A gradient fill: `stops` run from (x0, y0) to (x1, y1) of this frame.
        mutating func shade(_ stops: [CSSColor], _ x0: Double, _ y0: Double, _ x1: Double, _ y1: Double,
                            _ path: String, _ glow: CSSColor? = nil, _ blur: Double = 0) {
            add(stops[stops.count >> 1], nil, 0, path, glow, blur, grad: (x0, y0, x1, y1, stops))
        }
        mutating func fill(_ color: CSSColor, _ path: String) { add(color, nil, 0, path) }
        mutating func stroke(_ color: CSSColor, _ w: Double, _ path: String) { add(nil, color, w, path) }
        mutating func both(_ color: CSSColor, _ line: CSSColor, _ w: Double, _ path: String) { add(color, line, w, path) }

        /// One reindeer in mid-leap, facing right (its own frame: the body is
        /// 1.24 long). `far` ones are the darker partners on the other side.
        mutating func reindeer(far: Bool, redNose: Bool) {
            // (a storybook reindeer: bright coat, cream throat and belly, white
            // spots, a big head with big eyes, a dark bridle and brown antlers)
            let coat: CSSColor = far ? "#cf6f1c" : "#f28c28"
            let shade2: CSSColor = far ? "#a85410" : "#d96f14"
            let light: CSSColor = far ? "#e08a35" : "#fbb45c"
            let cream: CSSColor = far ? "#e3c592" : "#fdebc8"
            let horn: CSSColor = far ? "#5c3716" : "#7a4a21"
            stroke(shade2, 0.13, legs[0])                                // far front leg
            stroke(shade2, 0.13, legs[1])                                // far hind leg
            stroke(horn, 0.07, "M 0.74 -0.9 Q 0.86 -1.1 0.8 -1.3 M 0.82 -1.06 L 0.96 -1.2 M 0.81 -1.18 L 0.7 -1.3") // far antler
            fill(cream, "E -0.62 -0.14 0.14 0.09 -0.5")                  // tail
            stroke(coat, 0.14, legs[2])                                  // near front leg
            stroke(coat, 0.14, legs[3])                                  // near hind leg
            for hoof in hooves {
                fill("#3b2412", "C \(hoof.0) \(hoof.1) 0.085")
            }
            // body: lit from above, and the near ones glow in the fire's color
            shade([light, coat, shade2], 0, -0.3, 0, 0.3, "E 0 0 0.62 0.3 0", far ? nil : gear, 9)
            fill(cream, "E 0.02 0.17 0.42 0.1 0")                        // cream belly
            if !far {
              fill("#fff7e6", "C -0.44 -0.12 0.04")                      // white spots on the back
              fill("#fff7e6", "C -0.3 -0.2 0.035")
              fill("#fff7e6", "C -0.14 -0.14 0.035")
              fill("#fff7e6", "C 0.02 -0.21 0.035")
              fill("#fff7e6", "C -0.28 -0.04 0.03")
              fill("#fff7e6", "C 0.12 -0.1 0.03")
            }
            shade([light, coat, shade2], 0.4, -0.5, 0.78, -0.2, "M 0.3 -0.22 L 0.56 -0.74 L 0.82 -0.56 L 0.6 0.1 Z") // neck
            fill(cream, "M 0.8 -0.54 L 0.61 0.08 Q 0.5 0 0.5 -0.2 L 0.68 -0.6 Z") // cream throat
            stroke(horn, 0.08, "M 0.62 -0.9 Q 0.5 -1.12 0.56 -1.36 M 0.54 -1.1 L 0.38 -1.2 M 0.54 -1.24 L 0.68 -1.38 M 0.55 -1.3 L 0.42 -1.42") // antler
            fill(shade2, "E 0.5 -0.9 0.19 0.085 -0.45")                  // ear
            fill(far ? "#c98f7c" : "#f9c1ad", "E 0.5 -0.905 0.12 0.045 -0.45")
            shade([light, coat, shade2], 0.78, -0.94, 0.86, -0.5, "E 0.82 -0.72 0.3 0.215 0.25") // a big head
            fill(cream, "E 1 -0.63 0.15 0.115 0.3")                      // muzzle
            fill(cream, "C 0.85 -0.8 0.095")                             // a big eye
            fill("#1c1009", "C 0.86 -0.8 0.068")
            fill("#ffffff", "C 0.885 -0.825 0.024")
            stroke("#3b2412", 0.035, "M 0.97 -0.77 Q 1.02 -0.64 0.99 -0.51 M 0.98 -0.68 L 0.6 -0.74") // bridle
            if redNose {
              add("#ef4444", nil, 0, "C 1.11 -0.61 0.11", "#ef4444", 8)
              fill("#fecaca", "C 1.08 -0.645 0.035")
            } else {
              fill("#6b3a1e", "C 1.11 -0.61 0.09")
              fill("#a8693f", "C 1.09 -0.64 0.03")
            }
        }

        /// What a reindeer wears: the harness in the fire's color with a gold
        /// bell, plus one item for the fire's power (or a saddle blanket in
        /// the fire's color when it has none).
        mutating func reindeerGear() {
            stroke(gear, 0.15, "M 0.26 -0.27 Q 0.4 0 0.3 0.27")          // a wide collar ...
            fill("#fbbf24", "C 0.3 -0.16 0.035")                         // ... studded with little bells
            fill("#fbbf24", "C 0.335 -0.03 0.035")
            fill("#fbbf24", "C 0.335 0.1 0.035")
            shade(["#fef3c7", "#fbbf24", "#b45309"], 0.3, 0.23, 0.38, 0.37, "C 0.34 0.3 0.075") // and a big one
            fill("#78350f", "C 0.34 0.33 0.022")
            switch power {
            case .armor:
                // Steel barding, a neck plate and a plumed helmet
                both("#94a3b8", "#e2e8f0", 0.04, "M -0.56 -0.2 Q -0.1 -0.44 0.42 -0.26 L 0.46 0.1 Q 0 0.24 -0.58 0.06 Z")
                stroke("#475569", 0.035, "M -0.2 -0.31 L -0.2 0.13 M 0.14 -0.31 L 0.14 0.15")
                fill("#e2e8f0", "C -0.38 -0.08 0.04")
                fill("#e2e8f0", "C -0.03 -0.1 0.04")
                fill("#e2e8f0", "C 0.3 -0.08 0.04")
                both("#94a3b8", "#e2e8f0", 0.035, "M 0.38 -0.3 L 0.56 -0.66 L 0.76 -0.52 L 0.62 -0.12 Z")
                fill(gear, "M 0.68 -0.92 Q 0.5 -1.24 0.3 -1.02 Q 0.5 -1.04 0.6 -0.84 Z")
                both("#94a3b8", "#e2e8f0", 0.035, "M 0.54 -0.72 Q 0.64 -1 0.94 -0.86 L 1.02 -0.7 L 0.72 -0.64 Z")
                stroke("#0f172a", 0.045, "M 0.78 -0.79 L 0.93 -0.76")
            case .fast:
                // Winged speed boots on every hoof
                for (h, hoof) in hooves.enumerated() {
                    push(hoof.0, hoof.1, 0, 1.4)
                    if h >= 2 { fill("#f8fafc", "M -0.08 -0.1 L -0.44 -0.32 L -0.3 -0.15 L -0.46 -0.15 L -0.3 -0.04 L -0.42 0.02 L -0.1 0.03 Z") }
                    both(gear, "#1e293b", 0.03, "M -0.11 -0.17 L 0.08 -0.17 L 0.1 -0.02 L 0.23 0.04 L 0.23 0.1 L -0.11 0.1 Z")
                    pop()
                }
            case .slow:
                // A snail shell on the back
                both("#d97706", "#78350f", 0.045, "C -0.06 -0.44 0.28")
                stroke("#78350f", 0.045, "M -0.06 -0.44 Q 0.08 -0.52 0.04 -0.38 Q -0.04 -0.28 -0.18 -0.38 Q -0.26 -0.56 -0.06 -0.62")
            case .fragile:
                // Half an eggshell for a hat
                zoom(0.76, -0.8, 1.4)
                both("#fffbeb", "#a8a29e", 0.03, "M 0.56 -0.8 Q 0.58 -1.14 0.8 -1.12 Q 1.02 -1.1 1 -0.8 L 0.92 -0.9 L 0.85 -0.8 L 0.78 -0.9 L 0.7 -0.8 L 0.63 -0.9 Z")
                stroke("#a8a29e", 0.03, "M 0.74 -1.1 L 0.8 -1 L 0.74 -0.94")
                unzoom()
            case .spin:
                // A propeller beanie
                zoom(0.76, -0.8, 1.45)
                fill(gear, "M 0.58 -0.82 Q 0.76 -1.1 0.98 -0.8 Z")
                stroke("#e2e8f0", 0.04, "M 0.78 -0.96 L 0.78 -1.12")
                fill("#fbbf24", "E 0.62 -1.13 0.17 0.055 0.15")
                fill("#ef4444", "E 0.94 -1.13 0.17 0.055 -0.15")
                fill("#f8fafc", "C 0.78 -1.12 0.045")
                unzoom()
            case .wobble:
                // Dizzy: a swirl and two stars over the head
                zoom(0.78, -1.1, 1.3)
                stroke(gear, 0.05, "M 0.78 -1.22 Q 0.9 -1.3 0.92 -1.18 Q 0.9 -1.04 0.74 -1.08 Q 0.58 -1.16 0.66 -1.32 Q 0.8 -1.48 1 -1.38")
                fill("#fde047", "C 0.46 -1.34 0.05")
                fill("#fde047", "C 1.12 -1.12 0.045")
                unzoom()
            case .mirror:
                // Mirrored shades
                zoom(0.82, -0.76, 1.45)
                stroke("#0f172a", 0.04, "M 0.7 -0.84 L 0.54 -0.88")
                both("#e0f2fe", gear, 0.035, "M 0.68 -0.87 L 1 -0.8 L 0.95 -0.66 L 0.7 -0.71 Z")
                stroke("#0f172a", 0.035, "M 0.76 -0.82 L 0.84 -0.72")
                unzoom()
            case .tiny:
                // A little bow between the ears
                zoom(0.66, -0.86, 1.6)
                fill(gear, "M 0.66 -0.92 L 0.48 -1.08 L 0.48 -0.8 Z")
                fill(gear, "M 0.66 -0.92 L 0.84 -1.1 L 0.86 -0.82 Z")
                fill("#fdf2f8", "C 0.66 -0.92 0.055")
                unzoom()
            case .giant:
                // A spiked collar
                zoom(0.58, -0.38, 1.35)
                stroke("#1f2937", 0.13, "M 0.42 -0.46 L 0.74 -0.3")
                fill("#e5e7eb", "M 0.4 -0.54 L 0.2 -0.66 L 0.4 -0.4 Z")
                fill("#e5e7eb", "M 0.76 -0.36 L 0.96 -0.3 L 0.78 -0.22 Z")
                fill("#e5e7eb", "C 0.5 -0.42 0.04")
                fill("#e5e7eb", "C 0.59 -0.375 0.04")
                fill("#e5e7eb", "C 0.68 -0.33 0.04")
                unzoom()
            case .bouncy:
                // Springs under every hoof
                for hoof in hooves {
                    push(hoof.0, hoof.1, 0, 1.3)
                    stroke("#cbd5e1", 0.045, "M 0 0.06 L 0.09 0.11 L -0.09 0.17 L 0.09 0.23 L -0.09 0.29 L 0 0.34")
                    fill(gear, "E 0 0.37 0.13 0.045 0")
                    pop()
                }
            case .magnet:
                // A horseshoe magnet strapped to the back
                stroke("#dc2626", 0.12, "M -0.22 -0.74 L -0.22 -0.5 Q -0.22 -0.3 -0.02 -0.3 Q 0.18 -0.3 0.18 -0.5 L 0.18 -0.74")
                stroke("#e5e7eb", 0.12, "M -0.22 -0.76 L -0.22 -0.68")
                stroke("#e5e7eb", 0.12, "M 0.18 -0.76 L 0.18 -0.68")
            case .lucky:
                // A night-blue blanket with a gold star
                both("#1e3a8a", "#fbbf24", 0.04, SleighArt.blanket)
                push(-0.07, -0.12, 0, 1)
                fill(gear, "M 0 -0.16 L 0.037 -0.052 L 0.152 -0.049 L 0.061 0.02 L 0.094 0.129 L 0 0.064 " +
                     "L -0.094 0.129 L -0.061 0.02 L -0.152 -0.049 L -0.037 -0.052 Z")
                pop()
            case .jackpot:
                // A crown, and a blanket with a gold coin
                both("#15803d", "#fbbf24", 0.04, SleighArt.blanket)
                fill("#fbbf24", "C -0.07 -0.12 0.13")
                stroke("#b45309", 0.03, "C -0.07 -0.12 0.075")
                zoom(0.76, -0.8, 1.45)
                both("#fbbf24", "#b45309", 0.03, "M 0.6 -0.84 L 0.55 -1.12 L 0.68 -0.99 L 0.76 -1.18 L 0.85 -0.99 L 0.98 -1.1 L 0.95 -0.82 Z")
                unzoom()
            case nil:
                if rainbow {
                    for (h, stripe) in SleighArt.rainbowStripes.enumerated() { fill(SleighArt.rainbow[h], stripe) }
                    stroke("#f8fafc", 0.04, SleighArt.blanket)
                }
            }
        }

        /// The sleigh, with Santa and the sack (its own frame).
        mutating func sleighAndSanta() {
            both("#3b82f6", "#1d4ed8", 0.03, "M -0.9 -1.1 L -0.7 -1.2 L -0.62 -0.98 L -0.82 -0.9 Z") // presents
            stroke("#fde047", 0.04, "M -0.8 -1.15 L -0.72 -0.94")
            both("#fbbf24", "#b45309", 0.03, "M -0.62 -1.22 L -0.4 -1.18 L -0.44 -0.94 L -0.66 -0.98 Z")
            stroke("#dc2626", 0.04, "M -0.51 -1.2 L -0.55 -0.96")
            stroke("#f8fafc", 0.05, "M -0.98 -0.98 L -0.98 -1.2 Q -0.98 -1.3 -0.9 -1.28")  // a candy cane
            shade(["#b98248", "#8b5a2b", "#5c3a1e"], -0.9, -1, -0.34, -0.34,
              "M -0.97 -0.3 Q -1.14 -0.8 -0.84 -1 Q -0.6 -1.1 -0.4 -0.96 Q -0.18 -0.74 -0.28 -0.3 Z") // the brown sack
            stroke("#4a2e16", 0.04, "M -0.97 -0.3 Q -1.14 -0.8 -0.84 -1 Q -0.6 -1.1 -0.4 -0.96 Q -0.18 -0.74 -0.28 -0.3 Z")
            stroke("#4a2e16", 0.03, "M -0.72 -0.84 Q -0.78 -0.6 -0.7 -0.36 M -0.52 -0.84 Q -0.44 -0.62 -0.47 -0.38") // its folds
            stroke("#fbbf24", 0.05, "M -0.88 -0.93 Q -0.62 -0.86 -0.4 -0.92")            // its tie
            zoom(0.1, -0.15, SleighArt.santaZoom)                                                 // Santa, larger than life
            fill("#f8fafc", "E -0.04 -0.8 0.09 0.15 0")                                  // hair at the back
            shade(["#f87171", "#dc2626", "#991b1b"], 0, -0.76, 0, -0.1,
              "M -0.24 -0.08 Q -0.3 -0.6 0 -0.72 Q 0.34 -0.76 0.4 -0.42 L 0.4 -0.08 Z", "#ef4444", 8) // coat
            stroke("#991b1b", 0.025, "M -0.1 -0.56 Q -0.16 -0.36 -0.14 -0.14")           // its fold
            stroke("#cbd5e1", 0.12, "M 0.3 -0.66 Q 0.36 -0.4 0.35 -0.12")                // fur down the front
            stroke("#ffffff", 0.085, "M 0.3 -0.66 Q 0.36 -0.4 0.35 -0.12")
            stroke("#1c1917", 0.09, "M -0.22 -0.24 L 0.38 -0.24")                        // belt and buckle
            both("#fbbf24", "#b45309", 0.02, "M 0.17 -0.32 L 0.32 -0.32 L 0.32 -0.16 L 0.17 -0.16 Z")
            fill("#1c1917", "M 0.21 -0.28 L 0.28 -0.28 L 0.28 -0.2 L 0.21 -0.2 Z")
            fill("#e8b08c", "C -0.03 -0.86 0.05")                                        // ear
            shade(["#fbd9bd", "#f5c9a6", "#e8b08c"], 0.14, -1.05, 0.14, -0.67, "C 0.14 -0.86 0.19") // face
            fill("#cbd5e1", "M -0.07 -0.86 Q -0.15 -0.58 -0.01 -0.47 Q 0.04 -0.37 0.14 -0.41 Q 0.22 -0.33 0.31 -0.43 Q 0.45 -0.48 0.42 -0.64 Q 0.45 -0.76 0.37 -0.86 Q 0.26 -0.74 0.16 -0.76 Q 0.06 -0.74 -0.07 -0.86 Z") // beard
            fill("#ffffff", "M -0.05 -0.86 Q -0.12 -0.6 0 -0.5 Q 0.04 -0.4 0.14 -0.44 Q 0.22 -0.36 0.3 -0.46 Q 0.42 -0.5 0.4 -0.64 Q 0.42 -0.76 0.36 -0.84 Q 0.26 -0.74 0.16 -0.76 Q 0.06 -0.74 -0.05 -0.86 Z")
            stroke("#cbd5e1", 0.022, "M 0.02 -0.62 Q 0.08 -0.54 0.14 -0.6 M 0.18 -0.56 Q 0.24 -0.48 0.3 -0.56 M 0.06 -0.52 Q 0.12 -0.46 0.16 -0.5") // its curls
            fill("#7f1d1d", "M 0.16 -0.75 Q 0.25 -0.6 0.34 -0.75 Z")                     // a laughing mouth
            fill("#fb7185", "E 0.25 -0.69 0.045 0.022 0")
            both("#ffffff", "#cbd5e1", 0.012, "M 0.24 -0.8 Q 0.34 -0.84 0.4 -0.74 Q 0.3 -0.72 0.24 -0.76 Q 0.16 -0.7 0.06 -0.74 Q 0.12 -0.84 0.24 -0.8 Z") // moustache
            fill("#f79a94", "C 0.1 -0.83 0.05")                                          // rosy cheeks
            fill("#f79a94", "C 0.35 -0.84 0.04")
            fill("#f08c84", "C 0.27 -0.84 0.055")                                        // nose
            fill("#fde4df", "C 0.255 -0.86 0.018")
            if wink {
              fill("#1c1009", "C 0.16 -0.92 0.032")                                      // (a wink: one eye pops open)
              fill("#ffffff", "C 0.17 -0.93 0.011")
            } else {
              stroke("#1c1009", 0.024, "M 0.11 -0.9 Q 0.16 -0.965 0.21 -0.9")            // eyes shut with laughing
            }
            stroke("#1c1009", 0.022, "M 0.265 -0.905 Q 0.305 -0.96 0.345 -0.905")
            stroke("#f8fafc", 0.035, "M 0.1 -0.99 Q 0.16 -1.03 0.21 -0.99 M 0.26 -0.995 Q 0.31 -1.03 0.35 -0.985") // eyebrows
            shade(["#f87171", "#dc2626", "#991b1b"], 0, -1.3, 0, -0.96,
              "M 0.35 -0.98 Q 0.3 -1.3 0.02 -1.28 Q -0.22 -1.26 -0.36 -1.06 Q -0.14 -1.14 -0.07 -0.96 Z") // hat
            stroke("#991b1b", 0.02, "M 0.16 -1.22 Q -0.06 -1.21 -0.2 -1.12")             // its fold
            stroke("#cbd5e1", 0.135, "M -0.07 -0.97 Q 0.14 -1.07 0.35 -0.98")            // fur brim
            stroke("#ffffff", 0.1, "M -0.07 -0.97 Q 0.14 -1.07 0.35 -0.98")
            fill("#cbd5e1", "C -0.38 -1.04 0.1")                                         // pompom
            fill("#ffffff", "C -0.385 -1.05 0.082")
            stroke("#991b1b", 0.18, "M 0.1 -0.42 L 0.46 -0.32")                          // arm on the reins
            stroke("#dc2626", 0.14, "M 0.1 -0.42 L 0.46 -0.32")
            stroke("#ffffff", 0.17, "M 0.42 -0.33 L 0.44 -0.325")
            fill("#e8b08c", "C 0.52 -0.3 0.085")                                         // its hand
            fill("#f5c9a6", "C 0.515 -0.31 0.07")
            stroke("#7f1d1d", 0.2, "M 0.24 -0.5 L 0.64 -0.86")                           // the arm held out
            stroke("#dc2626", 0.16, "M 0.24 -0.5 L 0.64 -0.86")
            stroke("#f87171", 0.04, "M 0.25 -0.56 L 0.58 -0.86")
            stroke("#ffffff", 0.2, "M 0.63 -0.85 L 0.66 -0.88")
            stroke("#f5c9a6", 0.055, "M 0.76 -0.98 L 0.9 -1.14 M 0.78 -0.96 L 0.96 -1.04 M 0.74 -1 L 0.8 -1.18 M 0.72 -0.98 L 0.66 -1.12") // an open hand
            fill("#f5c9a6", "C 0.75 -0.96 0.1")
            fill("#e8b08c", "C 0.74 -0.95 0.04")
            if wink {                                                                   // the wink's twinkle
              push(0.5, -1.22, 0, 1)
              add("#fef9c3", nil, 0, "M 0 -0.24 Q 0.03 -0.03 0.24 0 Q 0.03 0.03 0 0.24 Q -0.03 0.03 -0.24 0 Q -0.03 -0.03 0 -0.24 Z", "#fde047", 10)
              fill("#ffffff", "C 0 0 0.05")
              pop()
            }
            unzoom()
            stroke("#b45309", 0.13, SleighArt.runner)                                       // runner: a gold tube
            stroke("#fbbf24", 0.08, SleighArt.runner)
            stroke("#fef3c7", 0.025, SleighArt.runner)
            stroke("#b45309", 0.1, "M -0.5 0.34 L -0.5 0.62 M 0.35 0.34 L 0.35 0.62")
            stroke("#fbbf24", 0.06, "M -0.5 0.34 L -0.5 0.62 M 0.35 0.34 L 0.35 0.62")
            shade(["#f87171", "#dc2626", "#991b1b"], 0, -0.86, 0, 0.3, SleighArt.body, "#ef4444", 14)
            fill("#7f1d1d", "M -0.87 0.16 L 0.9 0.16 Q 0.8 0.34 0.5 0.34 L -0.72 0.34 Z") // lower panel
            stroke("#fbbf24", 0.035, "M -0.87 0.16 L 0.9 0.16")
            stroke("#fecaca", 0.04, "M -0.92 -0.6 Q -0.98 -0.16 -0.72 0.06")             // shine on the back
            stroke("#fbbf24", 0.06, SleighArt.body)
            stroke("#fef3c7", 0.018, SleighArt.body)
            stroke("#fbbf24", 0.07, "M -0.8 -0.86 Q -0.74 -1.06 -0.92 -1.04 Q -1.06 -0.98 -0.98 -0.86 Q -0.9 -0.78 -0.86 -0.9") // gold scrolls
            stroke("#fbbf24", 0.06, "M 0.86 -0.64 Q 0.7 -0.8 0.86 -0.86 Q 1 -0.84 0.95 -0.72")
            stroke("#fde68a", 0.04, "M -0.56 0.04 Q -0.36 -0.1 -0.2 0.02 Q -0.1 0.1 -0.04 0 Q 0 -0.08 -0.08 -0.06 " +
              "M 0.08 0.04 Q 0.28 -0.1 0.44 0.02 Q 0.54 0.1 0.6 0 Q 0.64 -0.08 0.56 -0.06")  // gold filigree
            fill("#fde68a", "C -0.5 0.25 0.035")                                         // studs
            fill("#fde68a", "C 0 0.25 0.035")
            fill("#fde68a", "C 0.5 0.25 0.035")
        }

        mutating func build(card: Bool, team left: Int, solo: Int?) {
            if card {
                // Reins from Santa's mitten up to Rudolph's harness, then the two
                stroke("#3b2412", 0.055, "M 0.86 1.28 Q 1.7 0.3 0.64 -1.1")
                push(-0.16, 1.8, 0, 1.4)
                sleighAndSanta()
                pop()
                push(0.3, -1.35, -0.08, 1.05)
                reindeer(far: false, redNose: true)
                reindeerGear()
                pop()
                return
            }

            let count = SleighArt.reindeerCount
            if let solo {
                // One piece alone, about its own centre
                push(0, 0, 0, SleighArt.size)
                if solo >= count {
                    push(0, 0, 0, SleighArt.sleighScale)
                    sleighAndSanta()
                } else {
                    push(0, 0, 0, SleighArt.reindeerScale)
                    if solo < count - 1 && solo % 2 == 0 {
                        reindeer(far: true, redNose: false)
                        stroke(gear, 0.15, "M 0.26 -0.27 Q 0.4 0 0.3 0.27")
                    } else {
                        reindeer(far: false, redNose: solo == count - 1)
                        reindeerGear()
                    }
                }
                pop()
                pop()
                return
            }

            let gone = count - left  // the reindeer numbered below this have fallen
            push(0, 0, SleighArt.tilt, SleighArt.size)
            push(-1.45, 0.05, 0, SleighArt.sleighScale)
            sleighAndSanta()
            pop()

            // --- Reins: Santa's mitten -> each harness -> Rudolph ---
            if left > 0 {
                stroke("#3b2412", 0.055, "M -0.88 -0.24 Q -0.4 -0.3 0.25 -0.06 L 1.12 -0.12 L 2 -0.24")
            }

            // --- The team: the far-side partners first, then the near side ---
            let team = SleighArt.team
            for i in 0..<(team.count - 1) {
                if i * 2 < gone { continue }
                push(team[i].0 + 0.14, team[i].1 - 0.17, team[i].2, SleighArt.reindeerScale)
                reindeer(far: true, redNose: false)
                stroke(gear, 0.15, "M 0.26 -0.27 Q 0.4 0 0.3 0.27")
                pop()
            }
            for i in 0..<team.count {
                if min(i * 2 + 1, count - 1) < gone { continue }
                push(team[i].0, team[i].1, team[i].2, SleighArt.reindeerScale)
                reindeer(far: false, redNose: i == team.count - 1)
                reindeerGear()
                pop()
            }

            pop()
        }
    }
}
