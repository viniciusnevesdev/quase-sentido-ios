import SwiftUI

struct BackupPreview:View{
    @Environment(\.dismiss) private var dismiss
    let candidate:BackupCandidate
    let restore:()->Void
    @State private var confirm=false
    var body:some View{
        Form{
            Section("Conteúdo do backup"){
                if let date=candidate.createdAt{LabeledContent("Criado em",value:date.formatted(date:.abbreviated,time:.shortened))}
                LabeledContent("Legendas",value:String(candidate.state.history.count))
                LabeledContent("Favoritos",value:String(candidate.state.history.filter(\.favorite).count))
                LabeledContent("Avaliações",value:String(candidate.state.evaluations?.count ?? 0))
                LabeledContent("Contribuições",value:String(candidate.state.contributions?.count ?? 0))
                LabeledContent("Produtos",value:String(candidate.state.products.count))
                LabeledContent("Formatos",value:String(candidate.state.shapes.count))
                LabeledContent("Associações",value:String(candidate.state.associations.count))
                LabeledContent("Motor",value:candidate.state.engine)
                LabeledContent("Rascunhos de editores",value:candidate.drafts.map{String($0.count)} ?? "Não incluídos")
            }
            Section{
                Text(candidate.legacy ? "Backup antigo. Os rascunhos de editores atuais serão mantidos; os demais dados serão substituídos.":"Este backup substituirá os dados e rascunhos atuais. Não é uma mesclagem.").font(.footnote)
                Text("Uma cópia dos dados anteriores será criada antes da restauração.").font(.footnote).foregroundStyle(.secondary)
                Button("Restaurar estes dados",role:.destructive){confirm=true}
            }
        }.navigationTitle("Conferir backup").navigationBarTitleDisplayMode(.inline)
        .toolbar{ToolbarItem(placement:.cancellationAction){Button("Cancelar"){dismiss()}}}
        .confirmationDialog("Substituir os dados atuais?",isPresented:$confirm,titleVisibility:.visible){
            Button("Restaurar backup",role:.destructive){restore()}
            Button("Cancelar",role:.cancel){}
        }
    }
}
