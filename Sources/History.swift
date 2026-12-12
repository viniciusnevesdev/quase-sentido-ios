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
        List{
            if filtered.isEmpty{
                if !search.isEmpty{ContentUnavailableView.search(text:search)}
                else{ContentUnavailableView(favorites ? "Sem favoritos":"Sem legendas",systemImage:favorites ? "heart":"clock",description:Text("As legendas geradas aparecerão aqui."))}
            }
            ForEach(Array(groups.prefix(limit))){group in
                if let first=group.entries.first{
                    Section {
                        VStack(alignment:.leading,spacing:8) {
                            HistoryTags(entry:first)
                            if group.entries.count>1{
                                Button {
                                    if expanded.contains(group.id){expanded.remove(group.id)}else{expanded.insert(group.id)}
                                }label:{
                                    HStack {
                                        Text("\(group.entries.count) opções").font(.subheadline.weight(.medium))
                                        Spacer()
                                        Image(systemName:expanded.contains(group.id) ? "chevron.up":"chevron.down").font(.caption)
                                    }.frame(minHeight:44)
                                }.buttonStyle(.borderless)
                            }
                        }.padding(.vertical,2)
                        if group.entries.count==1 || expanded.contains(group.id){
                            ForEach(group.entries.sorted{$0.option<$1.option}){e in
                                CaptionRow(entry:e)
                                    .swipeActions{Button(role:.destructive){toDelete=e}label:{Label("Excluir",systemImage:"trash")}}
                            }
                        }
                    }header:{Text(first.date.formatted(date:.abbreviated,time:.shortened))}
                }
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
