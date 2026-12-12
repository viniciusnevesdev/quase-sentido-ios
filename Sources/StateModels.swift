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
    // Identity of the last full atomic commit, not a wall-clock timestamp.
    var diskRevision: UUID? = nil
    var editorDraftEpoch: UUID? = nil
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
                if r.quality != nil {r.score=nil;r.verdict=nil}
                else if let score=r.score {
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
        if r.quality != nil {r.score=nil;r.verdict=nil}
        else if let score=r.score {if (0...10).contains(score){r.verdict=nil}else{r.score=nil}}
        var rows=(evaluations ?? []).filter{$0.id != r.id}
        if r.quality != nil || r.score != nil || r.verdict != nil || !r.reasons.isEmpty || !r.correction.isEmpty || !r.note.isEmpty {rows.append(r)}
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
struct DraftOverlay:Codable {
    let baseRevision:UUID?
    let draft:Draft
}
enum GenerationPayload {
    // The variation cache is expendable; the complete history is independent.
    // Only well-formed rows may cross the JS bridge.
    private static func validMetadata(_ row:[String:Any])->Bool {
        guard let text=row["texto"] as? String,!text.isEmpty else{return false}
        for key in ["familias","mecanismos","regras","humor"]{
            if let value=row[key],!(value is NSNull),!(value is [String]){return false}
        }
        if let paths=row["percursos"],!(paths is NSNull){
            guard let list=paths as? [[String:Any]] else{return false}
            for path in list {
                if let nodes=path["nos"],!(nodes is NSNull),!(nodes is [String]){return false}
            }
        }
        return true
    }
    static func validVariation(_ raw:[String])->[String]{
        raw.filter { text in
            guard let value=try? JSONSerialization.jsonObject(with:Data(text.utf8)),
                  let row=value as? [String:Any] else{return false}
            return validMetadata(row)
        }
    }
    static func eligibleForLearning(_ record:FeedbackRecord)->Bool{
        ["0.6.0","0.6.1","0.6.2","0.6.3"].contains(record.entry.engine)
    }
    static func training(_ records:[FeedbackRecord])->[[String:Any]]{
        records.sorted{$0.date<$1.date}.compactMap{record in
            guard eligibleForLearning(record),
                  let metadata=try? JSONSerialization.jsonObject(with:Data(record.entry.raw.utf8)),
                  let rowMetadata=metadata as? [String:Any],validMetadata(rowMetadata) else{return nil}
            var row:[String:Any]=["reasons":record.reasons,"metadata":rowMetadata,"correction":record.correction]
            if let quality=record.quality{row["score"]=quality.engineScore}
            else if let score=record.score{row["score"]=score}
            else if let verdict=record.verdict{row["verdict"]=verdict.rawValue}
            return row
        }
    }
}
enum StateDisk {
    static func read(_ url:URL)throws->StoredState{try JSONDecoder().decode(StoredState.self,from:Data(contentsOf:url))}
    static func write(_ state:StoredState,to url:URL)throws{try JSONEncoder().encode(state).write(to:url,options:.atomic)}
    static func restoreDraft(_ state:inout StoredState,main:URL,draft:URL){
        let fm=FileManager.default
        let date:(URL)->Date?={url in (try? fm.attributesOfItem(atPath:url.path)[.modificationDate]) as? Date}
        guard let data=try? Data(contentsOf:draft) else{return}
        let saved:Draft
        if let overlay=try? JSONDecoder().decode(DraftOverlay.self,from:data){
            guard overlay.baseRevision==state.diskRevision else{return}
            saved=overlay.draft
        }else{
            // Backward compatibility with the old plain Draft file.
            guard state.diskRevision==nil,let draftDate=date(draft),draftDate>(date(main) ?? .distantPast),
                  let legacy=try? JSONDecoder().decode(Draft.self,from:data) else{return}
            saved=legacy
        }
        state.draft=saved
        state.draft.selected=state.draft.selected.filter{state.products.contains($0)}
        if !state.shapes.contains(state.draft.shape){state.draft.shape=""}
    }
    static func writeDraft(_ draft:Draft,to url:URL)throws{try JSONEncoder().encode(draft).write(to:url,options:.atomic)}
    static func writeOverlay(_ draft:Draft,baseRevision:UUID?,to url:URL)throws{
        try JSONEncoder().encode(DraftOverlay(baseRevision:baseRevision,draft:draft)).write(to:url,options:.atomic)
    }

}
