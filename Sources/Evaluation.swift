import Foundation
import SwiftUI

struct EvaluationView:View{
    @EnvironmentObject var store:Store
    @Environment(\.dismiss) private var dismiss
    let entry:CaptionEntry
    @State private var rating:RatingChoice = .none
    @State private var legacyChoice:RatingChoice?=nil
    @State private var reasonsExpanded=false
    @State private var reasons:Set<String>=[]
    @State private var correction=""
    @State private var note=""
    @State private var loaded=false
    @State private var message=""
    @State private var suggesting=false
    @State private var discard=false
    private var draftID:String{"evaluation."+entry.id.uuidString}
    var body:some View{
        Form{
            Section("Qualidade"){
                Picker("Qualidade",selection:$rating){
                    Text("Sem nota").tag(RatingChoice.none)
                    if let legacyChoice{
                        Text("Nota anterior: "+legacyChoice.label).tag(legacyChoice)
                    }
                    ForEach(QualityRating.allCases){q in
                        Text(q.label).tag(RatingChoice.quality(q))
                    }
                }.pickerStyle(.inline).labelsHidden()
            }
            Section{
                DisclosureGroup(isExpanded:$reasonsExpanded){
                    ForEach(FeedbackReasons.all,id:\.self){reason in
                        Toggle(reason,isOn:Binding(get:{reasons.contains(reason)},set:{chosen in
                            if chosen{reasons.insert(reason)}else{reasons.remove(reason)}
                        }))
                    }
                }label:{
                    LabeledContent("Motivos opcionais",value:reasons.isEmpty ? "":String(reasons.count))
                }
            }
            Section{
                TextEditor(text:$correction).frame(minHeight:124)
                    .accessibilityLabel("Legenda original editável")
                HStack{
                    Text(correction==entry.text ? "Original, pronto para editar":"Texto alterado").font(.caption).foregroundStyle(.secondary)
                    Spacer()
                    Button("Restaurar original"){correction=entry.text}.font(.caption).disabled(correction==entry.text)
                }
            }header:{Text("Correção opcional")}footer:{Text("Edite só o que quiser mudar. A legenda original permanece intacta.")}
            Section("Observação opcional"){TextField("O que deve melhorar?",text:$note,axis:.vertical).lineLimit(2...5)}
            Section{
                Button("Sugerir ideia ou associação",systemImage:"lightbulb"){suggesting=true}
                Button("Descartar rascunho",role:.destructive){discard=true}
                Label("Rascunho salvo durante a edição",systemImage:"checkmark.shield").font(.caption).foregroundStyle(.secondary)
                if !message.isEmpty{Text(message).font(.footnote).foregroundStyle(.orange)}
            }
        }.navigationTitle("Avaliar legenda").navigationBarTitleDisplayMode(.inline)
        .toolbar{
            ToolbarItem(placement:.cancellationAction){Button("Fechar"){draft();dismiss()}}
            ToolbarItem(placement:.confirmationAction){Button("Salvar"){save()}}
        }.onAppear{
            guard !loaded else{return}
            let r=store.feedback(entry.id)
            let original=r.flatMap{$0.correction.isEmpty ? nil:$0.correction} ?? entry.text
            let fallback=EditorBuffer(first:original,second:r?.note ?? "",third:RatingChoice(record:r).draft,fourth:encode(Set(r?.reasons ?? [])))
            let b=EditorDrafts.load(draftID,fallback:fallback)
            correction=b.first;note=b.second;rating=RatingChoice(draft:b.third,record:r)
            let prior=RatingChoice(record:r)
            legacyChoice=rating.isLegacy ? rating:(prior.isLegacy ? prior:nil)
            reasons=Set((try? JSONDecoder().decode([String].self,from:Data(b.fourth.utf8))) ?? [])
            loaded=true
        }
        .onChange(of:rating){_,_ in draft()}.onChange(of:reasons){_,_ in draft()}
        .onChange(of:correction){_,_ in draft()}.onChange(of:note){_,_ in draft()}
        .confirmationDialog("Descartar alterações não salvas?",isPresented:$discard){Button("Descartar",role:.destructive){loaded=false;EditorDrafts.clear(draftID);dismiss()};Button("Cancelar",role:.cancel){}}
        .sheet(isPresented:$suggesting){NavigationStack{ContributionEditor(entry:entry)}}
    }
    private func encode(_ values:Set<String>)->String{String(decoding:(try? JSONEncoder().encode(values.sorted())) ?? Data(),as:UTF8.self)}
    private func draft(){
        guard loaded else{return}
        EditorDrafts.save(EditorBuffer(first:correction,second:note,third:rating.draft,fourth:encode(reasons)),id:draftID)
    }
    private func save(){
        draft()
        if correction.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty{
            message="A correção está vazia. Restaure o original ou escreva a versão corrigida.";return
        }
        var r=store.feedback(entry.id) ?? FeedbackRecord(entry:entry)
        rating.apply(to:&r);r.reasons=reasons.sorted();r.correction=correction==entry.text ? "":correction;r.note=note;r.date=Date()
        // Legacy categories stay categorical; a blank new evaluation is not a vote.
        if store.saveFeedback(r){loaded=false;EditorDrafts.clear(draftID);dismiss()}
        else{message="Não foi possível salvar. Rascunho preservado."}
    }
}
