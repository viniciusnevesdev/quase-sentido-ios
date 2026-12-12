import Foundation
import SwiftUI
import UIKit
import UniformTypeIdentifiers

struct FeedbackDocument: FileDocument {
    static var readableContentTypes: [UTType] { [.json] }
    var data: Data
    init(data: Data) { self.data=data }
    init(configuration: ReadConfiguration) throws {
        guard let d=configuration.file.regularFileContents else { throw CocoaError(.fileReadCorruptFile) }; data=d
    }
    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper { FileWrapper(regularFileWithContents:data) }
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
                ForEach(QualityRating.allCases){q in
                    LabeledContent(q.label,value:String(store.feedbackRecords.filter{$0.quality==q}.count))
                }
                DisclosureGroup("Escalas anteriores"){
                    LabeledContent("Notas 0–10",value:String(store.feedbackRecords.filter{$0.score != nil}.count))
                    ForEach(Verdict.allCases) { v in
                        LabeledContent(v.rawValue,value:String(store.feedbackRecords.filter{$0.verdict==v && $0.score==nil && $0.quality==nil}.count))
                    }
                }
                Button("Exportar todas em JSON",systemImage:"square.and.arrow.up") {
                    do {document=FeedbackDocument(data:try FeedbackExport.data(store.feedbackRecords,contributions:store.state.contributions ?? []));exporting=true}
                    catch {message=error.localizedDescription}
                }.disabled(store.feedbackRecords.isEmpty && (store.state.contributions ?? []).isEmpty)
                Text("O arquivo inclui entradas, legendas, notas e dados dos motores. Revise antes de compartilhar. Nada é enviado automaticamente.").font(.footnote).foregroundStyle(.secondary)
            }
            Section("Aprendizado local") {
                Toggle("Usar minhas avaliações",isOn:Binding(get:{store.state.learningEnabled ?? true},set:{store.setLearning($0)}))
                Text("O motor 0.6.3 considera a nova escala de 1 a 5, as notas anteriores e os motivos específicos. Erros factuais não viram preferências de humor. Correções e sugestões ficam registradas para revisão.").font(.footnote).foregroundStyle(.secondary)
            }
            Section("Registros") {
                ForEach(store.feedbackRecords) { r in
                    NavigationLink { EvaluationView(entry:r.entry) } label: {
                        VStack(alignment:.leading,spacing:5) {
                            Text(r.ratingLabel+" · "+r.entry.engine).font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                            Text(r.entry.text).lineLimit(3)
                        }
                    }
                }
                Button("Apagar avaliações e rascunhos",role:.destructive){reset=true}
            }
            if !message.isEmpty { Section {Text(message).font(.footnote)} }
        }.navigationTitle("Avaliações")
         .fileExporter(isPresented:$exporting,document:document,contentType:.json,defaultFilename:"QuaseNexo-avaliacoes"){ result in
             switch result {case .success:message="Arquivo exportado.";case .failure(let e):message=e.localizedDescription}
         }
         .confirmationDialog("Apagar todas as avaliações e seus rascunhos?",isPresented:$reset,titleVisibility:.visible){Button("Apagar",role:.destructive){store.clearFeedback()};Button("Cancelar",role:.cancel){}}
    }
}
