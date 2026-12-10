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
                        .padding(.vertical, 7)
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .contentShape(Capsule())
                        .modifier(GlassSelection(selected: selected))
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(selected ? .isSelected : [])
            }
        }
        .padding(4)
        .background {
            if typeSize.isAccessibilitySize {
                RoundedRectangle(cornerRadius: 26, style: .continuous).fill(Color(uiColor: .tertiarySystemFill))
            } else {
                Capsule().fill(Color(uiColor: .tertiarySystemFill))
            }
        }
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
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
        .padding(.vertical, 3)
    }
    var body: some View {
        Group {
            if #available(iOS 26.0, *) {
                Button(action: action) { label }
                    .buttonStyle(.glassProminent)
                    .buttonBorderShape(.capsule)
                    .controlSize(.large)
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
