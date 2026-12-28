import Foundation

enum AppConfig {
    static var frontendURL: URL {
        if let bundled = Bundle.module.url(forResource: "frontend-url", withExtension: "txt"),
           let raw = try? String(contentsOf: bundled, encoding: .utf8)
        {
            let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
            if let url = URL(string: trimmed), url.scheme != nil {
                return url
            }
        }
        return URL(string: "http://192.168.1.109:5173")!
    }
}
