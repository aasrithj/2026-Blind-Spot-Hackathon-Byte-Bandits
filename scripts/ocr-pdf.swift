import PDFKit
import Vision
import AppKit
let url = URL(fileURLWithPath: CommandLine.arguments[1])
let doc = PDFDocument(url: url)!
var out: [[String: Any]] = []
for i in 0..<doc.pageCount {
  let page = doc.page(at: i)!
  let b = page.bounds(for: .mediaBox)
  let scale: CGFloat = 3.0
  let w = Int(b.width*scale), h = Int(b.height*scale)
  let cs = CGColorSpaceCreateDeviceRGB()
  let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  ctx.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1)); ctx.fill(CGRect(x: 0, y: 0, width: w, height: h))
  ctx.scaleBy(x: scale, y: scale)
  page.draw(with: .mediaBox, to: ctx)
  let img = ctx.makeImage()!
  let req = VNRecognizeTextRequest()
  req.recognitionLevel = .accurate
  req.usesLanguageCorrection = false
  try! VNImageRequestHandler(cgImage: img, options: [:]).perform([req])
  for o in req.results ?? [] {
    guard let c = o.topCandidates(1).first else { continue }
    let bb = o.boundingBox
    out.append(["p": i+1, "t": c.string, "x": bb.minX, "y": 1-bb.midY, "w": bb.width, "h": bb.height, "c": c.confidence])
  }
}
let d = try! JSONSerialization.data(withJSONObject: out)
FileHandle.standardOutput.write(d)
