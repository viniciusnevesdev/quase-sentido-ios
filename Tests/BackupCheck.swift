import Foundation
@main struct BackupCheck{
    static func main()throws{
        let fm=FileManager.default,base=fm.temporaryDirectory.appendingPathComponent("qs-backup-"+UUID().uuidString)
        try fm.createDirectory(at:base,withIntermediateDirectories:true)
        defer{try? fm.removeItem(at:base)}
        var state=StoredState()
        state.engine="0.6.2";state.draft.context="Rascunho"
        let entry=CaptionEntry(engine:"0.6.2",text:"Teste",raw:"{}",input:"{}",option:1)
        state.history=[entry];state.evaluations=[FeedbackRecord(entry:entry,score:0)]
        let longID="association."+String(repeating:"é",count:120)
        let buffers=["catalog":EditorBuffer(first:"Texto — inválido"),longID:EditorBuffer(first:"Relação extensa")]
        var ratedEntry=entry;ratedEntry.id=UUID()
        state.evaluations?.append(FeedbackRecord(entry:ratedEntry,quality:.neutral))
        let data=try BackupCodec.encode(state,drafts:buffers)
        let candidate=try BackupCodec.decode(data,supported:["0.6.3","0.5.5"])
        precondition(candidate.state.engine=="0.6.3" && candidate.state.history==state.history && candidate.drafts==buffers && candidate.state.evaluations==state.evaluations)
        let epoch=UUID()
        try EditorDrafts.stage(buffers,base:base,epoch:epoch)
        let read=try EditorDrafts.snapshot(base:base,epoch:epoch,includeLegacyDefaults:false)
        precondition(read==buffers)
        let legacy=try BackupCodec.decode(JSONEncoder().encode(state),supported:["0.6.3","0.5.5"])
        precondition(legacy.legacy && legacy.drafts==nil)
        var rejected=false
        state.history.append(entry)
        do{_=try BackupCodec.decode(BackupCodec.encode(state,drafts:buffers),supported:["0.6.3"]);}catch{rejected=true}
        precondition(rejected)
        rejected=false
        do{_=try BackupCodec.decode(Data(#"{"schema":"quase-sentido.avaliacoes.v3","registros":[]}"#.utf8),supported:["0.6.3"]);}catch{rejected=true}
        precondition(rejected)
        print("Backup: roundtrip, long association ID, old format, duplicate IDs and foreign schema checked")
    }
}
