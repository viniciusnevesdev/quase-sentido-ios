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
struct FeedbackRecord: Codable, Identifiable, Equatable {
    var id: UUID { entry.id }
    var entry: CaptionEntry
    var verdict: Verdict? = nil
    var score: Int? = nil
    var reasons: [String] = []
    var correction = ""
    var note = ""
    var date = Date()
    var ratingLabel:String {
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
            if r.score != nil {row["escala"]=["min":0,"max":10]}
            if let batch=r.entry.batchID {row["sessao"]=batch.uuidString}
            return row
        }
        let encoder=JSONEncoder();encoder.dateEncodingStrategy = .iso8601
        let creative=try JSONSerialization.jsonObject(with:encoder.encode(contributions))
        return try JSONSerialization.data(withJSONObject:["schema":"quase-sentido.avaliacoes.v3","registros":items,"contribuicoes":creative],options:[.prettyPrinted,.sortedKeys,.withoutEscapingSlashes])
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
