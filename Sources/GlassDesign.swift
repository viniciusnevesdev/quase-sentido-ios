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
    var body: some View {
        VStack(alignment:.leading,spacing:4){
            Text(title).font(.caption.weight(.medium)).foregroundStyle(.secondary)
                .accessibilityAddTraits(.isHeader)
            // Standard SwiftUI picker keeps the system's interactive glass thumb.
            if typeSize.isAccessibilitySize {
                Picker(title,selection:$selection){ForEach(options.indices,id:\.self){i in Text(options[i].0).tag(options[i].1)}}
                    .pickerStyle(.menu)
            } else {
                Picker(title,selection:$selection){ForEach(options.indices,id:\.self){i in Text(options[i].0).tag(options[i].1)}}
                    .pickerStyle(.segmented)
                    .controlSize(.regular)
                    .labelsHidden()
                    .accessibilityLabel(title)
            }
        }
        .accessibilityElement(children:.contain)
        .sensoryFeedback(.selection,trigger:selection)
    }
}

struct GlassGenerateButton: View {
    let title:String
    let busy:Bool
    let action:()->Void
    private var label:some View{
        HStack(spacing:8){
            if busy{ProgressView().tint(.white)}else{Image(systemName:"wand.and.stars")}
            Text(title).font(.headline).multilineTextAlignment(.center)
        }.frame(maxWidth:.infinity)
    }
    var body:some View{
        Group{
            if #available(iOS 26.0, *){
                Button(action:action){label}
                    .buttonStyle(.glassProminent).buttonBorderShape(.capsule).controlSize(.regular)
            }else{
                Button(action:action){label}.buttonStyle(.borderedProminent).buttonBorderShape(.capsule)
            }
        }.frame(minHeight:44).disabled(busy)
         .accessibilityHint("Gera três opções de legenda")
         .transaction{$0.animation=nil}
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

// Native UISlider preserves the system thumb and its Liquid Glass interaction.
// Stop dots occupy a separate row, aligned to UIKit's real thumb positions.
private final class StopsSliderView:UIView{
    let slider=UISlider()
    let dots=UIView()
    var stops:[UIView]=[]
    var count=5
    override init(frame:CGRect){
        super.init(frame:frame)
        addSubview(slider);addSubview(dots)
        dots.isUserInteractionEnabled=false;dots.accessibilityElementsHidden=true
        slider.isContinuous=true
        slider.minimumTrackTintColor=UIColor(red:0.42,green:0.39,blue:0.88,alpha:1)
    }
    required init?(coder:NSCoder){fatalError("init(coder:)")}
    func configure(_ count:Int){
        guard stops.count != count else{return}
        self.count=count
        stops.forEach{$0.removeFromSuperview()}
        stops=(0..<count).map{_ in
            let dot=UIView();dot.backgroundColor=UIColor.secondaryLabel.withAlphaComponent(0.8)
            dot.layer.cornerRadius=2;dots.addSubview(dot);return dot
        }
        setNeedsLayout()
    }
    override func layoutSubviews(){
        super.layoutSubviews()
        slider.frame=CGRect(x:0,y:0,width:bounds.width,height:40)
        dots.frame=CGRect(x:0,y:41,width:bounds.width,height:8)
        let track=slider.trackRect(forBounds:slider.bounds)
        for (i,dot) in stops.enumerated(){
            let fraction=Float(i)/Float(max(1,count-1))
            let v=slider.minimumValue+(slider.maximumValue-slider.minimumValue)*fraction
            let center=slider.thumbRect(forBounds:slider.bounds,trackRect:track,value:v).midX
            dot.frame=CGRect(x:center-2,y:2,width:4,height:4)
        }
    }
}
private struct NativeStopsSlider:UIViewRepresentable{
    @Binding var value:Int
    let range:ClosedRange<Int>
    let label:String
    func makeCoordinator()->Coordinator{Coordinator(self)}
    func makeUIView(context:Context)->StopsSliderView{
        let view=StopsSliderView()
        view.slider.addTarget(context.coordinator,action:#selector(Coordinator.changed(_:)),for:.valueChanged)
        view.slider.addTarget(context.coordinator,action:#selector(Coordinator.ended(_:)),for:[.touchUpInside,.touchUpOutside,.touchCancel])
        return view
    }
    func updateUIView(_ view:StopsSliderView,context:Context){
        context.coordinator.parent=self
        view.slider.minimumValue=Float(range.lowerBound)
        view.slider.maximumValue=Float(range.upperBound)
        view.slider.accessibilityLabel=label
        view.slider.accessibilityValue="\(value) de \(range.upperBound)"
        view.configure(range.count)
        if !view.slider.isTracking && abs(view.slider.value-Float(value))>0.001{
            view.slider.setValue(Float(value),animated:false)
        }
    }
    final class Coordinator:NSObject{
        var parent:NativeStopsSlider
        init(_ parent:NativeStopsSlider){self.parent=parent}
        @objc func changed(_ sender:UISlider){
            let next=max(parent.range.lowerBound,min(parent.range.upperBound,Int(sender.value.rounded())))
            if parent.value != next{parent.value=next}
            if !sender.isTracking{sender.setValue(Float(next),animated:false)}
        }
        @objc func ended(_ sender:UISlider){
            changed(sender)
            sender.setValue(Float(parent.value),animated:!UIAccessibility.isReduceMotionEnabled)
        }
    }
}
struct SteppedSlider:View{
    @Binding var value:Int
    let range:ClosedRange<Int>
    let label:String
    var body:some View{
        NativeStopsSlider(value:$value,range:range,label:label).frame(height:50)
            .sensoryFeedback(.selection,trigger:value)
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
