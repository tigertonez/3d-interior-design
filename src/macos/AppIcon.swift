import AppKit

let destination = URL(fileURLWithPath: CommandLine.arguments[1])
let colorSpace = CGColorSpace(name: CGColorSpace.sRGB)!

func color(_ red: CGFloat, _ green: CGFloat, _ blue: CGFloat, _ alpha: CGFloat = 1) -> CGColor {
    CGColor(srgbRed: red, green: green, blue: blue, alpha: alpha)
}

func drawIcon(size: Int) -> Data {
    let context = CGContext(
        data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0,
        space: colorSpace, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    )!
    let scale = CGFloat(size) / 1024
    context.scaleBy(x: scale, y: scale)

    let plate = CGPath(roundedRect: CGRect(x: 92, y: 97, width: 840, height: 840), cornerWidth: 188, cornerHeight: 188, transform: nil)
    context.saveGState()
    context.setShadow(offset: CGSize(width: 0, height: -19), blur: 39, color: color(0.06, 0.08, 0.26, 0.33))
    context.setFillColor(color(0.15, 0.21, 0.80))
    context.addPath(plate)
    context.fillPath()
    context.restoreGState()

    context.saveGState()
    context.addPath(plate)
    context.clip()
    let gradient = CGGradient(
        colorsSpace: colorSpace,
        colors: [color(0.32, 0.37, 0.95), color(0.08, 0.15, 0.66)] as CFArray,
        locations: [0, 1]
    )!
    context.drawLinearGradient(gradient, start: CGPoint(x: 266, y: 936), end: CGPoint(x: 740, y: 96), options: [])
    context.restoreGState()

    context.translateBy(x: 512, y: 517)
    context.scaleBy(x: 25, y: -25)
    context.translateBy(x: -12, y: -12)
    context.setStrokeColor(color(0.89, 0.99, 0.41))
    context.setLineWidth(1.38)
    context.setLineJoin(.round)
    context.setLineCap(.round)
    let outline: [CGPoint] = [
        CGPoint(x: 3, y: 3), CGPoint(x: 21, y: 3), CGPoint(x: 21, y: 15),
        CGPoint(x: 15, y: 15), CGPoint(x: 15, y: 21), CGPoint(x: 3, y: 21),
    ]
    context.addLines(between: outline)
    context.closePath()
    context.addLines(between: [CGPoint(x: 3, y: 13), CGPoint(x: 10, y: 13), CGPoint(x: 10, y: 3)])
    context.addLines(between: [CGPoint(x: 10, y: 13), CGPoint(x: 10, y: 16)])
    context.addLines(between: [CGPoint(x: 15, y: 9), CGPoint(x: 21, y: 9)])
    context.strokePath()
    return NSBitmapImageRep(cgImage: context.makeImage()!).representation(using: .png, properties: [:])!
}

func iconChunk(_ type: String, _ payload: Data) -> Data {
    var chunk = Data(type.utf8)
    var length = UInt32(payload.count + 8).bigEndian
    withUnsafeBytes(of: &length) { chunk.append(contentsOf: $0) }
    chunk.append(payload)
    return chunk
}

var icons = Data()
for (type, size) in [("icp4", 16), ("icp5", 32), ("icp6", 64), ("ic07", 128), ("ic08", 256), ("ic09", 512), ("ic10", 1024)] {
    icons.append(iconChunk(type, drawIcon(size: size)))
}
try iconChunk("icns", icons).write(to: destination)
