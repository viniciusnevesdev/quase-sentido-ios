import Foundation
@main struct StateAudit{
 static func main()throws{
    let fm=FileManager.default,dir=fm.temporaryDirectory.appendingPathComponent("qs-audit-"+UUID().uuidString)
    try fm.createDirectory(at:dir,withIntermediateDirectories:true);defer{try? fm.removeItem(at:dir)}
    let main=dir.appendingPathComponent("state.json"),draft=dir.appendingPathComponent("draft.json")
    var s=StoredState()
    s.engine="0.6.2";s.products=["Marca-X"];s.draft.selected=["Marca-X"];s.draft.shape="quadrado";s.draft.nexus="quase_sem_nexo"
    let entry=CaptionEntry(engine:"0.6.2",text:"Original",raw:"{}",input:"{}",option:1)
    s.evaluations=[FeedbackRecord(entry:entry,verdict:.good,score:0)]
    s.contributions=[CreativeContribution(kind:.free,content:"Uma ideia")]
    s.history=[entry];s.variation=["0.6.2":["{}"]]
    try StateDisk.write(s,to:main)
    // Decode a genuinely old object lacking new fields.
    var legacy=try JSONSerialization.jsonObject(with:Data(contentsOf:main)) as! [String:Any]
    legacy.removeValue(forKey:"semanticRankingEnabled")
    let decoded=try JSONDecoder().decode(StoredState.self,from:JSONSerialization.data(withJSONObject:legacy))
    precondition(decoded.semanticRankingEnabled==nil)
    precondition(s.migrate(supported:["0.6.3","0.5.5"]))
    precondition(s.engine=="0.6.3" && s.evaluations?.first?.score==0 && s.evaluations?.first?.verdict==nil)
    precondition(s.history==decoded.history && s.draft==decoded.draft && s.contributions==decoded.contributions && s.variation==decoded.variation)
    var cleared=s.evaluations![0];cleared.score=nil
    s.applyFeedback(cleared);precondition(s.evaluations!.isEmpty)
    cleared.note="Preservar comentário";s.applyFeedback(cleared);precondition(s.evaluations!.count==1 && s.evaluations![0].score==nil)
    var rows:[CaptionEntry]=[];for _ in 0..<1000{var e=entry;e.id=UUID();rows.append(e)}
    s.appendHistory(rows,engine:"0.6.3",variation:Array(repeating:"{}",count:300))
    precondition(s.history.count==1001 && s.variation["0.6.3"]?.count==256)
    try StateDisk.write(s,to:main)
    var edited=s.draft;edited.context="Rascunho após reinício";edited.selected=["Marca-X","Inexistente"]
    try StateDisk.writeDraft(edited,to:draft)
    try fm.setAttributes([.modificationDate:Date(timeIntervalSinceNow:5)],ofItemAtPath:draft.path)
    var reloaded=try StateDisk.read(main);StateDisk.restoreDraft(&reloaded,main:main,draft:draft)
    precondition(reloaded.draft.context==edited.context && reloaded.draft.selected==["Marca-X"])
    try fm.setAttributes([.modificationDate:Date(timeIntervalSinceNow:-10)],ofItemAtPath:draft.path)
    reloaded=try StateDisk.read(main);StateDisk.restoreDraft(&reloaded,main:main,draft:draft);precondition(reloaded.draft.context==s.draft.context)
    // A corrupt file must not be implicitly overwritten by read.
    let bad=dir.appendingPathComponent("broken.json");let bytes=Data("{broken".utf8);try bytes.write(to:bad)
    do{_=try StateDisk.read(bad);preconditionFailure("Corrupt file accepted")}catch{}
    let preserved=try Data(contentsOf:bad);precondition(preserved==bytes)
    for range in [1...5,0...10] {
        for i in range{
            let t=Double(i-range.lowerBound)/Double(range.upperBound-range.lowerBound)
            precondition(DiscreteStops.position(20+t*280,left:20,right:300,offset:0,range:range)==i)
            precondition(DiscreteStops.position(300-t*280,left:300,right:20,offset:0,range:range)==i)
            precondition(DiscreteStops.position(26+t*280,left:20,right:300,offset:6,range:range)==i)
        }
        for x in stride(from:-100.0,through:400.0,by:0.5){let v=DiscreteStops.position(x,left:20,right:300,offset:0,range:range)!;precondition(range.contains(v))}
    }
    precondition(DiscreteStops.position(0,left:0,right:0,offset:0,range:1...5)==nil)
    var badEntry=entry;badEntry.raw="broken JSON";let ex=try FeedbackExport.data([FeedbackRecord(entry:badEntry,score:4)])
    let obj=try JSONSerialization.jsonObject(with:ex) as! [String:Any]
    precondition((obj["registros"] as! [[String:Any]])[0]["metadados"] as? String=="broken JSON")
    print("State audit: migration, deletion, 1001 retained records, draft overlay, corruption protection, export and discrete slider mapping passed")
 }
}
