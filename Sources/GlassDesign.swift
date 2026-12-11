import SwiftUI
import UIKit

// Glass is reserved for interactive controls; reading surfaces stay opaque.
struct GlassSelection: ViewModifier {
    let selected: Bool
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    @ViewBuilder func body(content: Content) -> some View {
        if selected {
            if reduceTransparency {
                content.background(Color(uiColor: .secondarySystemGroupedBackground), in: Capsule())
                    .overlay { Capsule().strokeBorder(Color.primary.opacity(0.22), lineWidth: 1) }
            } else if #available(iOS 26.0, *) {
                content.glassEffect(.regular.tint(Color.accentColor.opacity(0.13)).interactive(), in: Capsule())
            } else {
                content.background(.regularMaterial, in: Capsule())
                    .overlay { Capsule().strokeBorder(Color.primary.opacity(0.14), lineWidth: 0.7) }
            }
        } else {
            content
        }
    }
}

struct GlassSegments<Value: Hashable>: View {
    let title: String
    @Binding var selection: Value
    let options: [(String, Value)]
    @Environment(\.dynamicTypeSize) private var typeSize
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private var layout: AnyLayout {
        typeSize.isAccessibilitySize ? AnyLayout(VStackLayout(spacing: 4)) : AnyLayout(HStackLayout(spacing: 4))
    }
    private var segments: some View {
        layout {
            ForEach(options.indices, id: \.self) { index in
                let option = options[index]
                let selected = selection == option.1
                Button {
                    guard !selected else { return }
                    withAnimation(reduceMotion ? nil : .easeInOut(duration: 0.22)) { selection = option.1 }
                } label: {
                    Text(option.0)
                        .font(.subheadline.weight(selected ? .semibold : .medium))
                        .foregroundStyle(selected ? Color.primary : Color.secondary)
                        .multilineTextAlignment(.center)
                        .padding(.horizontal, 5)
                        .padding(.vertical, 2)
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .contentShape(Capsule())
                        .modifier(GlassSelection(selected: selected))
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(selected ? .isSelected : [])
            }
        }
        .padding(2)
        .background {
            if typeSize.isAccessibilitySize {
                RoundedRectangle(cornerRadius: 26, style: .continuous).fill(Color(uiColor: .tertiarySystemFill))
            } else {
                Capsule().fill(Color(uiColor: .tertiarySystemFill))
            }
        }
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title).font(.caption.weight(.medium)).foregroundStyle(.secondary)
                .accessibilityAddTraits(.isHeader)
            if #available(iOS 26.0, *) {
                GlassEffectContainer(spacing: 4) { segments }
            } else {
                segments
            }
        }
        .accessibilityElement(children: .contain)
        .sensoryFeedback(.selection, trigger: selection)
    }
}

struct GlassGenerateButton: View {
    let title: String
    let busy: Bool
    let action: () -> Void
    private var label: some View {
        HStack(spacing: 9) {
            if busy { ProgressView().tint(.white) }
            else { Image(systemName: "wand.and.stars") }
            Text(title).font(.headline).multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity, minHeight: 44)
    }
    var body: some View {
        Group {
            if #available(iOS 26.0, *) {
                Button(action: action) {
                    label.foregroundStyle(.white)
                        .glassEffect(.regular.tint(Color.accentColor).interactive(), in: Capsule())
                }.buttonStyle(.plain)
            } else {
                Button(action: action) {
                    label.foregroundStyle(.white)
                        .background(Color.accentColor, in: Capsule())
                }.buttonStyle(.plain)
            }
        }
        .disabled(busy)
        .accessibilityHint("Gera três opções de legenda")
    }
}

extension View {
    @ViewBuilder func qsGlassAction() -> some View {
        if #available(iOS 26.0, *) {
            self.buttonStyle(.glass).buttonBorderShape(.capsule)
        } else {
            self.buttonStyle(.bordered).buttonBorderShape(.capsule)
        }
    }
}

// Discrete stops are drawn on the actual track; gesture and accessibility both use the same integer mapping.
struct SteppedSlider: View {
    @Binding var value:Int
    let range:ClosedRange<Int>
    let label:String
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    var body:some View {
        GeometryReader { g in
            let inset:CGFloat=14
            let span=max(1,g.size.width-2*inset)
            let count=max(1,range.upperBound-range.lowerBound)
            let fraction=CGFloat(max(range.lowerBound,min(range.upperBound,value))-range.lowerBound)/CGFloat(count)
            ZStack(alignment:.leading) {
                Capsule().fill(Color.secondary.opacity(0.20)).frame(width:span,height:5).offset(x:inset)
                Capsule().fill(Color.accentColor).frame(width:max(0,span*fraction),height:5).offset(x:inset)
                ForEach(Array(range),id:\.self){i in
                    Circle().fill(i<=value ? Color.accentColor : Color.secondary)
                        .frame(width:7,height:7).offset(x:inset+span*CGFloat(i-range.lowerBound)/CGFloat(count)-3.5)
                }
                Circle().fill(Color(uiColor:.systemBackground)).overlay{Circle().strokeBorder(Color.secondary.opacity(0.35),lineWidth:1)}
                    .shadow(color:.black.opacity(0.16),radius:2,y:1).frame(width:28,height:28).offset(x:span*fraction)
            }
            .frame(maxWidth:.infinity,maxHeight:.infinity,alignment:.leading)
            .contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance:0).onChanged{g in
                let t=max(0,min(1,(g.location.x-inset)/span))
                let v=range.lowerBound+Int((t*CGFloat(count)).rounded())
                if v != value {withAnimation(reduceMotion ? nil : .easeOut(duration:0.10)){value=v}}
            })
        }.frame(height:44)
        .accessibilityElement(children:.ignore).accessibilityLabel(label)
        .accessibilityValue("\(value) de \(range.upperBound)")
        .accessibilityAdjustableAction{direction in
            switch direction{case .increment:value=min(range.upperBound,value+1);case .decrement:value=max(range.lowerBound,value-1);@unknown default:break}
        }.sensoryFeedback(.selection,trigger:value)
    }
}

// Content-driven chip wrapping; no fixed column count or horizontal clipping.
struct ChipLayout: Layout {
    var spacing:CGFloat=6
    func sizeThatFits(proposal:ProposedViewSize,subviews:Subviews,cache:inout ())->CGSize{
        arrange(width:proposal.width ?? 320,subviews:subviews).0
    }
    func placeSubviews(in bounds:CGRect,proposal:ProposedViewSize,subviews:Subviews,cache:inout ()){
        let (_,points)=arrange(width:bounds.width,subviews:subviews)
        for (i,p) in points.enumerated(){subviews[i].place(at:CGPoint(x:bounds.minX+p.minX,y:bounds.minY+p.minY),anchor:.topLeading,proposal:ProposedViewSize(width:p.width,height:p.height))}
    }
    private func arrange(width:CGFloat,subviews:Subviews)->(CGSize,[CGRect]){
        let w=max(1,width);var x:CGFloat=0,y:CGFloat=0,row:CGFloat=0,rects:[CGRect]=[]
        for sub in subviews{
            let ideal=sub.sizeThatFits(.unspecified)
            let size=sub.sizeThatFits(ProposedViewSize(width:min(w,ideal.width),height:nil))
            if x>0 && x+size.width>w{x=0;y+=row+spacing;row=0}
            rects.append(CGRect(x:x,y:y,width:size.width,height:size.height));x+=size.width+spacing;row=max(row,size.height)
        }
        return (CGSize(width:w,height:y+row),rects)
    }
}
