import SwiftUI

struct InlineProducts:View{
    let products:[String]
    @Binding var selection:[String]
    let onEdit:()->Void
    var body:some View{
        Section{
            if products.isEmpty{
                Text("Nenhum produto cadastrado.").foregroundStyle(.secondary)
            }
            ForEach(products,id:\.self){p in
                let chosen=selection.contains(p)
                Button{
                    if chosen{selection.removeAll{$0==p}}else if selection.count<50{selection.append(p)}
                }label:{
                    HStack{
                        Text(p).foregroundStyle(.primary)
                        Spacer(minLength:8)
                        Image(systemName:chosen ? "checkmark.circle.fill":"circle")
                            .foregroundStyle(chosen ? Color.accentColor:Color.secondary)
                    }.frame(minHeight:44).contentShape(Rectangle())
                }.buttonStyle(.plain).disabled(!chosen && selection.count>=50)
                    .accessibilityAddTraits(chosen ? .isSelected:[])
            }
            Button("Editar catálogo",systemImage:"list.bullet.rectangle",action:onEdit)
        }header:{
            HStack{
                Text("Produtos utilizados")
                Spacer()
                Text("\(selection.count)/50").monospacedDigit()
            }
        }footer:{
            if selection.count>=50{Text("Limite de 50 produtos por geração.")}
        }
        .sensoryFeedback(.selection,trigger:selection)
    }
}

struct InlineShapePicker:View{
    let shapes:[String]
    @Binding var selection:String
    @Environment(\.dynamicTypeSize) private var typeSize
    var body:some View{
        let preferred=Array(shapes.prefix(2))
        let others=Array(shapes.dropFirst(2))
        let layout=typeSize.isAccessibilitySize ? AnyLayout(VStackLayout(spacing:4)):AnyLayout(HStackLayout(spacing:6))
        VStack(alignment:.leading,spacing:4){
            HStack{
                Text("Formato").font(.caption.weight(.medium)).foregroundStyle(.secondary)
                Spacer()
                if !selection.isEmpty{
                    Button("Limpar"){selection=""}.font(.caption).buttonStyle(.borderless).accessibilityLabel("Limpar formato selecionado")
                }
            }
            layout{
                ForEach(preferred,id:\.self){shape in
                    Button{selection=selection==shape ? "":shape}label:{
                        Text(shape.capitalized).font(.subheadline).multilineTextAlignment(.center)
                            .frame(maxWidth:.infinity,minHeight:32)
                            .modifier(GlassSelection(selected:selection==shape))
                            .padding(3).frame(minHeight:44).contentShape(Rectangle())
                    }.buttonStyle(.plain)
                    .background(Color.secondary.opacity(0.09),in:Capsule())
                    .accessibilityAddTraits(selection==shape ? .isSelected:[])
                }
                if !others.isEmpty{
                    Menu{
                        ForEach(others,id:\.self){shape in
                            Button{selection=shape}label:{
                                if selection==shape{Label(shape.capitalized,systemImage:"checkmark")}else{Text(shape.capitalized)}
                            }
                        }
                        Button("Não informar"){selection=""}
                    }label:{
                        HStack(spacing:3){
                            Text(others.contains(selection) ? selection.capitalized:"Outros").lineLimit(typeSize.isAccessibilitySize ? nil : 1)
                            Image(systemName:"chevron.down").font(.caption2)
                        }.font(.subheadline).frame(maxWidth:.infinity,minHeight:32)
                        .modifier(GlassSelection(selected:others.contains(selection)))
                        .padding(3).frame(minHeight:44).contentShape(Rectangle())
                    }.buttonStyle(.plain).background(Color.secondary.opacity(0.09),in:Capsule())
                    .accessibilityLabel("Outros formatos")
                    .accessibilityValue(others.contains(selection) ? selection.capitalized : "Nenhum dos outros formatos selecionado")
                }
            }
            if shapes.isEmpty{Text("Cadastre formatos em Editar catálogo.").font(.footnote).foregroundStyle(.secondary)}
        }.sensoryFeedback(.selection,trigger:selection)
    }
}
