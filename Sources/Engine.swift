import Foundation
import JavaScriptCore

struct EngineFailure: LocalizedError {
    var message: String
    var errorDescription: String? { message }
}
enum NativeEngine {
    static let versions = ["0.6.2","0.6.1","0.6.0","0.5.5","0.5.3","0.5.1","0.5.0","0.4.0","0.3.1","0.3.0","0.2.0","0.1.0","original"]
    static func call(_ version: String, _ method: String, _ arguments: [Any], resources: URL = Bundle.main.resourceURL!) throws -> String {
        guard versions.contains(version) else { throw EngineFailure(message: "Motor desconhecido.") }
        guard let context = JSContext() else { throw EngineFailure(message: "JavaScriptCore indisponível.") }
        var failure: String?
        context.exceptionHandler = { _, exception in
            failure = exception?.toString() ?? "Erro no motor de texto."
        }
        let url = resources.appendingPathComponent("engine-\(version).js")
        context.evaluateScript(try String(contentsOf: url, encoding: .utf8), withSourceURL: url)
        if let failure { throw EngineFailure(message: failure) }
        guard let engine = context.objectForKeyedSubscript("QS"),
              let result = engine.invokeMethod(method, withArguments: arguments) else {
            throw EngineFailure(message: "Resposta do motor indisponível.")
        }
        if let failure { throw EngineFailure(message: failure) }
        guard !result.isUndefined, !result.isNull, let string = result.toString() else {
            throw EngineFailure(message: "Resposta inválida do motor.")
        }
        return string
    }
    static func object<T: Encodable>(_ value: T) throws -> Any {
        try JSONSerialization.jsonObject(with: JSONEncoder().encode(value), options: [.fragmentsAllowed])
    }
}
