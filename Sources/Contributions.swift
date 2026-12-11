import Foundation
import SwiftUI

struct ContributionEditor:View{
    @EnvironmentObject var store:Store
    @Environment(\.dismiss) var dismiss
    let entry:CaptionEntry?
    var existing:CreativeContribution?=nil
    @State private var kind:ContributionKind = .link
    @State private var origin=""
    @State private var destination=""
    @State private var content=""
    @State private var loaded=false
    @State private var message=""
    @State private var discard=false
    private var draftID:String{"contribution."+(existing?.id.uuidString ?? entry?.id.uuidString ?? "new")}
    var body:some View{
        Form{
            Section("Tipo"){Picker("Contribuição",selection:$kind){ForEach(ContributionKind.allCases){Text($0.rawValue).tag($0)}}}
            if kind == .link{
                Section("Associação"){TextField("Conceito inicial",text:$origin);TextField("Conceito associado",text:$destination)}
            }
            Section(kind == .link ? "Detalhes opcionais":"Sua sugestão"){TextEditor(text:$content).frame(minHeight:110)}
            if let entry{Section("Legenda vinculada"){Text(entry.text).font(.footnote).foregroundStyle(.secondary)}}
            Section{Text("A sugestão fica salva neste aparelho e acompanha a exportação das avaliações. Não vira uma regra do motor automaticamente.").font(.footnote).foregroundStyle(.secondary)
                Button("Descartar rascunho",role:.destructive){discard=true}
                if !message.isEmpty{Text(message).foregroundStyle(.orange).font(.footnote)}
            }
        }.listSectionSpacing(10).navigationTitle("Contribuição criativa").navigationBarTitleDisplayMode(.inline)
        .toolbar{ToolbarItem(placement:.cancellationAction){Button("Fechar"){draft();dismiss()}};ToolbarItem(placement:.confirmationAction){Button("Salvar"){save()}}}
        .onAppear{
            guard !loaded else{return}
            let b=EditorDrafts.load(draftID,fallback:EditorBuffer(first:existing?.origin ?? "",second:existing?.destination ?? "",third:existing?.content ?? "",fourth:existing?.kind.rawValue ?? ContributionKind.link.rawValue))
            origin=b.first;destination=b.second;content=b.third;kind=ContributionKind(rawValue:b.fourth) ?? .link;loaded=true
        }
        .confirmationDialog("Descartar alterações não salvas?",isPresented:$discard){Button("Descartar",role:.destructive){loaded=false;EditorDrafts.clear(draftID);dismiss()};Button("Cancelar",role:.cancel){}}
        .onChange(of:kind){_,_ in draft()}.onChange(of:origin){_,_ in draft()}.onChange(of:destination){_,_ in draft()}.onChange(of:content){_,_ in draft()}
    }
    private func draft(){if loaded{EditorDrafts.save(EditorBuffer(first:origin,second:destination,third:content,fourth:kind.rawValue),id:draftID)}}
    private func save(){
        draft()
        let nonempty:(String)->Bool = {!$0.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty}
        guard kind == .link ? (nonempty(origin)&&nonempty(destination)) : nonempty(content) else{message="Complete os campos necessários. Rascunho preservado.";return}
        var r=existing ?? CreativeContribution(kind:kind)
        r.kind=kind;r.origin=kind == .link ? origin:"";r.destination=kind == .link ? destination:"";r.content=content;r.entry=existing?.entry ?? entry;r.date=Date()
        if store.saveContribution(r){loaded=false;EditorDrafts.clear(draftID);dismiss()}else{message="Não foi possível salvar. Rascunho preservado."}
    }
}
struct ContributionCenter:View{
    @EnvironmentObject var store:Store
    @State private var creating=false
    @State private var editing:CreativeContribution?
    var body:some View{
        List{
            Section{Button("Nova contribuição",systemImage:"plus"){creating=true}
                Text("Registre associações, tipos de humor, exemplos e ideias. Exporte junto das avaliações.").font(.footnote).foregroundStyle(.secondary)}
            Section("Minhas sugestões"){
                ForEach((store.state.contributions ?? []).sorted{$0.date>$1.date}){r in
                    Button{editing=r}label:{VStack(alignment:.leading,spacing:4){
                        Text(r.kind.rawValue).font(.caption).foregroundStyle(.secondary)
                        Text(r.kind == .link ? r.origin+" → "+r.destination:r.content).foregroundStyle(.primary).lineLimit(3)
                        if r.entry != nil{Text("Vinculada a uma legenda").font(.caption2).foregroundStyle(.secondary)}
                    }}.buttonStyle(.plain)
                    .swipeActions{Button(role:.destructive){store.deleteContribution(r.id)}label:{Label("Excluir",systemImage:"trash")}}
                }
            }
        }.navigationTitle("Sugestões criativas")
        .sheet(isPresented:$creating){NavigationStack{ContributionEditor(entry:nil)}}
        .sheet(item:$editing){r in NavigationStack{ContributionEditor(entry:r.entry,existing:r)}}
    }
}
