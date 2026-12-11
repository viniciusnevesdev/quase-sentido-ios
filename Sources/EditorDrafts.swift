import Foundation

// Invalid edits are deliberately separate from the validated app state.
struct EditorBuffer: Codable, Equatable {
    var first = "", second = "", third = "", fourth = ""
}
enum EditorDrafts {
    private static func directory(_ defaults: UserDefaults) -> URL? {
        // Standard defaults are backed by an atomic Application Support file.
        // Custom suites in unit tests stay isolated.
        guard defaults === UserDefaults.standard else { return nil }
        return FileManager.default.urls(for:.applicationSupportDirectory,in:.userDomainMask).first?.appendingPathComponent("EditorDrafts",isDirectory:true)
    }
    private static func file(_ id:String, defaults:UserDefaults)->URL? {
        let name=Data(id.utf8).base64EncodedString().replacingOccurrences(of:"/",with:"_").replacingOccurrences(of:"+",with:"-")
        return directory(defaults)?.appendingPathComponent(name+".json")
    }
    static func load(_ id: String, fallback: EditorBuffer, defaults: UserDefaults = .standard) -> EditorBuffer {
        let backup=file(id,defaults:defaults).flatMap{try? Data(contentsOf:$0)}
        for data in [defaults.data(forKey:"editor.draft."+id),backup].compactMap({$0}) {
            if let value=try? JSONDecoder().decode(EditorBuffer.self,from:data){return value}
        }
        return fallback
    }
    static func save(_ value: EditorBuffer, id: String, defaults: UserDefaults = .standard) {
        guard let data=try? JSONEncoder().encode(value) else{return}
        defaults.set(data,forKey:"editor.draft."+id)
        if let url=file(id,defaults:defaults){
            do {
                try FileManager.default.createDirectory(at:url.deletingLastPathComponent(),withIntermediateDirectories:true)
                try data.write(to:url,options:.atomic)
            }catch{/* Defaults retains the independent draft if the backup write fails. */}
        }
    }
    static func clear(_ id: String, defaults: UserDefaults = .standard) {
        defaults.removeObject(forKey:"editor.draft."+id)
        if let url=file(id,defaults:defaults){try? FileManager.default.removeItem(at:url)}
    }
    static func clearPrefix(_ prefix:String,defaults:UserDefaults = .standard){
        let tag="editor.draft."+prefix
        for k in defaults.dictionaryRepresentation().keys where k.hasPrefix(tag){defaults.removeObject(forKey:k)}
        if let dir=directory(defaults),let urls=try? FileManager.default.contentsOfDirectory(at:dir,includingPropertiesForKeys:nil){
            for url in urls where url.pathExtension=="json"{
                let encoded=url.deletingPathExtension().lastPathComponent.replacingOccurrences(of:"_",with:"/").replacingOccurrences(of:"-",with:"+")
                if let bytes=Data(base64Encoded:encoded),let id=String(data:bytes,encoding:.utf8),id.hasPrefix(prefix){try? FileManager.default.removeItem(at:url)}
            }
        }
    }
    static func exists(_ id: String) -> Bool {
        UserDefaults.standard.data(forKey:"editor.draft."+id) != nil || (file(id,defaults:.standard).map{FileManager.default.fileExists(atPath:$0.path)} ?? false)
    }
}
enum EditorChecks {
    static func items(_ s: String, label: String, max: Int, length: Int, association: Bool = false) -> [String] {
        let rows = s.components(separatedBy:.newlines)
        var out: [String] = []
        if rows.filter({!$0.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty}).count > max { out.append("\(label): limite de \(max) itens.") }
        for (i, original) in rows.enumerated() {
            let row = original.trimmingCharacters(in:.whitespacesAndNewlines)
            if row.isEmpty { continue }
            let prefix = "\(label), linha \(i+1)"
            if row.utf16.count > length { out.append("\(prefix): excede \(length) caracteres."); continue }
            let remainder=row.replacingOccurrences(of:"[\\p{L}\\p{M}\\p{N}]+(?:-[\\p{L}\\p{M}\\p{N}]+)+",with:"",options:.regularExpression)
            let forbidden = remainder.unicodeScalars.filter { scalar in
                let c = scalar.properties.generalCategory
                return c == .dashPunctuation || c == .format || (c == .control && scalar.value != 9) || [0x2212,0x2043,0x2500,0x2501,0x2e43,0x2796,0x2053,0x207b,0x208b].contains(scalar.value)
            }
            if !forbidden.isEmpty {
                let chars = Array(Set(forbidden.map { "'\(String($0))' (U+\(String($0.value,radix:16).uppercased()))" })).sorted().joined(separator:", ")
                out.append("\(prefix): caractere não aceito \(chars). Item: \(String(row.prefix(100)))")
            }
            if association {
                if row.contains("<") || row.contains(">") || row.range(of:"@[A-Za-z0-9_]",options:.regularExpression) != nil { out.append("\(prefix): use uma expressão sem marcações ou menções.") }
                if let last = row.last, ".!?;:".contains(last) { out.append("\(prefix): retire a pontuação final '\(last)'.") }
            }
        }
        return out
    }
    // Only separator dashes surrounded by spaces; never alter a brand's internal hyphen.
    static func replaceSeparators(_ s: String) -> String {
        s.replacingOccurrences(of:"[ \\t]+[-–—−]+[ \\t]+",with:" / ",options:.regularExpression)
    }
}
