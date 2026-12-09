// Converts a Persian line to one SVG path with CoreText shaping.
// Right edge sits at x = 0, baseline at y = 0, y points down.
// Usage: swift outline.swift <font.ttf> <size> "<text>"
import CoreText
import Foundation

let a = CommandLine.arguments
let url = URL(fileURLWithPath: a[1]) as CFURL
let size = CGFloat(Double(a[2])!)
let desc = (CTFontManagerCreateFontDescriptorsFromURL(url) as! [CTFontDescriptor])[0]
let font = CTFontCreateWithFontDescriptor(desc, size, nil)
let attr = NSAttributedString(string: a[3], attributes: [NSAttributedString.Key(kCTFontAttributeName as String): font])
let line = CTLineCreateWithAttributedString(attr)
let width = CTLineGetTypographicBounds(line, nil, nil, nil)

func n(_ v: CGFloat) -> String { String(format: "%.1f", Double(v)) }
var d = ""
for run in CTLineGetGlyphRuns(line) as! [CTRun] {
    let count = CTRunGetGlyphCount(run)
    var glyphs = [CGGlyph](repeating: 0, count: count)
    var pos = [CGPoint](repeating: .zero, count: count)
    CTRunGetGlyphs(run, CFRange(location: 0, length: 0), &glyphs)
    CTRunGetPositions(run, CFRange(location: 0, length: 0), &pos)
    let f = (CTRunGetAttributes(run) as NSDictionary)[kCTFontAttributeName as String] as! CTFont
    for i in 0..<count {
        guard let p = CTFontCreatePathForGlyph(f, glyphs[i], nil) else { continue }
        let ox = pos[i].x - CGFloat(width), oy = pos[i].y
        p.applyWithBlock { e in
            let el = e.pointee
            func pt(_ k: Int) -> String { n(el.points[k].x + ox) + " " + n(-(el.points[k].y + oy)) }
            switch el.type {
            case .moveToPoint: d += "M" + pt(0)
            case .addLineToPoint: d += "L" + pt(0)
            case .addQuadCurveToPoint: d += "Q" + pt(0) + " " + pt(1)
            case .addCurveToPoint: d += "C" + pt(0) + " " + pt(1) + " " + pt(2)
            case .closeSubpath: d += "Z"
            @unknown default: break
            }
        }
    }
}
let out: [String: Any] = ["width": (width * 10).rounded() / 10, "d": d]
print(String(data: try! JSONSerialization.data(withJSONObject: out), encoding: .utf8)!)
