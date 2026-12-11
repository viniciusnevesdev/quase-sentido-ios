import Foundation
import JavaScriptCore

struct EngineFailure: LocalizedError {
    var message: String
    var errorDescription: String? { message }
}
enum NativeEngine {
    static let versions = ["0.6.3","0.5.5"]
    static func call(_ version: String, _ method: String, _ arguments: [Any], resources: URL = Bundle.main.resourceURL!) throws -> String {
        try callMany(version,[(method,arguments)],resources:resources)[0]
    }
    // Isolate each independent operation, but load the bundle only once for
    // a related group (e.g. validating both product and shape catalogs).
    static func callMany(_ version:String,_ calls:[(String,[Any])],resources:URL=Bundle.main.resourceURL!)throws->[String]{
        guard versions.contains(version) else { throw EngineFailure(message: "Motor desconhecido.") }
        guard let context=JSContext() else {throw EngineFailure(message:"JavaScriptCore indisponível.")}
        var failure:String?
        context.exceptionHandler={_,exception in failure=exception?.toString() ?? "Erro no motor de texto."}
        let url=resources.appendingPathComponent("engine-\(version).js")
        context.evaluateScript(try String(contentsOf:url,encoding:.utf8),withSourceURL:url)
        if let failure{throw EngineFailure(message:failure)}
        guard let engine=context.objectForKeyedSubscript("QS"),!engine.isUndefined,!engine.isNull else{throw EngineFailure(message:"Motor de texto indisponível.")}
        return try calls.map{method,arguments in
            guard let result=engine.invokeMethod(method,withArguments:arguments) else{throw EngineFailure(message:"Resposta do motor indisponível.")}
            if let failure{throw EngineFailure(message:failure)}
            guard !result.isUndefined,!result.isNull,let string=result.toString() else{throw EngineFailure(message:"Resposta inválida do motor.")}
            return string
        }
    }
    static func object<T: Encodable>(_ value: T) throws -> Any {
        try JSONSerialization.jsonObject(with: JSONEncoder().encode(value), options: [.fragmentsAllowed])
    }
}
