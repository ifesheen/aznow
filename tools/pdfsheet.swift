import AppKit
import Quartz
let a = CommandLine.arguments
let doc = PDFDocument(url: URL(fileURLWithPath: a[1]))!
let from = Int(a[3])!, to = min(Int(a[4])!, doc.pageCount), cols = Int(a[5])!, w = CGFloat(Int(a[6])!)
let first = doc.page(at: from)!.bounds(for: .mediaBox)
let h = w * first.height / first.width
let rows = (to - from + cols - 1) / cols
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(CGFloat(cols)*(w+8)), pixelsHigh: Int(CGFloat(rows)*(h+8)), bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.saveGraphicsState(); NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
NSColor.red.setFill(); NSRect(x:0,y:0,width:rep.pixelsWide,height:rep.pixelsHigh).fill()
for (k,i) in (from..<to).enumerated() {
  let img = doc.page(at: i)!.thumbnail(of: NSSize(width: w, height: h), for: .mediaBox)
  let r = NSRect(x: CGFloat(cols-1-k%cols)*(w+8), y: CGFloat(rep.pixelsHigh) - CGFloat(k/cols+1)*(h+8), width: w, height: h)
  NSColor.white.setFill(); r.fill(); img.draw(in: r)
}
NSGraphicsContext.restoreGraphicsState()
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: a[2]))
