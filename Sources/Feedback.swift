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
struct QuickRating: View {
    @EnvironmentObject var store: Store
    let entry: CaptionEntry
    @Environment(\.dynamicTypeSize) private var typeSize
    var body: some View {
        let layout = typeSize.isAccessibilitySize ? AnyLayout(VStackLayout(spacing:4)) : AnyLayout(HStackLayout(spacing:4))
        if let record=store.feedback(entry.id),let score=record.score {
            HStack {Label("Nota",systemImage:"checkmark.circle").font(.caption);Spacer();Text("\(score)/10").font(.subheadline.weight(.semibold).monospacedDigit())}.foregroundStyle(.secondary)
        } else {
        layout {
            ForEach(Verdict.allCases) { v in
                let selected = store.feedback(entry.id)?.verdict == v
                Button {
                    store.rate(entry, verdict:v)
                } label: {
                    VStack(spacing:4) {
                        Image(systemName:v.icon + (selected && v != .fair ? ".fill" : "")).font(.body.weight(.medium))
                        Text(v.rawValue).font(.caption2.weight(.medium))
                    }.frame(maxWidth:.infinity,minHeight:44)
                        .foregroundStyle(selected ? Color.primary : Color.secondary)
                        .contentShape(Capsule())
                        .modifier(GlassSelection(selected:selected))
                }.buttonStyle(.plain).accessibilityAddTraits(selected ? .isSelected : [])
            }
        }.padding(2).background(Color(uiColor:.tertiarySystemFill),in:RoundedRectangle(cornerRadius:26,style:.continuous))
        }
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
                LabeledContent("Com nota 0–10",value:String(store.feedbackRecords.filter{$0.score != nil}.count))
                ForEach(Verdict.allCases) { v in
                    LabeledContent(v.rawValue,value:String(store.feedbackRecords.filter{$0.verdict==v && $0.score==nil}.count))
                }
                Button("Exportar todas em JSON",systemImage:"square.and.arrow.up") {
                    do {document=FeedbackDocument(data:try FeedbackExport.data(store.feedbackRecords,contributions:store.state.contributions ?? []));exporting=true}
                    catch {message=error.localizedDescription}
                }.disabled(store.feedbackRecords.isEmpty && (store.state.contributions ?? []).isEmpty)
                Text("O arquivo inclui entradas, legendas, notas e dados dos motores. Revise antes de compartilhar. Nada é enviado automaticamente.").font(.footnote).foregroundStyle(.secondary)
            }
            Section("Aprendizado local") {
                Toggle("Usar minhas avaliações",isOn:Binding(get:{store.state.learningEnabled ?? true},set:{store.setLearning($0)}))
                Text("O motor 0.6.2 usa a nota para ajustar o peso de ideias: quanto mais alta ou baixa, maior a influência. Avaliações antigas por categoria também são consideradas. Não é treinamento de uma IA; erros factuais não contam como preferência humorística.").font(.footnote).foregroundStyle(.secondary)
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
