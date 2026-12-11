import Foundation
import SwiftUI

struct EvaluationView:View{
    @EnvironmentObject var store:Store
    @Environment(\.dismiss) private var dismiss
    let entry:CaptionEntry
    @State private var score:Int?=nil
    @State private var reasons:Set<String>=[]
    @State private var previousCategory:Verdict?=nil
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
                HStack{
                    Text("Qualidade").font(.subheadline.weight(.medium))
                    Spacer()
                    Text(score.map{"\($0)/10"} ?? "Sem nota").font(.title3.weight(.semibold).monospacedDigit())
                }
                if score==nil{
                    if let legacy=previousCategory{
                        Text("Avaliação anterior: "+legacy.rawValue).font(.caption).foregroundStyle(.secondary)
                    }
                    ChipLayout(spacing:4){
                        ForEach(0...10,id:\.self){n in
                            Button{previousCategory=nil;score=n}label:{Text(String(n)).font(.subheadline.monospacedDigit()).frame(minWidth:44,minHeight:44).background(Color.secondary.opacity(0.08),in:Capsule())}.buttonStyle(.plain).accessibilityLabel("Nota \(n)")
                        }
                    }
                    if previousCategory != nil{Button("Remover avaliação anterior"){previousCategory=nil}.font(.caption)}
                }else{
                    SteppedSlider(value:Binding(get:{score ?? 5},set:{score=$0}),range:0...10,label:"Nota")
                    HStack{Text("0 · Péssima");Spacer();Text("10 · Excelente")}.font(.caption).foregroundStyle(.secondary)
                    Button("Remover nota"){score=nil;previousCategory=nil}.font(.caption)
                }
            }
            Section("Motivos opcionais"){
                ChipLayout {
                    ForEach(FeedbackReasons.all,id:\.self){reason in
                        Button{
                            if reasons.contains(reason){reasons.remove(reason)}else{reasons.insert(reason)}
                        }label:{
                            HStack(spacing:4){if reasons.contains(reason){Image(systemName:"checkmark")};Text(reason)}
                                .font(.subheadline).padding(.horizontal,10).frame(minHeight:44)
                                .foregroundStyle(reasons.contains(reason) ? Color.primary : Color.secondary)
                                .background(Color.secondary.opacity(0.08),in:Capsule())
                                .modifier(GlassSelection(selected:reasons.contains(reason)))
                        }.buttonStyle(.plain).accessibilityAddTraits(reasons.contains(reason) ? .isSelected : [])
                    }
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
        }.listSectionSpacing(10).navigationTitle("Avaliar legenda").navigationBarTitleDisplayMode(.inline)
        .toolbar{
            ToolbarItem(placement:.cancellationAction){Button("Fechar"){draft();dismiss()}}
            ToolbarItem(placement:.confirmationAction){Button("Salvar"){save()}}
        }.onAppear{
            guard !loaded else{return}
            let r=store.feedback(entry.id)
            previousCategory=r?.score == nil ? r?.verdict:nil
            let original=r.flatMap{$0.correction.isEmpty ? nil:$0.correction} ?? entry.text
            let fallback=EditorBuffer(first:original,second:r?.note ?? "",third:r?.score.map{String($0)} ?? "",fourth:encode(Set(r?.reasons ?? [])))
            let b=EditorDrafts.load(draftID,fallback:fallback)
            correction=b.first;note=b.second;score=Int(b.third).flatMap{(0...10).contains($0) ? $0:nil}
            if b.third=="none"||score != nil{previousCategory=nil}
            reasons=Set((try? JSONDecoder().decode([String].self,from:Data(b.fourth.utf8))) ?? [])
            loaded=true
        }
        .onChange(of:score){_,_ in draft()}.onChange(of:previousCategory){_,_ in draft()}.onChange(of:reasons){_,_ in draft()}
        .onChange(of:correction){_,_ in draft()}.onChange(of:note){_,_ in draft()}
        .confirmationDialog("Descartar alterações não salvas?",isPresented:$discard){Button("Descartar",role:.destructive){loaded=false;EditorDrafts.clear(draftID);dismiss()};Button("Cancelar",role:.cancel){}}
        .sheet(isPresented:$suggesting){NavigationStack{ContributionEditor(entry:entry)}}
    }
    private func encode(_ values:Set<String>)->String{String(decoding:(try? JSONEncoder().encode(values.sorted())) ?? Data(),as:UTF8.self)}
    private func draft(){
        guard loaded else{return}
        EditorDrafts.save(EditorBuffer(first:correction,second:note,third:score.map{String($0)} ?? (previousCategory == nil ? "none":""),fourth:encode(reasons)),id:draftID)
    }
    private func save(){
        draft()
        if correction.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty{
            message="A correção está vazia. Restaure o original ou escreva a versão corrigida.";return
        }
        var r=store.feedback(entry.id) ?? FeedbackRecord(entry:entry)
        r.score=score;r.verdict=score == nil ? previousCategory:nil;r.reasons=reasons.sorted();r.correction=correction==entry.text ? "":correction;r.note=note;r.date=Date()
        // Legacy categories stay categorical; a blank new evaluation is not a vote.
        if store.saveFeedback(r){loaded=false;EditorDrafts.clear(draftID);dismiss()}
        else{message="Não foi possível salvar. Rascunho preservado."}
    }
}
