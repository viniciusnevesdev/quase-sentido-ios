# Quase Sentido iOS — 0.1.0
Aplicativo nativo SwiftUI, sem WebView. Motores locais JavaScriptCore, sem IA, serviços ou rede em tempo de uso.
## Motores e fontes
10 motores: original, 0.1.0, 0.2.0, 0.3.0, 0.3.1, 0.4.0, 0.5.0, 0.5.1, 0.5.3, 0.5.5. Matriz V0.0.10 enviada e V0.0.16 encontrada no Linux. Engines/origins.json contém hashes dos arquivos importados. Original: extração do gerador puro do HTML, HTML original arquivado no mesmo diretório. Os motores experimentais são copiados sem alterações; o adaptador agrupa três resultados quando a versão não tem gerarVariacoes. Controle de geração por versão; motor histórico original tem estilo/tema próprios e não possui garantias modernas de fidelidade e pontuação. Motor 0.5.5 como padrão. Campos cor, efeito, acabamento protegidos como literais. Nenhuma alteração ao PWA existente.
## Funcionalidades
Geração de três opções; seleção de produtos e formatos; editor de catálogo; intensidade/nexo/estilo conforme versão; palavras ou texto-base; termos obrigatórios; até cinco menções; histórico/favoritos; cópia e compartilhamento nativos; avaliação JSON; associações pessoais com importação/exportação compatível com PWA Beta 0.1.5; glossário; armazenamento JSON local com gravação atômica. Histórico de variação separado por motor. Sem importação automática do histórico do PWA (sandbox separado). Nenhum catálogo inventado. A qualidade do humor continua sujeita à avaliação humana.
## Validação
npm ci; npm run bundle; npm test. Os arquivos empacotados em Resources são recursos executáveis localmente. Workflow manual testa no Node e no JavaScriptCore macOS antes de compilar SwiftUI com SDK iOS. O IPA ad-hoc precisa de assinatura pelo SideStore e teste no iPhone. O ícone reaproveita o arquivo do PWA, sem criar identidade visual definitiva. Design nativo do sistema, Dynamic Type e claro/escuro.
## Custos e publicação
Não publicar o código privado nem iniciar jobs cobrados sem autorização. Repositório independente do PWA.

## Experimental iOS 0.2.0
Motor 0.6.0 opcional, preservando dez motores e dados locais. Base lexical derivada de OpenWN-PT / OMW 1.4, Princeton WordNet 3.0 e FrequencyWords pt_br 2018. Consulte Engines/0.6.0/lexicon/ e licenças nos recursos. O motor não é um LLM; associações lexicais não são interpretação universal. Testes documentados em Engines/0.6.0. Instalações existentes preservam a seleção anterior; escolha 0.6.0 em Ajustes.

## iOS 0.3.0 experimental
- Avaliações de um toque, motivos/correção/observação opcionais, exportação coletiva JSON. Registros locais independentes do limite do histórico de legendas.
- Motor 0.6.1: reclassificação limitada de candidatos válidos a partir das avaliações do 0.6.0/0.6.1; erros factuais não são preferências. Opção de desligar aprendizado ou apagar avaliações. Mantidos 11 motores anteriores.
- Laboratório semântico: NLContextualEmbedding em português, download opcional de assets Apple, comparação por cosseno de vetores médios. Ainda não altera geração nem pressupõe compatibilidade do aparelho. IA generativa local não incorporada.
- Interface nativa: título e hierarquia, CTA fixo com material, termos obrigatórios visíveis, auto-scroll de resultados, cartões e ações de avaliação. Revisão visual no dispositivo pendente.
- Catálogos, associações e importação: rascunhos por editor, preservação de input não validado, backup atômico separado, mensagem por linha/caractere, cópia e descarte explícito. Troca opcional de separadores com espaços, nunca hífens internos. Validação original mantida para todos os motores; nomes com caracteres incompatíveis continuam sinalizados. Não recuperar retroativamente edições perdidas antes desta versão.
- Testes: npm test (12 motores), node Tests/feedback.mjs, teste Swift de rascunhos no workflow. Migração com campos de avaliações opcionais; seleção prévia de motor preservada. Não publicar avaliações reais, exportar somente por ação explícita.
