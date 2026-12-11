import Foundation
@main struct TestRunner {
    static func main() throws {
        let path = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
        var n = 0
        for v in NativeEngine.versions {
            for mode in ["profissional","pessoal","mensagem"] {
                var d:[String:Any] = ["modo":mode,"intensidade":3,"extensao":"media","nexo":"medio","estilo":3,"obrigatorios":["naturalidade"],"mencoes":["@atelie"]]
                if mode == "profissional" {
                    d["procedimento"]="Alongamento";d["formato"]="quadrado";d["produtos"]=["Esmalte nude"]
                }
                if v == "original" { d=["theme":"Fotografia","style":"news","level":3,"length":"medium","emoji":false] }
                let raw = try NativeEngine.call(v,"run",[d,[],12345],resources:path)
                guard let results = try JSONSerialization.jsonObject(with:Data(raw.utf8)) as? [[String:Any]],results.count==3 else {
                    throw EngineFailure(message:"Lote inválido: \(v)")
                }
                let texts = results.compactMap { $0["texto"] as? String }
                guard Set(texts).count==3, texts.allSatisfy({!$0.isEmpty}) else {
                    throw EngineFailure(message:"Textos inválidos: \(v)")
                }
                if v != "original" {
                    guard texts.allSatisfy({ $0.contains("@atelie") && $0.contains("naturalidade") }) else {
                        throw EngineFailure(message:"Dados omitidos: \(v)")
                    }
                }
                n += 3
            }
            print("JavaScriptCore: \(v) aprovado")
        }
        let batch=try NativeEngine.callMany("0.6.3",[("validateCatalog",[["Marca-X"]]),("validateCatalog",[["oval","quadrado"]])],resources:path)
        let first=try JSONDecoder().decode([String].self,from:Data(batch[0].utf8))
        let second=try JSONDecoder().decode([String].self,from:Data(batch[1].utf8))
        precondition(first==["Marca-X"] && second==["oval","quadrado"])
        print("JavaScriptCore: batch de catálogos validado em um contexto")
        print("Total JavaScriptCore: \(n) legendas")
    }
}
