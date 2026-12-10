import SwiftUI
import NaturalLanguage

struct SemanticMatch: Identifiable, Sendable {
    var id: String {term}
    let term: String
    let similarity: Double
}
enum SemanticLab {
    static func cosine(_ a:[Double],_ b:[Double])->Double? {
        guard a.count==b.count,!a.isEmpty else{return nil}
        let dot=zip(a,b).reduce(0.0){$0+$1.0*$1.1}
        let na=sqrt(a.reduce(0.0){$0+$1*$1}),nb=sqrt(b.reduce(0.0){$0+$1*$1})
        guard na>0,nb>0,dot.isFinite else{return nil}
        return max(-1,min(1,dot/(na*nb)))
    }
    static func compare(_ query:String, candidates:[String]) throws -> [SemanticMatch] {
        guard let model=NLContextualEmbedding(language:.portuguese),model.hasAvailableAssets else{
            throw EngineFailure(message:"Os recursos de português ainda não estão disponíveis neste aparelho.")
        }
        try model.load()
        defer {model.unload()}
        func vector(_ s:String)throws->[Double]{
            let result=try model.embeddingResult(for:s,language:.portuguese)
            let string=result.string
            var sum:[Double]=[],count=0
            result.enumerateTokenVectors(in:string.startIndex..<string.endIndex){v,_ in
                if sum.isEmpty{sum=Array(repeating:0,count:v.count)}
                guard sum.count==v.count else{return true}
                for i in v.indices{sum[i]+=v[i]}
                count+=1
                return true
            }
            guard count>0 else{throw EngineFailure(message:"Não foi possível representar este texto.")}
            return sum.map{$0/Double(count)}
        }
        let q=try vector(query)
        return try candidates.compactMap{term in
            guard let score=cosine(q,try vector(term)) else{return nil}
            return SemanticMatch(term:term,similarity:score)
        }.sorted{$0.similarity>$1.similarity}
    }
}
struct SemanticLabView:View{
    @State private var query="ferro baixo"
    @State private var candidates="exames\nsaúde\nminerais\ncansaço\ngeometria\ncinema\nesmalte"
    @State private var available=false
    @State private var supported=false
    @State private var busy=false
    @State private var message=""
    @State private var matches:[SemanticMatch]=[]
    var body:some View{
        Form{
            Section("Modelo da Apple"){
                LabeledContent("Português",value:supported ? "Compatível":"Indisponível")
                LabeledContent("Recursos locais",value:available ? "Disponíveis":"Não baixados")
                if supported && !available{
                    Button("Baixar recursos linguísticos",systemImage:"arrow.down.circle"){
                        busy=true;message=""
                        Task{
                            defer{busy=false;check()}
                            guard let model=NLContextualEmbedding(language:.portuguese) else{return}
                            do{let result=try await model.requestAssets();message=result == .available ? "Recursos disponíveis.":"Não foi possível obter os recursos."}
                            catch{message=error.localizedDescription}
                        }
                    }.disabled(busy)
                }
                Text("O download inicial, quando necessário, é feito pela Apple. A comparação usa o modelo local. Não depende de Apple Intelligence.").font(.footnote).foregroundStyle(.secondary)
            }
            Section("Experimento"){
                TextField("Termo ou expressão",text:$query,axis:.vertical)
                TextEditor(text:$candidates).frame(minHeight:140)
                Button("Comparar associações",systemImage:"point.3.connected.trianglepath.dotted"){
                    busy=true;matches=[];message=""
                    let q=query.trimmingCharacters(in:.whitespacesAndNewlines)
                    let list=Array(Set(candidates.components(separatedBy:.newlines).map{$0.trimmingCharacters(in:.whitespacesAndNewlines)}.filter{!$0.isEmpty})).sorted().prefix(24)
                    let terms=Array(list)
                    Task{
                        defer{busy=false}
                        do{matches=try await Task.detached(priority:.userInitiated){try SemanticLab.compare(q,candidates:terms)}.value}
                        catch{message=error.localizedDescription}
                    }
                }.disabled(!available || busy || query.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty || query.count>250 || candidates.count>2000)
                if busy{ProgressView()}
                if !message.isEmpty{Text(message).font(.footnote)}
            }
            if !matches.isEmpty{
                Section("Proximidade vetorial"){
                    ForEach(matches){m in
                        LabeledContent(m.term,value:m.similarity.formatted(.number.precision(.fractionLength(3))))
                    }
                    Text("Cosseno de −1 a 1. Não é probabilidade nem prova de significado. A comparação ainda não modifica a geração.").font(.footnote).foregroundStyle(.secondary)
                }
            }
        }.navigationTitle("Laboratório semântico").onAppear{check()}
    }
    private func check(){
        let m=NLContextualEmbedding(language:.portuguese)
        supported=m != nil;available=m?.hasAvailableAssets ?? false
    }
}
