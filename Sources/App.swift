import SwiftUI
import UIKit
import Foundation

private let accent = Color(red: 0.40, green: 0.36, blue: 0.85)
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
        if ["0.5.0","0.5.1","0.5.3","0.5.5","0.6.0"].contains(version) { d["nexo"] = nexus }
        if ["0.5.5","0.6.0"].contains(version) { d["estilo"] = style; d["associacoes"] = try NativeEngine.object(associations) }
        return d
    }
}
struct CaptionEntry: Codable, Identifiable, Equatable {
    var id = UUID(), date = Date()
    var engine: String, text: String, raw: String, input: String, option: Int
    var favorite = false
}
struct StoredState: Codable {
    var engine = "0.6.0", draft = Draft()
    var products: [String] = [], shapes = ["quadrado","oval","amendoado","bailarina","stiletto","redondo"]
    var associations: [Association] = []
    var history: [CaptionEntry] = []
    var variation: [String:[String]] = [:]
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
    @discardableResult func persist(_ value: StoredState? = nil) -> Bool {
        guard storageHealthy else { error = "Armazenamento indisponível. Os dados originais não foram sobrescritos."; return false }
        do {
            let next = value ?? state
            try JSONEncoder().encode(next).write(to: file, options: .atomic)
            if value != nil { state = next }
            return true
        } catch { self.error = "Falha ao salvar: \(error.localizedDescription)"; return false }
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
            let payload = String(decoding: try JSONSerialization.data(withJSONObject: data), as: UTF8.self)
            let response = try await Task.detached(priority: .userInitiated) {
                let input = try JSONSerialization.jsonObject(with: Data(payload.utf8))
                let past = try h.map { try JSONSerialization.jsonObject(with: Data($0.utf8)) }
                return try NativeEngine.call(v, "run", [input,past,NSNull()])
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
        if persist(next) { invalidate() } else { throw EngineFailure(message: "Catálogo não salvo.") }
    }
    func setAssociations(_ rows: [Association]) throws {
        let raw = try NativeEngine.call("0.5.5","validateAssociations",[try NativeEngine.object(rows)])
        var next = state; next.associations = try JSONDecoder().decode([Association].self,from:Data(raw.utf8))
        if persist(next) { invalidate() } else { throw EngineFailure(message: "Associações não salvas.") }
    }
    func importAssociations(_ raw: String) throws {
        let json = try NativeEngine.call("0.5.5","importAssociations",[raw])
        let rows = try JSONDecoder().decode([Association].self,from:Data(json.utf8))
        let keys = Set(rows.map(\.id)); try setAssociations(state.associations.filter { !keys.contains($0.id) } + rows)
    }
    func exportAssociations() throws -> String {
        try NativeEngine.call("0.5.5","exportAssociations",[try NativeEngine.object(state.associations)])
    }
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
    private var modern: Bool { ["0.5.0","0.5.1","0.5.3","0.5.5","0.6.0"].contains(v) }
    var body: some View {
        Form {
            Section {
                Text("A legenda pode até fazer sentido.").font(.subheadline).foregroundStyle(.secondary)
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
                    DisclosureGroup("Mais informações") {
                        TextField("Termos obrigatórios, um por linha",text:$store.state.draft.mandatory,axis:.vertical).lineLimit(2...5).focused($focused)
                        TextField("Até 5 menções, uma por linha",text:$store.state.draft.mentions,axis:.vertical).lineLimit(2...5).textInputAutocapitalization(.never).autocorrectionDisabled().focused($focused)
                    }
                }
            }
            Section("Humor e extensão") {
                if ["0.5.5","0.6.0"].contains(v) {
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
            Section {
                Button {
                    focused=false; Task { await store.generate() }
                } label: {
                    HStack { Spacer(); if store.busy { ProgressView() };Label(store.results.isEmpty ? "Gerar 3 legendas" : "Gerar 3 novas legendas",systemImage:"wand.and.stars");Spacer() }.font(.headline).padding(.vertical,7)
                }.buttonStyle(.borderedProminent).listRowBackground(Color.clear).disabled(store.busy)
                if !store.status.isEmpty { Text(store.status).font(.footnote).foregroundStyle(.secondary) }
            }
            if !store.results.isEmpty {
                ForEach(store.results) { entry in Section("Opção \(entry.option)") { CaptionRow(entry:entry) } }
            }
        }
        .navigationTitle("Quase Sentido")
        .toolbar { ToolbarItem(placement:.topBarTrailing){Button("Novo",systemImage:"square.and.pencil"){focused=false;store.newDraft()}} }
        .scrollDismissesKeyboard(.interactively)
        .sheet(isPresented:$showProducts){NavigationStack{ProductsView()}}
        .sheet(isPresented:$showCatalog){NavigationStack{CatalogView()}}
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
            Text(entry.text).font(.body).textSelection(.enabled).frame(maxWidth:.infinity,alignment:.leading)
            HStack {
                Button {store.copy(entry.text);copied=true} label:{Label(copied ? "Copiado" : "Copiar",systemImage:copied ? "checkmark" : "doc.on.doc")}.buttonStyle(.bordered).sensoryFeedback(.success,trigger:copied)
                Spacer()
                ShareLink(item:entry.text){Image(systemName:"square.and.arrow.up")}.accessibilityLabel("Compartilhar")
                Button {store.toggle(entry.id)} label:{Image(systemName:store.isFavorite(entry.id) ? "heart.fill" : "heart")}.accessibilityLabel(store.isFavorite(entry.id) ? "Remover favorito" : "Favoritar")
                Button {evaluation=true} label:{Image(systemName:"square.and.pencil")}.accessibilityLabel("Avaliar legenda")
            }.buttonStyle(.borderless)
            Text("Motor \(entry.engine)").font(.caption2).foregroundStyle(.secondary)
        }.padding(.vertical,5).sheet(isPresented:$evaluation){NavigationStack{EvaluationView(entry:entry)}}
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
    @State private var correction=""
    @State private var note=""
    @State private var copied=false
    var body: some View {
        Form {
            Section("Original"){Text(entry.text).foregroundStyle(.secondary)}
            Section("Como você escreveria?"){TextEditor(text:$correction).frame(minHeight:140)}
            Section("Observação opcional"){TextField("O que deve melhorar?",text:$note,axis:.vertical).lineLimit(3...8)}
            Section {
                Button(copied ? "Avaliação copiada" : "Copiar avaliação completa",systemImage:"doc.on.doc") {
                    do {
                        let input=try JSONSerialization.jsonObject(with:Data(entry.input.utf8))
                        let metadata=try JSONSerialization.jsonObject(with:Data(entry.raw.utf8))
                        let package:[String:Any]=["schema":"quase-sentido.avaliacao.v1","id":entry.id.uuidString,"geradoEm":ISO8601DateFormatter().string(from:entry.date),"avaliadoEm":ISO8601DateFormatter().string(from:Date()),"projeto":"Quase Sentido","motor":entry.engine,"app":"iOS "+(Bundle.main.object(forInfoDictionaryKey:"CFBundleShortVersionString") as? String ?? "0.2.0"),"opcao":entry.option,"entrada":input,"original":entry.text,"corrigido":correction,"observacao":note,"metadados":metadata,"protocolo":"Preservar original e parâmetros, distinguir preferência de defeito, identificar regra e mecanismo, validar regressões e registrar aprovação separadamente."]
                        store.copy(String(decoding:try JSONSerialization.data(withJSONObject:package,options:[.prettyPrinted,.sortedKeys]),as:UTF8.self));copied=true
                    } catch {store.error=error.localizedDescription}
                }.disabled(clean(correction).isEmpty)
            }
        }.navigationTitle("Avaliar").navigationBarTitleDisplayMode(.inline).toolbar{ToolbarItem(placement:.cancellationAction){Button("Fechar"){dismiss()}}}.onAppear{if correction.isEmpty{correction=entry.text}}
    }
}
struct CatalogView: View {
    @EnvironmentObject var store:Store
    @Environment(\.dismiss) var dismiss
    @State private var products=""
    @State private var shapes=""
    var body: some View {
        Form {
            Section("Produtos, um por linha"){TextEditor(text:$products).frame(minHeight:150)}
            Section("Formatos, um por linha"){TextEditor(text:$shapes).frame(minHeight:130)}
            Section {Text("Somente produtos e formatos selecionados entram na geração.").font(.footnote).foregroundStyle(.secondary)}
        }.navigationTitle("Catálogo").navigationBarTitleDisplayMode(.inline)
            .toolbar{ToolbarItem(placement:.confirmationAction){Button("Salvar"){do{try store.catalog(products:products,shapes:shapes);dismiss()}catch{store.error=error.localizedDescription}}}}
            .onAppear{products=store.state.products.joined(separator:"\n");shapes=store.state.shapes.joined(separator:"\n")}
    }
}
struct AssociationsView: View {
    @EnvironmentObject var store:Store
    @State private var editing: Association?
    @State private var importing=false
    @State private var importText=""
    @State private var message=""
    var body: some View {
        List {
            Section("Relações pessoais") {
                if store.state.associations.isEmpty { Text("Nenhuma associação cadastrada.").foregroundStyle(.secondary) }
                ForEach(store.state.associations){a in
                    Button {editing=a} label:{VStack(alignment:.leading){Text(a.termo).foregroundStyle(.primary);Text(a.associacoes.joined(separator:", ")).font(.subheadline).foregroundStyle(.secondary)}}
                }.onDelete{idx in var a=store.state.associations;a.remove(atOffsets:idx);do{try store.setAssociations(a)}catch{store.error=error.localizedDescription}}
                Button("Adicionar associação",systemImage:"plus"){editing=Association()}
            }
            Section("Transferir catálogo") {
                Button("Copiar JSON",systemImage:"doc.on.doc"){do{store.copy(try store.exportAssociations());message="Catálogo copiado."}catch{store.error=error.localizedDescription}}
                Button("Importar e mesclar",systemImage:"square.and.arrow.down"){importText="";importing=true}
                if !message.isEmpty {Text(message).font(.footnote).foregroundStyle(.secondary)}
            }
            Section {Text("As relações alimentam os motores 0.5.5 e 0.6.0. Notas de significado e preferência são guardadas para revisão humana.").font(.footnote).foregroundStyle(.secondary)}
        }.navigationTitle("Associações")
        .sheet(item:$editing){a in NavigationStack{AssociationEditor(original:a)}}
        .sheet(isPresented:$importing){NavigationStack{Form{Section("JSON exportado"){TextEditor(text:$importText).frame(minHeight:240)};Text("Termos com o mesmo nome serão substituídos.").foregroundStyle(.secondary)}.navigationTitle("Importar").toolbar{ToolbarItem(placement:.cancellationAction){Button("Cancelar"){importing=false}};ToolbarItem(placement:.confirmationAction){Button("Mesclar"){do{try store.importAssociations(importText);importing=false;message="Catálogo mesclado."}catch{store.error=error.localizedDescription}}.disabled(clean(importText).isEmpty)}}}}
    }
}
struct AssociationEditor: View {
    @EnvironmentObject var store:Store
    @Environment(\.dismiss) var dismiss
    let original:Association
    @State private var term=""
    @State private var relations=""
    @State private var meaning=""
    @State private var guidance=""
    var body: some View {
        Form {
            Section("Termo"){TextField("Ex.: Magnético",text:$term)}
            Section("Relações, uma por linha"){TextEditor(text:$relations).frame(minHeight:120)}
            Section("Notas opcionais"){TextField("Significado técnico",text:$meaning,axis:.vertical);TextField("Preferência criativa",text:$guidance,axis:.vertical)}
        }.navigationTitle("Associação").navigationBarTitleDisplayMode(.inline)
            .toolbar{ToolbarItem(placement:.cancellationAction){Button("Cancelar"){dismiss()}};ToolbarItem(placement:.confirmationAction){Button("Salvar"){
                let row=Association(termo:term,associacoes:lines(relations),significado:meaning,orientacao:guidance)
                if store.state.associations.contains(where:{$0.id==row.id && $0.id != original.id}){store.error="Já existe uma associação com esse termo.";return}
                do{try store.setAssociations(store.state.associations.filter{$0.id != original.id}+[row]);dismiss()}catch{store.error=error.localizedDescription}
            }.disabled(clean(term).isEmpty || lines(relations).isEmpty)}}
            .onAppear{term=original.termo;relations=original.associacoes.joined(separator:"\n");meaning=original.significado;guidance=original.orientacao}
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
                Picker("Motor",selection:$store.state.engine){ForEach(NativeEngine.versions,id:\.self){v in Text(v=="original" ? "Original" : v+(v=="0.6.0" ? " · Experimental" : v=="0.5.5" ? " · Anterior" : "")).tag(v)}}
                Text("Cada versão mantém seu próprio código e histórico de variação. Os controles se adaptam ao motor escolhido.").font(.footnote).foregroundStyle(.secondary)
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
                LabeledContent("Versão",value:Bundle.main.object(forInfoDictionaryKey:"CFBundleShortVersionString") as? String ?? "0.2.0")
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
