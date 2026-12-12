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

// Use UIKit's public segmented control. Its native glass, gesture tracking,
// selection movement and feedback are entirely owned by the system.
final class NativeSegmentControl:UISegmentedControl{
    private var titles:[String]=[]
    var onSelection:((Int)->Void)?
    override init(frame:CGRect){
        super.init(frame:frame)
        isMomentary=false
        addTarget(self,action:#selector(changed),for:.valueChanged)
    }
    required init?(coder:NSCoder){fatalError("init(coder:)")}
    func configure(_ options:[String]){
        guard titles != options,!isTracking else{return}
        titles=options
        removeAllSegments()
        for (index,title) in options.enumerated(){insertSegment(withTitle:title,at:index,animated:false)}
    }
    func synchronize(_ index:Int){
        guard !isTracking,selectedSegmentIndex != index else{return}
        selectedSegmentIndex=index
    }
    @objc private func changed(){
        let index=selectedSegmentIndex
        guard (0..<numberOfSegments).contains(index) else{return}
        onSelection?(index)
    }
}
struct NativeSegments<Value:Hashable>:UIViewRepresentable{
    let title:String
    @Binding var selection:Value
    let options:[(String,Value)]
    func makeUIView(context:Context)->NativeSegmentControl{
        let control=NativeSegmentControl(frame:.zero)
        control.setContentHuggingPriority(.defaultLow,for:.horizontal)
        control.setContentCompressionResistancePriority(.defaultLow,for:.horizontal)
        return control
    }
    func updateUIView(_ control:NativeSegmentControl,context:Context){
        let values=options.map{$0.1}
        let binding=$selection
        control.accessibilityLabel=title
        control.configure(options.map{$0.0})
        control.onSelection={index in
            guard values.indices.contains(index),binding.wrappedValue != values[index] else{return}
            binding.wrappedValue=values[index]
        }
        control.synchronize(values.firstIndex(of:selection) ?? UISegmentedControl.noSegment)
    }
}
struct GlassSegments<Value:Hashable>:View{
    let title:String
    @Binding var selection:Value
    let options:[(String,Value)]
    var showsTitle=true
    @Environment(\.dynamicTypeSize) private var typeSize
    var body:some View{
        VStack(alignment:.leading,spacing:4){
            if showsTitle{
                Text(title).font(.caption.weight(.medium)).foregroundStyle(.secondary)
                    .accessibilityAddTraits(.isHeader)
            }
            if typeSize.isAccessibilitySize{
                // Preserve readable labels instead of squeezing them into a
                // horizontal control at accessibility text sizes.
                VStack(alignment:.leading,spacing:0){
                    ForEach(options.indices,id:\.self){index in
                        Button{selection=options[index].1}label:{
                            HStack{
                                Text(options[index].0).foregroundStyle(.primary)
                                Spacer()
                                if selection==options[index].1{
                                    Image(systemName:"checkmark").foregroundStyle(Color.accentColor)
                                }
                            }.frame(minHeight:44).contentShape(Rectangle())
                        }.buttonStyle(.plain)
                         .accessibilityAddTraits(selection==options[index].1 ? .isSelected:[])
                    }
                }
            }else{
                NativeSegments(title:title,selection:$selection,options:options)
                    .frame(minHeight:44)
            }
        }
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

// UIKit owns the entire drag, including glass and discrete stops on iOS 26+.
// The app receives the final selection, never repositions the native thumb mid-gesture.
final class DiscreteGlassSlider: UISlider {
    var onStep: ((Int) -> Void)?
    private var lastStep: Int?
    private var configuredRange: ClosedRange<Int>?
    override init(frame:CGRect){
        super.init(frame:frame)
        isContinuous=false
        addTarget(self,action:#selector(commitSelection),for:.valueChanged)
    }
    required init?(coder:NSCoder){fatalError("init(coder:)")}
    func configureRange(_ range:ClosedRange<Int>){
        guard configuredRange != range else{return}
        configuredRange=range
        minimumValue=Float(range.lowerBound);maximumValue=Float(range.upperBound)
        if #available(iOS 26.0, *){
            trackConfiguration = .init(allowsTickValuesOnly:true,numberOfTicks:range.count)
        }
        lastStep=nil
    }
    func snap(_ raw:Float)->Int{
        DiscreteStops.snap(Double(raw),range:Int(minimumValue)...Int(maximumValue))
    }
    func synchronize(_ next:Int){
        guard !isTracking else{return}
        let n=snap(Float(next))
        lastStep=n
        if abs(value-Float(n))>0.0001{setValue(Float(n),animated:false)}
        accessibilityValue="\(n) de \(Int(maximumValue))"
    }
    @objc func commitSelection(){
        let n=snap(value)
        // The modern native control already snaps. Older OS versions only snap
        // once at release; no manual writes while a finger moves.
        if #unavailable(iOS 26.0){
            if abs(value-Float(n))>0.0001{setValue(Float(n),animated:false)}
        }
        publish(n)
    }
    private func publish(_ next:Int){
        accessibilityValue="\(next) de \(Int(maximumValue))"
        guard lastStep != next else{return}
        lastStep=next;onStep?(next)
    }
    override func accessibilityIncrement(){
        guard !isTracking else{return}
        let n=min(Int(maximumValue),snap(value)+1)
        setValue(Float(n),animated:false);publish(n)
    }
    override func accessibilityDecrement(){
        guard !isTracking else{return}
        let n=max(Int(minimumValue),snap(value)-1)
        setValue(Float(n),animated:false);publish(n)
    }
}
final class StopsSliderView:UIView{
    let slider=DiscreteGlassSlider(frame:.zero)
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
        slider.configureRange(range)
        slider.accessibilityLabel=label
        view.configure(range.count)
        slider.onStep={next in
            if value != next {value=next}
        }
        if !slider.isTracking {slider.synchronize(value)}
    }
}
struct SteppedSlider:View{
    @Binding var value:Int
    let range:ClosedRange<Int>
    let label:String
    var body:some View{
        NativeStopsSlider(value:$value,range:range,label:label).frame(height:50)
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
