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
        guard na>0,nb>0,na.isFinite,nb.isFinite,dot.isFinite else{return nil}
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
        return candidates.compactMap{term in
            guard let v=try? vector(term),let score=cosine(q,v) else{return nil}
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
    @State private var elapsed:Double?=nil
    @State private var comparedQuery=""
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
                Text("Compara significados usando representações numéricas de palavras (embeddings). O modelo funciona no aparelho; se necessário, a Apple baixa os recursos inicialmente.").font(.footnote).foregroundStyle(.secondary)
            }
            Section("Comparação de significados"){
                Text("Informe uma expressão e, abaixo, as palavras que deseja comparar com ela. Uma por linha.").font(.footnote).foregroundStyle(.secondary)
                TextField("Termo ou expressão",text:$query,axis:.vertical)
                TextField("Palavras candidatas",text:$candidates,axis:.vertical).lineLimit(4...9)
                Button("Comparar associações",systemImage:"point.3.connected.trianglepath.dotted"){
                    busy=true;matches=[];message="";elapsed=nil;comparedQuery=query
                    let q=query.trimmingCharacters(in:.whitespacesAndNewlines)
                    let list=Array(Set(candidates.components(separatedBy:.newlines).map{$0.trimmingCharacters(in:.whitespacesAndNewlines)}.filter{!$0.isEmpty})).sorted().prefix(24)
                    let terms=Array(list)
                    Task{
                        defer{busy=false}
                        do{let start=Date();matches=try await Task.detached(priority:.userInitiated){try SemanticLab.compare(q,candidates:terms)}.value;elapsed=Date().timeIntervalSince(start)}
                        catch{message=error.localizedDescription}
                    }
                }.disabled(!available || busy || query.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty || query.count>250 || candidates.count>2000 || candidates.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty)
                if busy{ProgressView()}
                if !message.isEmpty{Text(message).font(.footnote)}
            }
            if !matches.isEmpty{
                Section("Semelhança com "+comparedQuery){
                    if let elapsed{LabeledContent("Tempo da comparação",value:elapsed.formatted(.number.precision(.fractionLength(2)))+" s")}
                    ForEach(matches){m in
                        LabeledContent(m.term,value:m.similarity.formatted(.number.precision(.fractionLength(3))))
                    }
                    Text("Quanto maior o número (entre −1 e 1), maior a proximidade matemática. Não é uma porcentagem nem garantia de sentido correto. Esta tela apenas compara palavras. O uso na geração exige ativar a opção experimental nos Ajustes.").font(.footnote).foregroundStyle(.secondary)
                }
            }
        }.listSectionSpacing(10).navigationTitle("Laboratório semântico").onAppear{check()}
    }
    private func check(){
        let m=NLContextualEmbedding(language:.portuguese)
        supported=m != nil;available=m?.hasAvailableAssets ?? false
    }
}
