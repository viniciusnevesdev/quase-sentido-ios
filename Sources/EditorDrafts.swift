import Foundation
import CryptoKit

// Invalid edits are deliberately separate from the validated app state.
struct EditorBuffer: Codable, Equatable {
    var first = "", second = "", third = "", fourth = ""
}
enum EditorDrafts {
    // An imported set is staged in an independent directory. Only committing
    // its epoch in StoredState switches the active editor drafts.
    private struct DraftRecord:Codable{let id:String;let buffer:EditorBuffer}
    private static var activeDirectory:URL?
    private static var activeEpoch:UUID?
    static func configure(base:URL,epoch:UUID?){
        activeEpoch=epoch
        activeDirectory=epoch.map{base.appendingPathComponent("EditorDrafts-"+$0.uuidString,isDirectory:true)}
    }
    static func path(base:URL,epoch:UUID?)->URL{
        base.appendingPathComponent(epoch.map{"EditorDrafts-"+$0.uuidString} ?? "EditorDrafts",isDirectory:true)
    }
    private static func directory(_ defaults:UserDefaults)->URL?{
        guard defaults === UserDefaults.standard else{return nil}
        return activeDirectory ?? FileManager.default.urls(for:.applicationSupportDirectory,in:.userDomainMask).first.map{path(base:$0,epoch:nil)}
    }
    private static func epoch(_ defaults:UserDefaults)->UUID?{
        defaults === UserDefaults.standard ? activeEpoch:nil
    }
    private static func prefix(_ epoch:UUID?)->String{
        epoch.map{"editor.draft.epoch."+$0.uuidString+"."} ?? "editor.draft."
    }
    private static func filename(_ id:String,epoch:UUID?)->String{
        if epoch != nil{
            return SHA256.hash(data:Data(id.utf8)).map{String(format:"%02x",$0)}.joined()+".json"
        }
        return Data(id.utf8).base64EncodedString().replacingOccurrences(of:"/",with:"_").replacingOccurrences(of:"+",with:"-")+".json"
    }
    private static func decodedID(_ url:URL)->String?{
        let encoded=url.deletingPathExtension().lastPathComponent.replacingOccurrences(of:"_",with:"/").replacingOccurrences(of:"-",with:"+")
        return Data(base64Encoded:encoded).flatMap{String(data:$0,encoding:.utf8)}
    }
    private static func file(_ id:String,defaults:UserDefaults)->URL?{
        directory(defaults)?.appendingPathComponent(filename(id,epoch:epoch(defaults)))
    }
    private static func decodeFile(_ data:Data,id:String,epoch:UUID?)->EditorBuffer?{
        if epoch != nil{
            guard let record=try? JSONDecoder().decode(DraftRecord.self,from:data),record.id==id else{return nil}
            return record.buffer
        }
        return try? JSONDecoder().decode(EditorBuffer.self,from:data)
    }
    static func load(_ id:String,fallback:EditorBuffer,defaults:UserDefaults = .standard)->EditorBuffer{
        let ep=epoch(defaults)
        if let data=defaults.data(forKey:prefix(ep)+id),let value=try? JSONDecoder().decode(EditorBuffer.self,from:data){return value}
        if let url=file(id,defaults:defaults),let data=try? Data(contentsOf:url),let value=decodeFile(data,id:id,epoch:ep){return value}
        return fallback
    }
    static func save(_ value:EditorBuffer,id:String,defaults:UserDefaults = .standard){
        guard let data=try? JSONEncoder().encode(value) else{return}
        let ep=epoch(defaults)
        // Epoch-specific defaults are an independent fallback. Restored drafts
        // never resurrect unrelated legacy defaults.
        defaults.set(data,forKey:prefix(ep)+id)
        if let url=file(id,defaults:defaults){
            do{
                try FileManager.default.createDirectory(at:url.deletingLastPathComponent(),withIntermediateDirectories:true)
                let bytes:Data
                if ep==nil{bytes=data}else{bytes=try JSONEncoder().encode(DraftRecord(id:id,buffer:value))}
                try bytes.write(to:url,options:.atomic)
            }catch{NSLog("Quase Nexo: rascunho de editor mantido na cópia alternativa")}
        }
    }
    static func clear(_ id:String,defaults:UserDefaults = .standard){
        defaults.removeObject(forKey:prefix(epoch(defaults))+id)
        if let url=file(id,defaults:defaults){try? FileManager.default.removeItem(at:url)}
    }
    static func clearPrefix(_ idPrefix:String,defaults:UserDefaults = .standard){
        let ep=epoch(defaults),tag=prefix(ep)+idPrefix
        for k in defaults.dictionaryRepresentation().keys where k.hasPrefix(tag){defaults.removeObject(forKey:k)}
        if let dir=directory(defaults),let urls=try? FileManager.default.contentsOfDirectory(at:dir,includingPropertiesForKeys:nil){
            for url in urls where url.pathExtension=="json"{
                let id:String?
                if ep != nil,let data=try? Data(contentsOf:url){id=(try? JSONDecoder().decode(DraftRecord.self,from:data))?.id}
                else{id=decodedID(url)}
                if let id,id.hasPrefix(idPrefix){try? FileManager.default.removeItem(at:url)}
            }
        }
    }
    static func exists(_ id:String)->Bool{
        UserDefaults.standard.data(forKey:prefix(activeEpoch)+id) != nil ||
        (file(id,defaults:.standard).map{FileManager.default.fileExists(atPath:$0.path)} ?? false)
    }
    static func snapshot(base:URL,epoch:UUID?,includeLegacyDefaults:Bool)throws->[String:EditorBuffer]{
        let dir=path(base:base,epoch:epoch),fm=FileManager.default
        var result:[String:EditorBuffer]=[:],invalid=Set<String>()
        if fm.fileExists(atPath:dir.path){
            for url in try fm.contentsOfDirectory(at:dir,includingPropertiesForKeys:nil) where url.pathExtension=="json"{
                let data=try Data(contentsOf:url)
                if epoch != nil{
                    guard let record=try? JSONDecoder().decode(DraftRecord.self,from:data),filename(record.id,epoch:epoch)==url.lastPathComponent else{throw CocoaError(.fileReadCorruptFile)}
                    result[record.id]=record.buffer
                }else{
                    guard let id=decodedID(url) else{throw CocoaError(.fileReadCorruptFile)}
                    if let value=decodeFile(data,id:id,epoch:nil){result[id]=value}else{invalid.insert(id)}
                }
            }
        }
        if includeLegacyDefaults{
            let tag=prefix(epoch)
            for (key,value) in UserDefaults.standard.dictionaryRepresentation() where key.hasPrefix(tag){
                let id=String(key.dropFirst(tag.count))
                if epoch==nil && id.hasPrefix("epoch."){continue}
                if let data=value as? Data,let decoded=try? JSONDecoder().decode(EditorBuffer.self,from:data){
                    result[id]=decoded;invalid.remove(id)
                }else if result[id]==nil{invalid.insert(id)}
            }
        }
        guard invalid.isEmpty else{throw CocoaError(.fileReadCorruptFile)}
        return result
    }
    static func stage(_ drafts:[String:EditorBuffer],base:URL,epoch:UUID)throws{
        let dir=path(base:base,epoch:epoch)
        try FileManager.default.createDirectory(at:dir,withIntermediateDirectories:false)
        do{
            for (id,buffer) in drafts{
                try JSONEncoder().encode(DraftRecord(id:id,buffer:buffer)).write(to:dir.appendingPathComponent(filename(id,epoch:epoch)),options:.atomic)
            }
        }catch{try? FileManager.default.removeItem(at:dir);throw error}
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
