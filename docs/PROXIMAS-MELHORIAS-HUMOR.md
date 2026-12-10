# Quase Sentido — próximos requisitos de humor e avaliação

Solicitações do usuário de 09/12/2026, registradas depois de iniciar a compilação iOS 0.3.0.

## Sugestões criativas exportáveis
- Disponibilizar registro simples de ligação entre termos (origem, destino, relação opcional), mecanismo de humor, exemplo de legenda/raciocínio e sugestões livres.
- Permitir sugestões vinculadas à legenda avaliada e sugestões avulsas. Preservar campos opcionais e rascunhos, sem obrigar preenchimento de formulário longo.
- Incluir sugestões na exportação coletiva das avaliações, com categoria, texto, contexto e vínculo opcional à legenda/motor. Manter dados localmente e exportação explícita. Não tratar toda sugestão automaticamente como associação factual ou regra aprovada; distinguir dado criativo, preferência e avaliação.

## Humor prioritário
- Aprofundar a opção quase sem nexo, preservada como opção existente. Não limitar o motor a digressões coerentes: criar ausência de nexo deliberada, quebras de expectativa, falsas conclusões, descontinuidade de raciocínio e gramática absurda. Evitar apenas repetir frases vazias. Manter fatos, termos obrigatórios e menções literais fornecidos, sem inventar detalhes sobre o trabalho.
- Acrescentar ironia e sarcasmo como operadores criativos combináveis, inclusive ironia sobre o próprio texto, o narrador e objetos/conceitos. Evitar ofender clientes ou atribuir falhas não fornecidas a pessoas/marcas. Diferenciar sarcasmo de mera negatividade.
- Medir cada mecanismo separadamente; incluir exemplos e avaliação humana, testes com os três níveis de nexo, preservação de literais e diversidade de ideias. Não sacrificar o nível com nexo ao expandir o nonsense.

Estado: requisitos novos, ainda não implementados no build f62a042 da versão 0.3.0. A compilação já iniciada permanece independente. Próxima iteração deve incluir estas solicitações e validar no dispositivo.

## Regra fundamental de humor — não explicar a piada (decisão explícita do usuário)
- A graça deve resultar da interpretação subjetiva de quem lê, não de uma explicação acrescentada pelo narrador.
- Nunca resumir a digressão já realizada (por exemplo, informar ao final que começou falando de amêndoas e terminou falando de agricultura familiar); deixar o percurso acontecer no texto, sem narrar ou justificar sua própria mudança de assunto.
- Evitar comentários metalinguísticos redundantes que anunciam a piada, explicam o mecanismo, apontam a incoerência ou explicitam por que algo seria engraçado. Não acrescentar remates do tipo “olha onde eu fui parar” automaticamente.
- Preservar humor autorreferencial somente quando ele próprio for a piada, sem explicar um efeito humorístico anterior. Distinguir pseudológica deliberada de explicação didática da piada.
- Aplicar a regra em todos os níveis de nexo e mecanismos, inclusive ironia, sarcasmo, absurdo e digressão. Revisar aberturas, transições, conectores e remates; testar exemplos negativos e positivos. Manter metadados técnicos fora do texto gerado, disponíveis para avaliação/exportação.
- Exemplo ilustrativo (não gerado): “Formato amendoado. Considerando o tempo de cultivo de uma amendoeira, sou bastante favorável à agricultura familiar.” Sem frase posterior recapitulando a associação.
