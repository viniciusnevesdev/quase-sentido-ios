import Foundation
@main struct EditorDraftCheck {
    static func main() {
        let suite="qs.editor.tests."+UUID().uuidString
        let defaults=UserDefaults(suiteName:suite)!
        defer {defaults.removePersistentDomain(forName:suite)}
        let initial=EditorBuffer(first:"Gel A",second:"oval")
        let invalid=EditorBuffer(first:"Gel A\nGel — B\nMarca-X",second:"quadrado",third:"texto que não pode sumir")
        EditorDrafts.save(invalid,id:"catalog",defaults:defaults)
        let errors=EditorChecks.items(invalid.first,label:"Produtos",max:500,length:1500)
        precondition(errors.count==1 && errors[0].contains("linha 2") && errors[0].contains("U+2014"))
        let reopened=UserDefaults(suiteName:suite)!
        precondition(EditorDrafts.load("catalog",fallback:initial,defaults:reopened)==invalid)
        precondition(EditorDrafts.load("association.new",fallback:initial,defaults:reopened)==initial)
        precondition(EditorChecks.replaceSeparators(invalid.first)=="Gel A\nGel / B\nMarca-X")
        precondition(EditorChecks.items("azul-claro\nbem-estar",label:"Produtos",max:500,length:1500).isEmpty)
        precondition(!EditorChecks.items("óleo.",label:"Relações",max:12,length:120,association:true).isEmpty)
        precondition(!EditorChecks.items("A\u{200B}B",label:"Relações",max:12,length:120,association:true).isEmpty)
        precondition(EditorChecks.items("Marca-X",label:"Produtos",max:500,length:1500).isEmpty)
        EditorDrafts.save(invalid,id:"evaluation.123",defaults:defaults)
        EditorDrafts.save(initial,id:"evaluation.456",defaults:defaults)
        EditorDrafts.clearPrefix("evaluation.",defaults:defaults)
        precondition(EditorDrafts.load("evaluation.123",fallback:initial,defaults:defaults)==initial)
        precondition(EditorDrafts.load("catalog",fallback:initial,defaults:defaults)==invalid)
        EditorDrafts.clear("catalog",defaults:defaults)
        precondition(EditorDrafts.load("catalog",fallback:initial,defaults:reopened)==initial)
        print("Rascunho inválido preservado, reaberto, isolado; diagnóstico de linha e caractere; correção explícita; descarte: aprovado.")
    }
}
