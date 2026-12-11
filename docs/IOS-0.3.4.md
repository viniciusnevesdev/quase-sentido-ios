# 0.3.4 — restaurar interação de vidro aprovada
- Usuário preferiu explicitamente a animação Liquid Glass da primeira implementação (0.3.1, commit 542e023), não a do Picker nativo em 0.3.3.
- Restaurado exatamente o componente GlassSegments daquela revisão, incluindo GlassEffectContainer, GlassSelection e easeInOut 0,22s. Apenas dimensões compactadas: 30pt de seleção, 3pt de margem e título mais próximo; altura de acessibilidade preservada.
- Slider UIKit mantém thumb nativo e pontos claros abaixo. Antes a interface podia reter valores fracionários durante o arraste, embora o Binding fosse inteiro. Agora o toque é mapeado à posição real do thumb (inclusive direção inversa), arredondado e aplicado ao próprio UISlider durante o arraste e no término, sem animação de overshoot. Ações de acessibilidade avançam uma unidade. Verificação visual e gestual no iPhone necessária.
- Nenhuma alteração de motores, catálogos, histórico, avaliações ou CTA. Mantidos dois motores no IPA.
