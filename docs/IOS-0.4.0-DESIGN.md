# Redesign NATIVE/IPA — AppleUI v3.0.0
Base 0.3.9, iOS 17+, SDK 26+, SwiftUI/UIKit públicos. Referência: SK_AppleUI_261212_v3.0.0(1).zip, core/platform-routing.md, core/design.md, core/apple-design-playbook.md, native/README.md, native/design.md, native/apple-playbook.md, native/screens.md, native/validation.md e receitas CMP-001,006,012,034,040. Sem biblioteca/web/tokens CSS importados; motor JavaScriptCore é lógica de domínio, não UI.
## Evidência
Imagem real SimulatorAudit.png (0.3.9, run 48810987812): botão flutuante Gerar compete com tab bar e sobrepõe parte da avaliação; formulário e leitura compartilham uma tela, hierarquia repetida, material excessivo em ações de cópia.
## Decisões
- SCR-008, CMP-040/001: formulário nativo, título grande do sistema, rótulos persistentes, seções semânticas, produtos em linhas de lista com seleção visível (CMP-012). Ações Novo e Gerar na toolbar nativa (CMP-033/006); não exigir rolagem até o fim.
- CMP-034: resultado em destino de navegação próprio, aberto automaticamente após geração bem-sucedida, retorno mantém rascunho; últimas opções acessíveis por NavigationLink; regenerar no contexto do resultado. Sem botão flutuante sobre leitura.
- CMP-003/010: mecanismo e animação dos seletores preservados (apenas omite títulos repetidos); slider e ChipLayout byte a byte idênticos. Formatos rápidos e menu mantidos.
- CMP-007/004: ações de legenda simples, cópia/compartilhar/favorito/avaliação sem vidro decorativo; tab bar nativa preservada. Motivos compactos sem glass, checkmark visível. Histórico/favoritos em listas agrupadas, estado de busca vazio específico; ajustes com textos redundantes reduzidos.
- Dados, backups, motores, regras criativas, associação, bundle ID preservados.
## Rubrica UX-01–08 (inspeção antes de CI)
UX-01 PASS inspeção: ação principal e resultados separados. UX-02 PASS inspeção: voltar, rascunho e histórico mantidos; confirmação Novo. UX-03 PASS inspeção: nenhuma nova permissão nem remoção de dados. UX-04 NT: navegação e botões. UX-05 NT: Dynamic Type e VoiceOver; alvo de toque nos controles de linha e layout adaptativo mantidos. UX-06 NT: gerar acessível na toolbar, retorno direto, produtos visíveis, avaliar facilidade física. UX-07 FAIL 0.3.9 por imagem; 0.4.0 NT até evidência visual e testes. UX-08 NT até avaliação visual e física.
## Validação
CI nativo com regressão completa e relatório de execução; capturas reais do formulário e resultados claro/escuro. Captura estática não mede gesto, animação, acessibilidade ou satisfação. Não publicar novo IPA antes de validar os testes e inspecionar imagens. Não alegar iPhone físico sem evidência.
