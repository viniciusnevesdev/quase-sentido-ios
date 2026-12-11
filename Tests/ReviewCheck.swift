import Foundation
@main struct ReviewCheck {
 static func main()throws{
    let batch=UUID()
    let entry=CaptionEntry(engine:"0.6.1",text:"Uma legenda.",raw:"{\"texto\":\"Uma legenda.\"}",input:"{\"modo\":\"profissional\",\"formato\":\"amendoado\",\"cor\":\"preto\",\"obrigatorios\":[\"ferro baixo\"],\"textoBase\":\"Contexto\"}",option:1,batchID:batch)
    let encoded=try JSONEncoder().encode(FeedbackRecord(entry:entry,verdict:.good))
    var legacy=try JSONSerialization.jsonObject(with:encoded) as! [String:Any]
    var oldEntry=legacy["entry"] as! [String:Any];oldEntry.removeValue(forKey:"batchID");legacy["entry"]=oldEntry
    let old=try JSONDecoder().decode(FeedbackRecord.self,from:JSONSerialization.data(withJSONObject:legacy))
    precondition(old.verdict == .good && old.score == nil && old.entry.batchID == nil)
    var rated=FeedbackRecord(entry:entry,score:0,correction:"Outra legenda.",note:"Revisão")
    let zero=try JSONDecoder().decode(FeedbackRecord.self,from:JSONEncoder().encode(rated))
    precondition(zero.score==0 && zero.entry.text==entry.text)
    var second=entry;second.id=UUID();second.option=2
    let groups=HistoryGroup.make([entry,second,old.entry])
    precondition(groups.count==2 && groups[0].entries.count==2)
    precondition(entry.inputTags.contains("amendoado") && entry.inputTags.contains("ferro baixo") && entry.baseText=="Contexto")
    let contribution=CreativeContribution(kind:.link,origin:"amendoado",destination:"geometria",entry:entry)
    let data=try FeedbackExport.data([old,rated],contributions:[contribution])
    let export=try JSONSerialization.jsonObject(with:data) as! [String:Any]
    let rows=export["registros"] as! [[String:Any]]
    precondition(export["schema"] as? String=="quase-sentido.avaliacoes.v3")
    precondition(rows[0]["nota"] is NSNull && rows[0]["avaliacao"] as? String=="Boa")
    precondition(rows[1]["nota"] as? Int==0 && rows[1]["corrigido"] as? String=="Outra legenda." && rows[1]["original"] as? String==entry.text)
    precondition((export["contribuicoes"] as? [[String:Any]])?.count==1)
    rated.correction=entry.text
    let equal=try JSONSerialization.jsonObject(with:FeedbackExport.data([rated])) as! [String:Any]
    precondition((equal["registros"] as! [[String:Any]])[0]["corrigido"] as? String=="")
    print("Review v3: legacy category, score zero, original/edit, tags, groups and contribution export approved")
 }
}
