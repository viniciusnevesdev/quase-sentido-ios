import SwiftUI

struct PerformanceView:View{
    @State private var busy=false
    @State private var report:PerformanceReport?
    @State private var message=""
    var body:some View{
        Form{
            Section{
                Text("Teste local com dados fictícios. Gera três lotes e mede a gravação e leitura de 1.000 legendas. Não modifica seu histórico, não usa internet e não envia informações.").font(.footnote)
                Button("Executar teste",systemImage:"play.circle"){
                    busy=true;report=nil;message=""
                    Task{
                        defer{busy=false}
                        do{report=try await Task.detached(priority:.utility){try PerformanceProbe.run()}.value}
                        catch{message=error.localizedDescription}
                    }
                }.disabled(busy)
                if busy{ProgressView("Executando teste")}
                if !message.isEmpty{Text(message).foregroundStyle(.secondary)}
            }
            if let report{
                Section("Resultado neste aparelho"){
                    LabeledContent("Geração · mediana",value:seconds(report.medianGeneration))
                    LabeledContent("Gravação de 1.000 legendas",value:seconds(report.writeSeconds))
                    LabeledContent("Leitura de 1.000 legendas",value:seconds(report.readSeconds))
                    LabeledContent("Arquivo de teste",value:ByteCountFormatter.string(fromByteCount:Int64(report.bytes),countStyle:.file))
                    Text("O teste inclui carregamento do motor. Não mede fluidez da tela, bateria ou consumo máximo de memória.").font(.footnote).foregroundStyle(.secondary)
                }
            }
        }.navigationTitle("Desempenho")
    }
    private func seconds(_ value:Double)->String{value.formatted(.number.precision(.fractionLength(3)))+" s"}
}
