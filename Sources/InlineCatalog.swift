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
                    }.frame(maxWidth:.infinity,alignment:.leading).contentShape(Rectangle())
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
        let layout=typeSize.isAccessibilitySize ? AnyLayout(VStackLayout(alignment:.leading,spacing:4)):AnyLayout(HStackLayout(spacing:8))
        VStack(alignment:.leading,spacing:4){
            Text("Formato").font(.caption.weight(.medium)).foregroundStyle(.secondary)
                .multilineTextAlignment(.center).frame(maxWidth:.infinity)
                .accessibilityAddTraits(.isHeader)
            layout{
                if !preferred.isEmpty{
                    GlassSegments(title:"Formatos rápidos",selection:$selection,options:preferred.map{($0.capitalized,$0)},showsTitle:false)
                }
                if !others.isEmpty{
                    Menu{
                        ForEach(others,id:\.self){shape in
                            Button{selection=shape}label:{
                                if selection==shape{Label(shape.capitalized,systemImage:"checkmark")}
                                else{Text(shape.capitalized)}
                            }
                        }
                        Button("Não informar"){selection=""}
                    }label:{
                        HStack(spacing:4){
                            Text(others.contains(selection) ? selection.capitalized:"Outros")
                                .lineLimit(typeSize.isAccessibilitySize ? nil:1)
                            Image(systemName:"chevron.down").font(.caption)
                        }.font(.subheadline).frame(minHeight:44).contentShape(Rectangle())
                    }.buttonStyle(.borderless)
                    .accessibilityLabel("Outros formatos")
                    .accessibilityValue(others.contains(selection) ? selection.capitalized:"Nenhum dos outros formatos selecionado")
                }
            }
            if !selection.isEmpty{
                Button("Limpar formato"){selection=""}.font(.caption)
                    .buttonStyle(.borderless).frame(maxWidth:.infinity)
                    .accessibilityLabel("Limpar formato selecionado")
            }
            if shapes.isEmpty{Text("Cadastre formatos em Editar catálogo.").font(.footnote).foregroundStyle(.secondary)}
        }
    }
}
