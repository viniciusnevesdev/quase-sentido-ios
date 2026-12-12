import SwiftUI
import UIKit
import UniformTypeIdentifiers
import Foundation

@MainActor final class Store: ObservableObject {
    @Published var state = StoredState()
    @Published var results: [CaptionEntry] = []
    @Published var busy = false
    @Published var error: String?
    @Published var status = ""
    private var revision = UUID()
    private let file: URL
    private let draftFile:URL
    private var storageHealthy = true
    private let productionStorage:Bool
    private var baseDirectory:URL{file.deletingLastPathComponent()}
    private var safetyFile:URL{baseDirectory.appendingPathComponent("BackupAntesDeRestaurar.json")}
    var hasSafetyBackup:Bool{FileManager.default.fileExists(atPath:safetyFile.path)}
    var storageAvailable:Bool{storageHealthy}
    func backupData() throws -> Data {if !storageHealthy{return try Data(contentsOf:file)};return try JSONEncoder().encode(state)}
    init(storageDirectory:URL?=nil) {
        productionStorage=storageDirectory==nil
        let dir = storageDirectory ?? FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        file = dir.appendingPathComponent("quase-sentido-state-v1.json")
        draftFile=dir.appendingPathComponent("quase-nexo-draft-v2.json")
        do {
            try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
            if FileManager.default.fileExists(atPath: file.path) {
                state = try StateDisk.read(file)
                StateDisk.restoreDraft(&state,main:file,draft:draftFile)
                if state.migrate(supported:NativeEngine.versions) {
                    let backup=file.deletingLastPathComponent().appendingPathComponent("quase-sentido-pre-035.json")
                    if !FileManager.default.fileExists(atPath:backup.path){try FileManager.default.copyItem(at:file,to:backup)}
                    state.diskRevision=UUID()
                    try StateDisk.write(state,to:file)
                    try? FileManager.default.removeItem(at:draftFile)
                }
            }
            StateDisk.restoreDraft(&state,main:file,draft:draftFile)
        } catch { storageHealthy = false; self.error = "Não foi possível abrir os dados locais. O arquivo original será preservado. \(error.localizedDescription)" }
        if productionStorage{EditorDrafts.configure(base:dir,epoch:state.editorDraftEpoch)}
    }
    func completeBackupData()throws->Data{
        if !storageHealthy{return try backupData()}
        let drafts=try EditorDrafts.snapshot(base:baseDirectory,epoch:state.editorDraftEpoch,includeLegacyDefaults:productionStorage)
        return try BackupCodec.encode(state,drafts:drafts)
    }
    func safetyBackupData()throws->Data{try Data(contentsOf:safetyFile)}
    func restoreBackup(_ candidate:BackupCandidate)throws{
        guard !busy else{throw BackupError(message:"Aguarde a geração terminar antes de restaurar.")}
        let fm=FileManager.default
        // Preserve the entire previous state before any replacement; for a
        // damaged store, preserve the original bytes instead of empty defaults.
        let previous=try completeBackupData()
        let recovery=baseDirectory.appendingPathComponent("Recovery",isDirectory:true).appendingPathComponent(UUID().uuidString,isDirectory:true)
        try fm.createDirectory(at:recovery,withIntermediateDirectories:true)
        try previous.write(to:recovery.appendingPathComponent("BackupAnterior.json"),options:.atomic)
        if fm.fileExists(atPath:draftFile.path){try fm.copyItem(at:draftFile,to:recovery.appendingPathComponent("RascunhoOriginal.json"))}
        try previous.write(to:safetyFile,options:.atomic)
        var next=candidate.state
        next.diskRevision=UUID()
        // Legacy backups never included editor drafts. Keep current editor
        // drafts in that case; otherwise stage a fresh isolated epoch.
        next.editorDraftEpoch=state.editorDraftEpoch
        var staged:UUID?
        if let drafts=candidate.drafts{
            let epoch=UUID()
            try EditorDrafts.stage(drafts,base:baseDirectory,epoch:epoch)
            next.editorDraftEpoch=epoch;staged=epoch
        }
        do{try StateDisk.write(next,to:file)}
        catch{
            if let staged{try? fm.removeItem(at:EditorDrafts.path(base:baseDirectory,epoch:staged))}
            throw error
        }
        // Commit is now durable. Old overlay/draft directories remain harmless
        // even after an interrupted cleanup.
        try? fm.removeItem(at:draftFile)
        storageHealthy=true
        if productionStorage{EditorDrafts.configure(base:baseDirectory,epoch:next.editorDraftEpoch)}
        invalidate();state=next;error=nil
    }
    @discardableResult func persist(_ value: StoredState? = nil, reportError: Bool = true) -> Bool {
        guard storageHealthy else { if reportError { error = "Armazenamento indisponível. Os dados originais não foram sobrescritos." }; return false }
        do {
            var next = value ?? state
            next.diskRevision=UUID()
            try StateDisk.write(next,to:file)
            // The committed revision invalidates any previous overlay, even
            // if deletion fails or the device clock has changed.
            try? FileManager.default.removeItem(at:draftFile)
            state = next
            return true
        } catch { if reportError { self.error = "Falha ao salvar: \(error.localizedDescription)" }; return false }
    }
    func persistDraft(){
        guard storageHealthy else{return}
        do{try StateDisk.writeOverlay(state.draft,baseRevision:state.diskRevision,to:draftFile)}catch{self.error="Falha ao salvar rascunho: "+error.localizedDescription}
    }
    // A control commits a single value. Do not wait for a view-level onChange
    // to invalidate a generation or save the draft; avoid duplicate publishes.
    func draftBinding<Value:Equatable>(_ path:WritableKeyPath<Draft,Value>)->Binding<Value>{
        Binding(get:{self.state.draft[keyPath:path]},set:{value in
            guard self.state.draft[keyPath:path] != value else{return}
            var next=self.state
            next.draft[keyPath:path]=value
            self.invalidate()
            self.state=next
            self.persistDraft()
        })
    }
    var engineBinding:Binding<String>{
        Binding(get:{self.state.engine},set:{value in
            guard value != self.state.engine,NativeEngine.versions.contains(value) else{return}
            var next=self.state;next.engine=value
            if self.persist(next){self.invalidate()}
        })
    }
    func invalidate() {
        revision=UUID()
        guard !results.isEmpty || !status.isEmpty else{return}
        var tx=Transaction(animation:nil);tx.disablesAnimations=true
        withTransaction(tx){
            if !results.isEmpty{results=[]}
            if !status.isEmpty{status=""}
        }
    }
    func newDraft() {
        let old=state.draft
        var draft=Draft()
        draft.mode=old.mode;draft.style=old.style;draft.intensity=old.intensity
        draft.nexus=old.nexus;draft.length=old.length;draft.contextType=old.contextType
        draft.legacyStyle=old.legacyStyle;draft.emoji=old.emoji
        var next=state;next.draft=draft
        if persist(next){invalidate()}
    }
    func generate() async {
        guard !busy,storageHealthy else { if !storageHealthy{error="Armazenamento indisponível. Os dados originais estão preservados."};return }
        busy = true; status = ""; error = nil
        let token = UUID(); revision = token
        let v = state.engine, d = state.draft, a = state.associations, h = state.variation[v] ?? []
        let storedHistory=state.history
        let evaluations=(state.learningEnabled ?? true) && v=="0.6.3" ? (state.evaluations ?? []) : []
        defer { busy = false }
        do {
            var data = try d.input(version: v, associations: a)
            if d.mode=="profissional" && d.selected.count>50 {throw EngineFailure(message:"Selecione até 50 produtos nesta geração. O catálogo completo permanece salvo.")}
            let semanticRequested=v=="0.6.3" && (state.semanticRankingEnabled ?? false)
            var semanticUsed=false
            if semanticRequested {
                let payload=String(decoding:try JSONSerialization.data(withJSONObject:data),as:UTF8.self)
                let query=[d.shape,d.color,d.effect,d.finish,d.procedure,d.context,d.mandatory].filter{!$0.isEmpty}.joined(separator:" ")
                if !query.isEmpty,let scores=await Task.detached(priority:.utility,operation:{ () -> [String:Double]? in
                    do{
                        let obj=try JSONSerialization.jsonObject(with:Data(payload.utf8))
                        let raw=try NativeEngine.call("0.6.3","semanticCandidates",[obj])
                        let terms=try JSONDecoder().decode([String].self,from:Data(raw.utf8))
                        return Dictionary(uniqueKeysWithValues:try SemanticLab.compare(String(query.prefix(250)),candidates:terms).map{($0.term,$0.similarity)})
                    }catch{return nil}
                }).value,!scores.isEmpty {data["rankingSemantico"]=scores;semanticUsed=true}
                guard revision==token,state.draft==d,state.engine==v else{return}
            }
            var publicInput = data; publicInput.removeValue(forKey: "associacoes");publicInput.removeValue(forKey:"rankingSemantico")
            let inputJSON = String(decoding: try JSONSerialization.data(withJSONObject: publicInput, options: [.sortedKeys]), as: UTF8.self)
            let payload = String(decoding: try JSONSerialization.data(withJSONObject: data), as: UTF8.self)
            let generated = try await Task.detached(priority: .userInitiated) {
                let input = try JSONSerialization.jsonObject(with: Data(payload.utf8))
                let validCache=GenerationPayload.validVariation(h)
                let past = try validCache.map { try JSONSerialization.jsonObject(with: Data($0.utf8)) }
                let feedback=GenerationPayload.training(evaluations)
                let allTexts=storedHistory.map(\.text)
                let response=try NativeEngine.call(v, "run", [input,past,NSNull(),feedback,allTexts])
                return (response,validCache,evaluations.filter(GenerationPayload.eligibleForLearning).count-feedback.count)
            }.value
            let response=generated.0
            guard revision == token,state.draft==d,state.engine==v else { return }
            guard let rows = try JSONSerialization.jsonObject(with: Data(response.utf8)) as? [[String: Any]], rows.count == 3 else {
                throw EngineFailure(message: "Lote de legendas inválido.")
            }
            let batchID=UUID()
            let entries = try rows.enumerated().map { i, row -> CaptionEntry in
                guard let text = row["texto"] as? String else { throw EngineFailure(message: "Legenda inválida.") }
                return CaptionEntry(engine:v,text:text,raw:String(decoding:try JSONSerialization.data(withJSONObject:row),as:UTF8.self),input:inputJSON,option:i+1,batchID:batchID)
            }
            var next = state
            next.appendHistory(entries,engine:v,variation:generated.1+entries.map(\.raw))
            guard persist(next) else { return }
            results = entries
            if rows.contains(where: { $0["repetido"] as? Bool == true }) { status = "Uma opção já apareceu no histórico." }
            else if semanticRequested && !semanticUsed {status="Modelo semântico indisponível; geração normal."}
            if generated.1.count != h.count {
                let repair="Memória de variação reparada; histórico preservado."
                status=status.isEmpty ? repair : status+" "+repair
            }
            if generated.2>0{
                let notice="Algumas avaliações não puderam ser usadas no aprendizado; continuam salvas."
                status=status.isEmpty ? notice : status+" "+notice
            }
        } catch { if revision == token && state.draft==d && state.engine==v { self.error = error.localizedDescription } }
    }
    func isFavorite(_ id: UUID) -> Bool { state.history.first(where: { $0.id == id })?.favorite ?? false }
    func toggle(_ id: UUID) {
        guard let i = state.history.firstIndex(where: { $0.id == id }) else { return }
        var next = state; next.history[i].favorite.toggle(); persist(next)
    }
    func copy(_ text: String) { UIPasteboard.general.string = text; status = "Copiado." }
    func delete(_ ids: Set<UUID>) {
        var next = state; next.history.removeAll { ids.contains($0.id) }
        if persist(next) { results.removeAll { ids.contains($0.id) } }
    }
    func catalog(products: String, shapes: String) throws {
        let validated=try NativeEngine.callMany("0.6.3",[
            ("validateCatalog",[lines(products)]),("validateCatalog",[lines(shapes)])
        ])
        var next=state
        next.products=try JSONDecoder().decode([String].self,from:Data(validated[0].utf8))
        next.shapes=try JSONDecoder().decode([String].self,from:Data(validated[1].utf8))
        next.draft.selected = next.draft.selected.filter { next.products.contains($0) }
        if !next.shapes.contains(next.draft.shape) { next.draft.shape = "" }
        if persist(next, reportError:false) { invalidate() } else { throw EngineFailure(message: "Não foi possível gravar o catálogo. Rascunho preservado.") }
    }
    func setAssociations(_ rows: [Association]) throws {
        let raw = try NativeEngine.call("0.6.3","validateAssociations",[try NativeEngine.object(rows)])
        var next = state; next.associations = try JSONDecoder().decode([Association].self,from:Data(raw.utf8))
        if persist(next, reportError:false) { invalidate() } else { throw EngineFailure(message: "Não foi possível gravar as associações. Rascunho preservado.") }
    }
    func importAssociations(_ raw: String) throws {
        let json = try NativeEngine.call("0.6.3","importAssociations",[raw])
        let rows = try JSONDecoder().decode([Association].self,from:Data(json.utf8))
        let keys = Set(rows.map(\.id)); try setAssociations(state.associations.filter { !keys.contains($0.id) } + rows)
    }
    func exportAssociations() throws -> String {
        try NativeEngine.call("0.6.3","exportAssociations",[try NativeEngine.object(state.associations)])
    }
    var feedbackRecords: [FeedbackRecord] { (state.evaluations ?? []).sorted{$0.date>$1.date} }
    func feedback(_ id: UUID) -> FeedbackRecord? { state.evaluations?.first{$0.id==id} }
    @discardableResult func saveFeedback(_ record: FeedbackRecord) -> Bool {
        var next=state
        next.applyFeedback(record)
        return persist(next,reportError:false)
    }
    @discardableResult func saveContribution(_ record: CreativeContribution) -> Bool {
        var next=state; next.contributions=(next.contributions ?? []).filter{$0.id != record.id}+[record];return persist(next,reportError:false)
    }
    func deleteContribution(_ id:UUID){var next=state;next.contributions=(next.contributions ?? []).filter{$0.id != id};if persist(next){EditorDrafts.clear("contribution."+id.uuidString)}}
    func clearFeedback() {var next=state;next.evaluations=[];if persist(next){EditorDrafts.clearPrefix("evaluation.")}}
    func setSemanticRanking(_ enabled:Bool){guard (state.semanticRankingEnabled ?? false) != enabled else{return};var next=state;next.semanticRankingEnabled=enabled;if persist(next){invalidate()}}
    func setLearning(_ value: Bool) {guard (state.learningEnabled ?? true) != value else{return};var next=state;next.learningEnabled=value;if persist(next){invalidate()}}
    func clearVariation() { var next = state; next.variation = [:]; if persist(next) { invalidate() } }
}

@main struct QuaseSentidoApp: App {
    @StateObject private var store = Store()
    var body: some Scene { WindowGroup {
        Group{
            #if QS_AUDIT
            if ProcessInfo.processInfo.arguments.contains("--qs-visual-evaluation") || ProcessInfo.processInfo.arguments.contains("--qs-visual-evaluation-rated"){
                NavigationStack{EvaluationView(entry:CaptionEntry(engine:"0.6.3",text:"Uma legenda de demonstração.",raw:"{}",input:"{}",option:1))}
            }else if ProcessInfo.processInfo.arguments.contains("--qs-visual-history"){
                NavigationStack{ArchiveView(favorites:false)}
            }else{RootView()}
            #else
            RootView()
            #endif
        }.environmentObject(store)
            .task {
                #if QS_AUDIT
                if ProcessInfo.processInfo.arguments.contains("--qs-audit"){await AppAudit.run(ui:store)}
                else if ProcessInfo.processInfo.arguments.contains("--qs-visual-form"){
                    var fixture=StoredState()
                    fixture.products=["Gel A","Top coat","Esmalte nude"]
                    fixture.draft.procedure="Alongamento"
                    fixture.draft.shape="amendoado"
                    fixture.draft.selected=["Gel A"]
                    fixture.draft.color="Nude"
                    fixture.draft.context="Naturalidade"
                    store.state=fixture
                }else if ProcessInfo.processInfo.arguments.contains("--qs-visual-history"){
                    var fixture=StoredState()
                    for index in 0..<6{
                        let batch=UUID()
                        let date=Date().addingTimeInterval(-Double(index)*3600-Double(index/3)*86400)
                        for option in 1...3{
                            fixture.history.append(CaptionEntry(date:date,engine:"0.6.3",text:"Uma legenda de demonstração para a sessão \(index+1). O formato amendoado existe por não ser quadrado.",raw:"{}",input:#"{"modo":"profissional","procedimento":"Alongamento","formato":"amendoado"}"#,option:option,favorite:option==1 && index==0,batchID:batch))
                        }
                    }
                    store.state=fixture
                }
                #endif
            }
    } }
}
struct RootView: View {
    @EnvironmentObject var store: Store
    var body: some View {
        TabView {
            NavigationStack { GeneratorView() }.tabItem { Label("Gerar",systemImage:"wand.and.stars") }
            NavigationStack { ArchiveView(favorites:false) }.tabItem { Label("Histórico",systemImage:"clock") }
            NavigationStack { ArchiveView(favorites:true) }.tabItem { Label("Favoritos",systemImage:"heart") }
            NavigationStack { SettingsView() }.tabItem { Label("Ajustes",systemImage:"gearshape") }
        }
        .alert("Quase Nexo",isPresented:Binding(get:{store.error != nil},set:{if !$0 {store.error=nil}})) {
            Button("OK",role:.cancel){store.error=nil}
        } message: { Text(store.error ?? "") }
    }
}
struct GeneratorView: View {
    @EnvironmentObject var store: Store
    @FocusState private var focused: Bool
    @State private var showCatalog = false
    @State private var confirmNew=false
    @State private var showingResults=false
    private var v:String{store.state.engine}
    private var legacy:Bool{v=="original"}
    private var modern:Bool{["0.5.0","0.5.1","0.5.3","0.5.5","0.6.0","0.6.1","0.6.2","0.6.3"].contains(v)}

    private func field(_ title:String,_ path:WritableKeyPath<Draft,String>,example:String="Opcional")->some View{
        LabeledContent(title){
            TextField(example,text:store.draftBinding(path))
                .multilineTextAlignment(.trailing)
                .accessibilityLabel(title)
                .focused($focused)
        }
    }
    var body:some View{
        Form{
            Section{
                if legacy{
                    TextField("Tema",text:store.draftBinding(\.context),axis:.vertical).lineLimit(2...5).focused($focused)
                    Picker("Estilo",selection:store.draftBinding(\.legacyStyle)){
                        Text("Jornalístico").tag("news");Text("Fofoca").tag("gossip");Text("Institucional").tag("institution");Text("Acadêmico").tag("academic");Text("Informal").tag("casual")
                    }
                    Toggle("Emojis",isOn:store.draftBinding(\.emoji))
                }else{
                    GlassSegments(title:"Tipo de legenda",selection:store.draftBinding(\.mode),options:[("Unhas","profissional"),("Pessoal","pessoal"),("Mensagem","mensagem")])
                }
            }header:{if legacy{Text("Tipo de legenda")}}
            if !legacy && store.state.draft.mode=="profissional"{
                Section{
                    field("Procedimento",\.procedure)
                    InlineShapePicker(shapes:store.state.shapes,selection:store.draftBinding(\.shape))
                    field("Cor",\.color,example:"Ex.: nude, vinho")
                    field("Efeito",\.effect,example:"Ex.: cromado, glitter")
                    field("Acabamento",\.finish,example:"Ex.: fosco, brilhante")
                }header:{Text("Trabalho")}footer:{
                    Text("Cor é a tonalidade; efeito é o detalhe visual; acabamento é o aspecto da superfície. Campos opcionais: informe apenas o que deseja mencionar na legenda.")
                }
                InlineProducts(products:store.state.products,selection:store.draftBinding(\.selected),onEdit:{focused=false;showCatalog=true})
            }
            if !legacy{
                Section{
                    GlassSegments(title:"Contexto",selection:store.draftBinding(\.contextType),options:[("Palavras / frases","palavras"),("Texto-base","textoBase")])
                    TextField(store.state.draft.contextType=="palavras" ? "Uma palavra ou frase por linha":"Escreva seu texto-base",text:store.draftBinding(\.context),axis:.vertical).lineLimit(3...8).focused($focused)
                }
                Section{
                    TextField("Uma expressão por linha",text:store.draftBinding(\.mandatory),axis:.vertical).lineLimit(2...5).focused($focused)
                }header:{Text("Termos obrigatórios")}
                Section{
                    TextField("@perfil",text:store.draftBinding(\.mentions),axis:.vertical).lineLimit(1...5).textInputAutocapitalization(.never).autocorrectionDisabled().focused($focused)
                }header:{Text("Menções · até 5")}
            }
            Section("Humor e extensão"){
                if ["0.5.5","0.6.0","0.6.1","0.6.2","0.6.3"].contains(v){
                    VStack(spacing:4){
                        Text("Estilo humorístico").font(.caption.weight(.medium)).foregroundStyle(.secondary)
                            .multilineTextAlignment(.center).frame(maxWidth:.infinity)
                            .accessibilityAddTraits(.isHeader)
                        SteppedSlider(value:store.draftBinding(\.style),range:1...5,label:"Estilo humorístico")
                        HStack{Text("Pseudológica");Spacer();Text("Devaneio")}.font(.caption).foregroundStyle(.secondary)
                        Text(["Predominantemente pseudológica","Pseudológica com devaneios","Equilíbrio entre estilos","Devaneio com pseudológica","Predominantemente devaneio"][max(0,min(4,store.state.draft.style-1))])
                            .font(.subheadline).multilineTextAlignment(.center).frame(maxWidth:.infinity)
                    }.padding(.vertical,4)
                }
                if modern{
                    GlassSegments(title:"Nexo",selection:store.draftBinding(\.nexus),options:[("Coerente","com_nexo"),("Pouco nexo","medio"),("ZERO nexo","quase_sem_nexo")])
                }else{
                    VStack(spacing:4){
                        Text(legacy ? "Coesão":"Intensidade").font(.caption.weight(.medium)).foregroundStyle(.secondary)
                            .multilineTextAlignment(.center).frame(maxWidth:.infinity)
                            .accessibilityAddTraits(.isHeader)
                        SteppedSlider(value:store.draftBinding(\.intensity),range:1...5,label:legacy ? "Coesão":"Intensidade")
                        Text(["Muito baixa","Baixa","Moderada","Alta","Muito alta"][max(0,min(4,store.state.draft.intensity-1))])
                            .font(.subheadline).multilineTextAlignment(.center).frame(maxWidth:.infinity)
                    }
                }
                GlassSegments(title:"Extensão",selection:store.draftBinding(\.length),options:[("Curta","curta"),("Média","media"),("Longa","longa")])
            }
            if !store.results.isEmpty{
                Section{
                    NavigationLink{
                        GeneratedResultsView()
                    }label:{
                        HStack{
                            Label("Últimas legendas",systemImage:"text.alignleft")
                            Spacer()
                            Text(String(store.results.count)).foregroundStyle(.secondary)
                        }
                    }.accessibilityIdentifier("open-results")
                }
            }
        }
        .navigationTitle("Quase Nexo")
        .navigationBarTitleDisplayMode(.large)
        .toolbar{
            ToolbarItem(placement:.topBarLeading){
                Button("Novo",systemImage:"square.and.pencil"){focused=false;confirmNew=true}
                    .accessibilityIdentifier("new-draft")
            }
            ToolbarItem(placement:.topBarTrailing){
                Button{
                    focused=false
                    let before=store.results.map(\.id)
                    Task{
                        await store.generate()
                        if !store.results.isEmpty && store.results.map(\.id) != before{showingResults=true}
                    }
                }label:{
                    if store.busy{ProgressView().accessibilityLabel("Gerando legendas")}
                    else{Text("Gerar").fontWeight(.semibold)}
                }
                .disabled(store.busy || !store.storageAvailable)
                .accessibilityIdentifier("generate")
            }
            ToolbarItemGroup(placement:.keyboard){Spacer();Button("Concluir"){focused=false}}
        }
        .navigationDestination(isPresented:$showingResults){GeneratedResultsView()}
        .confirmationDialog("Começar uma nova legenda?",isPresented:$confirmNew,titleVisibility:.visible){
            Button("Limpar campos",role:.destructive){store.newDraft()}
            Button("Cancelar",role:.cancel){}
        }message:{Text("O histórico e suas preferências serão mantidos.")}
        .scrollDismissesKeyboard(.interactively)
        .sheet(isPresented:$showCatalog){NavigationStack{CatalogView()}}
        #if QS_AUDIT
        .onChange(of:store.results.map(\.id)){_,ids in
            if ProcessInfo.processInfo.arguments.contains("--qs-audit"),!ids.isEmpty{showingResults=true}
        }
        #endif
    }
}

struct GeneratedResultsView:View{
    @EnvironmentObject var store:Store
    var body:some View{
        List{
            if store.results.isEmpty{
                ContentUnavailableView("Sem legendas",systemImage:"text.alignleft",description:Text("Volte ao formulário para gerar novas opções."))
            }
            ForEach(store.results){entry in
                Section("Opção \(entry.option)"){
                    CaptionRow(entry:entry,showsHeading:false)
                }
            }
            if !store.status.isEmpty && store.status != "Copiado."{
                Section{Text(store.status).font(.footnote).foregroundStyle(.secondary)}
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle("Legendas")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar{
            ToolbarItem(placement:.topBarTrailing){
                Button{
                    Task{await store.generate()}
                }label:{
                    if store.busy{ProgressView().accessibilityLabel("Gerando legendas")}
                    else{Image(systemName:"arrow.clockwise")}
                }.accessibilityLabel("Gerar novamente")
                 .disabled(store.busy || !store.storageAvailable)
                 .accessibilityIdentifier("regenerate")
            }
        }
    }
}

struct CaptionRow:View{
    @EnvironmentObject var store:Store
    let entry:CaptionEntry
    var showsHeading=true
    @State private var evaluation=false
    @State private var copied=false
    @Environment(\.dynamicTypeSize) private var typeSize
    var body:some View{
        VStack(alignment:.leading,spacing:8){
            if showsHeading{
                HStack{
                    Text("Opção \(entry.option)").font(.subheadline.weight(.semibold))
                    Spacer()
                    Text("Motor \(entry.engine)").font(.caption).foregroundStyle(.secondary)
                }
            }
            Text(entry.text).font(.body).textSelection(.enabled).frame(maxWidth:.infinity,alignment:.leading)
                .padding(.vertical,4)
            let layout=typeSize.isAccessibilitySize ? AnyLayout(VStackLayout(alignment:.leading,spacing:4)):AnyLayout(HStackLayout(spacing:8))
            layout{
                Button{
                    store.copy(entry.text);copied=true
                }label:{
                    Label(copied ? "Copiado":"Copiar",systemImage:copied ? "checkmark":"doc.on.doc")
                        .foregroundStyle(copied ? Color(uiColor:.systemGreen) : Color.accentColor)
                        .frame(minHeight:44)
                }.sensoryFeedback(.success,trigger:copied)
                if !typeSize.isAccessibilitySize{Spacer(minLength:0)}
                ShareLink(item:entry.text){
                    Image(systemName:"square.and.arrow.up").frame(minWidth:44,minHeight:44)
                        .contentShape(Rectangle())
                }.accessibilityLabel("Compartilhar")
                Button{store.toggle(entry.id)}label:{
                    Image(systemName:store.isFavorite(entry.id) ? "heart.fill":"heart")
                        .foregroundStyle(store.isFavorite(entry.id) ? Color(uiColor:.systemPink) : Color.primary)
                        .frame(minWidth:44,minHeight:44).contentShape(Rectangle())
                }.accessibilityLabel(store.isFavorite(entry.id) ? "Remover favorito":"Favoritar")
            }.buttonStyle(.borderless)
            Divider()
            Button{evaluation=true}label:{
                HStack{
                    Label { Text("Avaliar").foregroundStyle(.primary) } icon: { Image(systemName:"star").foregroundStyle(Color(uiColor:.systemOrange)) }
                    Spacer()
                    Text(store.feedback(entry.id)?.ratingLabel ?? "Sem nota")
                        .font(.subheadline).foregroundStyle(.secondary)
                    Image(systemName:"chevron.right").font(.caption.weight(.semibold)).foregroundStyle(.tertiary)
                }.frame(minHeight:44).contentShape(Rectangle())
            }.buttonStyle(.borderless)
        }.sheet(isPresented:$evaluation){NavigationStack{EvaluationView(entry:entry)}}
    }
}
struct CatalogView: View {
    @EnvironmentObject var store:Store
    @Environment(\.dismiss) var dismiss
    @State private var buffer=EditorBuffer()
    @State private var errors:[String]=[]
    @State private var loaded=false
    @State private var discard=false
    private let draftID="catalog"
    private var original:EditorBuffer {EditorBuffer(first:store.state.products.joined(separator:"\n"),second:store.state.shapes.joined(separator:"\n"))}
    private func binding(_ path:WritableKeyPath<EditorBuffer,String>)->Binding<String> {
        Binding(get:{buffer[keyPath:path]},set:{value in buffer[keyPath:path]=value;EditorDrafts.save(buffer,id:draftID);errors=[]})
    }
    var body: some View {
        Form {
            if !errors.isEmpty { DraftNotice(errors:errors) }
            Section("Produtos · um por linha"){
                TextEditor(text:binding(\.first)).frame(minHeight:170)
                Text("\(lines(buffer.first).count) itens").font(.caption).foregroundStyle(.secondary)
            }
            Section("Formatos · um por linha"){
                TextEditor(text:binding(\.second)).frame(minHeight:130)
                Text("\(lines(buffer.second).count) itens").font(.caption).foregroundStyle(.secondary)
            }
            if errors.isEmpty { DraftNotice(errors:[]) }
            Section {
                Button("Trocar traços separadores por /",systemImage:"wand.and.stars"){
                    buffer.first=EditorChecks.replaceSeparators(buffer.first);buffer.second=EditorChecks.replaceSeparators(buffer.second)
                    EditorDrafts.save(buffer,id:draftID);errors=[]
                }.disabled(EditorChecks.replaceSeparators(buffer.first)==buffer.first && EditorChecks.replaceSeparators(buffer.second)==buffer.second)
                Text("A troca é opcional. Hífens internos dos nomes não são modificados.").font(.caption).foregroundStyle(.secondary)
                Button("Copiar rascunho",systemImage:"doc.on.doc"){store.copy("Produtos:\n"+buffer.first+"\n\nFormatos:\n"+buffer.second)}
                Button("Descartar rascunho",role:.destructive){discard=true}
            }
        }.navigationTitle("Catálogo").navigationBarTitleDisplayMode(.inline)
         .toolbar{
            ToolbarItem(placement:.cancellationAction){Button("Fechar"){dismiss()}}
            ToolbarItem(placement:.confirmationAction){Button("Salvar"){save()}}
         }
         .onAppear{if !loaded{buffer=EditorDrafts.load(draftID,fallback:original);loaded=true}}
         .confirmationDialog("Descartar alterações não salvas?",isPresented:$discard,titleVisibility:.visible){
            Button("Descartar",role:.destructive){EditorDrafts.clear(draftID);buffer=original;errors=[]}
            Button("Cancelar",role:.cancel){}
         } message:{Text("O catálogo salvo anteriormente será mantido.")}
    }
    private func save(){
        EditorDrafts.save(buffer,id:draftID)
        errors=EditorChecks.items(buffer.first,label:"Produtos",max:500,length:1500)+EditorChecks.items(buffer.second,label:"Formatos",max:500,length:1500)
        guard errors.isEmpty else{return}
        do{try store.catalog(products:buffer.first,shapes:buffer.second);EditorDrafts.clear(draftID);dismiss()}
        catch{errors=[error.localizedDescription]}
    }
}
struct AssociationsView: View {
    @EnvironmentObject var store:Store
    @State private var editing: Association?
    @State private var importing=false
    @State private var message=""
    var body: some View {
        List {
            Section("Relações pessoais") {
                if store.state.associations.isEmpty { Text("Nenhuma associação cadastrada.").foregroundStyle(.secondary) }
                ForEach(store.state.associations){a in
                    Button {editing=a} label:{VStack(alignment:.leading){Text(a.termo).foregroundStyle(.primary);Text(a.associacoes.joined(separator:", ")).font(.subheadline).foregroundStyle(.secondary)}}
                }.onDelete{idx in var a=store.state.associations;let removed=idx.map{a[$0].id};a.remove(atOffsets:idx);do{try store.setAssociations(a);for id in removed{EditorDrafts.clear("association."+id)}}catch{store.error=error.localizedDescription}}
                Button(EditorDrafts.exists("association.new") ? "Continuar nova associação" : "Adicionar associação",systemImage:"plus"){editing=Association()}
            }
            Section("Transferir catálogo") {
                Button("Copiar JSON",systemImage:"doc.on.doc"){do{store.copy(try store.exportAssociations());message="Catálogo copiado."}catch{store.error=error.localizedDescription}}
                Button("Importar e mesclar",systemImage:"square.and.arrow.down"){importing=true}
                if !message.isEmpty {Text(message).font(.footnote).foregroundStyle(.secondary)}
            }
            Section {Text("As relações pessoais têm prioridade no motor atual. Notas de significado e preferência ficam salvas para revisão, sem virar fatos automaticamente.").font(.footnote).foregroundStyle(.secondary)}
        }.navigationTitle("Associações")
        .sheet(item:$editing){a in NavigationStack{AssociationEditor(original:a)}}
        .sheet(isPresented:$importing){NavigationStack{AssociationImportView()}}
    }
}
struct AssociationImportView: View {
    @EnvironmentObject var store:Store
    @Environment(\.dismiss) var dismiss
    @State private var buffer=EditorBuffer()
    @State private var loaded=false
    @State private var errors:[String]=[]
    @State private var discard=false
    private let draftID="association.import"
    var body: some View {
        Form{
            if !errors.isEmpty { DraftNotice(errors:errors) }
            Section("JSON exportado"){
                TextEditor(text:Binding(get:{buffer.first},set:{buffer.first=$0;EditorDrafts.save(buffer,id:draftID);errors=[]})).frame(minHeight:240)
                Text("Termos com o mesmo nome serão substituídos.").font(.footnote).foregroundStyle(.secondary)
            }
            if errors.isEmpty { DraftNotice(errors:[]) }
            Section{
                Button("Copiar rascunho",systemImage:"doc.on.doc"){store.copy(buffer.first)}
                Button("Descartar rascunho",role:.destructive){discard=true}
            }
        }.navigationTitle("Importar").navigationBarTitleDisplayMode(.inline)
         .toolbar{
            ToolbarItem(placement:.cancellationAction){Button("Fechar"){dismiss()}}
            ToolbarItem(placement:.confirmationAction){Button("Mesclar"){save()}.disabled(buffer.first.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty)}
         }
         .onAppear{if !loaded{buffer=EditorDrafts.load(draftID,fallback:EditorBuffer());loaded=true}}
         .confirmationDialog("Descartar rascunho de importação?",isPresented:$discard){Button("Descartar",role:.destructive){EditorDrafts.clear(draftID);buffer=EditorBuffer();errors=[]};Button("Cancelar",role:.cancel){}}
    }
    private func save(){
        EditorDrafts.save(buffer,id:draftID);errors=[]
        do{
            let json=try JSONSerialization.jsonObject(with:Data(buffer.first.utf8))
            if let obj=json as? [String:Any],let rows=obj["registros"] as? [[String:Any]]{
                for (i,row) in rows.enumerated(){
                    if let term=row["termo"] as? String {errors += EditorChecks.items(term,label:"Registro \(i+1), termo",max:1,length:120,association:true)}
                    if let relations=row["associacoes"] as? [String] {errors += EditorChecks.items(relations.joined(separator:"\n"),label:"Registro \(i+1), relações",max:12,length:120,association:true)}
                }
            }
            guard errors.isEmpty else{return}
            try store.importAssociations(buffer.first);EditorDrafts.clear(draftID);dismiss()
        }catch{errors=[error.localizedDescription]}
    }
}
struct AssociationEditor: View {
    @EnvironmentObject var store:Store
    @Environment(\.dismiss) var dismiss
    let original:Association
    @State private var buffer=EditorBuffer()
    @State private var errors:[String]=[]
    @State private var loaded=false
    @State private var discard=false
    private var draftID:String{original.termo.isEmpty ? "association.new":"association."+original.id}
    private var initial:EditorBuffer{EditorBuffer(first:original.termo,second:original.associacoes.joined(separator:"\n"),third:original.significado,fourth:original.orientacao)}
    private func binding(_ path:WritableKeyPath<EditorBuffer,String>)->Binding<String>{
        Binding(get:{buffer[keyPath:path]},set:{value in buffer[keyPath:path]=value;EditorDrafts.save(buffer,id:draftID);errors=[]})
    }
    var body:some View{
        Form{
            if !errors.isEmpty { DraftNotice(errors:errors) }
            Section("Termo"){TextField("Ex.: Magnético",text:binding(\.first))}
            Section("Relações · uma por linha"){
                TextEditor(text:binding(\.second)).frame(minHeight:140)
                Text("\(lines(buffer.second).count) de 12 relações").font(.caption).foregroundStyle(.secondary)
            }
            Section("Notas opcionais"){TextField("Significado técnico",text:binding(\.third),axis:.vertical);TextField("Preferência criativa",text:binding(\.fourth),axis:.vertical)}
            if errors.isEmpty { DraftNotice(errors:[]) }
            Section{
                Button("Trocar traços separadores por /",systemImage:"wand.and.stars"){
                    buffer.first=EditorChecks.replaceSeparators(buffer.first);buffer.second=EditorChecks.replaceSeparators(buffer.second)
                    EditorDrafts.save(buffer,id:draftID);errors=[]
                }.disabled(EditorChecks.replaceSeparators(buffer.first)==buffer.first && EditorChecks.replaceSeparators(buffer.second)==buffer.second)
                Button("Copiar rascunho",systemImage:"doc.on.doc"){store.copy([buffer.first,buffer.second,buffer.third,buffer.fourth].joined(separator:"\n\n"))}
                Button("Descartar rascunho",role:.destructive){discard=true}
            }
        }.navigationTitle("Associação").navigationBarTitleDisplayMode(.inline)
         .toolbar{
            ToolbarItem(placement:.cancellationAction){Button("Fechar"){dismiss()}}
            ToolbarItem(placement:.confirmationAction){Button("Salvar"){save()}}
         }
         .onAppear{if !loaded{buffer=EditorDrafts.load(draftID,fallback:initial);loaded=true}}
         .confirmationDialog("Descartar alterações não salvas?",isPresented:$discard,titleVisibility:.visible){
            Button("Descartar",role:.destructive){EditorDrafts.clear(draftID);buffer=initial;errors=[]}
            Button("Cancelar",role:.cancel){}
         }
    }
    private func save(){
        EditorDrafts.save(buffer,id:draftID)
        errors=EditorChecks.items(buffer.first,label:"Termo",max:1,length:120,association:true)+EditorChecks.items(buffer.second,label:"Relações",max:12,length:120,association:true)
        let row=Association(termo:clean(buffer.first),associacoes:lines(buffer.second),significado:buffer.third,orientacao:buffer.fourth)
        if row.termo.isEmpty{errors.append("Informe um termo.")}
        if row.associacoes.isEmpty{errors.append("Informe pelo menos uma relação.")}
        if row.associacoes.contains(where:{key($0)==key(row.termo)}){errors.append("Uma associação repete o próprio termo.")}
        if buffer.third.utf16.count>600{errors.append("Significado técnico: limite de 600 caracteres.")}
        if buffer.fourth.utf16.count>600{errors.append("Preferência criativa: limite de 600 caracteres.")}
        if store.state.associations.contains(where:{$0.id==row.id && $0.id != original.id}){errors.append("Já existe uma associação com esse termo.")}
        guard errors.isEmpty else{return}
        do{try store.setAssociations(store.state.associations.filter{$0.id != original.id}+[row]);EditorDrafts.clear(draftID);dismiss()}
        catch{errors=[error.localizedDescription]}
    }
}

struct GlossaryItem: Codable { let type:String;let text:String }
struct GlossaryView: View {
    @State private var items:[GlossaryItem]=[]
    var body:some View {
        List { ForEach(Array(items.enumerated()),id:\.offset){_,item in
            if item.type=="h2"{Text(item.text).font(.title3.bold())}else if item.type=="dt"{Text(item.text).font(.headline)}else{Text(item.text).font(.subheadline).foregroundStyle(.secondary)}
        }}.navigationTitle("Glossário").task{if let url=Bundle.main.url(forResource:"glossary",withExtension:"json"),let data=try? Data(contentsOf:url){items=(try? JSONDecoder().decode([GlossaryItem].self,from:data)) ?? []}}
    }
}
struct SettingsView: View {
    @EnvironmentObject var store:Store
    @State private var confirm=false
    @State private var backup=FeedbackDocument(data:Data())
    @State private var exportingBackup=false
    @State private var importingBackup=false
    @State private var candidate:BackupCandidate?
    @State private var restoreMessage=""
    @State private var backupFilename="QuaseNexo-backup"
    var body:some View {
        Form {
            Section {
                Picker("Motor",selection:store.engineBinding){ForEach(NativeEngine.versions,id:\.self){v in Text(v=="original" ? "Original" : v+(v=="0.6.3" ? " · Atual" : v=="0.5.5" ? " · Histórico" : "")).tag(v)}}
            }header:{Text("Geração")}footer:{Text("Motor atual: 0.6.3. Alternativa histórica: 0.5.5. Seu histórico é preservado ao trocar.")}
            Section("Avaliação e aprendizado") {
                NavigationLink {FeedbackCenter()} label:{Label { Text("Minhas avaliações").foregroundStyle(.primary) } icon: { Image(systemName:"hand.thumbsup").foregroundStyle(Color(uiColor:.systemOrange)) }}
                NavigationLink {ContributionCenter()} label:{Label { Text("Sugestões criativas").foregroundStyle(.primary) } icon: { Image(systemName:"lightbulb").foregroundStyle(Color(uiColor:.systemYellow)) }}
            }
            Section("Repertório criativo") {
                NavigationLink {CatalogView()} label:{Label { Text("Catálogo de produtos e formatos").foregroundStyle(.primary) } icon: { Image(systemName:"list.bullet.rectangle").foregroundStyle(Color(uiColor:.systemTeal)) }}
                NavigationLink {AssociationsView()} label:{Label { Text("Minhas associações").foregroundStyle(.primary) } icon: { Image(systemName:"point.3.connected.trianglepath.dotted").foregroundStyle(Color(uiColor:.systemIndigo)) }}
                NavigationLink {GlossaryView()} label:{Label { Text("Glossário").foregroundStyle(.primary) } icon: { Image(systemName:"book").foregroundStyle(Color(uiColor:.systemBrown)) }}
            }
            Section("Dados neste aparelho"){
                LabeledContent("Legendas",value:String(store.state.history.count))
                LabeledContent("Favoritos",value:String(store.state.history.filter(\.favorite).count))
                Button(store.storageAvailable ? "Exportar backup completo":"Exportar arquivo original para recuperação",systemImage:"square.and.arrow.up"){
                    exportLocalBackup()
                }
                Text(store.storageAvailable ? "Cópia integral: histórico, catálogo, favoritos, avaliações, contribuições, preferências e rascunhos.":"Os dados locais não puderam ser abertos. Exporte o arquivo original sem modificações para recuperação.").font(.footnote).foregroundStyle(.secondary)
                Button("Restaurar backup",systemImage:"square.and.arrow.down"){importingBackup=true}.disabled(store.busy)
                if store.hasSafetyBackup{
                    Button("Exportar cópia anterior à restauração",systemImage:"arrow.uturn.backward.circle"){
                        do{backup=FeedbackDocument(data:try store.safetyBackupData());backupFilename="QuaseNexo-antes-de-restaurar";exportingBackup=true}
                        catch{store.error=error.localizedDescription}
                    }
                }
                if !restoreMessage.isEmpty{Text(restoreMessage).font(.footnote).foregroundStyle(.secondary)}
                Button("Limpar memória de repetição",role:.destructive){confirm=true}
                Text("Reinicia a memória de variação recente. O histórico completo continua protegendo contra repetições exatas. Mantém favoritos, avaliações e catálogos.").font(.footnote).foregroundStyle(.secondary)
            }
            Section("Experimental"){
                Toggle("Priorizar associações por significado",isOn:Binding(get:{store.state.semanticRankingEnabled ?? false},set:{store.setSemanticRanking($0)}))
                Text("Experimento opcional com o modelo local da Apple. Se o modelo não estiver disponível, o motor gera normalmente sem esse recurso. Não escreve textos nem altera os fatos.").font(.footnote).foregroundStyle(.secondary)
                NavigationLink {SemanticLabView()} label:{Label { Text("Laboratório semântico").foregroundStyle(.primary) } icon: { Image(systemName:"point.3.connected.trianglepath.dotted").foregroundStyle(Color(uiColor:.systemIndigo)) }}
                Text("Compare significados de palavras com um modelo local da Apple. O laboratório não altera as legendas.").font(.footnote).foregroundStyle(.secondary)
            }
            Section("Sobre"){
                LabeledContent("Versão",value:Bundle.main.object(forInfoDictionaryKey:"CFBundleShortVersionString") as? String ?? "0.4.6")
                LabeledContent("Motores",value:String(NativeEngine.versions.count))
                Label("Geração inteiramente offline",systemImage:"wifi.slash")
                NavigationLink { PerformanceView() } label:{Label { Text("Diagnóstico de desempenho").foregroundStyle(.primary) } icon: { Image(systemName:"gauge.with.dots.needle.33percent").foregroundStyle(Color(uiColor:.systemTeal)) }}
                NavigationLink("Fontes e licenças lexicais") { LexicalLicensesView() }
                Text("Os dados ficam no aparelho. Remover o app pode apagá-los.").font(.footnote).foregroundStyle(.secondary)
            }
        }.navigationTitle("Ajustes").fileExporter(isPresented:$exportingBackup,document:backup,contentType:.json,defaultFilename:backupFilename,onCompletion:backupFinished)
        .fileImporter(isPresented:$importingBackup,allowedContentTypes:[.json],onCompletion:backupImported)
        .sheet(item:$candidate){item in NavigationStack{BackupPreview(candidate:item){
            do{try store.restoreBackup(item);candidate=nil;restoreMessage="Backup restaurado. Cópia anterior preservada."}
            catch{candidate=nil;store.error=error.localizedDescription}
        }}}.confirmationDialog("Limpar memória de variação?",isPresented:$confirm,titleVisibility:.visible){Button("Limpar",role:.destructive){store.clearVariation()};Button("Cancelar",role:.cancel){}} message:{Text("Histórico de legendas, favoritos e catálogos serão preservados.")}
    }
    private func exportLocalBackup(){
        do { backup=FeedbackDocument(data:try store.completeBackupData());backupFilename="QuaseNexo-backup";exportingBackup=true }
        catch { store.error=error.localizedDescription }
    }
    private func backupImported(_ result:Result<URL,Error>){
        do{
            let url=try result.get()
            let access=url.startAccessingSecurityScopedResource()
            defer{if access{url.stopAccessingSecurityScopedResource()}}
            candidate=try BackupCodec.decode(Data(contentsOf:url),supported:NativeEngine.versions)
        }catch{
            if (error as? CocoaError)?.code == .userCancelled{return}
            store.error="Não foi possível abrir o backup: "+error.localizedDescription
        }
    }
    private func backupFinished(_ result:Result<URL,Error>){
        if case .failure(let error)=result{store.error=error.localizedDescription}
    }

}

struct LexicalLicensesView: View {
    @State private var text = ""
    var body: some View {
        ScrollView {
            Text(text.isEmpty ? "OpenWN-PT / OMW 1.4; Princeton WordNet 3.0; FrequencyWords pt_br 2018. Licenças nos recursos do aplicativo." : text)
                .font(.footnote).textSelection(.enabled).padding()
        }.navigationTitle("Fontes e licenças").task {
            let names = ["ATRIBUICAO.md","LICENSE-OpenWN-PT.txt","LICENSE-Princeton-WordNet.txt","LICENSE-FrequencyWords.txt"]
            text = names.compactMap { name in
                guard let url = Bundle.main.resourceURL?.appendingPathComponent("LexicalLicenses").appendingPathComponent(name) else {return nil}
                return try? String(contentsOf:url,encoding:.utf8)
            }.joined(separator:"\n\n")
        }
    }
}
