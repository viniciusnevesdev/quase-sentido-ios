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
                        .frame(maxWidth: .infinity, minHeight: typeSize.isAccessibilitySize ? 44 : 30)
                        .contentShape(Capsule())
                        .modifier(GlassSelection(selected: selected))
                        .frame(minHeight: 44)
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(selected ? .isSelected : [])
            }
        }
        .padding(3)
        .background {
            if typeSize.isAccessibilitySize {
                RoundedRectangle(cornerRadius: 26, style: .continuous).fill(Color(uiColor: .tertiarySystemFill))
            } else {
                Capsule().fill(Color(uiColor: .tertiarySystemFill)).frame(height:36)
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

// Native thumb and track; all touch, accessibility and display values are discrete.
final class DiscreteGlassSlider: UISlider {
    var onStep: ((Int) -> Void)?
    private var grabOffset: CGFloat = 0
    private var lastStep: Int?
    private var startValue: Int = 0

    func snap(_ raw: Float) -> Int {
        DiscreteStops.snap(Double(raw),range:Int(minimumValue)...Int(maximumValue))
    }
    func synchronize(_ next:Int){lastStep=next;setValue(Float(next),animated:false)}
    private func thumbCenter(_ value: Float) -> CGFloat {
        thumbRect(forBounds:bounds,trackRect:trackRect(forBounds:bounds),value:value).midX
    }
    private func publish(_ next: Int) {
        let v = Float(next)
        if abs(value-v)>0.0001 { setValue(v,animated:false) }
        if lastStep != next { lastStep=next;accessibilityValue="\(next) de \(Int(maximumValue))";onStep?(next) }
    }
    override func beginTracking(_ touch: UITouch, with event: UIEvent?) -> Bool {
        let x=touch.location(in:self).x
        startValue=snap(value);lastStep=startValue
        let thumb=thumbRect(forBounds:bounds,trackRect:trackRect(forBounds:bounds),value:value)
        grabOffset=thumb.insetBy(dx:-4,dy:-6).contains(touch.location(in:self)) ? x-thumb.midX : 0
        let tracking=super.beginTracking(touch,with:event)
        if tracking { updateAt(x) }
        return tracking
    }
    private func updateAt(_ x:CGFloat) {
        let left=thumbCenter(minimumValue),right=thumbCenter(maximumValue)
        let range=Int(minimumValue)...Int(maximumValue)
        publish(DiscreteStops.position(Double(x),left:Double(left),right:Double(right),offset:Double(grabOffset),range:range) ?? snap(value))
    }
    override func continueTracking(_ touch:UITouch,with event:UIEvent?) -> Bool {
        let tracking=super.continueTracking(touch,with:event)
        updateAt(touch.location(in:self).x)
        return tracking
    }
    override func endTracking(_ touch:UITouch?,with event:UIEvent?) {
        // Super may update the continuous value when releasing the thumb.
        // Apply the final exact stop afterwards, with no animation overshoot.
        let x=touch?.location(in:self).x
        super.endTracking(touch,with:event)
        if let x {updateAt(x)}else{publish(lastStep ?? snap(value))}
    }
    override func cancelTracking(with event:UIEvent?) {
        super.cancelTracking(with:event)
        publish(lastStep ?? startValue)
    }
    override func accessibilityIncrement(){publish(min(Int(maximumValue),snap(value)+1))}
    override func accessibilityDecrement(){publish(max(Int(minimumValue),snap(value)-1))}
}
final class StopsSliderView:UIView{
    let slider=DiscreteGlassSlider()
    let dots=UIView()
    var stops:[UIView]=[]
    override init(frame:CGRect){
        super.init(frame:frame)
        addSubview(slider);addSubview(dots)
        dots.isUserInteractionEnabled=false;dots.accessibilityElementsHidden=true
        slider.isContinuous=false
        slider.minimumTrackTintColor=UIColor(red:0.42,green:0.39,blue:0.88,alpha:1)
    }
    required init?(coder:NSCoder){fatalError("init(coder:)")}
    func configure(_ count:Int){
        guard stops.count != count else{return}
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
            let fraction=Float(i)/Float(max(1,stops.count-1))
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
    func makeUIView(context:Context)->StopsSliderView{StopsSliderView()}
    func updateUIView(_ view:StopsSliderView,context:Context){
        let slider=view.slider
        if slider.minimumValue != Float(range.lowerBound) || slider.maximumValue != Float(range.upperBound){
            slider.minimumValue=Float(range.lowerBound);slider.maximumValue=Float(range.upperBound);view.setNeedsLayout()
        }
        slider.accessibilityLabel=label
        slider.accessibilityValue="\(value) de \(range.upperBound)"
        view.configure(range.count)
        slider.onStep={next in
            if value != next {value=next}
        }
        if !slider.isTracking && abs(slider.value-Float(value))>0.001{
            slider.synchronize(value)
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
