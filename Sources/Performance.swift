import Foundation

struct PerformanceReport:Codable{
    let generationSeconds:[Double]
    let writeSeconds:Double
    let readSeconds:Double
    let bytes:Int
    var medianGeneration:Double{generationSeconds.sorted()[generationSeconds.count/2]}
}
enum PerformanceProbe{
    static func run()throws->PerformanceReport{
        let fm=FileManager.default
        let dir=fm.temporaryDirectory.appendingPathComponent("qs-performance-"+UUID().uuidString)
        try fm.createDirectory(at:dir,withIntermediateDirectories:true)
        defer{try? fm.removeItem(at:dir)}
        let input:[String:Any]=["modo":"profissional","procedimento":"Alongamento","formato":"amendoado","produtos":["Gel de teste"],"nexo":"medio","estilo":3,"extensao":"media","obrigatorios":["naturalidade"]]
        var times:[Double]=[]
        var sample:[[String:Any]]=[]
        for seed in [12345,67890,13579]{
            let start=ProcessInfo.processInfo.systemUptime
            let response=try NativeEngine.call("0.6.3","run",[input,[],seed,[],[]])
            times.append(ProcessInfo.processInfo.systemUptime-start)
            guard let rows=try JSONSerialization.jsonObject(with:Data(response.utf8)) as? [[String:Any]],rows.count==3 else{throw BackupError(message:"Teste de geração inválido.")}
            sample=rows
        }
        let inputJSON=String(decoding:try JSONSerialization.data(withJSONObject:input),as:UTF8.self)
        let samples=try sample.enumerated().map{i,row in
            CaptionEntry(engine:"0.6.3",text:row["texto"] as? String ?? "",raw:String(decoding:try JSONSerialization.data(withJSONObject:row),as:UTF8.self),input:inputJSON,option:i+1)
        }
        var state=StoredState()
        state.history=(0..<1000).map{i in
            var e=samples[i%samples.count];e.id=UUID();return e
        }
        let file=dir.appendingPathComponent("benchmark.json")
        var start=ProcessInfo.processInfo.systemUptime
        try StateDisk.write(state,to:file)
        let write=ProcessInfo.processInfo.systemUptime-start
        start=ProcessInfo.processInfo.systemUptime
        let restored=try StateDisk.read(file)
        let read=ProcessInfo.processInfo.systemUptime-start
        guard restored.history==state.history else{throw BackupError(message:"Teste de leitura não preservou o histórico.")}
        let size=(try fm.attributesOfItem(atPath:file.path)[.size] as? NSNumber)?.intValue ?? 0
        return PerformanceReport(generationSeconds:times,writeSeconds:write,readSeconds:read,bytes:size)
    }
}
