import Foundation

// The lane's dimensions and the few mappings the slow parts use (`laneModel.ts`).

public enum Lane {
    public static let boards = 39.0
    public static let widthIn = 41.5
    public static let boardIn = widthIn / boards
    public static let leftU = 0.5
    public static let rightU = boards + 0.5
    /// Foul line to the end of the pin deck: 62 ft 10 3/16 in.
    public static let deckEndFt = 62 + (10 + 3.0 / 16) / 12
    public static let ballDiameterIn = 8.5
    public static let ballDiameterBoards = ballDiameterIn / boardIn
    public static let backRowFt = 62.6
}

public func imageToLane(_ H: Mat3, _ p: Point) -> (u: Double, v: Double) {
    let q = apply(inverted(H), p)
    return (q.x, q.y)
}

/// The ball's expected radius in pixels with its contact point at lane (u, v) (`expectedRadiusPx`).
public func expectedRadiusPx(_ H: Mat3, _ u: Double, _ v: Double) -> Double {
    let half = Lane.ballDiameterBoards / 2
    let a = apply(H, Point(u - half, v))
    let b = apply(H, Point(u + half, v))
    return jsHypot(b.x - a.x, b.y - a.y) / 2
}

/// The lane point under a ball whose circle is (c, r) in the picture (`contactPoint`).
public func contactPoint(_ H: Mat3, _ c: Point, _ r: Double) -> (contact: Point, u: Double, v: Double) {
    let d = downAt(H, c)
    let contact = Point(c.x + r * d.x, c.y + r * d.y)
    let l = imageToLane(H, contact)
    return (contact, l.u, l.v)
}

public struct Segment: Codable, Equatable, Sendable {
    public var a: Point
    public var b: Point
}

public struct LaneMarks: Codable, Equatable, Sendable {
    public var left: Segment
    public var right: Segment
    public var foul: Segment
    public var deck: Segment
}

/// The lane's edges, foul line and pin row in the picture, from a lane mapping (`laneMarksOf`).
public func laneMarksOf(_ H: Mat3) -> LaneMarks {
    func at(_ u: Double, _ v: Double) -> Point { apply(H, Point(u, v)) }
    return LaneMarks(
        left: Segment(a: at(Lane.leftU, 0), b: at(Lane.leftU, Lane.backRowFt)),
        right: Segment(a: at(Lane.rightU, 0), b: at(Lane.rightU, Lane.backRowFt)),
        foul: Segment(a: at(Lane.leftU, 0), b: at(Lane.rightU, 0)),
        deck: Segment(a: at(Lane.leftU, Lane.backRowFt), b: at(Lane.rightU, Lane.backRowFt))
    )
}
