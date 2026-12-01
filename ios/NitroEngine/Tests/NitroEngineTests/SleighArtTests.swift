import XCTest
import JavaScriptCore
@testable import NitroEngine

/// The Santa Sleigh skin's art (SleighArt.swift) against the web's
/// santaSleighShapes in the real www/game.js: the same shapes, colors and
/// numbers for every fire in the catalog, plus what each fire dresses the
/// reindeer in.
final class SleighArtTests: XCTestCase {

    /// One op as the web lists it: ["M", x, y], ["Z"], ["C", cx, cy, r] ...
    private func flat(_ op: SleighOp) -> (String, [Double]) {
        switch op {
        case .move(let x, let y): return ("M", [x, y])
        case .line(let x, let y): return ("L", [x, y])
        case .quad(let cx, let cy, let x, let y): return ("Q", [cx, cy, x, y])
        case .close: return ("Z", [])
        case .circle(let cx, let cy, let r): return ("C", [cx, cy, r])
        case .ellipse(let cx, let cy, let rx, let ry, let rot): return ("E", [cx, cy, rx, ry, rot])
        }
    }

    private func webShapes(_ context: JSContext, R: Double, flame: Flame?, card: Bool, wink: Bool = false,
                           team: Int = SleighArt.reindeerCount, solo: Int? = nil, trot: Bool = false) throws -> [[String: Any]] {
        let oracle = OracleParityTests()
        let json = context.evaluateScript("JSON.stringify(NeonNebula.santaSleighShapes(\(R), \(oracle.js(flame)), { card: \(card), wink: \(wink), trot: \(trot), team: \(team)\(solo.map { ", solo: \($0)" } ?? "") }))").toString() ?? ""
        let parsed = try JSONSerialization.jsonObject(with: Data(json.utf8))
        return try XCTUnwrap(parsed as? [[String: Any]])
    }

    /// Every fire (and no fire), at two ship sizes: Swift and the web build
    /// the same list.
    func testShapesMatchTheWebForEveryFire() throws {
        let context = try OracleParityTests().loadOracle()
        let fires: [Flame?] = [nil] + GearCatalog.flames.map { Optional($0) }
        for flame in fires {
            // the game's team, the flyby's, and the card's close-up
            // the game's team (and with Santa winking), the flyby's, and the card's close-up
            // also with reindeer lost, and each piece alone as it falls
            let n = SleighArt.reindeerCount
            var looks: [(Double, Bool, Bool, Int, Int?, Bool)] = [(15.0, false, false, n, nil, false), (15.0, false, true, n, nil, false), (5.2, false, false, n, nil, false), (10.0, true, false, n, nil, false)]
            for team in 0..<n { looks.append((15.0, false, false, team, nil, false)) }
            for solo in 0...n { looks.append((15.0, false, false, n, solo, false)) }
            for solo in 0..<n { looks.append((15.0, false, false, n, solo, true)) } // the other step of the trot
            for (R, card, wink, team, solo, trot) in looks {
                let name = "\(flame?.id ?? "no fire") R=\(R)\(card ? " card" : "")\(wink ? " wink" : "") team \(team) solo \(String(describing: solo))"
                let web = try webShapes(context, R: R, flame: flame, card: card, wink: wink, team: team, solo: solo, trot: trot)
                let mine = SleighArt.shapes(R: R, flame: flame, card: card, wink: wink, team: team, solo: solo, trot: trot)
                XCTAssertEqual(mine.count, web.count, "\(name): shape count")
                guard mine.count == web.count else { continue }
                for (i, (a, b)) in zip(mine, web).enumerated() {
                    let at = "\(name) shape \(i)"
                    XCTAssertEqual(a.fill?.css, b["fill"] as? String, "\(at): fill")
                    XCTAssertEqual(a.stroke?.css, b["stroke"] as? String, "\(at): stroke")
                    XCTAssertEqual(a.glow?.css, b["glow"] as? String, "\(at): glow")
                    XCTAssertEqual(a.w, (b["w"] as? NSNumber)?.doubleValue ?? .nan, accuracy: 1e-9, "\(at): width")
                    XCTAssertEqual(a.blur, (b["blur"] as? NSNumber)?.doubleValue ?? .nan, accuracy: 1e-9, "\(at): blur")
                    let webGrad = b["grad"] as? [String: Any]
                    XCTAssertEqual(a.grad == nil, webGrad == nil, "\(at): shaded")
                    if let grad = a.grad, let webGrad {
                        XCTAssertEqual(grad.stops.map(\.css), webGrad["stops"] as? [String], "\(at): gradient colors")
                        for (key, mine) in [("x0", grad.x0), ("y0", grad.y0), ("x1", grad.x1), ("y1", grad.y1)] {
                            XCTAssertEqual(mine, (webGrad[key] as? NSNumber)?.doubleValue ?? .nan, accuracy: 1e-9, "\(at): gradient \(key)")
                        }
                    }
                    let ops = try XCTUnwrap(b["d"] as? [[Any]], "\(at): d")
                    XCTAssertEqual(a.d.count, ops.count, "\(at): op count")
                    guard a.d.count == ops.count else { continue }
                    for (j, (op, webOp)) in zip(a.d, ops).enumerated() {
                        let (letter, numbers) = flat(op)
                        XCTAssertEqual(letter, webOp.first as? String, "\(at) op \(j)")
                        let webNumbers = webOp.dropFirst().map { ($0 as? NSNumber)?.doubleValue ?? .nan }
                        XCTAssertEqual(numbers.count, webNumbers.count, "\(at) op \(j): argument count")
                        for (x, y) in zip(numbers, webNumbers) {
                            XCTAssertEqual(x, y, accuracy: 1e-9, "\(at) op \(j)")
                        }
                    }
                }
            }
        }
    }

    private func fills(_ shapes: [SleighShape], _ color: CSSColor) -> Int {
        shapes.filter { $0.fill == color }.count
    }

    /// The reindeer wear the fire: armor for Iron Forge, boots for the speed
    /// fires, and a different look for every fire in the shop.
    func testEachFireDressesTheReindeer() {
        let plain = SleighArt.shapes(R: 15, flame: nil)
        XCTAssertEqual(plain, SleighArt.shapes(R: 15, flame: GearCatalog.flame(id: "classic")),
                       "no fire is dressed like Classic Fire")
        XCTAssertEqual(plain.filter { $0.glow != nil }.count, 6, "the sleigh, Santa, the three near reindeer and Rudolph's nose glow")
        XCTAssertGreaterThanOrEqual(plain.filter { $0.grad != nil }.count, 15, "shaded like a rocket's hull")

        var looks: [[SleighShape]] = []
        for flame in GearCatalog.flames {
            let shapes = SleighArt.shapes(R: 15, flame: flame)
            XCTAssertFalse(looks.contains(shapes), "\(flame.id): its own look")
            looks.append(shapes)
            XCTAssertEqual(shapes, SleighArt.shapes(R: 15, flame: flame), "\(flame.id): stable")
            switch flame.power {
            case .armor:
                // barding, neck plate and helmet on each of the three near reindeer
                XCTAssertEqual(fills(shapes, "#94a3b8") - fills(plain, "#94a3b8"), 9, "\(flame.id): steel plates")
            case .fast:
                // a boot on every hoof of the three near reindeer
                let boots = shapes.filter { $0.stroke == "#1e293b" }.count
                XCTAssertEqual(boots, 12, "\(flame.id): speed boots")
            default:
                break
            }
        }
        XCTAssertTrue(GearCatalog.flames.contains { $0.power == .armor })
        XCTAssertTrue(GearCatalog.flames.contains { $0.power == .fast })
    }

    /// The art stays inside the reach the renderer's sprite allows for.
    func testArtStaysWithinThreeRadii() {
        for flame in [nil] + GearCatalog.flames.map({ Optional($0) }) {
            var reach = 0.0
            for shape in SleighArt.shapes(R: 1, flame: flame) {
                for op in shape.d {
                    switch op {
                    case .move(let x, let y), .line(let x, let y):
                        reach = max(reach, (x * x + y * y).squareRoot() + shape.w / 2)
                    case .quad(let cx, let cy, let x, let y):
                        reach = max(reach, (cx * cx + cy * cy).squareRoot(), (x * x + y * y).squareRoot() + shape.w / 2)
                    case .circle(let cx, let cy, let r):
                        reach = max(reach, (cx * cx + cy * cy).squareRoot() + r + shape.w / 2)
                    case .ellipse(let cx, let cy, let rx, let ry, _):
                        reach = max(reach, (cx * cx + cy * cy).squareRoot() + max(rx, ry) + shape.w / 2)
                    case .close:
                        break
                    }
                }
            }
            XCTAssertGreaterThan(reach, 2, "\(flame?.id ?? "no fire"): the team reaches well past the rocket's nose")
            XCTAssertLessThan(reach, SleighArt.reach, "\(flame?.id ?? "no fire"): inside the sprite")
        }
    }

    /// Santa winks on the same frames as the web's, only once the run is
    /// 30 s old, and the wink changes the picture (an eye and a twinkle).
    func testWinkClockMatchesTheWeb() throws {
        let context = try OracleParityTests().loadOracle()
        var winking = 0
        for frame in 0..<6000 {
            let web = context.evaluateScript("NeonNebula.sleighWinks(\(frame))").toBool()
            XCTAssertEqual(SleighArt.winks(frame: frame), web, "frame \(frame)")
            if SleighArt.winks(frame: frame) { winking += 1 }
        }
        XCTAssertFalse(SleighArt.winks(frame: SleighArt.winkAfter - 1), "not before the pilot has got far")
        XCTAssertTrue(SleighArt.winks(frame: SleighArt.winkAfter))
        XCTAssertEqual(winking, 9 * SleighArt.winkFrames, "only occasionally")
        let open = SleighArt.shapes(R: 15, flame: nil), wink = SleighArt.shapes(R: 15, flame: nil, wink: true)
        XCTAssertNotEqual(open, wink)
        XCTAssertEqual(wink.filter { $0.glow != nil }.count, open.filter { $0.glow != nil }.count + 1, "the twinkle glows")
    }

    /// One reindeer per life, counted the way the web counts them.
    func testTeamFollowsTheLivesLikeTheWeb() throws {
        let context = try OracleParityTests().loadOracle()
        for health in stride(from: -30, through: 140, by: 1) {
            for frozen in 0...GameConstants.freezeStages {
                let web = Int(context.evaluateScript("NeonNebula.sleighTeamLeft(\(health), \(frozen))").toInt32())
                XCTAssertEqual(SleighArt.teamLeft(health: health, frozen: frozen), web, "health \(health) frozen \(frozen)")
            }
        }
        XCTAssertEqual(SleighArt.reindeerCount, GameConstants.freezeStages, "as many reindeer as lives")
        XCTAssertEqual([100, 75, 50, 25, 0].map { SleighArt.teamLeft(health: $0, frozen: 0) }, [5, 4, 3, 2, 0])
        XCTAssertEqual((0...5).map { SleighArt.teamLeft(health: 100, frozen: $0) }, [5, 4, 3, 2, 1, 0])
        let source = try String(contentsOf: OracleParityTests.gameJSURL(), encoding: .utf8)
        XCTAssertTrue(source.contains("var SLEIGH_FALL = { vx: -1.2, vxStep: -0.3, vy: -3.2, gravity: 0.22, spin: 0.09 };"))
        XCTAssertTrue(source.contains("var SLEIGH_RETURN = { speed: 5, startX: -260, startY: 40, lean: -0.55, eat: 54, bite: 18, step: 7, hop: 0.22 };"))
        XCTAssertEqual([SleighArt.returnSpeed, SleighArt.returnStartX, SleighArt.returnStartY, SleighArt.returnLean, SleighArt.returnHop], [5, -260, 40, -0.55, 0.22])
        XCTAssertEqual(SleighArt.returnStep, 7)
        XCTAssertEqual([SleighArt.returnEat, SleighArt.returnBite], [54, 18])
        XCTAssertTrue(source.contains("var SLEIGH_HO = [-2.1, -3, '#fde68a', 1.3];"))
        XCTAssertEqual([SleighArt.hoX, SleighArt.hoY, SleighArt.hoScale], [-2.1, -3, 1.3])
        XCTAssertEqual(SleighArt.hoColor, "#fde68a")
        XCTAssertEqual([SleighArt.fallVx, SleighArt.fallVxStep, SleighArt.fallVy, SleighArt.fallGravity, SleighArt.fallSpin], [-1.2, -0.3, -3.2, 0.22, 0.09])
    }

    func testIceBarConstantsMatchTheWeb() throws {
        let context = try OracleParityTests().loadOracle()
        // SLEIGH_ICE lives inside game.js's closure; read it from the source.
        let source = try String(contentsOf: OracleParityTests.gameJSURL(), encoding: .utf8)
        XCTAssertTrue(source.contains("var SLEIGH_ICE = [1.55, -3.8, 3.5, -0.6];"))
        XCTAssertTrue(source.contains("var SLEIGH_ICE_TURN = Math.PI / 2 + SLEIGH_TILT;"))
        XCTAssertTrue(source.contains("var SLEIGH_TILT = 0;"))
        XCTAssertTrue(source.contains("var SLEIGH_SIZE = 1.45;"))
        XCTAssertTrue(source.contains("var SANTA_ZOOM = 1.5;"))
        XCTAssertEqual(SleighArt.santaZoom, 1.5)
        XCTAssertTrue(source.contains("var SLEIGH_LEAN = 0.35;"))
        XCTAssertEqual(SleighArt.tilt, 0)
        XCTAssertEqual(SleighArt.size, 1.45)
        XCTAssertEqual(SleighArt.lean, 0.35)
        XCTAssertEqual(SleighArt.iceHalfWidth, 1.55)
        XCTAssertEqual(SleighArt.iceFront, -3.8)
        XCTAssertEqual(SleighArt.iceBack, 3.5)
        XCTAssertEqual(SleighArt.iceShift, -0.6)
        XCTAssertEqual(SleighArt.iceTurn, context.evaluateScript("Math.PI / 2").toDouble(), accuracy: 1e-12)
    }
}
