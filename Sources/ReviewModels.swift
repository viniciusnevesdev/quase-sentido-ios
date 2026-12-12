import Foundation

struct CaptionEntry: Codable, Identifiable, Equatable {
    var id = UUID(), date = Date()
    var engine: String, text: String, raw: String, input: String, option: Int
    var favorite = false
    var batchID: UUID? = nil
}
enum Verdict: String, Codable, CaseIterable, Identifiable {
    case good = "Boa", fair = "Razoável", bad = "Ruim"
    var id: String { rawValue }
    var icon: String { switch self {case .good:return "hand.thumbsup";case .fair:return "minus.circle";case .bad:return "hand.thumbsdown"} }
}
enum QualityRating:Int,Codable,CaseIterable,Identifiable{
    case veryBad=1,bad,neutral,good,veryGood
    var id:Int{rawValue}
    var label:String{
        switch self{
        case .veryBad:return "Muito ruim"
        case .bad:return "Ruim"
        case .neutral:return "Indiferente"
        case .good:return "Bom"
        case .veryGood:return "Muito bom"
        }
    }
    // Bridge only; the stored rating stays on its actual 1–5 scale.
    var engineScore:Int{[0,2,5,8,10][rawValue-1]}
}
enum RatingChoice:Hashable{
    case none, quality(QualityRating), legacyScore(Int), legacyVerdict(Verdict)
    init(record:FeedbackRecord?){
        if let q=record?.quality{self = .quality(q)}
        else if let n=record?.score,(0...10).contains(n){self = .legacyScore(n)}
        else if let v=record?.verdict{self = .legacyVerdict(v)}
        else{self = .none}
    }
    init(draft:String,record:FeedbackRecord?){
        if draft=="none"{self = .none}
        else if draft.hasPrefix("quality:"),let n=Int(draft.dropFirst(8)),let q=QualityRating(rawValue:n){self = .quality(q)}
        else if draft.hasPrefix("verdict:"),let v=Verdict(rawValue:String(draft.dropFirst(8))){self = .legacyVerdict(v)}
        else if let n=Int(draft),(0...10).contains(n){self = .legacyScore(n)}
        else{self.init(record:record)}
    }
    var draft:String{
        switch self{
        case .none:return "none"
        case .quality(let q):return "quality:"+String(q.rawValue)
        case .legacyScore(let n):return String(n)
        case .legacyVerdict(let v):return "verdict:"+v.rawValue
        }
    }
    var label:String{
        switch self{
        case .none:return "Sem nota"
        case .quality(let q):return q.label
        case .legacyScore(let n):return "\(n)/10"
        case .legacyVerdict(let v):return v.rawValue
        }
    }
    var sliderPosition:Int{
        if case .quality(let q)=self{return q.rawValue}
        return 3
    }
    var isLegacy:Bool{
        switch self{case .legacyScore,.legacyVerdict:return true;default:return false}
    }
    func apply(to record:inout FeedbackRecord){
        record.quality=nil;record.score=nil;record.verdict=nil
        switch self{
        case .none:break
        case .quality(let q):record.quality=q
        case .legacyScore(let n):record.score=n
        case .legacyVerdict(let v):record.verdict=v
        }
    }
}
struct FeedbackRecord: Codable, Identifiable, Equatable {
    var id: UUID { entry.id }
    var entry: CaptionEntry
    var verdict: Verdict? = nil
    var score: Int? = nil
    var quality: QualityRating? = nil
    var reasons: [String] = []
    var correction = ""
    var note = ""
    var date = Date()
    var ratingLabel:String {
        if let quality{return quality.label}
        if let score {return "\(score)/10"}
        return verdict?.rawValue ?? "Sem nota"
    }
}
enum FeedbackReasons {
    static let all = ["Repetitivo","Sem graça","Artificial","Genérico","Associação ruim","Termo mal integrado","Excessivamente longo","Informação incorreta","Explica a piada","Nexo inadequado","Pouco criativo"]
}
enum FeedbackExport {
    static func data(_ records:[FeedbackRecord],contributions:[CreativeContribution]=[]) throws -> Data {
        let items: [[String:Any]] = records.map { r in
            var row:[String:Any] = ["id":r.id.uuidString,"geradoEm":ISO8601DateFormatter().string(from:r.entry.date),"avaliadoEm":ISO8601DateFormatter().string(from:r.date),"motor":r.entry.engine,"opcao":r.entry.option,"entrada":(try? JSONSerialization.jsonObject(with:Data(r.entry.input.utf8))) ?? r.entry.input,"metadados":(try? JSONSerialization.jsonObject(with:Data(r.entry.raw.utf8))) ?? r.entry.raw,"original":r.entry.text,"motivos":r.reasons,"corrigido":r.correction == r.entry.text ? "" : r.correction,"observacao":r.note]
            row["avaliacao"]=r.verdict?.rawValue as Any? ?? NSNull()
            row["nota"]=r.score as Any? ?? NSNull()
            if let q=r.quality{
                row["nota"]=q.rawValue
                row["avaliacao"]=q.label
                row["escala"]=["min":1,"max":5]
            }else if r.score != nil {row["escala"]=["min":0,"max":10]}
            if let batch=r.entry.batchID {row["sessao"]=batch.uuidString}
            return row
        }
        let encoder=JSONEncoder();encoder.dateEncodingStrategy = .iso8601
        let creative=try JSONSerialization.jsonObject(with:encoder.encode(contributions))
        return try JSONSerialization.data(withJSONObject:["schema":records.contains(where:{$0.quality != nil}) ? "quase-sentido.avaliacoes.v4":"quase-sentido.avaliacoes.v3","registros":items,"contribuicoes":creative],options:[.prettyPrinted,.sortedKeys,.withoutEscapingSlashes])
    }
}
enum ContributionKind:String,Codable,CaseIterable,Identifiable{
    case link="Ligação entre termos",humor="Mecanismo de humor",example="Exemplo de legenda",free="Sugestão livre"
    var id:String{rawValue}
}
struct CreativeContribution: Codable,Identifiable,Equatable{
    var id=UUID()
    var date=Date()
    var kind:ContributionKind
    var origin:String=""
    var destination:String=""
    var content:String=""
    var entry:CaptionEntry?=nil
}
struct HistoryGroup: Identifiable {
    let id:UUID
    var entries:[CaptionEntry]
    static func make(_ items:[CaptionEntry])->[HistoryGroup] {
        var result:[HistoryGroup]=[],indices:[UUID:Int]=[:]
        for e in items {
            // Older entries have no batch identifier. Do not invent sessions.
            let id=e.batchID ?? e.id
            if let index=indices[id]{result[index].entries.append(e)}
            else{indices[id]=result.count;result.append(HistoryGroup(id:id,entries:[e]))}
        }
        return result
    }
}
// Date sections group real sessions without changing their identities or entries.
struct HistoryDay:Identifiable{
    let id:Date
    var groups:[HistoryGroup]
    static func make(_ groups:[HistoryGroup],calendar:Calendar = .current)->[HistoryDay]{
        var days:[HistoryDay]=[],indices:[Date:Int]=[:]
        for group in groups{
            guard let entry=group.entries.first else{continue}
            let day=calendar.startOfDay(for:entry.date)
            if let index=indices[day]{days[index].groups.append(group)}
            else{indices[day]=days.count;days.append(HistoryDay(id:day,groups:[group]))}
        }
        return days
    }
}
extension CaptionEntry {
    var inputObject:[String:Any]{
        (try? JSONSerialization.jsonObject(with:Data(input.utf8))) as? [String:Any] ?? [:]
    }
    var inputTags:[String] {
        let d=inputObject
        var tags:[String]=[]
        func text(_ k:String)->String{(d[k] as? String ?? "").trimmingCharacters(in:.whitespacesAndNewlines)}
        func add(_ s:String){if !s.isEmpty && !tags.contains(s){tags.append(s)}}
        func fields(_ k:String){for value in d[k] as? [String] ?? []{add(value)}}
        add(["profissional":"Unhas","pessoal":"Pessoal","mensagem":"Mensagem"][text("modo")] ?? "")
        for k in ["procedimento","formato","cor","efeito","acabamento"]{add(text(k))}
        fields("produtos")
        add(["com_nexo":"Com nexo","medio":"Nexo médio","quase_sem_nexo":"Quase sem nexo"][text("nexo")] ?? "")
        add(["curta":"Curta","media":"Média","longa":"Longa","short":"Curta","medium":"Média","long":"Longa"][text("extensao").isEmpty ? text("length") : text("extensao")] ?? "")
        if let style=d["estilo"] as? Int {add("Estilo \(style)/5")}
        if let level=d["intensidade"] as? Int,d["estilo"]==nil{add("Intensidade \(level)/5")}
        fields("palavras");fields("obrigatorios");for mention in d["mencoes"] as? [String] ?? []{add(mention.hasPrefix("@") ? mention:"@"+mention)}
        if !text("textoBase").isEmpty {add("Texto-base")}
        if !text("theme").isEmpty {add(text("theme"))}
        add("Motor "+engine)
        return tags
    }
    var baseText:String { inputObject["textoBase"] as? String ?? "" }
}
