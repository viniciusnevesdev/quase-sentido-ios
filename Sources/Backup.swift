import Foundation

struct BackupArchive:Codable{
    let schema:String
    let createdAt:Date
    let state:StoredState
    let editorDrafts:[String:EditorBuffer]
    init(state:StoredState,editorDrafts:[String:EditorBuffer]){
        schema="quase-nexo.backup.v1";createdAt=Date();self.state=state;self.editorDrafts=editorDrafts
    }
}
struct BackupCandidate:Identifiable{
    let id=UUID()
    let state:StoredState
    let drafts:[String:EditorBuffer]?
    let createdAt:Date?
    var legacy:Bool{drafts==nil}
}
enum BackupCodec{
    static func encode(_ state:StoredState,drafts:[String:EditorBuffer])throws->Data{
        try JSONEncoder().encode(BackupArchive(state:state,editorDrafts:drafts))
    }
    static func decode(_ data:Data,supported:[String])throws->BackupCandidate{
        let decoder=JSONDecoder()
        guard let root=try JSONSerialization.jsonObject(with:data) as? [String:Any] else{throw BackupError(message:"Arquivo de backup inválido.")}
        var state:StoredState
        var drafts:[String:EditorBuffer]?
        var date:Date?
        if root["schema"] != nil {
            guard root["schema"] as? String=="quase-nexo.backup.v1" else{throw BackupError(message:"Formato de backup incompatível.")}
            let archive=try decoder.decode(BackupArchive.self,from:data)
            state=archive.state;drafts=archive.editorDrafts;date=archive.createdAt
        }else{
            state=try decoder.decode(StoredState.self,from:data)
        }
        func require(_ ok:Bool,_ message:String)throws{if !ok{throw BackupError(message:message)}}
        try require(Set(state.history.map(\.id)).count==state.history.count,"O backup contém IDs de legendas duplicados.")
        let evaluations=state.evaluations ?? [],contributions=state.contributions ?? []
        try require(Set(evaluations.map(\.id)).count==evaluations.count,"O backup contém avaliações duplicadas.")
        try require(Set(contributions.map(\.id)).count==contributions.count,"O backup contém contribuições duplicadas.")
        try require(Set(state.products).count==state.products.count && Set(state.shapes).count==state.shapes.count && Set(state.associations.map(\.id)).count==state.associations.count,"O backup contém entradas duplicadas no catálogo.")
        try require(["profissional","pessoal","mensagem"].contains(state.draft.mode) && ["palavras","textoBase"].contains(state.draft.contextType) && ["com_nexo","medio","quase_sem_nexo"].contains(state.draft.nexus) && ["curta","media","longa"].contains(state.draft.length) && (1...5).contains(state.draft.style) && (1...5).contains(state.draft.intensity),"O backup contém configurações de geração inválidas.")
        if let drafts{
            for id in drafts.keys{
                let allowed=id=="catalog" || id.hasPrefix("association.") || id.hasPrefix("evaluation.") || id.hasPrefix("contribution.")
                try require(allowed && !id.isEmpty && id.utf8.count<=480,"Identificador de rascunho inválido.")
            }
        }
        try require(state.draft.selected.allSatisfy{state.products.contains($0)} && (state.draft.shape.isEmpty || state.shapes.contains(state.draft.shape)),"O rascunho do backup referencia produtos ou formatos ausentes.")
        _=state.migrate(supported:supported)
        return BackupCandidate(state:state,drafts:drafts,createdAt:date)
    }
}
struct BackupError:LocalizedError{
    let message:String
    var errorDescription:String?{message}
}
