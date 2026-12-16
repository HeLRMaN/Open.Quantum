import AppKit
import Foundation

let applicationURL = URL(fileURLWithPath: Bundle.main.bundlePath)
    .appendingPathComponent("Contents/Resources/OpenQuantum/index.html")

guard FileManager.default.fileExists(atPath: applicationURL.path) else {
    NSLog("OQ could not find its bundled application files.")
    exit(EXIT_FAILURE)
}

if !NSWorkspace.shared.open(applicationURL) {
    NSLog("OQ could not open the project in the default browser.")
    exit(EXIT_FAILURE)
}
