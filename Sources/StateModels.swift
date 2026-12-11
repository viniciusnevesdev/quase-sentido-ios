import Foundation

func lines(_ s: String) -> [String] {
    s.components(separatedBy: .newlines).map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.filter { !$0.isEmpty }
}
func unique(_ a: [String]) -> [String] {
    var seen = Set<String>(); return a.filter { seen.insert($0).inserted }
}
func clean(_ s: String) -> String { s.trimmingCharacters(in: .whitespacesAndNewlines) }
func key(_ s: String) -> String { clean(s).folding(options: [.diacriticInsensitive,.caseInsensitive], locale: Locale(identifier: "pt_BR")) }

struct Association: Codable, Equatable, Identifiable {
    var termo = "", associacoes: [String] = [], significado = "", orientacao = ""
    var id: String { key(termo) }
}
struct Draft: Codable, Equatable {
    var mode = "profissional", procedure = "", shape = "", color = "", effect = "", finish = "", context = "", mandatory = "", mentions = ""
    var selected: [String] = []
    var contextType = "palavras", nexus = "medio", length = "media"
    var intensity = 3, style = 3
    var legacyStyle = "news", emoji = false
    func input(version: String, associations: [Association]) throws -> [String: Any] {
        if version == "original" {
            return ["theme":context,"style":legacyStyle,"level":intensity,"length":["curta":"short","media":"medium","longa":"long"][length] ?? "medium","emoji":emoji]
        }
        var d: [String: Any] = ["modo":mode,"intensidade":intensity,"extensao":length,"obrigatorios":lines(mandatory),"mencoes":lines(mentions)]
        if mode == "profissional" {
            d["procedimento"] = clean(procedure); d["formato"] = shape; d["produtos"] = selected
            d["cor"] = clean(color); d["efeito"] = clean(effect); d["acabamento"] = clean(finish)
            d["obrigatorios"] = unique(lines(mandatory) + [color,effect,finish].map(clean).filter { !$0.isEmpty })
        }
        if contextType == "textoBase" { d["textoBase"] = context } else { d["palavras"] = lines(context) }
        if ["0.5.0","0.5.1","0.5.3","0.5.5","0.6.0","0.6.1","0.6.2","0.6.3"].contains(version) { d["nexo"] = nexus }
        if ["0.5.5","0.6.0","0.6.1","0.6.2","0.6.3"].contains(version) { d["estilo"] = style; d["associacoes"] = try JSONSerialization.jsonObject(with:JSONEncoder().encode(associations)) }
        return d
    }
}
struct StoredState: Codable {
    var engine = "0.6.3", draft = Draft()
    var products: [String] = [], shapes = ["quadrado","oval","amendoado","bailarina","stiletto","redondo"]
    var associations: [Association] = []
    var history: [CaptionEntry] = []
    var variation: [String:[String]] = [:]
    var evaluations: [FeedbackRecord]? = nil
    var learningEnabled: Bool? = nil
    var contributions: [CreativeContribution]? = nil
    var semanticRankingEnabled: Bool? = nil
}

extension StoredState {
    mutating func migrate(supported:[String]) -> Bool {
        guard let preferred=supported.first else{return false}
        var changed=false
        if !supported.contains(engine){engine=preferred;changed=true}
        // Older records can contain both a numeric grade and a legacy category.
        if let records=evaluations {
            let normalized=records.map { record -> FeedbackRecord in
                var r=record
                if let score=r.score {
                    if (0...10).contains(score) {r.verdict=nil}
                    else {r.score=nil}
                }
                return r
            }
            if normalized != records {evaluations=normalized;changed=true}
        }
        return changed
    }
    mutating func appendHistory(_ entries:[CaptionEntry], engine:String, variation raw:[String]){
        variation[engine]=Array(raw.suffix(256))
        // History is not the same as the bounded anti-repetition cache.
        history.insert(contentsOf:entries,at:0)
        history.sort{$0.date>$1.date}
    }
    mutating func applyFeedback(_ record:FeedbackRecord){
        var r=record
        if let score=r.score {if (0...10).contains(score){r.verdict=nil}else{r.score=nil}}
        var rows=(evaluations ?? []).filter{$0.id != r.id}
        if r.score != nil || r.verdict != nil || !r.reasons.isEmpty || !r.correction.isEmpty || !r.note.isEmpty {rows.append(r)}
        evaluations=rows
    }
}
enum DiscreteStops {
    static func snap(_ value:Double,range:ClosedRange<Int>)->Int {
        guard value.isFinite else{return range.lowerBound}
        return Int(max(Double(range.lowerBound),min(Double(range.upperBound),value)).rounded())
    }
    static func position(_ x:Double,left:Double,right:Double,offset:Double,range:ClosedRange<Int>)->Int?{
        guard x.isFinite,left.isFinite,right.isFinite,offset.isFinite,abs(right-left)>0.01 else{return nil}
        let t=max(0,min(1,(x-offset-left)/(right-left)))
        return snap(Double(range.lowerBound)+t*Double(range.upperBound-range.lowerBound),range:range)
    }
}
enum StateDisk {
    static func read(_ url:URL)throws->StoredState{try JSONDecoder().decode(StoredState.self,from:Data(contentsOf:url))}
    static func write(_ state:StoredState,to url:URL)throws{try JSONEncoder().encode(state).write(to:url,options:.atomic)}
    static func restoreDraft(_ state:inout StoredState,main:URL,draft:URL){
        let fm=FileManager.default
        let date:(URL)->Date?={url in (try? fm.attributesOfItem(atPath:url.path)[.modificationDate]) as? Date}
        guard let draftDate=date(draft),draftDate>(date(main) ?? .distantPast),
              let data=try? Data(contentsOf:draft),let saved=try? JSONDecoder().decode(Draft.self,from:data) else{return}
        state.draft=saved
        state.draft.selected=state.draft.selected.filter{state.products.contains($0)}
        if !state.shapes.contains(state.draft.shape){state.draft.shape=""}
    }
    static func writeDraft(_ draft:Draft,to url:URL)throws{try JSONEncoder().encode(draft).write(to:url,options:.atomic)}

}
