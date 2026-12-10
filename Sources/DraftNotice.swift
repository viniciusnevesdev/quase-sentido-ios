import SwiftUI

struct DraftNotice: View {
    let errors: [String]
    var body: some View {
        Section {
            Label(errors.isEmpty ? "Rascunho salvo neste aparelho" : "Rascunho preservado. Corrija os itens abaixo.", systemImage: errors.isEmpty ? "checkmark.shield" : "exclamationmark.triangle")
                .font(.subheadline.weight(.medium)).foregroundStyle(errors.isEmpty ? Color.secondary : Color.orange)
            ForEach(Array(errors.enumerated()),id:\.offset) { _, message in
                Text(message).font(.footnote).foregroundStyle(.primary).textSelection(.enabled)
            }
        }
    }
}
