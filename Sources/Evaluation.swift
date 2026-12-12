import Foundation
import SwiftUI

struct EvaluationView:View{
    @EnvironmentObject var store:Store
    @Environment(\.dismiss) private var dismiss
    let entry:CaptionEntry
    @State private var rating:RatingChoice = .none
    @State private var legacyChoice:RatingChoice?=nil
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
            Section{
                VStack(spacing:4){
                    Text("Qualidade").font(.caption.weight(.medium)).foregroundStyle(.secondary)
                        .multilineTextAlignment(.center).frame(maxWidth:.infinity)
                        .accessibilityAddTraits(.isHeader)
                    SteppedSlider(value:Binding(get:{rating.sliderPosition},set:{next in
                        if let q=QualityRating(rawValue:next){rating = .quality(q)}
                    }),range:1...5,label:"Qualidade da legenda")
                    HStack{
                        Text("Muito ruim")
                        Spacer(minLength:8)
                        Text("Muito bom")
                    }.font(.caption).foregroundStyle(.secondary)
                    Text(rating.label).font(.headline).multilineTextAlignment(.center).frame(maxWidth:.infinity)
                    if rating == .none || rating.isLegacy{
                        // The preview thumb starts at 3; merely displaying it is not a vote.
                        Button("Marcar como indiferente"){rating = .quality(.neutral)}
                            .font(.subheadline)
                        if rating.isLegacy{
                            Text("Nota anterior preservada até escolher uma nova.").font(.caption).foregroundStyle(.secondary).multilineTextAlignment(.center)
                        }
                    }
                    if rating != .none{
                        Button("Remover nota"){rating = .none}.font(.subheadline)
                    }
                    if let legacyChoice,rating != legacyChoice{
                        Button("Manter nota anterior: "+legacyChoice.label){rating=legacyChoice}
                            .font(.subheadline)
                    }
                }.padding(.vertical,2)
            }
            Section{
                ChipLayout(spacing:4){
                    ForEach(FeedbackReasons.all+reasons.subtracting(Set(FeedbackReasons.all)).sorted(),id:\.self){reason in
                        let chosen=reasons.contains(reason)
                        Button{
                            if chosen{reasons.remove(reason)}else{reasons.insert(reason)}
                        }label:{
                            HStack(spacing:4){
                                Image(systemName:"checkmark")
                                    .font(.caption.weight(.semibold))
                                    .opacity(chosen ? 1:0)
                                    .accessibilityHidden(true)
                                Text(reason).foregroundStyle(.primary)
                                    .multilineTextAlignment(.center)
                            }
                            .font(.subheadline)
                            .frame(minHeight:32)
                        }
                        .buttonStyle(.bordered)
                        .buttonBorderShape(.capsule)
                        .controlSize(.regular)
                        .tint(chosen ? Color.orange:Color.secondary)
                        .accessibilityAddTraits(chosen ? .isSelected:[])
                    }
                }
            }header:{
                HStack{
                    Text("Motivos opcionais")
                    Spacer()
                    if !reasons.isEmpty{Text(String(reasons.count)).monospacedDigit()}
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
            #if QS_AUDIT
            if ProcessInfo.processInfo.arguments.contains("--qs-visual-evaluation-rated"){
                rating = .quality(.bad)
                reasons=["Repetitivo","Sem graça","Explica a piada"]
            }
            #endif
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
