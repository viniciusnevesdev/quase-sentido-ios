# iOS 0.3.1 — revisão visual Liquid Glass
Pedido do usuário: controles mais arredondados, Liquid Glass real, aparência limpa e próxima de apps Apple. Referência: segmentados de nexo e extensão no iPhone.
- SwiftUI: GlassSegments com cápsulas, GlassEffectContainer e glassEffect(.regular.interactive()) na seleção, GlassGenerateButton com glassProminent, copiar com glass. APIs disponíveis no iOS 26+, alternativas para iOS 17–25; mantém deployment target 17.0.
- Navegação e abas continuam nativas, sem sobreposição customizada opaca; comportamento visual do sistema com SDK moderno. Conteúdo permanece em Form/List nativos, sem vidro excessivo. Cabeçalho simplificado, rodapé flutuante sem fundo opaco, menos divisórias, controles com altura mínima 44 pt, Dynamic Type e redução de movimento/transparência considerados.
- Mesmos valores de seleção, mesmas 12 versões de motor, estado e esquema de armazenamento, avaliações, catálogo, associações, rascunhos e laboratório. Nenhuma alteração criativa nesta versão.
- Manter bundle dev.quasesentido.ios para atualização via SideStore. Versão 0.3.1 build 4.
- SDK Xcode 26+ exigido na CI. Compilação não equivale a homologação visual; conferir iPhone em temas claro/escuro, teclado, rolagem, barra de abas, seleção, avaliação, acessibilidade, atualização sem perda de dados.
