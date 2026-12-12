import Foundation
import SwiftUI

struct HistoryTags:View {
    let entry:CaptionEntry
    @State private var expanded=false
    var body:some View{
        let tags=entry.inputTags,base=entry.baseText
        VStack(alignment:.leading,spacing:6){
            ChipLayout(spacing:5) {
                ForEach(expanded ? tags:Array(tags.prefix(6)),id:\.self){tag in
                    Text(tag).font(.caption).foregroundStyle(.secondary)
                        .padding(.horizontal,9).padding(.vertical,4)
                        .background(Color.secondary.opacity(0.09),in:Capsule())
                }
            }
            if tags.count>6 || !base.isEmpty {
                Button(expanded ? "Menos detalhes":"Todas as entradas",systemImage:expanded ? "chevron.up":"chevron.down"){expanded.toggle()}
                    .font(.caption).buttonStyle(.borderless)
            }
            if expanded && !base.isEmpty {
                Text(base).font(.footnote).textSelection(.enabled)
            }
        }
    }
}
struct ArchiveView: View {
    @EnvironmentObject var store:Store
    let favorites:Bool
    @State private var search=""
    @State private var expanded:Set<UUID>=[]
    @State private var toDelete:CaptionEntry?
    @State private var limit=50
    private var visible:[CaptionEntry]{
        store.state.history.filter{e in
            (!favorites || e.favorite) && (search.isEmpty || e.text.localizedCaseInsensitiveContains(search) || e.inputTags.contains{$0.localizedCaseInsensitiveContains(search)} || e.baseText.localizedCaseInsensitiveContains(search))
        }
    }
    var body:some View{
        let filtered=visible
        let groups=HistoryGroup.make(filtered)
        let days=HistoryDay.make(Array(groups.prefix(limit)))
        List{
            if filtered.isEmpty{
                if !search.isEmpty{ContentUnavailableView.search(text:search)}
                else{ContentUnavailableView(favorites ? "Sem favoritos":"Sem legendas",systemImage:favorites ? "heart":"clock",description:Text("As legendas geradas aparecerão aqui."))}
            }
            ForEach(days){day in
                Section{
                    ForEach(day.groups){group in
                        if let first=group.entries.first{
                            DisclosureGroup(isExpanded:Binding(get:{expanded.contains(group.id)},set:{open in
                                if open{expanded.insert(group.id)}else{expanded.remove(group.id)}
                            })){
                                HistoryTags(entry:first)
                                ForEach(group.entries.sorted{$0.option<$1.option}){e in
                                    CaptionRow(entry:e)
                                        .swipeActions{Button(role:.destructive){toDelete=e}label:{Label("Excluir",systemImage:"trash")}}
                                        .contextMenu{
                                            Button("Excluir legenda",systemImage:"trash",role:.destructive){toDelete=e}
                                        }
                                }
                            }label:{
                                VStack(alignment:.leading,spacing:3){
                                    HStack(spacing:6){
                                        Text(first.date.formatted(date:.omitted,time:.shortened))
                                        Text("·")
                                        Text(group.entries.count==1 ? "1 legenda":"\(group.entries.count) opções")
                                        Spacer(minLength:4)
                                        if group.entries.contains(where:{$0.favorite}){
                                            Image(systemName:"heart.fill").foregroundStyle(.pink)
                                                .accessibilityLabel("Contém favorito")
                                        }
                                    }.font(.caption).foregroundStyle(.secondary)
                                    Text(first.text).font(.subheadline).foregroundStyle(.primary).lineLimit(2)
                                    let summary=first.inputTags.filter{!$0.hasPrefix("Motor ")}.prefix(3).joined(separator:" · ")
                                    if !summary.isEmpty{
                                        Text(summary).font(.caption).foregroundStyle(.secondary).lineLimit(1)
                                    }
                                }.padding(.vertical,2)
                            }
                        }
                    }
                }header:{Text(day.id.formatted(date:.abbreviated,time:.omitted))}
            }
            if groups.count>limit{Button("Mostrar mais sessões"){limit+=50}}
        }.listStyle(.insetGrouped)
         .navigationTitle(favorites ? "Favoritos":"Histórico")
         .searchable(text:$search,prompt:"Buscar legendas ou entradas").onChange(of:search){_,_ in limit=50}
         .alert("Excluir esta legenda?",isPresented:Binding(get:{toDelete != nil},set:{if !$0{toDelete=nil}})){
            Button("Excluir",role:.destructive){if let e=toDelete{store.delete([e.id])};toDelete=nil}
            Button("Cancelar",role:.cancel){toDelete=nil}
         }message:{Text("As outras opções e avaliações serão preservadas.")}
    }
}
