import CNoterCore
import Foundation

enum NoterCore {
    static var defaultDocumentTitle: String {
        String(cString: noter_default_document_title())
    }

    static func normalizeDocumentTitle(_ title: String) -> String {
        title.withCString { pointer in
            guard let raw = noter_normalize_document_title(pointer) else {
                return defaultDocumentTitle
            }
            defer { noter_string_free(raw) }
            return String(cString: raw)
        }
    }

    static func isValidDocumentTitle(_ title: String) -> Bool {
        title.withCString { noter_is_valid_document_title($0) }
    }

    static func countWords(_ text: String) -> UInt32 {
        text.withCString { noter_count_words($0) }
    }
}
