#if QS_AUDIT
import Foundation
import UIKit
import SwiftUI
import Combine

// Compiled ONLY for the isolated simulator audit. No test code in distributed IPA.
@MainActor enum AppAudit {
    static var started=false
    static func run(ui:Store) async {
        guard !started else{return};started=true
        let fm=FileManager.default
        let docs=fm.urls(for:.documentDirectory,in:.userDomainMask)[0]
        let reportURL=docs.appendingPathComponent("qs-runtime-audit.json")
        var checks:[String]=[]
        var semanticStatus="não testado"
        var performance:PerformanceReport?
        func require(_ value:Bool,_ name:String)throws{
            guard value else{throw EngineFailure(message:name)}
            checks.append(name)
        }
        var error:String?
        do{
            try fm.createDirectory(at:docs,withIntermediateDirectories:true)
            let dir=docs.appendingPathComponent("audit-fixture-"+UUID().uuidString)
            let store=Store(storageDirectory:dir)
            try require(store.storageAvailable,"abertura de armazenamento")
            try store.catalog(products:"Marca-X\nTop coat B",shapes:"amendoado\nquadrado\noval")
            try require(store.state.products==["Marca-X","Top coat B"],"catálogo e hífen")
            let assoc=Association(termo:"amendoado",associacoes:["geometria","guarda-chuva"],significado:"",orientacao:"")
            try store.setAssociations([assoc])
            let exported=try store.exportAssociations()
            try store.importAssociations(exported)
            try require(store.state.associations==[assoc],"associações, exportação e importação")
            store.state.draft.shape="amendoado";store.state.draft.selected=["Marca-X"]
            store.state.draft.color="preto";store.state.draft.mandatory="ferro baixo"
            store.state.draft.mentions="@a\n@b";store.state.draft.context="A de hoje"
            store.state.draft.nexus="quase_sem_nexo";store.state.draft.length="curta"
            store.persistDraft()
            var reopened=Store(storageDirectory:dir)
            try require(reopened.state.draft==store.state.draft,"restauração do rascunho")
            await store.generate()
            try require(store.error==nil && store.results.count==3 && store.state.history.count==3,"geração real pelo Store e JavaScriptCore")
            try require(store.results.allSatisfy{$0.text.contains("Marca-X") && $0.text.contains("ferro baixo") && $0.text.contains("@a") && $0.text.contains("@b")},"campos obrigatórios e menções")
            let first=store.results[0];store.toggle(first.id)
            try require(store.isFavorite(first.id),"favoritar")
            var rating=FeedbackRecord(entry:first,score:0,correction:"Correção de teste",note:"Observação")
            try require(store.saveFeedback(rating),"salvar avaliação zero")
            reopened=Store(storageDirectory:dir)
            try require(reopened.feedback(first.id)?.score==0 && reopened.feedback(first.id)?.correction=="Correção de teste","nota zero e correção após reabertura")
            rating.score=nil;rating.correction="";rating.note="";rating.reasons=[]
            try require(reopened.saveFeedback(rating) && reopened.feedback(first.id)==nil,"remover avaliação")
            let contribution=CreativeContribution(kind:.link,origin:"amendoado",destination:"geometria",entry:first)
            try require(reopened.saveContribution(contribution),"salvar contribuição vinculada")
            let data=try FeedbackExport.data(reopened.feedbackRecords,contributions:reopened.state.contributions ?? [])
            let json=try JSONSerialization.jsonObject(with:data) as! [String:Any]
            try require((json["contribuicoes"] as? [[String:Any]])?.count==1,"exportação de contribuição")
            reopened.state.draft.mandatory="termo — proibido"
            let count=reopened.state.history.count
            await reopened.generate()
            try require(reopened.error != nil && reopened.state.history.count==count,"entrada inválida não apaga histórico")
            reopened.state.draft.mandatory="ferro baixo"
            reopened.state.draft.length="media"
            reopened.setSemanticRanking(true)
            await reopened.generate()
            try require(reopened.error==nil && reopened.results.count==3,"geração com ranking opcional ou fallback")
            let applied=reopened.results.allSatisfy{e in
                guard let data=try? JSONSerialization.jsonObject(with:Data(e.raw.utf8)),let row=data as? [String:Any] else{return false}
                return row["semanticaAplicada"] as? Bool == true
            }
            semanticStatus=applied ? "ranking aplicado no simulador":"fallback sem recursos no simulador"
            reopened.delete([first.id])
            try require(!reopened.isFavorite(first.id) && reopened.state.contributions?.count==1,"exclusão individual preserva contribuição")
            let state=Store(storageDirectory:dir)
            try require(state.state.history.count==5,"persistência da exclusão e histórico")
            // Exercise actual UIKit geometry (not only slider arithmetic).
            for range in [1...5,0...10]{
                let slider=DiscreteGlassSlider(frame:CGRect(x:0,y:0,width:320,height:44))
                slider.configureRange(range)
                if #available(iOS 26.0, *){try require(slider.trackConfiguration?.allowsTickValuesOnly == true,"stops discretos nativos \(range)")}
                try require(slider.minimumValue==Float(range.lowerBound) && slider.maximumValue==Float(range.upperBound),"limites nativos \(range)")
                var value=range.lowerBound;slider.onStep={value=$0}
                slider.synchronize(range.lowerBound);slider.accessibilityIncrement()
                try require(value==range.lowerBound+1,"incremento acessível \(range)")
                slider.accessibilityDecrement()
                try require(value==range.lowerBound,"decremento acessível \(range)")
                var events:[Int]=[]
                slider.onStep={events.append($0)}
                for step in range {
                    slider.setValue(Float(step),animated:false)
                    slider.sendActions(for:.valueChanged)
                    slider.sendActions(for:.valueChanged)
                }
                try require(events==Array(range.dropFirst()),"uma publicação por stop, sem duplicação \(range)")

            }
            let bad=docs.appendingPathComponent("bad-fixture-"+UUID().uuidString)
            try fm.createDirectory(at:bad,withIntermediateDirectories:true)
            let file=bad.appendingPathComponent("quase-sentido-state-v1.json")
            let bytes=Data("{invalido".utf8);try bytes.write(to:file)
            let corrupt=Store(storageDirectory:bad)
            try require(!corrupt.storageAvailable && !corrupt.persist(),"armazenamento corrompido bloqueia gravação")
            let restored=try corrupt.backupData()
            try require(restored==bytes,"exportação original em recuperação")
            // Exercise the actual Binding setters used by SwiftUI controls.
            // A no-op must not publish or rewrite the draft. Changes must save
            // immediately even without a RootView/onChange observing the Store.
            let controlsDir=docs.appendingPathComponent("control-fixture-"+UUID().uuidString)
            let interactions=Store(storageDirectory:controlsDir)
            interactions.results=[first]
            interactions.status="Copiado."
            var publishes=0
            let observation=interactions.objectWillChange.sink{_ in publishes+=1}
            let style=interactions.draftBinding(\.style)
            style.wrappedValue=style.wrappedValue
            try require(publishes==0 && interactions.results.count==1,"controle: atribuição idêntica não invalida nem publica")
            style.wrappedValue=5
            try require(interactions.state.draft.style==5 && interactions.results.isEmpty && interactions.status.isEmpty,"controle: alteração invalida resultados imediatamente")
            for i in 0..<40{
                interactions.draftBinding(\.nexus).wrappedValue=["com_nexo","medio","quase_sem_nexo"][i%3]
                interactions.draftBinding(\.length).wrappedValue=["curta","media","longa"][i%3]
                interactions.draftBinding(\.mode).wrappedValue=["profissional","pessoal","mensagem"][i%3]
            }
            interactions.draftBinding(\.context).wrappedValue="Rascunho mantido"
            let snapshot=interactions.state.draft
            try require(Store(storageDirectory:controlsDir).state.draft==snapshot,"controle: 120 alterações sucessivas persistidas sem observador de tela")
            interactions.engineBinding.wrappedValue="0.5.5"
            try require(interactions.state.engine=="0.5.5" && interactions.state.draft==snapshot,"troca de motor preserva campos")
            let before=publishes
            interactions.engineBinding.wrappedValue="0.5.5"
            interactions.engineBinding.wrappedValue="inexistente"
            try require(publishes==before && interactions.state.engine=="0.5.5","troca repetida ou inválida não publica")
            interactions.setLearning(true);interactions.setSemanticRanking(false)
            try require(publishes==before,"ajustes idênticos não publicam")
            interactions.newDraft()
            try require(interactions.state.draft.context.isEmpty && interactions.state.draft.style==snapshot.style && interactions.state.draft.nexus==snapshot.nexus && interactions.state.draft.length==snapshot.length && interactions.state.draft.mode==snapshot.mode,"novo rascunho preserva preferências")
            try require(Store(storageDirectory:controlsDir).state.draft==interactions.state.draft,"novo rascunho persistido imediatamente")
            _=observation
            // A malformed variation entry used to abort JS generation forever.
            // Repair only this cache; retain the actual history and evaluations.
            let repairDir=docs.appendingPathComponent("repair-fixture-"+UUID().uuidString)
            let repair=Store(storageDirectory:repairDir)
            repair.state=state.state
            repair.state.draft.mode="pessoal";repair.state.draft.context="Teste de recuperação"
            repair.state.draft.mandatory="";repair.state.draft.mentions=""
            repair.state.semanticRankingEnabled=false
            repair.state.variation["0.6.3"]=["null","{invalid","42","{}", #"{"texto":42}"#]
            repair.state.engine="0.6.3"
            var malformed=first
            malformed.raw=#"{"texto":"Legenda","percursos":[null]}"#
            repair.state.evaluations=[FeedbackRecord(entry:malformed,score:5)]
            repair.state.learningEnabled=true
            let oldIDs=Set(repair.state.history.map(\.id))
            try require(repair.persist(),"fixture de cache inválido salvo")
            await repair.generate()
            try require(repair.error==nil && repair.results.count==3 && repair.status.contains("reparada"),"geração recupera cache inválido")
            try require(oldIDs.isSubset(of:Set(repair.state.history.map(\.id))) && repair.state.history.count==oldIDs.count+3,"recuperação mantém histórico integral")
            try require(repair.state.variation["0.6.3"]?.count==3,"somente cache inválido substituído")
            try require(repair.feedback(malformed.id)?.entry.raw==malformed.raw && repair.status.contains("avaliações"),"metadados inválidos de avaliação não travam geração nem apagam avaliação")
            try require(Store(storageDirectory:repairDir).state.history==repair.state.history,"recuperação persistida")
            // Real file export, preview decode and atomic replacement, using
            // synthetic fixtures only. An old backup has no editor drafts.
            let sourceDir=docs.appendingPathComponent("backup-source-"+UUID().uuidString)
            let source=Store(storageDirectory:sourceDir)
            source.state=repair.state;source.state.editorDraftEpoch=UUID()
            let editor=EditorBuffer(first:"Rascunho inválido — preservado",second:"oval")
            try EditorDrafts.stage(["catalog":editor],base:sourceDir,epoch:source.state.editorDraftEpoch!)
            try require(source.persist(),"origem do backup persistida")
            let archive=try source.completeBackupData()
            let candidate=try BackupCodec.decode(archive,supported:NativeEngine.versions)
            try require(candidate.state.history==source.state.history && candidate.drafts?["catalog"]==editor,"backup integral inclui rascunhos e histórico")
            let destDir=docs.appendingPathComponent("backup-destination-"+UUID().uuidString)
            let dest=Store(storageDirectory:destDir)
            dest.state.draft.context="Anterior";try require(dest.persist(),"destino inicial salvo")
            try dest.restoreBackup(candidate)
            let after=Store(storageDirectory:destDir)
            try require(after.state.history==source.state.history && after.state.evaluations==source.state.evaluations && after.state.contributions==source.state.contributions,"restauração integral após reabertura")
            let restoredDrafts=try EditorDrafts.snapshot(base:destDir,epoch:after.state.editorDraftEpoch,includeLegacyDefaults:false)
            try require(restoredDrafts==["catalog":editor],"rascunhos de editores restaurados em epoch independente")
            let safety=try BackupCodec.decode(dest.safetyBackupData(),supported:NativeEngine.versions)
            try require(safety.state.draft.context=="Anterior","cópia anterior recuperável")
            let legacy=try BackupCodec.decode(JSONEncoder().encode(source.state),supported:NativeEngine.versions)
            let oldEpoch=after.state.editorDraftEpoch
            try after.restoreBackup(legacy)
            try require(after.state.editorDraftEpoch==oldEpoch,"backup antigo mantém rascunhos existentes")
            var rejected=false
            do{_=try BackupCodec.decode(Data("{invalid".utf8),supported:NativeEngine.versions)}catch{rejected=true}
            try require(rejected,"backup inválido rejeitado antes de substituir")
            performance=try await Task.detached(priority:.utility){try PerformanceProbe.run()}.value
            try require(performance!.generationSeconds.count==3 && performance!.bytes>0,"benchmark local: três lotes e mil registros")
            // Actual UIKit control configuration and target-action behavior.
            // These checks do not pretend to reproduce a physical drag.
            let segments=NativeSegmentControl(frame:CGRect(x:0,y:0,width:300,height:44))
            segments.configure(["Curta","Média","Longa"])
            segments.synchronize(1)
            try require(segments.numberOfSegments==3 && segments.selectedSegmentIndex==1 && !segments.isMomentary,"seletor UIKit nativo: três opções e seleção persistente")
            var segmentEvents:[Int]=[]
            segments.onSelection={segmentEvents.append($0)}
            segments.configure(["Curta","Média","Longa"])
            segments.synchronize(1)
            try require(segments.selectedSegmentIndex==1 && segmentEvents.isEmpty,"seletor: atualização idêntica não altera seleção nem dispara evento")
            segments.selectedSegmentIndex=2
            segments.sendActions(for:.valueChanged)
            try require(segmentEvents==[2],"seletor: evento nativo entrega seleção")
            segments.synchronize(UISegmentedControl.noSegment)
            try require(segments.selectedSegmentIndex==UISegmentedControl.noSegment && segmentEvents==[2],"formatos: seleção externa ou limpeza sem evento artificial")
            var qualityRecord=FeedbackRecord(entry:first,score:8)
            RatingChoice.quality(.good).apply(to:&qualityRecord)
            try require(reopened.saveFeedback(qualityRecord),"salvar nota de 1 a 5")
            let qualityReopened=Store(storageDirectory:dir)
            try require(qualityReopened.feedback(first.id)?.quality == .good && qualityReopened.feedback(first.id)?.score == nil,"reabrir nova nota sem reinterpretar escala")
            try require(RatingChoice(draft:"quality:3",record:qualityRecord) == .quality(.neutral),"restaurar avaliação indiferente")
            // Render normal app UI using the synthetic audited data.
            ui.state=state.state;ui.results=reopened.results
        }catch let e{error=e.localizedDescription}
        var result:[String:Any]=["success":error==nil,"checks":checks,"semantic":semanticStatus,"error":error ?? ""]
        if let performance,let data=try? JSONEncoder().encode(performance),let json=try? JSONSerialization.jsonObject(with:data){result["performance"]=json}
        if let data=try? JSONSerialization.data(withJSONObject:result,options:[.prettyPrinted,.sortedKeys]){try? data.write(to:reportURL,options:.atomic)}
    }
}
#endif
