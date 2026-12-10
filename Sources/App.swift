import SwiftUI
import UIKit
import Foundation

private let accent = Color(red: 0.42, green: 0.39, blue: 0.88)
private func lines(_ s: String) -> [String] {
    s.components(separatedBy: .newlines).map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.filter { !$0.isEmpty }
}
private func unique(_ a: [String]) -> [String] {
    var seen = Set<String>(); return a.filter { seen.insert($0).inserted }
}
private func clean(_ s: String) -> String { s.trimmingCharacters(in: .whitespacesAndNewlines) }
private func key(_ s: String) -> String { clean(s).folding(options: [.diacriticInsensitive,.caseInsensitive], locale: Locale(identifier: "pt_BR")) }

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
        if ["0.5.0","0.5.1","0.5.3","0.5.5","0.6.0","0.6.1"].contains(version) { d["nexo"] = nexus }
        if ["0.5.5","0.6.0","0.6.1"].contains(version) { d["estilo"] = style; d["associacoes"] = try NativeEngine.object(associations) }
        return d
    }
}
struct CaptionEntry: Codable, Identifiable, Equatable {
    var id = UUID(), date = Date()
    var engine: String, text: String, raw: String, input: String, option: Int
    var favorite = false
}
struct StoredState: Codable {
    var engine = "0.6.1", draft = Draft()
    var products: [String] = [], shapes = ["quadrado","oval","amendoado","bailarina","stiletto","redondo"]
    var associations: [Association] = []
    var history: [CaptionEntry] = []
    var variation: [String:[String]] = [:]
    var evaluations: [FeedbackRecord]? = nil
    var learningEnabled: Bool? = nil
}
@MainActor final class Store: ObservableObject {
    @Published var state = StoredState()
    @Published var results: [CaptionEntry] = []
    @Published var busy = false
    @Published var error: String?
    @Published var status = ""
    private var revision = UUID()
    private let file: URL
    private var storageHealthy = true
    init() {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        file = dir.appendingPathComponent("quase-sentido-state-v1.json")
        do {
            try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
            if FileManager.default.fileExists(atPath: file.path) { state = try JSONDecoder().decode(StoredState.self, from: Data(contentsOf: file)) }
        } catch { storageHealthy = false; self.error = "Não foi possível abrir os dados locais. O arquivo original será preservado. \(error.localizedDescription)" }
    }
    @discardableResult func persist(_ value: StoredState? = nil, reportError: Bool = true) -> Bool {
        guard storageHealthy else { if reportError { error = "Armazenamento indisponível. Os dados originais não foram sobrescritos." }; return false }
        do {
            let next = value ?? state
            try JSONEncoder().encode(next).write(to: file, options: .atomic)
            if value != nil { state = next }
            return true
        } catch { if reportError { self.error = "Falha ao salvar: \(error.localizedDescription)" }; return false }
    }
    func invalidate() { revision = UUID(); results = []; status = "" }
    func newDraft() {
        let old = state.draft
        state.draft = Draft()
        state.draft.mode = old.mode; state.draft.style = old.style; state.draft.intensity = old.intensity
        invalidate(); persist()
    }
    func generate() async {
        guard !busy else { return }
        busy = true; status = ""; error = nil
        let token = UUID(); revision = token
        let v = state.engine, d = state.draft, a = state.associations, h = state.variation[v] ?? []
        defer { busy = false }
        do {
            let data = try d.input(version: v, associations: a)
            var publicInput = data; publicInput.removeValue(forKey: "associacoes")
            let inputJSON = String(decoding: try JSONSerialization.data(withJSONObject: publicInput, options: [.sortedKeys]), as: UTF8.self)
            let training: [[String:Any]] = (state.learningEnabled ?? true) && v == "0.6.1" ? feedbackRecords.reversed().compactMap { record in
                guard let metadata = try? JSONSerialization.jsonObject(with:Data(record.entry.raw.utf8)), ["0.6.0","0.6.1"].contains(record.entry.engine) else {return nil}
                return ["verdict":record.verdict.rawValue,"reasons":record.reasons,"metadata":metadata]
            } : []
            let trainingData = try JSONSerialization.data(withJSONObject:training)
            let payload = String(decoding: try JSONSerialization.data(withJSONObject: data), as: UTF8.self)
            let response = try await Task.detached(priority: .userInitiated) {
                let input = try JSONSerialization.jsonObject(with: Data(payload.utf8))
                let past = try h.map { try JSONSerialization.jsonObject(with: Data($0.utf8)) }
                let feedback = try JSONSerialization.jsonObject(with:trainingData)
                return try NativeEngine.call(v, "run", [input,past,NSNull(),feedback])
            }.value
            guard revision == token else { return }
            guard let rows = try JSONSerialization.jsonObject(with: Data(response.utf8)) as? [[String: Any]], rows.count == 3 else {
                throw EngineFailure(message: "Lote de legendas inválido.")
            }
            let entries = try rows.enumerated().map { i, row -> CaptionEntry in
                guard let text = row["texto"] as? String else { throw EngineFailure(message: "Legenda inválida.") }
                return CaptionEntry(engine:v,text:text,raw:String(decoding:try JSONSerialization.data(withJSONObject:row),as:UTF8.self),input:inputJSON,option:i+1)
            }
            var next = state
            next.variation[v] = Array((h + entries.map(\.raw)).suffix(256))
            next.history.insert(contentsOf: entries, at: 0)
            let favorites = next.history.filter(\.favorite)
            let rest = next.history.filter { !$0.favorite }.prefix(200)
            next.history = (favorites + Array(rest)).sorted { $0.date > $1.date }
            guard persist(next) else { return }
            results = entries
            if rows.contains(where: { $0["repetido"] as? Bool == true }) { status = "Uma opção já apareceu no histórico." }
        } catch { if revision == token { self.error = error.localizedDescription } }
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
        func validated(_ x: String) throws -> [String] {
            let json = try NativeEngine.call("0.5.5","validateCatalog",[lines(x)])
            return try JSONDecoder().decode([String].self, from: Data(json.utf8))
        }
        var next = state; next.products = try validated(products); next.shapes = try validated(shapes)
        next.draft.selected = next.draft.selected.filter { next.products.contains($0) }
        if !next.shapes.contains(next.draft.shape) { next.draft.shape = "" }
        if persist(next, reportError:false) { invalidate() } else { throw EngineFailure(message: "Não foi possível gravar o catálogo. Rascunho preservado.") }
    }
    func setAssociations(_ rows: [Association]) throws {
        let raw = try NativeEngine.call("0.5.5","validateAssociations",[try NativeEngine.object(rows)])
        var next = state; next.associations = try JSONDecoder().decode([Association].self,from:Data(raw.utf8))
        if persist(next, reportError:false) { invalidate() } else { throw EngineFailure(message: "Não foi possível gravar as associações. Rascunho preservado.") }
    }
    func importAssociations(_ raw: String) throws {
        let json = try NativeEngine.call("0.5.5","importAssociations",[raw])
        let rows = try JSONDecoder().decode([Association].self,from:Data(json.utf8))
        let keys = Set(rows.map(\.id)); try setAssociations(state.associations.filter { !keys.contains($0.id) } + rows)
    }
    func exportAssociations() throws -> String {
        try NativeEngine.call("0.5.5","exportAssociations",[try NativeEngine.object(state.associations)])
    }
    var feedbackRecords: [FeedbackRecord] { (state.evaluations ?? []).sorted{$0.date>$1.date} }
    func feedback(_ id: UUID) -> FeedbackRecord? { state.evaluations?.first{$0.id==id} }
    func rate(_ entry: CaptionEntry, verdict: Verdict) {
        var record=feedback(entry.id) ?? FeedbackRecord(entry:entry,verdict:verdict)
        if record.verdict != verdict {record.reasons=[]}
        record.verdict=verdict;record.date=Date();saveFeedback(record)
    }
    func saveFeedback(_ record: FeedbackRecord) {
        var next=state
        next.evaluations=(next.evaluations ?? []).filter{$0.id != record.id}+[record]
        persist(next)
    }
    func clearFeedback() {var next=state;next.evaluations=[];persist(next)}
    func setLearning(_ value: Bool) {var next=state;next.learningEnabled=value;persist(next)}
    func clearVariation() { var next = state; next.variation = [:]; if persist(next) { invalidate() } }
}

@main struct QuaseSentidoApp: App {
    @StateObject private var store = Store()
    var body: some Scene { WindowGroup { RootView().environmentObject(store).tint(accent) } }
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
        .alert("Quase Sentido",isPresented:Binding(get:{store.error != nil},set:{if !$0 {store.error=nil}})) {
            Button("OK",role:.cancel){store.error=nil}
        } message: { Text(store.error ?? "") }
        .onChange(of:store.state.draft) { _,_ in store.invalidate(); store.persist() }
        .onChange(of:store.state.engine) { _,_ in store.invalidate(); store.persist() }
    }
}
struct GeneratorView: View {
    @EnvironmentObject var store: Store
    @FocusState private var focused: Bool
    @State private var showCatalog = false
    @State private var showProducts = false
    private var v: String { store.state.engine }
    private var legacy: Bool { v == "original" }
    private var modern: Bool { ["0.5.0","0.5.1","0.5.3","0.5.5","0.6.0","0.6.1"].contains(v) }
    var body: some View {
        ScrollViewReader { proxy in
        Form {
            Section {
                VStack(alignment:.leading,spacing:7) {
                    HStack(spacing:6) {
                        Image(systemName:"sparkle").foregroundStyle(accent)
                        Text("ESTÚDIO DE LEGENDAS").font(.caption2.weight(.semibold)).tracking(1.5).foregroundStyle(.secondary)
                        Spacer()
                        Text(v=="original" ? "Original" : "Motor "+v).font(.caption2.monospacedDigit()).foregroundStyle(.secondary)
                    }
                    Text("Quase Sentido").font(.system(.largeTitle,design:.rounded).weight(.semibold)).foregroundStyle(.primary)
                    Text("O assunto é seu. O resto é quase sentido.").font(.subheadline).foregroundStyle(.secondary)
                }.padding(.vertical,8)
                .accessibilityElement(children:.combine)

                if legacy {
                    TextField("Tema",text:$store.state.draft.context,axis:.vertical).lineLimit(2...5).focused($focused)
                    Picker("Estilo",selection:$store.state.draft.legacyStyle) { Text("Jornalístico").tag("news");Text("Fofoca").tag("gossip");Text("Institucional").tag("institution");Text("Acadêmico").tag("academic");Text("Informal").tag("casual") }
                    Toggle("Emojis",isOn:$store.state.draft.emoji)
                    Text("Motor histórico: não recebe dados profissionais estruturados.").font(.footnote).foregroundStyle(.secondary)
                } else {
                    Picker("Tipo de texto",selection:$store.state.draft.mode) { Text("Unhas").tag("profissional");Text("Pessoal").tag("pessoal");Text("Mensagem").tag("mensagem") }.pickerStyle(.segmented)
                }
            }
            if !legacy && store.state.draft.mode == "profissional" {
                Section("Trabalho") {
                    TextField("Procedimento",text:$store.state.draft.procedure).focused($focused)
                    Picker("Formato",selection:$store.state.draft.shape) {
                        Text("Não informar").tag("")
                        ForEach(store.state.shapes,id:\.self){Text($0.capitalized).tag($0)}
                    }
                    TextField("Cor",text:$store.state.draft.color).focused($focused)
                    TextField("Efeito",text:$store.state.draft.effect).focused($focused)
                    TextField("Acabamento",text:$store.state.draft.finish).focused($focused)
                    Button { showProducts=true } label: {
                        HStack { Text("Produtos utilizados").foregroundStyle(.primary);Spacer();Text("\(store.state.draft.selected.count)").foregroundStyle(.secondary);Image(systemName:"chevron.right").font(.footnote).foregroundStyle(.tertiary) }
                    }
                    if !store.state.draft.selected.isEmpty {
                        Text(store.state.draft.selected.joined(separator:", ")).font(.subheadline).foregroundStyle(.secondary)
                    }
                    Button("Editar catálogo",systemImage:"list.bullet.rectangle") { showCatalog=true }
                }
            }
            if !legacy {
                Section("Contexto") {
                    Picker("Entrada",selection:$store.state.draft.contextType) { Text("Palavras / frases").tag("palavras");Text("Texto-base").tag("textoBase") }.pickerStyle(.segmented)
                    TextField(store.state.draft.contextType == "palavras" ? "Uma palavra ou frase por linha" : "Escreva seu texto-base",text:$store.state.draft.context,axis:.vertical).lineLimit(3...8).focused($focused)
                    VStack(alignment:.leading,spacing:4){
                        Text("Termos obrigatórios").font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                        TextField("Uma expressão por linha",text:$store.state.draft.mandatory,axis:.vertical).lineLimit(2...5).focused($focused)
                    }
                    VStack(alignment:.leading,spacing:4){
                        Text("Menções · até 5").font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                        TextField("@perfil",text:$store.state.draft.mentions,axis:.vertical).lineLimit(1...5).textInputAutocapitalization(.never).autocorrectionDisabled().focused($focused)
                    }
                }
            }
            Section("Humor e extensão") {
                if ["0.5.5","0.6.0","0.6.1"].contains(v) {
                    VStack(alignment:.leading,spacing:8) {
                        HStack { Text("Estilo humorístico");Spacer();Text("\(store.state.draft.style)/5").foregroundStyle(.secondary).monospacedDigit() }
                        Slider(value:Binding(get:{Double(store.state.draft.style)},set:{store.state.draft.style=Int($0)}),in:1...5,step:1).accessibilityLabel("Estilo humorístico").accessibilityValue("\(store.state.draft.style) de 5")
                        HStack { Text("Pseudológica");Spacer();Text("Devaneio") }.font(.caption).foregroundStyle(.secondary)
                        Text(["Predominantemente pseudológica","Pseudológica com devaneios","Equilíbrio entre estilos","Devaneio com pseudológica","Predominantemente devaneio"][max(0,min(4,store.state.draft.style-1))]).font(.footnote).foregroundStyle(.secondary)
                    }
                }
                if modern {
                    Picker("Nexo",selection:$store.state.draft.nexus) { Text("Com nexo").tag("com_nexo");Text("Médio").tag("medio");Text("Quase sem").tag("quase_sem_nexo") }.pickerStyle(.segmented)
                } else {
                    VStack(alignment:.leading) {
                        HStack { Text(legacy ? "Coesão" : "Intensidade");Spacer();Text("\(store.state.draft.intensity)/5").monospacedDigit().foregroundStyle(.secondary) }
                        Slider(value:Binding(get:{Double(store.state.draft.intensity)},set:{store.state.draft.intensity=Int($0)}),in:1...5,step:1)
                    }
                }
                Picker("Extensão",selection:$store.state.draft.length) { Text("Curta").tag("curta");Text("Média").tag("media");Text("Longa").tag("longa") }.pickerStyle(.segmented)
            }
            if !store.results.isEmpty {
                Section {
                    HStack {
                        VStack(alignment:.leading,spacing:3){
                            Text("Suas legendas").font(.title3.weight(.semibold))
                            Text("Avalie com um toque para personalizar o motor.").font(.caption).foregroundStyle(.secondary)
                        }
                        Spacer()
                        Text("3").font(.title2.monospacedDigit()).foregroundStyle(accent)
                    }.id("results")
                }.listRowBackground(Color.clear)
                ForEach(store.results) { entry in Section { CaptionRow(entry:entry) } }
            }
        }
        .scrollContentBackground(.hidden)
        .background(LinearGradient(colors:[accent.opacity(0.09),Color(uiColor:.systemGroupedBackground),Color(uiColor:.systemGroupedBackground)],startPoint:.topTrailing,endPoint:.bottomLeading))
        .safeAreaInset(edge:.bottom,spacing:0){
            if !focused{
                VStack(spacing:6){
                    if !store.status.isEmpty{Text(store.status).font(.caption).foregroundStyle(.secondary)}
                    Button {
                        focused=false
                        Task{await store.generate()}
                    }label:{
                        HStack(spacing:8){
                            if store.busy {ProgressView().tint(.white)}
                            else {Image(systemName:"wand.and.stars")}
                            Text(store.busy ? "Gerando..." : store.results.isEmpty ? "Gerar 3 legendas":"Gerar 3 novas legendas").font(.headline)
                        }.frame(maxWidth:.infinity,minHeight:50)
                         .foregroundStyle(.white)
                         .background(LinearGradient(colors:[accent,Color(red:0.32,green:0.39,blue:0.78)],startPoint:.leading,endPoint:.trailing),in:RoundedRectangle(cornerRadius:16))
                    }.buttonStyle(.plain).disabled(store.busy).opacity(store.busy ? 0.75:1)
                }.padding(.horizontal,20).padding(.vertical,9)
                 .background(.regularMaterial)
                 .overlay(alignment:.top){Rectangle().fill(.white.opacity(0.16)).frame(height:1)}
            }
        }
        .onChange(of:store.results.map(\.id)){_,ids in
            if !ids.isEmpty{withAnimation(.easeInOut(duration:0.3)){proxy.scrollTo("results",anchor:.top)}}
        }
        .navigationTitle("Gerar").navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement:.topBarTrailing){Button("Novo",systemImage:"square.and.pencil"){focused=false;store.newDraft()}}
            ToolbarItemGroup(placement:.keyboard){Spacer();Button("Concluir"){focused=false}}
        }
        .scrollDismissesKeyboard(.interactively)
        .sheet(isPresented:$showProducts){NavigationStack{ProductsView()}}
        .sheet(isPresented:$showCatalog){NavigationStack{CatalogView()}}
        }
    }
}
struct ProductsView: View {
    @EnvironmentObject var store: Store
    @Environment(\.dismiss) var dismiss
    @State private var search=""
    var body: some View {
        List {
            if store.state.products.isEmpty { ContentUnavailableView("Catálogo vazio",systemImage:"tray",description:Text("Cadastre os produtos nos Ajustes ou em Editar catálogo.")) }
            ForEach(store.state.products.filter{search.isEmpty || $0.localizedCaseInsensitiveContains(search)},id:\.self){p in
                Button {
                    if store.state.draft.selected.contains(p){store.state.draft.selected.removeAll{$0==p}}else{store.state.draft.selected.append(p)}
                } label: { HStack { Text(p).foregroundStyle(.primary);Spacer();if store.state.draft.selected.contains(p){Image(systemName:"checkmark").foregroundStyle(accent)} } }.accessibilityAddTraits(store.state.draft.selected.contains(p) ? .isSelected : [])
            }
        }.navigationTitle("Produtos").searchable(text:$search,prompt:"Buscar produto")
            .toolbar { ToolbarItem(placement:.confirmationAction){Button("Concluir"){dismiss()}} }
    }
}
struct CaptionRow: View {
    @EnvironmentObject var store: Store
    let entry: CaptionEntry
    @State private var evaluation=false
    @State private var copied=false
    var body: some View {
        VStack(alignment:.leading,spacing:12) {
            HStack {
                Text("OPÇÃO \(entry.option)").font(.caption2.weight(.semibold)).tracking(1).foregroundStyle(accent)
                Spacer()
                Text("Motor \(entry.engine)").font(.caption2).foregroundStyle(.secondary)
            }
            Text(entry.text).font(.body).lineSpacing(4).textSelection(.enabled).frame(maxWidth:.infinity,alignment:.leading)
            HStack {
                Button {store.copy(entry.text);copied=true} label:{Label(copied ? "Copiado" : "Copiar",systemImage:copied ? "checkmark" : "doc.on.doc")}.buttonStyle(.bordered).sensoryFeedback(.success,trigger:copied)
                Spacer()
                ShareLink(item:entry.text){Image(systemName:"square.and.arrow.up")}.accessibilityLabel("Compartilhar")
                Button {store.toggle(entry.id)} label:{Image(systemName:store.isFavorite(entry.id) ? "heart.fill" : "heart")}.accessibilityLabel(store.isFavorite(entry.id) ? "Remover favorito" : "Favoritar")
                Button {evaluation=true} label:{Image(systemName:"square.and.pencil")}.accessibilityLabel("Avaliar legenda")
            }.buttonStyle(.borderless)
            Divider()
            QuickRating(entry:entry)
            if let rating=store.feedback(entry.id) {
                Button(rating.verdict == .good ? "Adicionar observação" : "Informar motivo",systemImage:"slider.horizontal.3"){evaluation=true}
                    .font(.footnote).buttonStyle(.borderless)
            }
        }.padding(.vertical,9).sheet(isPresented:$evaluation){NavigationStack{EvaluationView(entry:entry)}}
    }
}
struct ArchiveView: View {
    @EnvironmentObject var store: Store
    let favorites: Bool
    @State private var search=""
    var visible: [CaptionEntry] { store.state.history.filter{(!favorites || $0.favorite) && (search.isEmpty || $0.text.localizedCaseInsensitiveContains(search))} }
    var body: some View {
        List {
            if visible.isEmpty { ContentUnavailableView(favorites ? "Sem favoritos" : "Sem legendas",systemImage:favorites ? "heart" : "clock",description:Text("As legendas que você gerar aparecerão aqui.")) }
            ForEach(visible) { entry in Section { CaptionRow(entry:entry) } header: {Text(entry.date.formatted(date:.abbreviated,time:.shortened))} }
                .onDelete { offsets in store.delete(Set(offsets.map { visible[$0].id })) }
        }.navigationTitle(favorites ? "Favoritos" : "Histórico").searchable(text:$search,prompt:"Buscar legendas")
    }
}
struct EvaluationView: View {
    @EnvironmentObject var store: Store
    @Environment(\.dismiss) var dismiss
    let entry: CaptionEntry
    @State private var verdict: Verdict = .fair
    @State private var reasons: Set<String> = []
    @State private var correction = ""
    @State private var note = ""
    @State private var loaded = false
    var body: some View {
        Form {
            Section("Avaliação") {
                Picker("Avaliação",selection:$verdict){ForEach(Verdict.allCases){v in Text(v.rawValue).tag(v)}}.pickerStyle(.segmented)
            }
            Section("Motivos opcionais") {
                ForEach(FeedbackReasons.all,id:\.self){reason in
                    Button {if reasons.contains(reason){reasons.remove(reason)}else{reasons.insert(reason)}} label:{
                        HStack{Text(reason).foregroundStyle(.primary);Spacer();if reasons.contains(reason){Image(systemName:"checkmark").foregroundStyle(accent)}}
                    }.buttonStyle(.plain)
                }
            }
            Section("Original"){Text(entry.text).foregroundStyle(.secondary).textSelection(.enabled)}
            Section("Correção opcional"){TextField("Como você escreveria?",text:$correction,axis:.vertical).lineLimit(3...10)}
            Section("Observação opcional"){TextField("O que deve melhorar?",text:$note,axis:.vertical).lineLimit(2...8)}
        }.navigationTitle("Avaliar legenda").navigationBarTitleDisplayMode(.inline)
         .toolbar {ToolbarItem(placement:.confirmationAction){Button("Salvar"){save();dismiss()}};ToolbarItem(placement:.cancellationAction){Button("Fechar"){dismiss()}}}
         .onAppear{guard !loaded else{return};if let r=store.feedback(entry.id){verdict=r.verdict;reasons=Set(r.reasons);correction=r.correction;note=r.note};loaded=true}
         .onChange(of:verdict){_,_ in if loaded{save()}}
         .onChange(of:reasons){_,_ in if loaded{save()}}
         .onChange(of:correction){_,_ in if loaded{save()}}
         .onChange(of:note){_,_ in if loaded{save()}}
    }
    private func save(){store.saveFeedback(FeedbackRecord(entry:entry,verdict:verdict,reasons:reasons.sorted(),correction:correction,note:note))}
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
                }.onDelete{idx in var a=store.state.associations;a.remove(atOffsets:idx);do{try store.setAssociations(a)}catch{store.error=error.localizedDescription}}
                Button(EditorDrafts.exists("association.new") ? "Continuar nova associação" : "Adicionar associação",systemImage:"plus"){editing=Association()}
            }
            Section("Transferir catálogo") {
                Button("Copiar JSON",systemImage:"doc.on.doc"){do{store.copy(try store.exportAssociations());message="Catálogo copiado."}catch{store.error=error.localizedDescription}}
                Button("Importar e mesclar",systemImage:"square.and.arrow.down"){importing=true}
                if !message.isEmpty {Text(message).font(.footnote).foregroundStyle(.secondary)}
            }
            Section {Text("As relações alimentam os motores 0.5.5, 0.6.0 e 0.6.1. Notas de significado e preferência são guardadas para revisão humana.").font(.footnote).foregroundStyle(.secondary)}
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
    var body:some View {
        Form {
            Section("Geração") {
                Picker("Motor",selection:$store.state.engine){ForEach(NativeEngine.versions,id:\.self){v in Text(v=="original" ? "Original" : v+(v=="0.6.1" ? " · Adaptativo" : v=="0.6.0" ? " · Experimental" : "")).tag(v)}}
                Text("Selecione 0.6.1 para usar aprendizado local. A escolha anterior é preservada na atualização.").font(.footnote).foregroundStyle(.secondary)
            }
            Section("Avaliação e aprendizado") {
                NavigationLink {FeedbackCenter()} label:{Label("Minhas avaliações",systemImage:"hand.thumbsup")}
                NavigationLink {SemanticLabView()} label:{Label("Laboratório semântico",systemImage:"point.3.connected.trianglepath.dotted")}
            }
            Section("Personalização") {
                NavigationLink {CatalogView()} label:{Label("Catálogo de produtos e formatos",systemImage:"list.bullet.rectangle")}
                NavigationLink {AssociationsView()} label:{Label("Minhas associações",systemImage:"point.3.connected.trianglepath.dotted")}
                NavigationLink {GlossaryView()} label:{Label("Glossário",systemImage:"book")}
            }
            Section("Armazenamento"){
                LabeledContent("Legendas",value:String(store.state.history.count))
                LabeledContent("Favoritos",value:String(store.state.history.filter(\.favorite).count))
                Button("Limpar histórico de variação",role:.destructive){confirm=true}
            }
            Section("Sobre"){
                LabeledContent("Versão",value:Bundle.main.object(forInfoDictionaryKey:"CFBundleShortVersionString") as? String ?? "0.3.0")
                LabeledContent("Motores",value:String(NativeEngine.versions.count))
                Label("Geração inteiramente offline",systemImage:"wifi.slash")
                NavigationLink("Fontes e licenças lexicais") { LexicalLicensesView() }
                Text("Sem IA externa ou conta dentro do aplicativo. As legendas e os catálogos ficam no aparelho. Remover o app pode apagar os dados.").font(.footnote).foregroundStyle(.secondary)
            }
        }.navigationTitle("Ajustes").confirmationDialog("Limpar memória de variação?",isPresented:$confirm,titleVisibility:.visible){Button("Limpar",role:.destructive){store.clearVariation()};Button("Cancelar",role:.cancel){}} message:{Text("Histórico de legendas, favoritos e catálogos serão preservados.")}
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
