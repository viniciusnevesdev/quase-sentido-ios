import Foundation
import SwiftUI
import UIKit
import UniformTypeIdentifiers

enum Verdict: String, Codable, CaseIterable, Identifiable {
    case good = "Boa", fair = "Razoável", bad = "Ruim"
    var id: String { rawValue }
    var icon: String { switch self {case .good:return "hand.thumbsup";case .fair:return "minus.circle";case .bad:return "hand.thumbsdown"} }
}
struct FeedbackRecord: Codable, Identifiable, Equatable {
    var id: UUID { entry.id }
    var entry: CaptionEntry
    var verdict: Verdict
    var reasons: [String] = []
    var correction = ""
    var note = ""
    var date = Date()
}
enum FeedbackReasons {
    static let all = ["Repetitivo","Sem graça","Artificial","Genérico","Associação ruim","Termo mal integrado","Excessivamente longo","Informação incorreta"]
}
enum FeedbackExport {
    static func data(_ records:[FeedbackRecord]) throws -> Data {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted,.sortedKeys,.withoutEscapingSlashes]
        encoder.dateEncodingStrategy = .iso8601
        // Input and engine metadata are structured JSON in the export, not escaped strings.
        let items: [[String:Any]] = try records.map { r in
            ["id":r.id.uuidString,"geradoEm":ISO8601DateFormatter().string(from:r.entry.date),"avaliadoEm":ISO8601DateFormatter().string(from:r.date),"motor":r.entry.engine,"opcao":r.entry.option,"entrada":try JSONSerialization.jsonObject(with:Data(r.entry.input.utf8)),"metadados":try JSONSerialization.jsonObject(with:Data(r.entry.raw.utf8)),"original":r.entry.text,"avaliacao":r.verdict.rawValue,"motivos":r.reasons,"corrigido":r.correction,"observacao":r.note]
        }
        return try JSONSerialization.data(withJSONObject:["schema":"quase-sentido.avaliacoes.v2","registros":items],options:[.prettyPrinted,.sortedKeys,.withoutEscapingSlashes])
    }
}
struct FeedbackDocument: FileDocument {
    static var readableContentTypes: [UTType] { [.json] }
    var data: Data
    init(data: Data) { self.data=data }
    init(configuration: ReadConfiguration) throws {
        guard let d=configuration.file.regularFileContents else { throw CocoaError(.fileReadCorruptFile) }; data=d
    }
    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper { FileWrapper(regularFileWithContents:data) }
}
struct QuickRating: View {
    @EnvironmentObject var store: Store
    let entry: CaptionEntry
    @Environment(\.dynamicTypeSize) private var typeSize
    var body: some View {
        let layout = typeSize.isAccessibilitySize ? AnyLayout(VStackLayout(spacing:4)) : AnyLayout(HStackLayout(spacing:4))
        layout {
            ForEach(Verdict.allCases) { v in
                let selected = store.feedback(entry.id)?.verdict == v
                Button {
                    store.rate(entry, verdict:v)
                } label: {
                    VStack(spacing:4) {
                        Image(systemName:v.icon + (selected && v != .fair ? ".fill" : "")).font(.body.weight(.medium))
                        Text(v.rawValue).font(.caption2.weight(.medium))
                    }.frame(maxWidth:.infinity,minHeight:44).padding(.vertical,4)
                        .foregroundStyle(selected ? Color.primary : Color.secondary)
                        .contentShape(Capsule())
                        .modifier(GlassSelection(selected:selected))
                }.buttonStyle(.plain).accessibilityAddTraits(selected ? .isSelected : [])
            }
        }.padding(4).background(Color(uiColor:.tertiarySystemFill),in:RoundedRectangle(cornerRadius:28,style:.continuous))
    }
}
struct FeedbackCenter: View {
    @EnvironmentObject var store: Store
    @State private var document = FeedbackDocument(data:Data())
    @State private var exporting = false
    @State private var reset = false
    @State private var message = ""
    var body: some View {
        Form {
            Section("Avaliações salvas") {
                ForEach(Verdict.allCases) { v in
                    LabeledContent(v.rawValue,value:String(store.feedbackRecords.filter{$0.verdict==v}.count))
                }
                Button("Exportar todas em JSON",systemImage:"square.and.arrow.up") {
                    do {document=FeedbackDocument(data:try FeedbackExport.data(store.feedbackRecords));exporting=true}
                    catch {message=error.localizedDescription}
                }.disabled(store.feedbackRecords.isEmpty)
                Text("O arquivo inclui entradas, legendas, notas e dados dos motores. Revise antes de compartilhar. Nada é enviado automaticamente.").font(.footnote).foregroundStyle(.secondary)
            }
            Section("Aprendizado local") {
                Toggle("Usar minhas avaliações",isOn:Binding(get:{store.state.learningEnabled ?? true},set:{store.setLearning($0)}))
                Text("O motor adaptativo dá preferência a raciocínios aprovados e reduz os rejeitados. Não usa notas negativas por erro factual como preferência de humor.").font(.footnote).foregroundStyle(.secondary)
            }
            Section("Registros") {
                ForEach(store.feedbackRecords) { r in
                    NavigationLink { EvaluationView(entry:r.entry) } label: {
                        VStack(alignment:.leading,spacing:5) {
                            Text(r.verdict.rawValue+" · "+r.entry.engine).font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                            Text(r.entry.text).lineLimit(3)
                        }
                    }
                }
                Button("Apagar avaliações",role:.destructive){reset=true}.disabled(store.feedbackRecords.isEmpty)
            }
            if !message.isEmpty { Section {Text(message).font(.footnote)} }
        }.navigationTitle("Avaliações")
         .fileExporter(isPresented:$exporting,document:document,contentType:.json,defaultFilename:"QuaseSentido-avaliacoes"){ result in
             switch result {case .success:message="Arquivo exportado.";case .failure(let e):message=e.localizedDescription}
         }
         .confirmationDialog("Apagar todas as avaliações?",isPresented:$reset,titleVisibility:.visible){Button("Apagar",role:.destructive){store.clearFeedback()};Button("Cancelar",role:.cancel){}}
    }
}
