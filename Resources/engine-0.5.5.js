(() => {
  // Engines/0.5.5/entrada.mjs
  var EntradaInvalida = class extends Error {
    constructor(campo2, mensagem) {
      super(mensagem);
      this.name = "EntradaInvalida";
      this.campo = campo2;
    }
  };
  function recusar(campo2, motivo) {
    throw new EntradaInvalida(campo2, motivo);
  }
  var hifens = new Set("livre-se proponha-se lembre-se prepare-se divirta-se sinta-se cuide-se bem-estar segunda-feira ter\xE7a-feira quarta-feira quinta-feira sexta-feira guarda-chuva arco-\xEDris micro-ondas anti-inflamat\xF3rio rec\xE9m-feito rec\xE9m-feita diga-me conte-me ajude-me faz-se trata-se d\xE1-se pode-se deve-se considera-se cor-de-rosa azul-claro verde-escuro rosa-claro rosa-choque".split(" "));
  function pontuacaoValida(texto) {
    if (typeof texto !== "string") return false;
    const resto = texto.replace(
      /[\p{L}\p{M}\p{N}_]+(?:-[\p{L}\p{M}\p{N}_]+)+/gu,
      (palavra) => hifens.has(palavra.normalize("NFC").toLocaleLowerCase("pt-BR")) ? "" : palavra
    );
    return !/[\p{Dash}\p{Pd}\u00ad\u2043\u2500\u2501\u2e43\u2796]/u.test(resto);
  }
  function campo(v, nome) {
    if (v == null) return "";
    if (typeof v !== "string") recusar(nome, "Informe texto em " + nome + ".");
    const s = v.trim();
    if (s.length > 1500 || /[\p{Cc}\p{Cf}]/u.test(s.replace(/[\n\t]/g, ""))) recusar(nome, "Revise o tamanho e os caracteres de controle em " + nome + ".");
    if (!pontuacaoValida(s)) recusar(nome, "Tra\xE7o ou h\xEDfen n\xE3o reconhecido em " + nome + ". Confira a grafia original.");
    return s;
  }
  function listaEntrada(v, nome, max = 50) {
    if (v == null) return [];
    if (!Array.isArray(v) || v.length > max) recusar(nome, "Informe at\xE9 " + max + " itens em " + nome + ".");
    return [...new Set(v.map((s) => campo(s, nome)).filter(Boolean))];
  }
  var perfil = /^@[A-Za-z0-9_](?:[A-Za-z0-9_.]{0,28}[A-Za-z0-9_])?$/;
  var literais = (d) => [d.procedimento, d.formato, ...d.produtos, d.textoBase, ...d.palavras, ...d.obrigatorios, ...d.mencoes].filter(Boolean);
  var contas = (s) => s.match(/(?<![\p{L}\p{N}_.@])@[\w]+(?:\.[\w]+)*/gu) ?? [];
  var dobrar = (s) => s.normalize("NFC").toLocaleLowerCase("pt-BR");
  var formas = ["quadrado", "oval", "redondo", "amendoado", "bailarina", "stiletto"];
  function conflitos(d) {
    const fatos = [...d.produtos, d.formato, d.procedimento].filter(Boolean).map(dobrar);
    const declaracoes = [["textoBase", [d.textoBase]], ["obrigatorios", d.obrigatorios], ["palavras", d.palavras], ["procedimento", [d.procedimento]]];
    const polaridade = /* @__PURE__ */ new Map();
    for (const [nome, lista] of declaracoes) {
      for (const s of lista.flatMap((x) => dobrar(x).split(/[.!?;\n]+/u))) {
        const m = s.trim().match(/^(?:eu )?(não |nunca |jamais )?((?:quero|vou|pretendo|gosto|usei|escolhi|fiz) .+)$/u);
        if (!m) continue;
        const sinal = Boolean(m[1]);
        if (polaridade.has(m[2]) && polaridade.get(m[2]) !== sinal) recusar(nome, "H\xE1 declara\xE7\xF5es com sentidos opostos. Confira a inten\xE7\xE3o.");
        polaridade.set(m[2], sinal);
      }
      for (const frase of lista.map(dobrar)) {
        for (const m of frase.matchAll(/(?:^|[^\p{L}])(?:sem|não (?:usei|utilizei|apliquei|fiz|escolhi)|não foi usado|não foi usado o|nunca usei)\s+(?:(?:o|a|os|as|nenhum|nenhuma)\s+)?([^.,!?;\n]+)/gu)) {
          const alvo = m[1].split(/\s+(?:mas|porque|neste|nesta|hoje|e com)\b/)[0].trim();
          if (/^(?:só|somente|apenas)\s/u.test(alvo)) continue;
          const contem = (a, b) => (" " + a + " ").includes(" " + b + " ");
          if (fatos.some((f) => !(nome === "procedimento" && f === frase) && (contem(f, alvo) || contem(alvo, f)))) recusar(nome, "H\xE1 uma nega\xE7\xE3o que conflita com a sele\xE7\xE3o profissional. Confira os campos.");
        }
        const forma = frase.match(new RegExp("(?:formato (?:final )?(?:foi |ficou |\xE9 )?(?:o )?)(quadrado|oval|redondo|amendoado|bailarina|stiletto)(?!\\p{L})", "u"));
        const negada = forma && /(?:não (?:fiz|escolhi|usei)|sem) (?:o )?$/u.test(frase.slice(0, forma.index));
        if (forma && !negada && formas.includes(dobrar(d.formato)) && forma[1] !== dobrar(d.formato))
          recusar(nome, "O formato citado diverge do formato selecionado. Confira os campos.");
      }
    }
  }
  function preparar(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) recusar("entrada", "Entrada inv\xE1lida.");
    const { modo = "pessoal", intensidade = 3, extensao = "media" } = input;
    if (!["profissional", "pessoal", "mensagem"].includes(modo)) recusar("modo", "Modo desconhecido.");
    if (!Number.isInteger(intensidade) || intensidade < 1 || intensidade > 5) recusar("intensidade", "Escolha de 1 a 5.");
    if (!["curta", "media", "longa"].includes(extensao)) recusar("extensao", "Extens\xE3o desconhecida.");
    const d = { modo, intensidade, extensao };
    for (const k3 of ["procedimento", "formato", "textoBase"]) d[k3] = campo(input[k3], k3);
    for (const k3 of ["produtos", "obrigatorios", "palavras"]) d[k3] = listaEntrada(input[k3], k3);
    d.mencoes = [...new Set(listaEntrada(input.mencoes, "mencoes", 5).map((x) => x.startsWith("@") ? x : "@" + x))];
    if (d.mencoes.some((x) => !perfil.test(x) || x.includes(".."))) recusar("mencoes", "Confira o nome de cada perfil.");
    if (d.modo !== "profissional" && (d.formato || d.procedimento || d.produtos.length)) recusar("modo", "Use o modo profissional para informar dados do trabalho.");
    if (d.textoBase && d.palavras.length) recusar("textoBase", "Escolha entre palavras e texto-base.");
    if (new Set(literais(d).flatMap(contas)).size > 5) recusar("mencoes", "H\xE1 mais de cinco contas nos campos.");
    conflitos(d);
    return d;
  }
  function incluiLiteral(texto, valor) {
    const palavra = /[\p{L}\p{N}\p{M}_]/u;
    let inicio = 0;
    while (inicio <= texto.length) {
      const i = texto.indexOf(valor, inicio);
      if (i < 0) return false;
      const fim3 = i + valor.length;
      if (!(palavra.test(valor[0]) && i > 0 && palavra.test(texto[i - 1])) && !(palavra.test(valor.at(-1)) && fim3 < texto.length && palavra.test(texto[fim3]))) return true;
      inicio = i + 1;
    }
    return false;
  }
  function verificar(texto, d) {
    const pontuacao = pontuacaoValida(texto);
    const s = typeof texto === "string" ? texto : "";
    const presentes = new Set(contas(s)), esperadas = new Set(literais(d).flatMap(contas));
    const ausentes = literais(d).filter((v) => !incluiLiteral(s, v) || d.mencoes.includes(v) && !presentes.has(v));
    const extras2 = [...presentes].filter((x) => !esperadas.has(x));
    return { ok: !!s.trim() && pontuacao && !ausentes.length && !extras2.length, ausentes, pontuacao, extras: extras2 };
  }
  var validar = (texto, input) => verificar(texto, preparar(input));

  // Engines/0.5.5/contextos.mjs
  var unir = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " e " + a.at(-1);
  var fim = (s) => /[.!?…][”"')\]]?$/u.test(s) ? s : s + ".";
  var aspas = (s) => "\u201C" + s + "\u201D";
  var chave = (s) => s.normalize("NFC").toLocaleLowerCase("pt-BR");
  var formas2 = /* @__PURE__ */ new Set(["quadrado", "oval", "redondo", "amendoado", "bailarina", "stiletto"]);
  function foco(id, linha, nome, genero, plural, cenas2 = []) {
    const artigo = (genero === "f" ? "a" : "o") + (plural ? "s" : "");
    const pron = (genero === "f" ? "ela" : "ele") + (plural ? "s" : "");
    return {
      id,
      linha,
      nome,
      sujeito: artigo + " " + nome,
      de: "d" + artigo + " " + nome,
      pron,
      ser: plural ? "s\xE3o" : "\xE9",
      aparecer: plural ? "aparecem" : "aparece",
      cenas: cenas2
    };
  }
  var cena = (ideia, mecanismo, pergunta, resposta, volta) => ({ ideia, mecanismo, pergunta, resposta, volta });
  var F = "falsa_explicacao";
  var C = "circularidade";
  var T = "confusao_temporal";
  var P = "falsa_profundidade";
  var R = "redundancia";
  var V = "conclusao_vazia";
  var S = "repeticao_semantica";
  function cenasForma(v) {
    const s = [
      cena("alternativa", F, "E se eu tivesse escolhido outro formato?", "A\xED eu precisava mudar essa parte da legenda.", "Justo a parte do formato."),
      cena("prova", C, "Como \xE9 que eu sei qual foi o formato?", "Fui conferir na parte em que eu digo qual foi.", "Confere com o que eu escrevi."),
      cena("limite", P, "At\xE9 onde vai o formato?", "At\xE9 onde come\xE7a o que j\xE1 fica de fora dele.", "Por dentro desse limite cabe o formato inteiro."),
      cena("ordem", T, "O formato vem antes ou depois da explica\xE7\xE3o?", "Aqui eu j\xE1 disse o formato e ainda estou na explica\xE7\xE3o.", "Ent\xE3o pelo menos aqui veio antes.")
    ];
    if (chave(v) === "quadrado") s.push(cena("exclusao", F, "Por que quadrado?", "\xC9 que redondo explicaria muito bem outro formato.", "E a explica\xE7\xE3o era deste aqui."));
    if (chave(v) === "oval") s.push(cena("escala", P, "Quanto de oval coube no formato?", "Coube o suficiente pra eu chamar de oval.", "Mais precis\xE3o que isso j\xE1 \xE9 outra legenda."));
    return s;
  }
  function cenasPalavra(p) {
    const k3 = chave(p);
    if (k3 === "caf\xE9") return [
      cena("ordem", T, "Quando \xE9 que come\xE7a o depois do caf\xE9?", "Antes do caf\xE9 eu garanto que n\xE3o.", "Essa parte ainda \xE9 o antes."),
      cena("exclusao", F, "D\xE1 pra tirar o caf\xE9 do assunto?", "D\xE1, mas a\xED eu teria que arrumar outro assunto pra p\xF4r no lugar do caf\xE9.", "Por economia de assunto, fica o caf\xE9."),
      cena("unidade", R, "Quantos caf\xE9s cabem na palavra caf\xE9?", "Escrevi uma vez e j\xE1 deu um caf\xE9 inteiro de conversa.", "Pra falar de outro eu teria que continuar.")
    ];
    if (k3 === "sof\xE1" || k3 === "pregui\xE7a") return [
      cena("esforco", F, "Pra que levantar essa quest\xE3o?", "S\xF3 de pensar no verbo levantar eu j\xE1 prefiro deixar a quest\xE3o onde est\xE1.", "Ali\xE1s, ela estava t\xE3o bem ali."),
      cena("medida", P, "Qual \xE9 a medida do descanso?", "Eu ia calcular, mas a\xED entrava trabalho na conta.", "A conta pode descansar tamb\xE9m.")
    ];
    if (k3 === "domingo" || k3 === "s\xE1bado") return [cena("ordem", T, "D\xE1 pra adiantar o fim de semana?", "At\xE9 d\xE1 pra falar dele antes. J\xE1 o dia s\xF3 chega no dia.", "No calend\xE1rio isso funciona toda vez.")];
    if (k3 === "astrol\xE1bio") return [cena("orientacao", C, "Ser\xE1 que d\xE1 pra orientar a conversa por um astrol\xE1bio?", "D\xE1 pelo menos pra apontar onde a conversa come\xE7ou.", "Olha o astrol\xE1bio ali de novo.")];
    if (k3 === "mar\xE9") return [cena("escala", P, "At\xE9 onde vai uma conversa sobre mar\xE9?", "Se eu disser que depende da altura, a conversa j\xE1 ganhou profundidade.", "De conversa, pelo menos.")];
    if (k3 === "chuva" || k3 === "guarda-chuva") return [cena("hipotese", F, "E se chover nessa legenda?", "Eu teria acertado em levantar a hip\xF3tese de chuva.", "Enquanto isso s\xF3 chove no exemplo.")];
    if (k3 === "saudade") return [cena("ausencia", P, "O que \xE9 que falta pra explicar a saudade?", "Justamente a parte que faz falta.", "Se n\xE3o fizesse falta, eu precisava de outra explica\xE7\xE3o.")];
    return [];
  }
  function cenasBase(s) {
    const k3 = chave(s).replace(/[.!…]+$/u, "");
    if (/^(?:hoje )?(?:eu )?não (?:vou sair(?: de casa)?|quero (?:ir à festa(?: amanhã)?|sair))$/u.test(k3))
      return [
        cena("escopo", F, "A parte do n\xE3o ficou clara?", "Se eu tirar o n\xE3o, j\xE1 estou dizendo outra coisa.", "E a\xED j\xE1 n\xE3o \xE9 o que eu disse."),
        cena("ordem", T, "Precisa confirmar outra vez?", "Se eu confirmar de novo, o que muda \xE9 o n\xFAmero de confirma\xE7\xF5es.", "A resposta continua na primeira frase.")
      ];
    if (/^(?:eu )?(?:tô|estou) com sono$/u.test(k3)) return [cena("esforco", F, "Vale a pena explicar o sono?", "Vale at\xE9 a hora em que explicar come\xE7a a tirar o sono.", "A\xED eu teria que refazer a explica\xE7\xE3o.")];
    if (/\?$/.test(s)) return [cena("resposta", V, "E a resposta?", "Se eu j\xE1 tivesse respondido, a pergunta teria companhia.", "Por enquanto ela vai assim mesmo.")];
    if (new RegExp("(?:^|[^\\p{L}])(?:n\xE3o|nunca|jamais|sem)(?!\\p{L})", "u").test(k3)) return [cena("escopo", F, "E se eu disser o contr\xE1rio?", "A\xED \xE9 bem capaz de sair o contr\xE1rio do que eu quis dizer.", "Por via das d\xFAvidas fica do jeito que eu disse.")];
    return [];
  }
  function contextos(d) {
    const a = [];
    if (d.textoBase) a.push(foco("base", fim(d.textoBase), "frase", "f", false, cenasBase(d.textoBase)));
    if (d.procedimento) a.push(foco("procedimento", fim("O procedimento foi " + d.procedimento), "procedimento", "m", false, [
      cena("fim", S, "Quando \xE9 que d\xE1 pra dizer que acabou?", "Na hora em que o que faltava fazer passa a ser o que foi feito.", "O acabamento tem muito a ver com esse acabar."),
      cena("troca", F, "E se eu der outro nome ao procedimento?", "Muda com uma facilidade enorme o nome que eu dei.", "Pra mudar o procedimento, j\xE1 seria outro procedimento."),
      cena("recorte", P, "Qual parte do trabalho est\xE1 na legenda?", "Em palavras, a parte que eu contei.", "O resto n\xE3o coube justamente porque eu n\xE3o contei.")
    ]));
    if (d.formato) a.push(foco("formato", fim(formas2.has(chave(d.formato)) ? "O formato ficou " + d.formato : "O formato foi " + aspas(d.formato)), "formato", "m", false, cenasForma(d.formato)));
    if (d.produtos.length) {
      const n2 = d.produtos.length, plural = n2 > 1;
      a.push(foco("produtos", fim("Usei " + unir(d.produtos)), plural ? "produtos" : "produto", "m", plural, [
        cena("unidade", R, "Se eu contar de novo, muda a quantidade?", "S\xF3 muda a quantidade de vezes que eu contei.", "Na segunda contagem j\xE1 s\xE3o duas contagens."),
        cena("escopo", F, "Cabe mais um nome nessa lista?", "Caber no texto at\xE9 cabe. Ter sido usado j\xE1 \xE9 outro crit\xE9rio.", "Fiquei com o segundo crit\xE9rio."),
        cena("ordem", T, "Onde termina a lista do que usei?", "Logo depois do \xFAltimo nome. Antes dele eu ainda estava listando.", "Foi por isso que eu parei ali.")
      ]));
    }
    if (d.palavras.length) {
      const palavras = d.palavras, junta2 = unir(palavras.map(aspas)), n2 = palavras.length;
      a.push(foco("palavras", fim(n2 === 1 ? "O assunto \xE9 " + junta2 : "Entre " + junta2 + ", j\xE1 tenho por onde come\xE7ar"), n2 === 1 ? "assunto" : "palavras", n2 === 1 ? "m" : "f", n2 > 1, [
        ...palavras.flatMap(cenasPalavra),
        cena("troca", F, "E se eu trocasse " + aspas(palavras[0]) + " por outra palavra?", "Eu teria uma novidade enorme. Outra palavra.", "A novidade toda estaria na troca."),
        cena("recorte", V, "Quanto desse assunto cabe aqui?", "Pelo menos a parte que j\xE1 coube.", "O espa\xE7o que sobrou eu gastei explicando isso."),
        ...n2 > 1 ? [cena("ordem", T, "Qual dessas palavras vem primeiro?", "Na ordem em que eu contei, foi " + aspas(palavras[0]) + ".", "Se eu contar do outro lado, j\xE1 come\xE7a diferente.")] : []
      ]));
    }
    if (d.obrigatorios.length) a.push(foco("termos", "", "trecho", "m", false));
    if (!a.length) {
      const msg = d.modo === "mensagem", pro = d.modo === "profissional";
      a.push(foco(
        "vazio",
        msg ? "Tenho uma coisa pra te dizer." : pro ? "Sobre a legenda das unhas." : "Sobre essa foto.",
        msg ? "recado" : "legenda",
        msg ? "m" : "f",
        false,
        [
          cena("ausencia", P, msg ? "Posso mandar s\xF3 a parte importante?" : "E se eu deixar a foto falar?", msg ? "Posso. S\xF3 falta decidir qual parte eu mando." : "Nesse caso esta frase j\xE1 est\xE1 falando por cima.", "Era pra ser bem mais simples."),
          ...msg ? [
            cena("destino", F, "Pra quem era esse recado?", "Se chegou at\xE9 voc\xEA, j\xE1 temos uma pista razo\xE1vel.", "Se voc\xEA reler, a pista chega de novo."),
            cena("ordem", T, "Ser\xE1 que voc\xEA leu isso antes de eu escrever?", "Se conseguiu, me avisa antes que eu termine.", "Agora j\xE1 vai ter que ser depois."),
            cena("resposta", V, "Precisa responder?", "Se a resposta for s\xF3 pra dizer que leu, voc\xEA j\xE1 fez a parte de ler.", "Eu \xE9 que ainda estou na parte de escrever."),
            cena("escala", R, "Cabe um recado curto aqui?", "Cabia at\xE9 eu ocupar o lugar dele perguntando se cabia.", "Agora s\xF3 cabe a explica\xE7\xE3o comprida.")
          ] : [],
          cena("recorte", P, "E o espa\xE7o que sobrou?", "Dava pra deixar em branco. Achei importante ocupar esse espa\xE7o pra avisar.", "Agora sobrou menos."),
          cena("unidade", S, "Vale uma segunda leitura?", "Se voc\xEA ler de novo, j\xE1 garantiu pelo menos a parte da segunda leitura.", "A primeira foi de ensaio pra segunda."),
          cena("distancia", C, "At\xE9 onde eu queria chegar?", "At\xE9 aqui j\xE1 serve. Mais longe eu teria que continuar.", "Continuei s\xF3 pra ter certeza.")
        ]
      ));
    }
    return a;
  }

  // Engines/0.5.5/profissional-050.mjs
  var k = (s) => s.normalize("NFD").replace(new RegExp("\\p{M}", "gu"), "").toLocaleLowerCase("pt-BR").trim();
  var P2 = (id, m, nucleo, volta, fecho2, desvio) => ({ id, m, nucleo, volta, fecho: fecho2, desvio });
  var bancos = {
    quadrado: [
      P2("cantos", "falsa_explicacao", ["O quadrado tem uma certa facilidade com cantos.", "O quadrado leva muito a s\xE9rio essa quest\xE3o de ter cantos."], ["\xC9 uma caracter\xEDstica que o redondo n\xE3o chegou a adquirir.", "N\xE3o por falta de espa\xE7o, mas por uma quest\xE3o de formato mesmo."], ["O redondo, inclusive, n\xE3o tem onde guardar um canto.", "Se ganhasse um canto, j\xE1 come\xE7aria a ter problemas de identidade."], ["\xC9 um diferencial bastante geom\xE9trico.", "N\xE3o chega a ser uma quest\xE3o de personalidade, embora pare\xE7a."]),
      P2("reta", "circularidade", ["No quadrado, a linha reta tem a vantagem de poder continuar reta at\xE9 chegar a hora de mudar de ideia.", "O quadrado resolve as mudan\xE7as de dire\xE7\xE3o sem precisar fazer uma curva inteira."], ["A mudan\xE7a acontece justamente no canto.", "\xC9 uma maneira bastante direta de chegar a outro lado."], ["Por isso o assunto n\xE3o precisa dar tantas voltas.", "A volta toda acaba sendo feita em linha reta, por partes."], ["Considerando que uma linha reta nem sempre pretende continuar na mesma dire\xE7\xE3o.", "O curioso \xE9 que seguir reto nem sempre significa seguir em frente."]),
      P2("geometria", "falsa_profundidade", ["A diferen\xE7a entre o quadrado e o redondo parece pequena at\xE9 a gente chegar na parte em que um deles tem canto.", "\xC9 curioso como o quadrado consegue ser t\xE3o diferente de um c\xEDrculo sem precisar sair muito do assunto de geometria."], ["O canto resolve boa parte dessa diferen\xE7a.", "No c\xEDrculo, essa parte fica por conta da curva."], ["Cada um desenvolveu o pr\xF3prio jeito de fazer a volta.", "A geometria continua sendo a mesma, s\xF3 mudou a forma."], ["Se a gente for olhar por outro \xE2ngulo, literalmente vai encontrar outro \xE2ngulo.", "N\xE3o \xE9 exatamente um problema de conviv\xEAncia entre as formas."]),
      P2("contorno", "repeticao_semantica", ["O contorno do quadrado tem um jeito muito particular de contornar sem precisar arredondar.", "O interessante do quadrado \xE9 que a volta n\xE3o precisa ser redonda pra ser uma volta."], ["A gente d\xE1 a volta e continua falando de quadrado.", "A curva n\xE3o \xE9 requisito pra voltar ao ponto de partida."], ["Uma volta quadrada ainda \xE9 uma volta.", "O ponto de partida n\xE3o precisa saber por onde a gente voltou."], ["\xC9 uma diferen\xE7a entre contornar e fazer curva.", "O nome da volta n\xE3o obriga o formato a mudar."])
    ],
    oval: [
      P2("curva", "falsa_explicacao", ["O oval tem essa facilidade de mudar de dire\xE7\xE3o sem precisar marcar a hora da mudan\xE7a.", "No oval, uma curva consegue passar pra outra sem que seja necess\xE1rio fazer uma reuni\xE3o no meio."], ["A transi\xE7\xE3o fica por conta da pr\xF3pria curva.", "N\xE3o existe um canto encarregado de avisar."], ["No fim, a volta acontece mesmo sem esse aviso.", "O percurso inteiro continua pertencendo ao mesmo contorno."], ["Se houvesse um canto para organizar isso, j\xE1 seria outra proposta geom\xE9trica.", "\xC9 uma quest\xE3o de continuidade, mais do que de pontualidade."]),
      P2("eixo", "falsa_profundidade", ["O oval tem bastante afinidade com o redondo, s\xF3 que n\xE3o trata todas as dire\xE7\xF5es com a mesma igualdade.", "O oval lembra um c\xEDrculo que decidiu dar um pouco mais de espa\xE7o pra uma dire\xE7\xE3o do que pra outra."], ["A diferen\xE7a \xE9 uma quest\xE3o de propor\xE7\xE3o.", "N\xE3o precisa deixar de ter curva pra fazer essa distin\xE7\xE3o."], ["O c\xEDrculo n\xE3o precisa tomar isso como uma cr\xEDtica.", "Ainda d\xE1 pra fazer a volta inteira sem conflito."], ["Aparentemente as duas dire\xE7\xF5es entraram em acordo.", "N\xE3o \xE9 uma prefer\xEAncia pessoal da geometria."]),
      P2("canto", "redundancia", ["O formato oval economiza bastante na parte dos cantos, principalmente por n\xE3o precisar deles.", "Uma vantagem do oval \xE9 que n\xE3o tem canto pra ficar procurando no contorno."], ["A procura pode terminar antes de come\xE7ar.", "N\xE3o \xE9 falta de aten\xE7\xE3o de quem procura."], ["Nesse caso, n\xE3o encontrar \xE9 encontrar a resposta.", "O que falta \xE9 justamente o que n\xE3o faz falta."], ["Se algu\xE9m encontrasse um canto, a quest\xE3o seria bem diferente.", "\xC9 uma aus\xEAncia com bastante fun\xE7\xE3o."])
    ],
    redondo: [
      P2("volta", "circularidade", ["O redondo \xE9 muito competente nessa quest\xE3o de dar a volta sem mudar de assunto.", "No redondo, d\xE1 pra voltar ao come\xE7o sem necessariamente passar por um canto."], ["\xC9 uma volta inteira, n\xE3o uma cole\xE7\xE3o de mudan\xE7as bruscas de dire\xE7\xE3o.", "O pr\xF3prio contorno d\xE1 conta do percurso."], ["E o come\xE7o continua sendo come\xE7o quando a gente volta.", "A volta n\xE3o precisa apresentar os cantos que n\xE3o teve."], ["A vantagem \xE9 que n\xE3o precisa decidir em que esquina virar.", "Existe uma certa economia de decis\xF5es geom\xE9tricas."]),
      P2("ausencia", "falsa_explicacao", ["O redondo n\xE3o tem muita experi\xEAncia com cantos, o que nesse caso \xE9 uma qualifica\xE7\xE3o.", "O redondo tem uma rela\xE7\xE3o bastante tranquila com a aus\xEAncia de cantos."], ["N\xE3o precisa desenvolver essa habilidade pra funcionar como redondo.", "\xC9 justamente por n\xE3o ter que j\xE1 atende \xE0 proposta da forma."], ["Se desenvolvesse um canto, perderia parte do curr\xEDculo de redondo.", "A falta de canto n\xE3o \xE9 uma falta que precisa ser corrigida."], ["N\xE3o \xE9 uma quest\xE3o de aperfei\xE7oamento profissional.", "H\xE1 compet\xEAncias que dependem de n\xE3o ter outras."])
    ],
    amendoado: [
      P2("nome", "falsa_profundidade", ["O amendoado \xE9 uma demonstra\xE7\xE3o de que o nome de um formato pode ter rela\xE7\xE3o com uma am\xEAndoa sem precisar entrar na quest\xE3o aliment\xEDcia.", "O amendoado pegou emprestada uma ideia de forma da am\xEAndoa, n\xE3o necessariamente o restante das responsabilidades dela."], ["A semelhan\xE7a fica na geometria.", "A parte que interessa \xE9 o contorno."], ["O nome j\xE1 faz a refer\xEAncia sem precisar trazer o resto.", "Uma refer\xEAncia \xE9 suficiente pra entender a forma."], ["\xC9 bom separar o que \xE9 nome do que \xE9 ingrediente.", "A associa\xE7\xE3o termina antes de chegar ao assunto culin\xE1rio."]),
      P2("curvas", "falsa_explicacao", ["No amendoado, as curvas t\xEAm um destino em comum, embora n\xE3o precisem chegar por caminhos iguais.", "O amendoado resolve a quest\xE3o das curvas com um estreitamento que n\xE3o precisa virar uma discuss\xE3o sobre cantos."], ["A dire\xE7\xE3o faz parte da forma.", "O contorno consegue convergir sem abandonar a curva."], ["O ponto de encontro n\xE3o precisa ser um canto quadrado.", "O formato termina onde a pr\xF3pria forma termina."], ["Converg\xEAncia \xE9 uma palavra bastante grande pra uma coisa que vai estreitando.", "N\xE3o \xE9 necess\xE1rio transformar toda aproxima\xE7\xE3o em encontro brusco."])
    ],
    bailarina: [
      P2("nome", "falsa_explicacao", ["O formato bailarina tem um nome que j\xE1 desenvolveu a parte art\xEDstica sem precisar desenvolver a parte de dan\xE7ar.", "A bailarina tem uma rela\xE7\xE3o com a dan\xE7a que pode ficar perfeitamente resolvida s\xF3 na quest\xE3o do nome."], ["O nome faz uma associa\xE7\xE3o de forma, n\xE3o uma exig\xEAncia de coreografia.", "O contorno \xE9 a parte que interessa nessa compara\xE7\xE3o."], ["N\xE3o h\xE1 necessidade de ensaiar a geometria.", "A refer\xEAncia j\xE1 cumpriu a fun\xE7\xE3o dela sem sair do lugar."], ["Seria uma exig\xEAncia bastante incomum para um formato.", "\xC9 uma \xE1rea em que o nome tem mais mobilidade que o contorno."]),
      P2("ponta", "circularidade", ["A bailarina consegue estreitar o contorno sem necessariamente terminar numa ponta.", "O curioso da bailarina \xE9 que afunilar e acabar em ponta n\xE3o s\xE3o exatamente a mesma decis\xE3o."], ["A extremidade resolve essa diferen\xE7a.", "\xC9 poss\xEDvel ir afinando e ainda terminar de outro jeito."], ["O final da forma explica por que ela n\xE3o precisou ir at\xE9 uma ponta.", "O formato pode acabar antes de acabar em ponta."], ["A dire\xE7\xE3o das laterais e a forma do fim t\xEAm responsabilidades diferentes.", "\xC9 uma esp\xE9cie de acordo entre o caminho e a chegada."])
    ],
    stiletto: [
      P2("ponta", "falsa_explicacao", ["O stiletto tem uma forma bastante objetiva nessa quest\xE3o de chegar ao ponto.", "O stiletto entende a express\xE3o chegar ao ponto de um jeito um pouco mais geom\xE9trico."], ["A dire\xE7\xE3o do contorno j\xE1 d\xE1 uma pista do destino.", "As laterais t\xEAm uma certa afinidade com o mesmo ponto."], ["\xC9 uma conclus\xE3o que faz sentido at\xE9 sem explica\xE7\xE3o.", "Chegar ao ponto, nesse caso, \xE9 literalmente a quest\xE3o do formato."], ["N\xE3o que o contorno tenha necessariamente pressa.", "Existe um sentido figurado que aqui ganhou uma forma bem concreta."])
    ],
    nude: [
      P2("discricao", "falsa_profundidade", ["O nude tem uma tarefa delicada: ser discreto sem desaparecer do assunto.", "A discri\xE7\xE3o do nude s\xF3 pode ser apreciada quando algu\xE9m consegue notar que ela existe.", "O nude \xE9 uma dessas cores que precisam aparecer um pouco pra cumprir a fun\xE7\xE3o de aparecer pouco."], ["Se passasse completamente despercebido, ficaria dif\xEDcil reconhecer justamente a discri\xE7\xE3o.", "A aten\xE7\xE3o, nesse caso, n\xE3o precisa ser muita, mas precisa existir.", "Existe uma diferen\xE7a entre n\xE3o chamar muita aten\xE7\xE3o e n\xE3o ser visto."], ["\xC9 uma forma bastante discreta de ter presen\xE7a.", "At\xE9 pra perceber a aus\xEAncia de exagero precisa ter alguma coisa pra perceber.", "A discri\xE7\xE3o n\xE3o precisa chegar ao ponto de esconder a pr\xF3pria discri\xE7\xE3o."], ["N\xE3o que toda discri\xE7\xE3o precise de divulga\xE7\xE3o.", "\xC9 uma quest\xE3o visual que acaba tendo uma pequena quest\xE3o de publicidade.", "A cor n\xE3o precisa anunciar que \xE9 discreta pra gente perceber."]),
      P2("presenca", "circularidade", ["O nude tem essa rela\xE7\xE3o interessante com a ideia de aparecer sem fazer da apari\xE7\xE3o um acontecimento.", "A presen\xE7a do nude pode ser justamente a parte que n\xE3o pede tanta aten\xE7\xE3o."], ["A ideia de pouca aten\xE7\xE3o continua dependendo de algum olhar.", "N\xE3o aparecer muito ainda \xE9 uma maneira de aparecer."], ["Se n\xE3o aparecesse nada, a conversa j\xE1 seria sobre outra coisa.", "O discreto continua presente mesmo quando a presen\xE7a \xE9 discreta."], ["\xC9 diferente de uma cor que resolveu n\xE3o comparecer.", "O equil\xEDbrio n\xE3o exige que a cor saia de cena."]),
      P2("nome", "falsa_explicacao", ["Nude \xE9 um nome curioso pra uma cor que pode estar presente justamente pra dar uma ideia de menos presen\xE7a.", "O nome nude n\xE3o obriga a cor a deixar de ser cor."], ["A rela\xE7\xE3o \xE9 com a apar\xEAncia, n\xE3o com a inexist\xEAncia.", "O nome pode sugerir uma coisa sem eliminar a outra."], ["Ainda \xE9 uma cor, inclusive na parte em que parece pouca cor.", "\xC9 perfeitamente poss\xEDvel ter presen\xE7a sem fazer quest\xE3o de ocupar tudo."], ["\xC9 uma discuss\xE3o entre o nome e o efeito visual, n\xE3o um contrato de aus\xEAncia.", "A palavra tem uma certa liberdade em rela\xE7\xE3o ao que representa."])
    ],
    brilho: [
      P2("reflexo", "falsa_explicacao", ["O brilho tem um talento natural pra chamar aten\xE7\xE3o, mesmo quando n\xE3o foi contratado pra essa fun\xE7\xE3o.", "A quest\xE3o do brilho \xE9 que ele n\xE3o precisa fazer muito esfor\xE7o pra se tornar assunto quando encontra luz.", "O brilho tem bastante experi\xEAncia em se destacar, embora isso dependa de uma coisa que vem de fora dele: a luz."], ["O reflexo \xE9 uma \xE1rea em que ele costuma trabalhar muito bem.", "N\xE3o \xE9 exatamente uma quest\xE3o de querer aparecer, \xE9 uma quest\xE3o de refletir."], ["A luz acaba participando da conversa sem precisar ser apresentada.", "Sem luz, essa habilidade fica numa situa\xE7\xE3o bastante te\xF3rica."], ["D\xE1 pra separar a vontade de aparecer da propriedade de aparecer.", "O brilho n\xE3o precisa ter uma inten\xE7\xE3o pra ter esse efeito."]),
      P2("ofuscar", "falsa_profundidade", ["\xC9 interessante pedir discri\xE7\xE3o ao brilho, considerando que chamar aten\xE7\xE3o \xE9 uma \xE1rea em que ele tem bastante experi\xEAncia.", "Existe uma diferen\xE7a entre real\xE7ar e ofuscar que o brilho, dependendo da luz, consegue atravessar com muita facilidade."], ["N\xE3o necessariamente por falta de educa\xE7\xE3o, mas por uma quest\xE3o de reflexo.", "\xC9 uma responsabilidade que acaba sendo dividida com a luz."], ["A inten\xE7\xE3o pode ser discreta mesmo quando a propriedade n\xE3o \xE9.", "O brilho n\xE3o precisa pedir licen\xE7a pra continuar sendo brilho."], ["A discuss\xE3o n\xE3o \xE9 exatamente comportamental.", "\xC9 curioso atribuir boas maneiras a uma propriedade visual."])
    ],
    naturalidade: [
      P2("aparencia", "falsa_explicacao", ["O curioso da naturalidade \xE9 que parecer simples e ser simples de fazer s\xE3o duas coisas que n\xE3o precisam acontecer juntas.", "A naturalidade tem essa vantagem de poder dar a impress\xE3o de pouco esfor\xE7o sem informar quanto esfor\xE7o houve.", "Parecer natural \xE9 uma coisa; acontecer naturalmente j\xE1 \xE9 uma quest\xE3o completamente diferente."], ["Uma dessas coisas \xE9 apar\xEAncia, a outra \xE9 processo.", "O resultado n\xE3o vem com um demonstrativo de quanto trabalho deu."], ["\xC0s vezes a parte menos evidente \xE9 justamente a parte do processo.", "O natural pode ser uma apar\xEAncia sem ser uma explica\xE7\xE3o de como aconteceu."], ["\xC9 uma diferen\xE7a que n\xE3o necessariamente aparece naquilo que a gente v\xEA.", "N\xE3o d\xE1 pra tirar uma conclus\xE3o sobre o trabalho s\xF3 pela apar\xEAncia de facilidade."]),
      P2("simplicidade", "circularidade", ["A naturalidade tem uma maneira bastante natural de n\xE3o explicar como chegou a parecer natural.", "O natural n\xE3o necessariamente precisa acontecer sozinho pra ficar com apar\xEAncia de natural."], ["A palavra descreve uma apar\xEAncia e n\xE3o precisa fazer um relat\xF3rio do processo.", "O caminho at\xE9 uma apar\xEAncia simples pode n\xE3o ter a mesma simplicidade."], ["\xC9 perfeitamente poss\xEDvel que a simplicidade esteja s\xF3 na chegada.", "A apar\xEAncia continua sendo natural sem precisar contar tudo que aconteceu."], ["Se a apar\xEAncia contasse o processo inteiro, seria outra forma de informa\xE7\xE3o.", "Existe uma diferen\xE7a entre o resultado e a explica\xE7\xE3o dele."])
    ],
    minimalismo: [
      P2("ausencia", "falsa_profundidade", ["O minimalismo tem essa capacidade de transformar a aus\xEAncia de uma coisa numa caracter\xEDstica daquilo que est\xE1 presente.", "No minimalismo, o detalhe que n\xE3o est\xE1 l\xE1 pode fazer diferen\xE7a justamente por n\xE3o estar."], ["\xC9 uma forma de valorizar algo sem necessariamente colocar mais alguma coisa.", "A aus\xEAncia acaba tendo uma fun\xE7\xE3o sem precisar ocupar espa\xE7o."], ["Se a gente acrescentasse o que falta, talvez faltasse justamente a aus\xEAncia.", "Nesse caso, deixar de acrescentar tamb\xE9m acrescenta alguma coisa \xE0 ideia."], ["\xC9 uma quest\xE3o de espa\xE7o que n\xE3o precisa ser preenchida pra existir.", "N\xE3o se trata de contar os detalhes que poderiam estar presentes."]),
      P2("menos", "redundancia", ["No minimalismo, menos tem a vantagem de continuar sendo menos sem precisar ser diminu\xEDdo outra vez.", "O interessante de falar em poucos detalhes \xE9 que aumentar a quantidade pra explicar os poucos detalhes n\xE3o melhora a parte dos poucos."], ["A quantidade \xE9 justamente uma parte da proposta.", "A explica\xE7\xE3o pode crescer sem que os detalhes precisem crescer junto."], ["A ideia de menos n\xE3o precisa de mais detalhes pra ser menos.", "A diferen\xE7a est\xE1 no que fica, n\xE3o na lista do que poderia ficar."], ["Existe uma certa contradi\xE7\xE3o em detalhar demais a aus\xEAncia de detalhes.", "\xC9 poss\xEDvel falar muito sobre ter pouco."])
    ],
    acabamento: [
      P2("fim", "confusao_temporal", ["O acabamento tem uma rela\xE7\xE3o muito pr\xF3xima com o fim, embora o fim s\xF3 possa chegar depois de acabar o acabamento.", "O acabamento ocupa um lugar curioso no processo: \xE9 a parte de acabar que ainda precisa ser feita.", "Antes de acabar o acabamento, ainda n\xE3o d\xE1 pra considerar acabada a parte de acabar."], ["O nome j\xE1 aponta pra conclus\xE3o, mas a conclus\xE3o precisa esperar.", "Enquanto essa parte acontece, o final ainda est\xE1 um pouco no futuro."], ["A \xFAltima etapa s\xF3 vira a \xFAltima depois que deixa de ser etapa em andamento.", "A parte que faltava acabar \xE9 justamente a que d\xE1 sentido ao nome."], ["\xC9 uma pequena diferen\xE7a entre chamar uma etapa de final e ela j\xE1 ter terminado.", "A palavra parece anunciar o fim um pouco antes da hora."]),
      P2("detalhes", "falsa_explicacao", ["O acabamento tem essa responsabilidade de cuidar dos detalhes que impedem o final de ser final.", "\xC9 curioso como a \xFAltima parte de um processo ainda consegue ter outras partes dentro dela."], ["Os detalhes podem ter uma import\xE2ncia maior do que o tamanho deles.", "O nome da etapa n\xE3o elimina o que ainda precisa acontecer dentro dela."], ["No fim, a diferen\xE7a entre faltar pouco e n\xE3o faltar nada pode ser bem pequena e bem importante.", "O final n\xE3o precisa ser grande pra ser decisivo."], ["\xC9 uma quest\xE3o em que tamanho e import\xE2ncia n\xE3o precisam concordar.", "O \xFAltimo detalhe n\xE3o tem obriga\xE7\xE3o de ser o menor."])
    ],
    alongamento: [
      P2("comprimento", "falsa_explicacao", ["A ideia de alongamento tem uma vantagem bastante objetiva: existe uma rela\xE7\xE3o direta entre alongar e o comprimento.", "No alongamento, aumentar o comprimento e aumentar a quantidade de unhas s\xE3o quest\xF5es que n\xE3o precisam ter nenhuma rela\xE7\xE3o."], ["\xC9 a dimens\xE3o que muda, n\xE3o necessariamente a quantidade.", "O nome fala de uma mudan\xE7a de extens\xE3o."], ["O comprimento pode crescer sem que a contagem precise crescer junto.", "O assunto continua sendo o tamanho, inclusive depois de alongar."], ["Tem uma diferen\xE7a entre ter mais de uma coisa e ter uma coisa maior.", "A matem\xE1tica dessas duas situa\xE7\xF5es n\xE3o precisa ser a mesma."]),
      P2("antes", "confusao_temporal", ["O alongamento tem uma rela\xE7\xE3o interessante com o antes, porque o comprimento de depois n\xE3o pode ser comparado com ele mesmo antes de existir.", "A palavra alongamento j\xE1 cont\xE9m uma pequena previs\xE3o sobre o que acontece com o comprimento, sem precisar informar o n\xFAmero."], ["A compara\xE7\xE3o depende de dois momentos diferentes.", "O antes e o depois t\xEAm responsabilidades distintas na compara\xE7\xE3o."], ["O comprimento de antes continua sendo a refer\xEAncia mesmo quando j\xE1 passou.", "O nome explica a dire\xE7\xE3o da mudan\xE7a, n\xE3o necessariamente a medida."], ["N\xE3o \xE9 uma quest\xE3o de fazer o tempo ficar mais comprido.", "A expectativa de comprimento n\xE3o \xE9 uma medida de tempo."])
    ],
    manutencao: [
      P2("mudanca", "falsa_explicacao", ["Manuten\xE7\xE3o \xE9 uma ideia interessante: existe uma s\xE9rie de coisas que podem precisar mudar justamente pra outra coisa continuar.", "Manuten\xE7\xE3o tem uma rela\xE7\xE3o curiosa com mudan\xE7a, porque nem toda mudan\xE7a \xE9 feita com a inten\xE7\xE3o de mudar o resultado."], ["Manter n\xE3o significa necessariamente deixar tudo exatamente onde estava.", "\xC0s vezes a perman\xEAncia depende de algum tipo de interven\xE7\xE3o."], ["A mudan\xE7a pode ser justamente o que permite continuar.", "O que fica pode depender do que n\xE3o ficou igual."], ["\xC9 uma diferen\xE7a entre permanecer e permanecer sem fazer nada.", "O nome parece falar de continuidade, mas a continuidade pode ter bastante movimento."]),
      P2("tempo", "confusao_temporal", ["A manuten\xE7\xE3o existe numa \xE1rea em que o tempo continua passando mesmo quando a inten\xE7\xE3o \xE9 manter alguma coisa.", "Manter ao longo do tempo n\xE3o significa manter o pr\xF3prio tempo, o que facilita um pouco a compreens\xE3o da manuten\xE7\xE3o."], ["O tempo n\xE3o precisa parar pra alguma coisa permanecer.", "A perman\xEAncia e a passagem do tempo podem acontecer juntas."], ["O que se mant\xE9m n\xE3o precisa impedir que o rel\xF3gio continue funcionando.", "O tempo segue em frente e o sentido de manter continua o mesmo."], ["S\xE3o duas formas diferentes de continuidade.", "\xC9 poss\xEDvel acompanhar uma mudan\xE7a sem precisar fazer o tempo voltar."])
    ],
    esmatacao: [
      P2("cor", "falsa_explicacao", ["A esmalta\xE7\xE3o tem essa rela\xE7\xE3o com a cor que n\xE3o exige que a palavra cor venha com uma explica\xE7\xE3o da cor.", "O interessante da esmalta\xE7\xE3o \xE9 a diferen\xE7a entre o nome do procedimento e o nome de uma cor."], ["Um descreve o que se faz, o outro descreve uma caracter\xEDstica visual.", "N\xE3o \xE9 preciso que as duas palavras sejam iguais pra estarem no mesmo assunto."], ["A cor n\xE3o precisa mudar o nome do procedimento pra fazer parte dele.", "O procedimento pode continuar tendo o mesmo nome com cores diferentes."], ["S\xE3o responsabilidades diferentes dentro da mesma conversa.", "O nome de uma coisa n\xE3o precisa tomar conta de todas as outras."])
    ],
    gel: [
      P2("nome", "falsa_profundidade", ["O gel tem essa particularidade de ser uma palavra pequena para uma coisa que pode fazer parte de um procedimento bem maior.", "\xC9 interessante como a palavra gel resolve rapidamente o nome de um material, mas n\xE3o resolve sozinha a quest\xE3o do procedimento."], ["Material e procedimento n\xE3o t\xEAm a mesma fun\xE7\xE3o.", "O nome do material n\xE3o precisa explicar tudo que pode ser feito com ele."], ["Saber de que material estamos falando n\xE3o \xE9 a mesma coisa que descrever cada etapa.", "Uma palavra pode ser curta sem que o assunto inteiro seja curto."], ["Existe uma diferen\xE7a entre o nome e tudo que cabe no assunto desse nome.", "N\xE3o \xE9 uma competi\xE7\xE3o de tamanho entre o material e a explica\xE7\xE3o."])
    ],
    transparencia: [
      P2("visivel", "falsa_explicacao", ["A transpar\xEAncia tem uma rela\xE7\xE3o curiosa com presen\xE7a, porque pode deixar outra coisa vis\xEDvel sem deixar de estar ali.", "A transpar\xEAncia consegue participar de uma apar\xEAncia sem necessariamente esconder o que est\xE1 por tr\xE1s."], ["Ver atrav\xE9s n\xE3o \xE9 o mesmo que n\xE3o haver nada.", "A visibilidade n\xE3o precisa pertencer a uma \xFAnica coisa."], ["\xC9 uma forma de presen\xE7a que n\xE3o exige bloquear as demais.", "O que \xE9 transparente n\xE3o perde a exist\xEAncia por deixar outra coisa aparecer."], ["\xC9 uma quest\xE3o de apar\xEAncia, n\xE3o de comparecimento.", "N\xE3o se trata de algo que saiu de cena s\xF3 porque \xE9 poss\xEDvel ver al\xE9m."])
    ],
    unhas: [
      P2("plural", "falsa_explicacao", ["Unhas t\xEAm essa particularidade de fazer parte de um conjunto sem deixar de ser unidades individuais.", "\xC9 interessante que uma unha pode estar do lado de outra sem precisar ter exatamente a mesma personalidade geom\xE9trica."], ["A rela\xE7\xE3o entre conjunto e unidade n\xE3o exige que uma deixe de ser uma.", "Cada uma continua sendo unha mesmo quando a conversa passa pro plural."], ["O conjunto n\xE3o precisa eliminar a exist\xEAncia de cada parte.", "\xC9 poss\xEDvel falar das unhas sem transformar todas numa unha s\xF3."], ["\xC9 uma quest\xE3o de plural, n\xE3o de fus\xE3o.", "A quantidade muda a palavra sem precisar mudar a natureza da coisa."]),
      P2("detalhes", "falsa_profundidade", ["Em unhas, \xE9 curioso como um detalhe pequeno pode continuar pequeno mesmo quando a import\xE2ncia dele aumenta.", "O tamanho de um detalhe n\xE3o \xE9 necessariamente o tamanho da diferen\xE7a que ele pode fazer."], ["As duas medidas n\xE3o precisam acompanhar uma \xE0 outra.", "\xC9 uma diferen\xE7a entre dimens\xE3o e import\xE2ncia."], ["O pequeno pode continuar sendo pequeno e ainda assim fazer uma diferen\xE7a grande.", "A import\xE2ncia n\xE3o exige que o detalhe cres\xE7a."], ["N\xE3o \xE9 uma quest\xE3o de aumentar fisicamente o detalhe.", "A palavra pequeno n\xE3o precisa descrever a relev\xE2ncia."])
    ],
    produtos: [
      P2("selecionar", "falsa_explicacao", ["Existe uma diferen\xE7a entre um produto que existe e um produto que foi usado.", "O fato de um produto poder ser usado n\xE3o significa que ele j\xE1 participou de algum procedimento."], ["A exist\xEAncia e a utiliza\xE7\xE3o s\xE3o crit\xE9rios diferentes.", "Uma possibilidade n\xE3o \xE9 exatamente um acontecimento."], ["\xC9 por isso que a lista do que foi usado n\xE3o precisa conter tudo que existe.", "O que n\xE3o entrou no procedimento n\xE3o precisa entrar na categoria de utilizado."], ["\xC9 uma distin\xE7\xE3o bastante pr\xE1tica pra qualquer lista de materiais.", "O produto n\xE3o precisa ser eliminado do mundo s\xF3 porque n\xE3o foi selecionado."])
    ]
  };
  function topicos(d) {
    const s = /* @__PURE__ */ new Set();
    const shape = k(d.formato);
    if (["quadrado", "oval", "redondo", "amendoado", "bailarina", "stiletto"].includes(shape)) s.add(shape);
    const proc = k(d.procedimento);
    if (/^alongamento(?: em gel| de unhas| com gel)?$/.test(proc)) s.add("alongamento");
    if (/^manutencao(?: de alongamento| de unhas| em gel)?$/.test(proc)) s.add("manutencao");
    if (/^esmaltacao(?: em gel| tradicional)?$/.test(proc)) s.add("esmatacao");
    if (/^(?:banho de gel|blindagem em gel|alongamento em gel|esmaltacao em gel)$/.test(proc)) s.add("gel");
    const exact = /* @__PURE__ */ new Map([["nude", "nude"], ["esmalte nude", "nude"], ["esmalte em gel nude", "nude"], ["brilho", "brilho"], ["extra brilho", "brilho"], ["top coat brilho", "brilho"], ["naturalidade", "naturalidade"], ["minimalismo", "minimalismo"], ["acabamento", "acabamento"], ["transparencia", "transparencia"], ["gel", "gel"], ["gel construtor", "gel"]]);
    for (const v of [...d.produtos, ...d.obrigatorios, ...d.palavras]) if (exact.has(k(v))) s.add(exact.get(k(v)));
    if (!s.size) s.add(d.produtos.length ? "produtos" : "unhas");
    return [...s];
  }
  function planos(d) {
    return topicos(d).flatMap((t) => bancos[t].map((p) => ({ ...p, tema: t, ideia: t + ":" + p.id })));
  }
  var totalPlanos = Object.values(bancos).reduce((n2, b) => n2 + b.length, 0);

  // Engines/0.5.5/repertorio-extra-050.mjs
  var extras = {
    quadrado: [
      ["canto3", "personificacao", "O quadrado \xE9 muito bom de esquina, uma \xE1rea em que o c\xEDrculo n\xE3o tem praticamente nenhuma atua\xE7\xE3o.", "A falta de atua\xE7\xE3o do c\xEDrculo nessa \xE1rea \xE9 uma quest\xE3o estrutural, n\xE3o curricular.", "A discuss\xE3o toda continua sendo sobre formato."],
      ["volta2", "jogo_palavras", "A gente pode at\xE9 dar uma volta no quadrado, s\xF3 n\xE3o d\xE1 pra exigir que ele fique redondo por causa disso.", "Uma volta \xE9 uma descri\xE7\xE3o do percurso, n\xE3o uma exig\xEAncia sobre a forma.", "O quadrado n\xE3o precisa se descaracterizar pra permitir a volta."],
      ["lado", "paradoxo", "O quadrado tem lados. A vantagem \xE9 que mesmo olhando por outro lado a gente continua encontrando lados.", "O problema seria achar que olhar de outro lado significa mudar o formato.", "O lado muda, o assunto n\xE3o."]
    ],
    oval: [
      ["curvas2", "personificacao", "O oval resolve muita coisa na base da curva, inclusive a parte em que n\xE3o existe uma esquina pra resolver.", "\xC9 um contorno que n\xE3o precisa marcar uma reuni\xE3o a cada mudan\xE7a de dire\xE7\xE3o.", "A continuidade d\xE1 conta da maior parte do trabalho."],
      ["circulo", "comparacao", "O oval e o redondo t\xEAm bastante coisa em comum, principalmente aquela parte em que nenhum dos dois precisa desenvolver cantos.", "A diferen\xE7a entre eles pode ficar tranquilamente por conta da propor\xE7\xE3o.", "A geometria n\xE3o exige que toda semelhan\xE7a seja igualdade."],
      ["eixo2", "jogo_palavras", "O oval tem um lado interessante. O curioso \xE9 que, nesse caso, o lado n\xE3o precisa ser uma reta.", "A palavra lado pode servir para indicar uma regi\xE3o sem exigir uma linha reta.", "A conversa pode continuar no mesmo formato."],
      ["contorno2", "circularidade", "No oval, a gente pode dar a volta inteira sem encontrar o momento exato em que deveria dobrar a esquina.", "N\xE3o \xE9 falta de localiza\xE7\xE3o, \xE9 que a esquina n\xE3o veio no formato.", "A volta continua sendo uma volta."]
    ],
    redondo: [
      ["esquina", "personificacao", "O redondo \xE9 p\xE9ssimo em fazer esquina, o que \xE9 uma qualidade excelente pra quem precisa ser redondo.", "Nesse caso, desenvolver a habilidade comprometeria a caracter\xEDstica.", "H\xE1 limita\xE7\xF5es que s\xE3o precisamente a especialidade."],
      ["curva2", "circularidade", "No redondo, mudar de dire\xE7\xE3o \xE9 uma coisa que acontece sem que exista um canto respons\xE1vel pela mudan\xE7a.", "A dire\xE7\xE3o muda ao longo do pr\xF3prio contorno.", "N\xE3o precisa ter uma esquina pra conseguir virar."],
      ["comeco", "paradoxo", "Uma das facilidades do redondo \xE9 poder chegar de volta ao come\xE7o, embora escolher onde come\xE7a j\xE1 seja outra quest\xE3o.", "O ponto de partida depende mais de onde a gente come\xE7a a olhar do que de uma indica\xE7\xE3o do pr\xF3prio formato.", "A forma continua redonda independentemente do come\xE7o."]
    ],
    amendoado: [
      ["culinaria", "jogo_palavras", "O amendoado resolveu a quest\xE3o da am\xEAndoa no formato, sem precisar transformar a discuss\xE3o em receita.", "A semelhan\xE7a geom\xE9trica n\xE3o exige os demais atributos da am\xEAndoa.", "A refer\xEAncia termina antes dos ingredientes."],
      ["ponta2", "personificacao", "O amendoado vai afinando sem precisar comunicar \xE0s curvas que elas foram dispensadas.", "As curvas continuam participando da forma at\xE9 a converg\xEAncia do contorno.", "A dire\xE7\xE3o pode mudar sem mudar a natureza da curva."],
      ["nome2", "paradoxo", "A parte interessante do amendoado \xE9 parecer com uma am\xEAndoa sem precisar ser uma am\xEAndoa, o que simplifica bastante a quest\xE3o.", "A refer\xEAncia s\xF3 precisa funcionar na parte que \xE9 formato.", "A semelhan\xE7a n\xE3o precisa se estender ao resto."]
    ],
    bailarina: [
      ["danca", "personificacao", "O formato bailarina j\xE1 tem a parte da refer\xEAncia \xE0 dan\xE7a resolvida sem precisar sair do lugar.", "O nome se movimenta mais do que a geometria nessa compara\xE7\xE3o.", "A forma n\xE3o depende de uma coreografia."],
      ["ponta2", "paradoxo", "A bailarina afunila, mas afunilar n\xE3o \xE9 necessariamente assumir o compromisso de terminar numa ponta.", "O caminho e o destino t\xEAm formas que podem ser diferentes.", "A extremidade explica a diferen\xE7a sem precisar alongar a explica\xE7\xE3o."],
      ["nome2", "jogo_palavras", "O formato bailarina tem uma certa rela\xE7\xE3o com a ponta, s\xF3 que a ponta n\xE3o \xE9 obrigada a interpretar isso literalmente.", "\xC9 uma associa\xE7\xE3o de forma, n\xE3o uma instru\xE7\xE3o de dan\xE7a.", "A refer\xEAncia continua funcionando sem precisar dan\xE7ar."]
    ],
    stiletto: [
      ["ponto2", "jogo_palavras", "O stiletto \xE9 bastante direto ao ponto, inclusive quando a quest\xE3o \xE9 literalmente a ponta.", "N\xE3o que ele tenha necessariamente pressa de chegar l\xE1.", "O ponto faz parte da forma, n\xE3o do hor\xE1rio."],
      ["objetivo", "personificacao", "O stiletto parece ter bastante clareza de onde quer chegar. Principalmente na parte em que as laterais v\xE3o chegando.", "A geometria consegue convergir sem precisar ter uma inten\xE7\xE3o pessoal.", "O destino est\xE1 no contorno."],
      ["ponta2", "paradoxo", "O stiletto tem uma ponta que \xE9 a parte mais pontual do assunto.", "N\xE3o se trata de pontualidade no sentido de cumprir um hor\xE1rio.", "\xC9 uma quest\xE3o de chegar ao ponto sem precisar olhar o rel\xF3gio."],
      ["direcao", "comparacao", "No stiletto, as laterais conseguem ir em dire\xE7\xE3o ao mesmo ponto sem que uma precise seguir o caminho da outra.", "Cada lado tem seu pr\xF3prio percurso at\xE9 a converg\xEAncia.", "Chegar junto n\xE3o precisa significar sair do mesmo lugar."]
    ],
    nude: [
      ["atencao", "personificacao", "O nude chama aten\xE7\xE3o de um jeito que n\xE3o exige que a aten\xE7\xE3o fique sabendo que foi chamada.", "O discreto pode ser notado sem transformar a apari\xE7\xE3o num evento.", "\xC9 uma chamada bastante discreta."],
      ["presenca3", "paradoxo", "O nude pode parecer pouca cor, o que n\xE3o significa que seja menos cor na parte em que \xE9 cor.", "A intensidade visual e a exist\xEAncia da cor n\xE3o s\xE3o a mesma informa\xE7\xE3o.", "A presen\xE7a n\xE3o precisa ser proporcional ao barulho."],
      ["discricao2", "jogo_palavras", "O nude \xE9 discreto, mas a discri\xE7\xE3o tamb\xE9m tem que dar uma aparecidinha pra gente perceber que ela compareceu.", "N\xE3o precisa divulgar a pr\xF3pria presen\xE7a em larga escala.", "J\xE1 \xE9 suficiente existir pra ser percebida."]
    ],
    brilho: [
      ["luz2", "personificacao", "O brilho \xE9 bastante dependente da luz pra exercer a fun\xE7\xE3o de n\xE3o passar despercebido.", "A luz participa da rela\xE7\xE3o sem precisar competir pelo cargo.", "O reflexo \xE9 uma atividade compartilhada."],
      ["reflexao", "jogo_palavras", "O brilho resolve a parte da reflex\xE3o sem precisar refletir sobre a parte de refletir.", "O pensamento e o reflexo n\xE3o t\xEAm a mesma fun\xE7\xE3o nesse caso.", "A luz n\xE3o precisa esperar uma conclus\xE3o filos\xF3fica."],
      ["discreto2", "paradoxo", "Pedir que o brilho apare\xE7a discretamente \xE9 uma quest\xE3o delicada, considerando que ele trabalha justamente com aparecer.", "A inten\xE7\xE3o de chamar pouca aten\xE7\xE3o pode conviver com uma propriedade que favorece o destaque.", "A educa\xE7\xE3o do brilho n\xE3o \xE9 exatamente uma quest\xE3o de comportamento."]
    ],
    naturalidade: [
      ["natural2", "paradoxo", "A naturalidade tem a vantagem de n\xE3o precisar mostrar tudo que pode ter sido necess\xE1rio pra parecer natural.", "A apar\xEAncia n\xE3o carrega necessariamente um hist\xF3rico do processo.", "O trabalho pode existir sem ficar vis\xEDvel como trabalho."],
      ["simplicidade2", "contraste", "Uma apar\xEAncia simples n\xE3o \xE9 obrigada a informar se foi simples chegar naquela apar\xEAncia.", "O que parece f\xE1cil e o que deu trabalho pertencem a duas informa\xE7\xF5es diferentes.", "A simplicidade pode ser s\xF3 uma caracter\xEDstica da chegada."],
      ["aparente", "jogo_palavras", "Parecer natural e ser natural s\xE3o coisas que parecem a mesma coisa, o que \xE9 bastante natural nessa quest\xE3o de parecer.", "A apar\xEAncia n\xE3o precisa resolver sozinha a origem da apar\xEAncia.", "O natural pode estar s\xF3 no efeito visual."]
    ],
    minimalismo: [
      ["vazio2", "paradoxo", "No minimalismo, o vazio precisa continuar vazio pra conseguir participar daquilo que n\xE3o est\xE1 cheio.", "Preencher o espa\xE7o s\xF3 pra mostrar que ele foi considerado mudaria sua fun\xE7\xE3o.", "\xC9 uma contribui\xE7\xE3o que depende de n\xE3o ocupar espa\xE7o."],
      ["detalhe2", "jogo_palavras", "No minimalismo, a quest\xE3o \xE9 valorizar os detalhes sem precisar entrar em muitos detalhes, principalmente os que n\xE3o est\xE3o l\xE1.", "O detalhamento da explica\xE7\xE3o n\xE3o precisa virar detalhamento visual.", "A quantidade pode permanecer baixa mesmo que o assunto cres\xE7a."],
      ["mais2", "circularidade", "Acrescentar mais alguma coisa pra valorizar o menos pode acabar diminuindo justamente a quantidade de menos.", "A aus\xEAncia faz parte da proposta mesmo sem ocupar um lugar pr\xF3prio.", "Nem toda contribui\xE7\xE3o precisa ser acrescentada."]
    ],
    acabamento: [
      ["final2", "jogo_palavras", "O acabamento \xE9 aquela parte de acabar que, enquanto n\xE3o acaba, impede o resto de ter acabado.", "O nome j\xE1 est\xE1 no final, mas a execu\xE7\xE3o ainda pode estar em andamento.", "S\xF3 depois \xE9 que o acabamento pode ocupar o passado."],
      ["ultimo", "paradoxo", "O \xFAltimo detalhe tem a vantagem de ser o \xFAltimo, mas isso s\xF3 d\xE1 pra saber depois que n\xE3o aparece mais nenhum detalhe.", "At\xE9 l\xE1, a posi\xE7\xE3o dele no final continua sendo uma previs\xE3o.", "O fim precisa confirmar que n\xE3o tinha mais nada depois."],
      ["fim2", "confusao_temporal", "Acabar o acabamento \xE9 curioso porque antes de acabar ainda existe justamente uma coisa que falta acabar: o acabamento.", "O nome n\xE3o tem como terminar o procedimento sozinho.", "A conclus\xE3o precisa esperar a parte conclusiva."]
    ],
    alongamento: [
      ["longo", "jogo_palavras", "Alongamento \xE9 uma quest\xE3o de comprimento, n\xE3o necessariamente uma quest\xE3o de prolongar a conversa sobre comprimento.", "O comprimento e a extens\xE3o da explica\xE7\xE3o s\xE3o dimens\xF5es diferentes.", "O assunto pode ser curto mesmo quando fala de algo maior."],
      ["quantidade2", "paradoxo", "Alongar n\xE3o \xE9 necessariamente ter mais unhas, \xE9 ter mais comprimento nas unhas que continuam sendo unhas.", "A quantidade e a dimens\xE3o podem seguir caminhos diferentes.", "D\xE1 pra aumentar uma sem precisar aumentar a outra."],
      ["tempo2", "confusao_temporal", "No alongamento, o comprimento de depois s\xF3 pode ser maior que o de antes depois que o depois come\xE7a a existir.", "Antes disso, a compara\xE7\xE3o ainda \xE9 uma expectativa.", "\xC9 uma diferen\xE7a de dimens\xE3o que depende de dois momentos."]
    ],
    manutencao: [
      ["manter2", "paradoxo", "A manuten\xE7\xE3o pode exigir mudan\xE7as justamente pra manter aquilo que n\xE3o era pra mudar.", "Manter e n\xE3o mexer n\xE3o s\xE3o necessariamente o mesmo procedimento.", "O que continua pode depender de alguma interven\xE7\xE3o."],
      ["tempo2", "confusao_temporal", "Manuten\xE7\xE3o tem essa quest\xE3o de manter ao longo do tempo, embora o tempo n\xE3o fa\xE7a muita manuten\xE7\xE3o na pr\xF3pria passagem.", "A continuidade n\xE3o precisa impedir o rel\xF3gio de continuar.", "O tempo passa e a ideia de manter permanece."],
      ["mesmo", "circularidade", "Manuten\xE7\xE3o n\xE3o significa que tudo precisa ficar igual, principalmente aquilo que precisa mudar pra continuar igual.", "A continuidade pode depender de uma a\xE7\xE3o diferente da imobilidade.", "O resultado pode ser mantido sem que todo o caminho fique parado."]
    ],
    esmatacao: [
      ["cor2", "jogo_palavras", "A esmalta\xE7\xE3o \xE9 um procedimento que tem uma rela\xE7\xE3o muito pr\xF3xima com esmalte, o que j\xE1 adianta bastante a parte da explica\xE7\xE3o.", "A cor e o nome do procedimento s\xE3o informa\xE7\xF5es distintas.", "A cor pode variar sem que o procedimento precise mudar de nome."],
      ["cor3", "paradoxo", "Na esmalta\xE7\xE3o, mudar a cor n\xE3o exige necessariamente mudar o nome de tudo que est\xE1 sendo feito.", "O procedimento e a propriedade visual podem ser descritos separadamente.", "O nome continua dando conta do procedimento."],
      ["nome2", "personificacao", "A cor tem bastante autonomia na esmalta\xE7\xE3o, principalmente na parte em que o procedimento n\xE3o precisa dizer qual \xE9 a cor.", "O nome de um procedimento n\xE3o cont\xE9m obrigatoriamente todas as caracter\xEDsticas do resultado.", "A cor pode responder pela pr\xF3pria cor."],
      ["aplicacao", "contraste", "A esmalta\xE7\xE3o pode ter v\xE1rias cores como possibilidades, mas possibilidade de cor n\xE3o \xE9 a mesma coisa que cor utilizada.", "Uma possibilidade n\xE3o precisa aparecer pra continuar sendo uma possibilidade.", "A sele\xE7\xE3o pertence ao que foi usado."]
    ],
    gel: [
      ["materiais", "paradoxo", "Gel \xE9 uma palavra bem curta pra um material que pode participar de um assunto bem mais comprido.", "O tamanho do nome n\xE3o descreve a quantidade de etapas do procedimento.", "A explica\xE7\xE3o n\xE3o precisa acompanhar o n\xFAmero de letras."],
      ["procedimento", "jogo_palavras", "Existe uma diferen\xE7a entre falar de gel e falar de tudo que se pode fazer com gel, principalmente na parte do tudo.", "O material n\xE3o \xE9 uma lista completa de procedimentos.", "O nome continua sendo gel mesmo que a conversa aumente."],
      ["nome3", "personificacao", "O gel n\xE3o precisa tomar conta de todas as etapas de um procedimento s\xF3 porque o nome dele aparece no nome do procedimento.", "Material e procedimento s\xE3o informa\xE7\xF5es que podem ter fun\xE7\xF5es distintas.", "O nome n\xE3o tem a responsabilidade de descrever o processo inteiro."],
      ["banho", "comparacao", "Quando o assunto \xE9 gel, saber o nome do material j\xE1 resolve a quest\xE3o do nome, n\xE3o necessariamente a quest\xE3o do que foi feito.", "O restante depende de qual procedimento est\xE1 em discuss\xE3o.", "N\xE3o d\xE1 pra fazer uma etapa acontecer s\xF3 com a palavra que d\xE1 nome ao material."]
    ],
    transparencia: [
      ["visivel2", "paradoxo", "A transpar\xEAncia pode aparecer justamente na parte em que deixa a gente ver atrav\xE9s dela.", "Ser vis\xEDvel e permitir que outra coisa seja vista n\xE3o s\xE3o fun\xE7\xF5es incompat\xEDveis.", "A presen\xE7a n\xE3o precisa impedir a vis\xE3o."],
      ["esconder", "personificacao", "A transpar\xEAncia n\xE3o tem muita voca\xE7\xE3o pra esconder as coisas, o que nesse caso \xE9 um ponto a favor.", "A aus\xEAncia de bloqueio faz parte da propriedade visual.", "Seria uma fun\xE7\xE3o curiosa exigir que ela deixasse de ser transparente."],
      ["atraves", "jogo_palavras", "Ver atrav\xE9s de algo n\xE3o significa que a coisa deixou de estar ali, principalmente na parte que a gente viu atrav\xE9s.", "A visibilidade pode envolver mais de uma camada.", "O que \xE9 transparente continua existindo sem precisar esconder o resto."],
      ["presenca2", "contraste", "A transpar\xEAncia tem essa possibilidade de ter presen\xE7a sem precisar monopolizar a apar\xEAncia.", "O que est\xE1 atr\xE1s pode continuar vis\xEDvel.", "A presen\xE7a de uma coisa n\xE3o exige que todas as outras desapare\xE7am."]
    ],
    unhas: [
      ["unidade2", "paradoxo", "\xC9 curioso como uma unha continua sendo uma unha, mesmo quando entra na categoria de unhas.", "A mudan\xE7a do singular pro plural n\xE3o precisa mudar a unidade.", "O conjunto n\xE3o substitui cada parte."],
      ["detalhes2", "contraste", "Um detalhe n\xE3o precisa aumentar de tamanho pra aumentar a diferen\xE7a que faz.", "Em unhas, a dimens\xE3o e a import\xE2ncia podem ser duas quest\xF5es diferentes.", "O pequeno pode continuar pequeno enquanto a relev\xE2ncia cresce."],
      ["conjunto", "personificacao", "As unhas podem formar um conjunto sem que cada unha precise abrir m\xE3o da pr\xF3pria individualidade.", "N\xE3o existe necessidade de fundir as partes pra falar do conjunto.", "A unidade continua participando do plural."],
      ["dedos", "jogo_palavras", "Uma coisa interessante sobre unhas \xE9 que o plural inclui cada uma das unhas que, individualmente, continuam sendo singular.", "A gram\xE1tica acompanha a quantidade sem mudar cada unidade.", "O singular continua existindo no plural."]
    ],
    produtos: [
      ["possibilidade", "paradoxo", "Um produto pode ser perfeitamente utiliz\xE1vel sem ter sido utilizado, principalmente quando ainda est\xE1 na parte da possibilidade.", "Possibilidade e acontecimento n\xE3o precisam ser a mesma coisa.", "S\xF3 o que foi usado entra na lista do que foi usado."],
      ["lista", "circularidade", "A lista dos produtos utilizados s\xF3 precisa dos produtos que passaram da possibilidade de utiliza\xE7\xE3o pra utiliza\xE7\xE3o.", "O que n\xE3o passou por essa parte ainda pode existir sem estar na lista.", "A sele\xE7\xE3o n\xE3o exige que todo produto poss\xEDvel tenha sido usado."],
      ["material", "contraste", "A quantidade de produtos que existem n\xE3o precisa ser a quantidade de produtos que foi utilizada.", "Uma lista de utiliza\xE7\xE3o n\xE3o \xE9 um invent\xE1rio universal.", "A exist\xEAncia n\xE3o obriga o produto a participar."],
      ["nomes", "jogo_palavras", "Ter um nome de produto na lista de produtos n\xE3o substitui a parte em que ele foi usado.", "O nome registra uma informa\xE7\xE3o, n\xE3o executa o procedimento.", "A lista s\xF3 precisa representar aquilo que aconteceu."]
    ]
  };

  // Engines/0.5.5/composicao-051.mjs
  var pick = (a, r) => a[Math.floor(r() * a.length)];
  var norm = (s) => s.normalize("NFC").toLocaleLowerCase("pt-BR").trim();
  var deaccent = (s) => norm(s).normalize("NFD").replace(new RegExp("\\p{M}", "gu"), "");
  var min = (s) => s ? s[0].toLocaleLowerCase("pt-BR") + s.slice(1) : s;
  var shapes = ["quadrado", "oval", "redondo", "amendoado", "bailarina", "stiletto"];
  var simples = (s) => !!s && !/[.!?;\n\r]/u.test(s) && s.length <= 160;
  var nameSafe = (s) => simples(s) && !/^(?:não|sem|talvez|se)\b/iu.test(s);
  var junta = (...p) => p.flat().filter(Boolean).join(" ");
  function encerrar(texto, d) {
    const presentes = new Set(contas(texto));
    const faltam = d.mencoes.filter((m) => !presentes.has(m));
    return texto + (faltam.length ? "\n\n" + faltam.join(" ") : "");
  }
  function componentes(d, r) {
    const p = unir(d.produtos);
    const forma = d.formato && pick([
      "O formato ficou " + d.formato + ".",
      "O formato escolhido foi " + d.formato + ".",
      "Desta vez, o formato \xE9 " + d.formato + ".",
      "Quanto ao formato, ficou " + d.formato + "."
    ], r);
    const proc = d.procedimento && pick([
      "O procedimento foi " + d.procedimento + ".",
      "Neste trabalho, fiz " + d.procedimento + ".",
      "De procedimento, foi " + d.procedimento + ".",
      "Aqui foi " + d.procedimento + "."
    ], r);
    const produtos2 = p && pick([
      "Usei " + p + ".",
      "Pra este trabalho, usei " + p + ".",
      "Neste caso, os produtos que usei foram " + p + ".",
      "O que usei aqui: " + p + ".",
      "De produtos, usei " + p + ".",
      "Pra fazer esse trabalho, utilizei " + p + "."
    ], r);
    return { forma, proc, produtos: produtos2, p };
  }
  function planosCompostos(d) {
    const f = d.formato, p = unir(d.produtos), proc = d.procedimento;
    const validF = nameSafe(f), validP = d.produtos.length && d.produtos.every(nameSafe);
    const sf = deaccent(f), nude = d.produtos.some((x) => ["nude", "esmalte nude", "esmalte em gel nude"].includes(deaccent(x)));
    const a = [];
    const add2 = (id, m, tema, curta, media, longa, ordem, abertura2) => a.push({ id, ideia: "composicao:" + id, m, tema, curta, media, longa, ordem, abertura: abertura2, forte: true, composto: true });
    const esfumado = [...d.palavras, ...d.obrigatorios].find((v) => /^(?:unha )?quadrada com esfumado$/iu.test(v));
    if (esfumado) {
      const v = esfumado;
      add2("esfumado_limites", "contraste", "quadrado", "\xC9 curioso essa quest\xE3o dos limites. Uma unha " + (v.startsWith("unha ") ? v.slice(5) : v) + " pode ter cantos definidos e deixar a cor sem saber direito onde uma acaba e a outra come\xE7a.", "A geometria resolveu a parte dos cantos. A cor pode cuidar da parte dela.", "Cada uma com os seus limites, quando for o caso de ter limite. ", [], "humor");
      add2("esfumado_cantos", "personificacao", "quadrado", "O quadrado \xE9 bem decidido quanto aos cantos. Aqui ficou " + v + ". A transi\xE7\xE3o da cor n\xE3o precisa ser t\xE3o decidida quanto a geometria.", "De certa forma, cada coisa ficou respons\xE1vel por uma parte.", "E a cor n\xE3o precisa fazer um curso de geometria por causa disso.", [], "forma");
      add2("esfumado_fecho", "ressalva", "quadrado", "O interessante de fazer uma coisa com cantos \xE9 que os cantos podem continuar bem definidos sem exigir a mesma coisa da cor.", "O esfumado n\xE3o precisa ter a mesma opini\xE3o do quadrado.", "Por isso achei interessante essa combina\xE7\xE3o: " + v + ".", [], "humor");
    }
    if (validF) {
      add2(
        "autoria_formato",
        "falsa_explicacao",
        sf,
        "O formato escolhido foi " + f + ". Agora, quem teve a ideia de escolher esse formato \xE9 uma quest\xE3o que n\xE3o interfere muito no fato de ele ter sido escolhido.",
        "O formato n\xE3o precisa saber de quem foi a ideia pra continuar sendo " + f + ".",
        "\xC9 uma diferen\xE7a entre a origem da escolha e a forma que a escolha acabou tendo.",
        ["forma"],
        "escolha"
      );
      add2(
        "pergunta_formato",
        "circularidade",
        sf,
        "Por que o formato foi " + f + "? A explica\xE7\xE3o mais objetiva \xE9 que, se fosse outro, a resposta pra essa pergunta j\xE1 seria outra.",
        "E a\xED a explica\xE7\xE3o seria muito boa, s\xF3 que seria a explica\xE7\xE3o de outro formato.",
        "O formato continua sendo o assunto principal dessa quest\xE3o de formato.",
        ["forma"],
        "pergunta"
      );
      if (shapes.includes(sf)) {
        const artigo = sf === "bailarina" ? "a" : "o";
        add2(
          "forma_conclusao",
          "ressalva",
          sf,
          "A quest\xE3o do formato \xE9 que d\xE1 pra discutir a escolha por bastante tempo e, no final da discuss\xE3o, o formato continua " + f + ".",
          "A discuss\xE3o pode at\xE9 mudar de dire\xE7\xE3o sem que a unha precise mudar de forma.",
          "O que muda no racioc\xEDnio n\xE3o necessariamente muda no contorno.",
          ["forma"],
          "humor"
        );
      }
    }
    if (validP) {
      add2(
        "produto_criterio",
        "falsa_explicacao",
        "produtos",
        "Pra falar dos produtos, existe um crit\xE9rio bastante rigoroso: eu usei " + p + ". A lista pode parar por a\xED sem precisar virar uma lista de possibilidades.",
        "A lista do que eu usei n\xE3o precisa conter todos os produtos que eu poderia ter usado.",
        "A exist\xEAncia dos outros produtos pode continuar perfeitamente independente desta lista.",
        ["produtos"],
        "humor"
      );
      add2(
        "produto_escolha",
        "paradoxo",
        "produtos",
        "Usei " + p + ". Existe uma diferen\xE7a entre poder usar e usar, e o mais importante dessa diferen\xE7a \xE9 a parte em que uma das duas coisas realmente aconteceu.",
        "A possibilidade, por enquanto, pode continuar sendo s\xF3 possibilidade.",
        "N\xE3o \xE9 necess\xE1rio utilizar tudo que existe s\xF3 pra provar que existe.",
        ["produtos"],
        "produto"
      );
    }
    if (validF && validP) {
      add2(
        "escolha_sem_autoria",
        "falsa_explicacao",
        sf,
        "Usei " + p + " e o formato escolhido foi " + f + ". Quem sugeriu o formato j\xE1 \xE9 outra quest\xE3o. O formato n\xE3o precisa saber de quem foi a ideia pra ter sido escolhido.",
        "\xC9 uma diferen\xE7a entre a escolha e a autoria da escolha, que n\xE3o s\xE3o exatamente o mesmo formato de informa\xE7\xE3o.",
        "O formato em si continua resolvido, independentemente da discuss\xE3o sobre a origem da ideia.",
        ["produtos", "forma"],
        "produto"
      );
      add2(
        "forma_produto",
        "comparacao",
        sf,
        "O formato ficou " + f + ", e usei " + p + ". Uma coisa \xE9 o formato do resultado e outra coisa \xE9 o que eu usei pra fazer o resultado ter o formato que teve.",
        "A cor, quando informada, tamb\xE9m n\xE3o precisa responder pela geometria da unha.",
        "Cada informa\xE7\xE3o pode cuidar da parte da quest\xE3o que diz respeito a ela.",
        ["forma", "produtos"],
        "forma"
      );
      add2(
        "duas_perguntas",
        "ressalva",
        sf,
        "Se a pergunta for qual foi o formato, a resposta \xE9 " + f + ". Se for o que eu usei, a resposta \xE9 " + p + ". Se for a mesma pergunta duas vezes, j\xE1 temos uma quest\xE3o sobre as perguntas.",
        "\xC9 importante distinguir a pergunta sobre a forma da pergunta sobre o que foi utilizado.",
        "N\xE3o que as duas informa\xE7\xF5es precisem ficar separadas, mas elas tamb\xE9m n\xE3o precisam virar uma informa\xE7\xE3o s\xF3.",
        ["forma", "produtos"],
        "pergunta"
      );
      if (sf === "quadrado" && nude) {
        add2(
          "cor_e_cantos",
          "personificacao",
          "nude",
          "Usei " + p + " no formato " + f + ". A cor pode tranquilamente ficar respons\xE1vel pela discri\xE7\xE3o sem precisar desenvolver nenhuma compet\xEAncia na \xE1rea dos cantos.",
          "At\xE9 porque a quest\xE3o dos cantos j\xE1 est\xE1 contemplada pela geometria.",
          "A cor e o formato n\xE3o precisam disputar o mesmo cargo.",
          ["produtos", "forma"],
          "produto"
        );
        add2(
          "cantos_e_cor",
          "jogo_palavras",
          "quadrado",
          "O formato ficou " + f + " e usei " + p + ". \xC9 interessante como o quadrado pode ter canto sem que a cor precise ficar num canto.",
          "A palavra canto, dependendo da quest\xE3o, tem responsabilidades um pouco diferentes.",
          "Nesse caso, a geometria n\xE3o precisa organizar onde a cor vai se sentar.",
          ["forma", "produtos"],
          "forma"
        );
        add2(
          "nude_em_quadrado",
          "paradoxo",
          "nude",
          "A discri\xE7\xE3o \xE9 uma fun\xE7\xE3o que o nude pode exercer muito bem sem interferir no formato. Usei " + p + " e o formato ficou " + f + ", at\xE9 porque uma cor discreta n\xE3o precisa fazer os cantos desaparecerem.",
          "Se a discri\xE7\xE3o chegasse ao ponto de esconder o formato, j\xE1 seria uma outra quest\xE3o de visibilidade.",
          "O formato pode continuar vis\xEDvel mesmo quando a cor chama pouca aten\xE7\xE3o.",
          ["produtos", "forma"],
          "humor"
        );
      }
    }
    if (nameSafe(proc) && validP) {
      add2(
        "procedimento_produto",
        "falsa_explicacao",
        "produtos",
        "Pra fazer " + proc + ", usei " + p + ". O que eu usei faz parte do que eu fiz, embora saber o que eu usei n\xE3o seja exatamente a mesma coisa que saber tudo que eu fiz.",
        "S\xE3o duas informa\xE7\xF5es bastante pr\xF3ximas sem precisar ser a mesma informa\xE7\xE3o.",
        "Uma diz respeito ao procedimento e a outra aos produtos que participaram dele.",
        ["proc", "produtos"],
        "procedimento"
      );
    }
    if (nameSafe(proc) && validF) {
      add2(
        "procedimento_formato",
        "comparacao",
        sf,
        "Fiz " + proc + " e o formato ficou " + f + ". \xC9 curioso como a informa\xE7\xE3o de qual procedimento eu fiz n\xE3o precisa ter a mesma forma da informa\xE7\xE3o sobre o formato.",
        "O formato \xE9 uma informa\xE7\xE3o do resultado, n\xE3o uma obriga\xE7\xE3o geom\xE9trica da explica\xE7\xE3o.",
        "O assunto pode dar voltas sem que o formato tenha que dar volta junto.",
        ["proc", "forma"],
        "procedimento"
      );
    }
    return a;
  }
  var deriva = [
    "S\xF3 que antes de chegar nessa quest\xE3o j\xE1 tinha uma quest\xE3o que, antes da anterior, ainda n\xE3o era a quest\xE3o que vinha depois.",
    "E considerando a parte considerada, a considera\xE7\xE3o anterior ainda n\xE3o tinha chegado na parte em que seria considerada.",
    "A conclus\xE3o disso tudo \xE9 justamente a parte que, at\xE9 chegar \xE0 conclus\xE3o, ainda n\xE3o era a parte conclusiva.",
    "Existe uma rela\xE7\xE3o entre essa rela\xE7\xE3o e aquela parte que, em rela\xE7\xE3o \xE0 primeira, ainda estava em rela\xE7\xE3o \xE0 segunda.",
    "O que eu queria dizer era justamente a quest\xE3o que, quando fui dizer, j\xE1 estava na parte de dizer aquilo que eu ia dizer."
  ];
  var anti = [
    "E \xE9 basicamente nessa parte que a quest\xE3o fica na parte em que ficou.",
    "At\xE9 porque o principal dessa quest\xE3o \xE9 justamente a import\xE2ncia de qual parte era a principal.",
    "Ent\xE3o chegamos \xE0quilo que, dentro dessa quest\xE3o, era o que est\xE1vamos chegando.",
    "A parte que ficou pra depois ficou justamente na parte que ainda estava por vir."
  ];
  function humorComposto(p, d, r) {
    let blocos = [p.curta], estrutura;
    if (d.nexo === "com_nexo") {
      estrutura = "convergente";
      if (d.extensao !== "curta") blocos.push(p.media);
      if (d.extensao === "longa") blocos.push(p.longa);
    } else if (d.nexo === "medio") {
      estrutura = "digressao_com_retorno";
      if (d.extensao === "curta") blocos = [p.curta, p.media];
      else blocos.push(p.media, pick(deriva, r), p.longa);
      if (d.extensao === "longa") blocos.push("O que n\xE3o muda necessariamente a quest\xE3o de onde tudo isso come\xE7ou.");
    } else {
      estrutura = "deriva_semantica";
      const primeiro = p.curta.match(/^[^.?!]+[.?!]/u)?.[0];
      if (primeiro && p.ordem.every((k3) => k3 === "forma" ? incluiLiteral(primeiro, d.formato) : k3 === "produtos" ? d.produtos.every((v) => incluiLiteral(primeiro, v)) : incluiLiteral(primeiro, d.procedimento))) blocos = [primeiro];
      blocos.push(pick(deriva, r));
      if (d.extensao !== "curta") blocos.push(pick(deriva, r));
      if (d.extensao === "longa") blocos.push(pick(deriva, r), pick(anti, r));
      if (d.extensao !== "longa") blocos.push(pick(anti, r));
    }
    blocos = [...new Set(blocos)];
    return { humor: blocos, estrutura, mecanismos: [p.m], regras: blocos.map((_, i) => estrutura + ":" + i) };
  }
  function compor(d, h, p, r) {
    const c = componentes(d, r), blocos = [...h.humor];
    const disponiveis = ["proc", "forma", "produtos"].filter((k3) => c[k3]);
    let body, abertura2, integracao = 0, ordem = [];
    if (p.composto) {
      const usados = new Set(p.ordem);
      const faltam = disponiveis.filter((k3) => !usados.has(k3));
      const first = blocos.shift();
      const meio = faltam.map((k3) => c[k3]);
      body = junta(first, meio, blocos);
      ordem = [...p.ordem, ...faltam];
      abertura2 = p.abertura;
      integracao = p.ordem.length;
    } else {
      const tema = p.tema, shape = deaccent(d.formato);
      const h0 = blocos.shift(), rest = blocos;
      const elegiveis = ["humor", "intercalado", ...disponiveis];
      if (c.forma && shapes.includes(shape) && tema === shape && nameSafe(d.formato)) elegiveis.push("forma_fundida", "forma_fundida");
      if (c.produtos && d.produtos.every(nameSafe)) elegiveis.push("produto_fundido");
      if (c.proc && nameSafe(d.procedimento)) elegiveis.push("procedimento_fundido");
      const via = pick(elegiveis, r);
      const embaralhar = (xs) => {
        const a = [...xs];
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(r() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      };
      const outros = (k3) => embaralhar(disponiveis.filter((x) => x !== k3));
      if (via === "forma_fundida") {
        const pat = new RegExp("^(?:O|A|No|Na) " + shape + "(?=[, ]|$)", "iu");
        let frase;
        if (pat.test(h0) && /^(No|Na) /iu.test(h0)) frase = "Neste formato " + d.formato + h0.replace(pat, "");
        else if (pat.test(h0)) frase = "O formato " + d.formato + h0.replace(pat, "");
        else frase = "O formato ficou " + d.formato + ", e " + min(h0);
        const tail = outros("forma");
        body = junta(frase, tail.map((k3) => c[k3]), rest);
        abertura2 = "forma_fundida";
        ordem = ["forma", ...tail];
        integracao = 1;
      } else if (via === "produto_fundido") {
        const tail = outros("produtos");
        body = junta("Usei " + c.p + ", e " + min(h0), tail.map((k3) => c[k3]), rest);
        abertura2 = "produto_fundido";
        ordem = ["produtos", ...tail];
        integracao = 1;
      } else if (via === "procedimento_fundido") {
        const tail = outros("proc");
        body = junta("Fiz " + d.procedimento + ", e " + min(h0), tail.map((k3) => c[k3]), rest);
        abertura2 = "procedimento_fundido";
        ordem = ["proc", ...tail];
        integracao = 1;
      } else if (disponiveis.includes(via)) {
        const tail = outros(via);
        body = junta(c[via], h0, tail.map((k3) => c[k3]), rest);
        abertura2 = via === "proc" ? "procedimento" : via === "produtos" ? "produto" : "forma";
        ordem = [via, ...tail];
      } else {
        ordem = embaralhar(disponiveis);
        if (via === "intercalado" && ordem.length) {
          body = junta(c[ordem[0]], h0, ordem.slice(1).map((k3) => c[k3]), rest);
          abertura2 = ordem[0] === "proc" ? "procedimento" : ordem[0] === "produtos" ? "produto" : "forma";
        } else {
          body = junta(h0, ordem.map((k3) => c[k3]), rest);
          abertura2 = "humor";
        }
      }
    }
    if (d.textoBase) body = junta(fim(d.textoBase), body);
    const texto = encerrar(body, d);
    return { texto, abertura: d.textoBase ? "texto_base" : abertura2, integracao, ordemFatos: ordem.join(">"), composicao: (d.textoBase ? "base:" : "") + abertura2 + ":" + ordem.join(">") };
  }

  // Engines/0.5.5/digressao-054.mjs
  var chave2 = (s) => s.normalize("NFD").replace(new RegExp("\\p{M}", "gu"), "").toLocaleLowerCase("pt-BR").trim().replace(/\s+/gu, " ");
  var pick2 = (xs, r) => xs[Math.floor(r() * xs.length)];
  var unique = (xs) => [...new Set(xs)];
  var fail = (m) => {
    throw new EntradaInvalida("associacoes", m);
  };
  var atom = (v, n2, limit) => {
    const s = campo(v, n2);
    if (s.length > limit || /[\r\n<>]/u.test(s) || contas(s).length) fail("Revise " + n2 + ": use uma express\xE3o curta, sem marca\xE7\xF5es ou linhas extras.");
    return s;
  };
  function validarAssociacoes(a = []) {
    if (!Array.isArray(a) || a.length > 200) fail("Use at\xE9 200 termos no cat\xE1logo de associa\xE7\xF5es.");
    const seen = /* @__PURE__ */ new Set();
    return a.map((o) => {
      if (!o || typeof o !== "object" || Array.isArray(o)) fail("Registro de associa\xE7\xE3o inv\xE1lido.");
      const termo = atom(o.termo, "termo", 120);
      if (!termo || /[.!?;:]$/u.test(termo) || seen.has(chave2(termo))) fail("Termos vazios ou duplicados.");
      seen.add(chave2(termo));
      if (!Array.isArray(o.associacoes) || o.associacoes.length < 1 || o.associacoes.length > 12) fail("Informe de 1 a 12 associa\xE7\xF5es por termo.");
      const associacoes = unique(o.associacoes.map((x) => atom(x, "associa\xE7\xE3o", 120)));
      if (associacoes.some((x) => !x || chave2(x) === chave2(termo) || /[.!?;:]$/u.test(x))) fail("Use associa\xE7\xF5es distintas do termo e sem pontua\xE7\xE3o final.");
      const significado = typeof o.significado === "string" ? o.significado.trim() : "";
      const orientacao = typeof o.orientacao === "string" ? o.orientacao.trim() : "";
      if (significado.length > 600 || orientacao.length > 600) fail("Notas limitadas a 600 caracteres.");
      return { termo, associacoes, significado, orientacao };
    });
  }
  function importarAssociacoes(texto) {
    let p;
    try {
      p = JSON.parse(texto);
    } catch {
      fail("JSON inv\xE1lido. Copie um cat\xE1logo exportado pelo aplicativo.");
    }
    if (p?.schema !== "quase-sentido.associacoes.v1") fail("Formato de cat\xE1logo incompat\xEDvel.");
    return validarAssociacoes(p.registros);
  }
  var exportarAssociacoes = (a) => JSON.stringify({ schema: "quase-sentido.associacoes.v1", registros: validarAssociacoes(a) }, null, 2);
  var edges = {};
  var add = (from, to, ...frases) => {
    (edges[from] ??= []).push({ to, frases });
  };
  add("amendoa", "sal", "As am\xEAndoas laminadas com um pouquinho de sal s\xE3o uma coisa maravilhosa.", "E aquelas am\xEAndoas com salzinho? Gosto bastante dessa ideia.");
  add("amendoa", "feira", "Am\xEAndoa \xE9 uma daquelas coisas que me fazem querer dar uma olhada numa feira de alimentos.", "J\xE1 comecei a pensar nas bancas de castanhas da feira.");
  add("sal", "batata", "Imagina uma batata frita sem sal? Uma coisa t\xE3o importante e t\xE3o pequena.", "Ali\xE1s, o sal faz uma diferen\xE7a danada numa batata frita.");
  add("sal", "cozinha", "O sal tem uma responsabilidade enorme na cozinha, considerando o tamanho de um gr\xE3o.", "Na cozinha, o sal \xE9 uma das coisas que menos ocupam espa\xE7o e mais d\xE3o assunto.");
  add("batata", "agricultura", "E pensar que antes de chegar \xE0 fritadeira a batata teve que ser cultivada por algu\xE9m.", "A batata ainda nos leva a uma quest\xE3o agr\xEDcola. Tem gente que planta batata pra gente poder pensar em batata frita.");
  add("batata", "almoco", "S\xF3 de pensar em batata frita j\xE1 comecei a pensar no almo\xE7o.", "Ali\xE1s, uma batatinha no almo\xE7o tem l\xE1 seu valor.");
  add("agricultura", "feira", "A agricultura tem uma participa\xE7\xE3o importante na exist\xEAncia das coisas que a gente encontra na feira.", "\xC9 muito bom ter gente cultivando as coisas que depois aparecem na feira.");
  add("feira", "frutas", "Na feira tem uma coisa que me deixa indeciso: a quantidade de frutas que d\xE1 vontade de levar.", "E na feira sempre tem aquela quest\xE3o das frutas. Uma mais bonita que a outra.");
  add("frutas", "suco", "Uma fruta j\xE1 \xE9 uma maravilha, mas a\xED vem a possibilidade de fazer um suco.", "A quantidade de frutas que pode virar suco \xE9 uma quest\xE3o bastante agrad\xE1vel.");
  add("frutas", "agricultura", "\xC9 impressionante pensar que tem gente trabalhando na agricultura pra isso chegar \xE0 nossa mesa.", "Antes das frutas, tem toda uma quest\xE3o de agricultura que merece considera\xE7\xE3o.");
  add("suco", "laranja", "Um suco de laranja, por exemplo. Tem coisa que n\xE3o precisa de muita explica\xE7\xE3o.", "A laranja j\xE1 resolve uma parte important\xEDssima da quest\xE3o do suco.");
  add("laranja", "feira", "Ali\xE1s, escolher laranja na feira \xE9 uma arte \xE0 parte.", "A\xED eu j\xE1 t\xF4 pensando em ir \xE0 feira escolher laranja.");
  add("natureza", "frutas", "Frutas e legumes, por exemplo. Tudo que \xE9 natural tem l\xE1 seu valor.", "A natureza teve uma ideia \xF3tima quando inventou as frutas.");
  add("natureza", "feira", "S\xF3 de pensar na natureza j\xE1 penso nas coisas boas que tem na feira.", "A feira \xE9 um \xF3timo lugar pra pensar nas coisas que a natureza produz.");
  add("ima", "geladeira", "Um \xEDm\xE3 de geladeira tem uma fun\xE7\xE3o t\xE3o simples e t\xE3o importante.", "Ali\xE1s, adoro a ideia de um \xEDm\xE3 na geladeira. Uma coisa que trabalha sem pedir muita aten\xE7\xE3o.");
  add("geladeira", "lista", "A geladeira ainda tem aquela vantagem de servir de mural pra lista de compras.", "E pensar que a lista de compras pode ficar pendurada na geladeira sem ningu\xE9m precisar segurar.");
  add("geladeira", "almoco", "S\xF3 de pensar em geladeira j\xE1 come\xE7o a pensar no almo\xE7o.", "A parte mais interessante de abrir a geladeira, pra mim, \xE9 pensar no almo\xE7o.");
  add("lista", "mercado", "A lista de compras evita que a gente chegue no mercado e esque\xE7a metade do que ia comprar.", "A\xED chegamos \xE0 quest\xE3o de ir ao mercado sem esquecer o que faltava comprar.");
  add("mercado", "frutas", "E o mercado tem a quest\xE3o das frutas, que sempre acaba tomando um certo tempo.", "Se eu passar pelas frutas no mercado, j\xE1 aparece mais uma quest\xE3o pra resolver.");
  add("almoco", "cozinha", "S\xF3 que antes do almo\xE7o existe a parte de algu\xE9m cuidar da cozinha.", "A cozinha merece bastante considera\xE7\xE3o nessa quest\xE3o do almo\xE7o.");
  add("cozinha", "agricultura", "Antes de chegar \xE0 cozinha, boa parte da comida depende de algu\xE9m que trabalhe na agricultura.", "E a cozinha ainda depende de todo mundo que produz alimento.");
  add("luz", "espelho", "Ali\xE1s, um espelho tamb\xE9m trabalha com luz e nem precisa fazer uma reflex\xE3o filos\xF3fica pra isso.", "O espelho tem uma facilidade incr\xEDvel pra lidar com reflexo.");
  add("espelho", "reflexao", "O espelho reflete tanta coisa sem precisar parar pra refletir.", "A reflex\xE3o do espelho, pelo menos, n\xE3o exige uma reuni\xE3o de pensamentos.");
  add("reflexao", "filosofia", "A\xED j\xE1 chegamos \xE0 filosofia, um assunto que eu nem tinha inten\xE7\xE3o de come\xE7ar.", "\xC9 impressionante a facilidade com que uma reflex\xE3o vira assunto de filosofia.");
  add("claridade", "janela", "Uma janela limpa \xE9 outra coisa que ajuda bastante nessa quest\xE3o da claridade.", "A\xED eu come\xE7o a pensar em janela. Uma inven\xE7\xE3o \xF3tima pra quem gosta de luz.");
  add("janela", "luz", "E a janela tem aquela fun\xE7\xE3o de deixar a luz entrar sem precisar avisar ningu\xE9m.", "A quantidade de luz que cabe numa janela rende bastante assunto.");
  add("transicao", "horario", "Uma transi\xE7\xE3o de cor me faz pensar em troca de hor\xE1rio. S\xF3 que a cor nem precisa bater ponto.", "Essa quest\xE3o de uma coisa dar lugar \xE0 outra me lembra uma troca de hor\xE1rio.");
  add("horario", "almoco", "Falando em hor\xE1rio, tem um hor\xE1rio pelo qual tenho especial apre\xE7o: o do almo\xE7o.", "E o hor\xE1rio do almo\xE7o \xE9 uma quest\xE3o que merece toda a nossa aten\xE7\xE3o.");
  add("horario", "relogio", "O rel\xF3gio tem uma responsabilidade enorme na quest\xE3o dos hor\xE1rios.", "Ali\xE1s, a exist\xEAncia do rel\xF3gio facilita muito a parte de saber as horas.");
  add("relogio", "almoco", "Um dos usos mais agrad\xE1veis do rel\xF3gio \xE9 saber se j\xE1 t\xE1 chegando a hora do almo\xE7o.", "E pensar que um rel\xF3gio tamb\xE9m pode servir pra anunciar a hora de comer.");
  add("curto", "tempo", "Curto tamb\xE9m pode ser o tempo que a gente gasta pra explicar uma coisa.", "A quantidade de tempo que cabe numa coisa curta j\xE1 \xE9 outro assunto.");
  add("tempo", "relogio", "Pra pensar no tempo, \xE9 dif\xEDcil n\xE3o pensar em rel\xF3gio.", "A\xED eu j\xE1 come\xE7o a pensar na exist\xEAncia do rel\xF3gio.");
  add("amizade", "medida", "Amizade grande n\xE3o \xE9 uma coisa que se resolva com fita m\xE9trica.", "E pensar que existem coisas grandes que nem precisam de uma fita m\xE9trica.");
  add("medida", "costura", "A fita m\xE9trica, ali\xE1s, \xE9 uma maravilha pra quem trabalha com costura.", "Quem trabalha com costura merece meu respeito por lidar com tantos cent\xEDmetros.");
  add("formatura", "festa", "Uma formatura tamb\xE9m tem aquela parte important\xEDssima que \xE9 a festa.", "Se a etapa acabou, nada mais justo que pensar numa festa.");
  add("festa", "comida", "E na festa existe uma quest\xE3o que me interessa bastante: a comida.", "Falando em festa, eu j\xE1 come\xE7o a pensar no que tem pra comer.");
  add("comida", "cozinha", "Antes de ter comida, tem toda uma quest\xE3o de cozinha.", "Aproveito pra pensar em quem ficou respons\xE1vel pela cozinha.");
  add("descanso", "sofa", "Tem um objeto que entende muito bem essa quest\xE3o do descanso: o sof\xE1.", "E o sof\xE1 \xE9 uma inven\xE7\xE3o que merece considera\xE7\xE3o especial.");
  add("sofa", "tempo", "Um sof\xE1 confort\xE1vel tem uma rela\xE7\xE3o curiosa com a passagem do tempo.", "No sof\xE1, a gente pode passar bastante tempo pensando em absolutamente nada.");
  var finales = {
    amendoa: ["E com um salzinho fica uma del\xEDcia.", "Enfim, fiquei com vontade de am\xEAndoa."],
    sal: ["Um viva ao sal, com modera\xE7\xE3o.", "Olha a import\xE2ncia de um salzinho!"],
    batata: ["VIVA A BATATA!", "Ali\xE1s, deu vontade de uma batatinha."],
    agricultura: ["VIVA A AGRICULTURA BRASILEIRA!", "Aproveito pra agradecer a quem planta as coisas que a gente come.", "Um agradecimento especial a quem trabalha produzindo alimento."],
    feira: ["Um viva a quem acorda cedo pra organizar a feira!", "Enfim, qualquer hora dessas eu vou \xE0 feira."],
    frutas: ["VIVA AS FRUTAS!", "Tudo que \xE9 natural tem seu valor."],
    suco: ["Agora fiquei com vontade de um suco.", "Um viva ao suco natural!"],
    laranja: ["Que coisa boa \xE9 uma laranja!", "Ali\xE1s, um suquinho agora n\xE3o seria nada mal."],
    natureza: ["VIVA AO NATURAL!", "A natureza tem umas ideias muito boas."],
    ima: ["Um viva a essa inven\xE7\xE3o!", "Que coisa \xFAtil \xE9 um \xEDm\xE3."],
    geladeira: ["Aproveito pra manifestar meu apre\xE7o pela geladeira.", "A geladeira merece reconhecimento."],
    lista: ["Um viva a quem lembra de fazer a lista!", "Agora s\xF3 falta lembrar de levar a lista."],
    mercado: ["O importante \xE9 n\xE3o esquecer a lista em casa.", "Enfim, preciso pensar nas compras."],
    almoco: ["VIVA A HORA DO ALMO\xC7O!", "Ali\xE1s, deu at\xE9 fome."],
    cozinha: ["Um agradecimento a quem cuida da cozinha.", "Viva quem cozinha!"],
    luz: ["Aproveito pra agradecer pela exist\xEAncia da luz.", "Ainda bem que d\xE1 pra ver."],
    espelho: ["VIVA O ESPELHO!", "O espelho tem l\xE1 suas qualidades."],
    reflexao: ["E olha que ele nem precisou pensar tanto.", "Deixo a reflex\xE3o por conta de voc\xEAs."],
    filosofia: ["Enfim, vou deixar a filosofia pra outra ocasi\xE3o.", "Um abra\xE7o a todos os fil\xF3sofos."],
    claridade: ["Quanto mais claro, melhor pra enxergar.", "Ainda bem que d\xE1 pra ver."],
    janela: ["Viva quem inventou a janela!", "Ali\xE1s, adoro uma janela bem iluminada."],
    transicao: ["Cada coisa no seu tempo.", "Deixa a transi\xE7\xE3o acontecer."],
    horario: ["Que coisa importante \xE9 saber as horas.", "Falando nisso, que horas s\xE3o?"],
    relogio: ["VIVA O REL\xD3GIO!", "Enfim, a hora j\xE1 passou."],
    curto: ["Curto, mas nem tanto.", "Olha o tamanho da explica\xE7\xE3o."],
    tempo: ["O tempo passa e eu ainda t\xF4 aqui falando.", "Enfim, n\xE3o vou tomar mais tempo."],
    amizade: ["Um viva \xE0s amizades!", "Amizade boa \xE9 uma coisa muito importante."],
    medida: ["Ainda bem que n\xE3o trouxe fita m\xE9trica.", "Nem tudo precisa de medida."],
    costura: ["Viva quem sabe costurar!", "Um abra\xE7o a todos que trabalham com costura."],
    formatura: ["Parab\xE9ns por essa ocasi\xE3o!", "Uma etapa merece comemora\xE7\xE3o."],
    festa: ["VIVA A FESTA!", "Que coisa boa \xE9 uma festa."],
    comida: ["Ali\xE1s, fiquei com fome.", "Um viva \xE0 comida!"],
    descanso: ["Viva o descanso!", "O descanso tamb\xE9m merece reconhecimento."],
    sofa: ["Aproveito pra agradecer pela exist\xEAncia do sof\xE1.", "VIVA O SOF\xC1!"]
  };
  var alias = {
    "amendoado": "amendoa",
    "amendoada": "amendoa",
    "amendoa": "amendoa",
    "amendoas": "amendoa",
    "natural": "natureza",
    "naturalidade": "natureza",
    "aspecto natural": "natureza",
    "aspecto mais natural": "natureza",
    "unha natural": "natureza",
    "natureza": "natureza",
    "magn\xE9tico": "ima",
    "magnetico": "ima",
    "magnetica": "ima",
    "efeito magnetico": "ima",
    "esmalte magnetico": "ima",
    "magnetismo": "ima",
    "ima": "ima",
    "ima de geladeira": "geladeira",
    "geladeira": "geladeira",
    "lista de compras": "lista",
    "mercado": "mercado",
    "frutas": "frutas",
    "fruta": "frutas",
    "frutas e legumes": "frutas",
    "suco": "suco",
    "laranja": "laranja",
    "sal": "sal",
    "salzinho": "sal",
    "batata frita": "batata",
    "batata": "batata",
    "agricultura": "agricultura",
    "feira": "feira",
    "almoco": "almoco",
    "cozinha": "cozinha",
    "brilho": "luz",
    "extra brilho": "luz",
    "luz": "luz",
    "reflexo": "espelho",
    "espelho": "espelho",
    "reflexao": "reflexao",
    "transparencia": "claridade",
    "transparente": "claridade",
    "translucido": "claridade",
    "translucida": "claridade",
    "claridade": "claridade",
    "janela": "janela",
    "esfumado": "transicao",
    "degrade": "transicao",
    "ombre": "transicao",
    "quadrada com esfumado": "transicao",
    "curtinha": "curto",
    "curtinho": "curto",
    "curta": "curto",
    "curto": "curto",
    "amiga": "amizade",
    "grande amiga": "amizade",
    "amizade": "amizade",
    "formatura": "formatura",
    "festa": "festa",
    "comida": "comida",
    "domingo": "descanso",
    "preguica": "descanso",
    "descanso": "descanso",
    "sofa": "sofa",
    "horario": "horario",
    "tempo": "tempo",
    "relogio": "relogio",
    "fita metrica": "medida",
    "costura": "costura",
    "filosofia": "filosofia",
    "transicao": "transicao"
  };
  var node = (s) => Object.hasOwn(alias, chave2(s)) ? alias[chave2(s)] : "p:" + chave2(s);
  var fromCatalog = (term, catalog) => catalog.find((x) => chave2(x.termo) === chave2(term));
  function personalEdges(n2, catalog) {
    const registros = catalog.filter((x) => node(x.termo) === n2);
    return registros.flatMap((x) => x.associacoes.map((v) => ({ to: node(v), label: v, record: x, frases: [
      "E a\xED me veio outra coisa \xE0 cabe\xE7a: " + v + ".",
      "Ali\xE1s, falando nisso, me veio \xE0 cabe\xE7a: " + v + ".",
      "A\xED o pensamento j\xE1 foi pra outra coisa: " + v + "."
    ] })));
  }
  var modeRoots = { profissional: null, pessoal: /* @__PURE__ */ new Set(["amizade", "formatura", "descanso", "natureza", "curto", "luz", "claridade", "ima"]), mensagem: /* @__PURE__ */ new Set(["amizade", "formatura", "descanso", "natureza", "curto"]) };
  function raizesDigressao(d) {
    if (!d.estilo && (d.nexo === "quase_sem_nexo" || d.textoBase)) return [];
    const pairs = [["formato", d.formato], ["procedimento", d.procedimento], ...d.produtos.map((v) => ["produto", v]), ...d.palavras.map((v) => ["contexto", v]), ...d.obrigatorios.map((v) => [Object.keys(d.atributos ?? {}).find((k3) => d.atributos[k3] === v) ?? "contexto", v])];
    const used = /* @__PURE__ */ new Set();
    return pairs.filter(([role, v]) => v && !used.has(v) && !/[.!?;:\n]/u.test(v) && !contas(v).length).map(([role, v]) => {
      const n2 = node(v), custom = fromCatalog(v, d.associacoes ?? []);
      return { v, role, n: n2, custom: !!custom };
    }).filter((x) => {
      if (used.has(x.v)) return false;
      used.add(x.v);
      return x.custom || edges[x.n] && (d.modo === "profissional" || modeRoots[d.modo]?.has(x.n));
    });
  }
  function raizDiscurso(d) {
    return { v: "", role: "discurso", n: "tempo", custom: false, generica: true };
  }
  var pseudo = {
    amendoa: ["O nome do formato j\xE1 \xE9 uma quest\xE3o de formato, mesmo quando a cabe\xE7a da gente decide tratar o nome como outro assunto.", "A semelhan\xE7a no nome \xE9 uma semelhan\xE7a, n\xE3o necessariamente uma semelhan\xE7a em todo o resto."],
    natureza: ["Parecer natural d\xE1 trabalho, principalmente quando o trabalho \xE9 justamente n\xE3o parecer que deu trabalho.", "A ideia de naturalidade \xE9 parecer que aconteceu naturalmente, mesmo quando a parte de acontecer exigiu algu\xE9m."],
    ima: ["A atra\xE7\xE3o, nesse caso, tem uma rela\xE7\xE3o com o efeito que produz justamente esse efeito de atra\xE7\xE3o.", "Se o efeito n\xE3o chamasse aten\xE7\xE3o, seria bem mais dif\xEDcil perceber o efeito de chamar aten\xE7\xE3o."],
    luz: ["Refletir sobre um brilho \xE9 uma atividade que o pr\xF3prio brilho j\xE1 exerce de outro jeito.", "O brilho tem a vantagem de n\xE3o precisar pensar sobre o que reflete."],
    claridade: ["Uma explica\xE7\xE3o muito transparente talvez nem precise ser t\xE3o explicada quando j\xE1 d\xE1 pra enxergar.", "A clareza tem a vantagem de esclarecer sem precisar de uma explica\xE7\xE3o da clareza."],
    transicao: ["Uma transi\xE7\xE3o \xE9 aquela parte em que uma coisa deixa de ser exatamente uma coisa e ainda n\xE3o chegou a ser exatamente a outra.", "Uma mudan\xE7a pode acontecer aos poucos sem deixar de ser uma mudan\xE7a."],
    curto: ["Uma coisa curta n\xE3o obriga a explica\xE7\xE3o a ter o mesmo comprimento, embora fosse uma gentileza.", "O tamanho da coisa n\xE3o determina o tamanho da conversa a respeito do tamanho da coisa."],
    amizade: ["Uma amizade grande n\xE3o depende de ser grande em cent\xEDmetros.", "Uma amizade pode ser importante sem precisar de uma medida de import\xE2ncia."],
    formatura: ["Uma etapa s\xF3 pode ser considerada conclu\xEDda depois que deixa de estar em andamento.", "O fim de uma etapa tem a vantagem de ser a parte em que ela termina.", "Uma etapa que acabou n\xE3o precisa acabar outra vez s\xF3 pra confirmar que acabou."],
    descanso: ["Descansar pode dar trabalho se a gente resolver organizar o descanso como se fosse trabalho.", "A parte mais importante de n\xE3o fazer nada \xE9 n\xE3o fazer as coisas que impedem a gente de n\xE3o fazer nada.", "O descanso s\xF3 n\xE3o d\xE1 trabalho quando a gente consegue descansar da parte de planejar o descanso."],
    tempo: ["A explica\xE7\xE3o podia ser mais curta se eu n\xE3o gastasse tanto tempo explicando por que ela podia ser mais curta.", "Escrever uma coisa leva um tempo, principalmente o tempo que a gente leva pra escrever."]
  };
  function raciocinioPseudo(root, r) {
    return pick2(pseudo[root.n] ?? ["Uma coisa \xE9 explicar um assunto. Outra \xE9 explicar por que a explica\xE7\xE3o desse assunto precisava de uma explica\xE7\xE3o.", "Uma ideia n\xE3o precisa de duas explica\xE7\xF5es s\xF3 pra mostrar que a primeira explica\xE7\xE3o j\xE1 explicou."], r);
  }
  var prep = (p, s) => {
    const a = s.match(/^(a|as|o|os) (.+)$/u);
    return a ? { em: { a: "na", as: "nas", o: "no", os: "nos" }, de: { a: "da", as: "das", o: "do", os: "dos" } }[p][a[1]] + " " + a[2] : p + " " + s;
  };
  var subject = (v, role) => role === "formato" ? "O formato " + v : role === "produto" ? "O produto " + v : role === "procedimento" ? "O procedimento " + v : role === "cor" ? "A cor " + v : role === "efeito" ? "O efeito " + v : role === "acabamento" ? "O acabamento " + v : null;
  function abertura(root, d, r) {
    const { v, role, n: n2 } = root;
    if (root.generica) return pick2(["Eu tava pensando no tempo que a gente leva pra escrever uma coisa.", "Escrever uma frase leva um certo tempo.", "Comecei a pensar em quanto tempo cabe numa explica\xE7\xE3o."], r);
    let s = subject(v, role);
    if (role === "formato" && n2 === "natureza") s = chave2(v) === "natural" ? "Um aspecto " + v : "A ideia de " + v;
    if (role === "formato" && n2 === "curto") s = "A ideia de um comprimento " + v;
    if (role === "produto") s = "O uso de " + v;
    if (role === "procedimento") s = "A ideia de fazer " + v;
    const literal = s ?? (n2 === "natureza" && chave2(v) === "natural" ? "Um aspecto " + v : n2 === "curto" && d.modo === "profissional" ? /a$/iu.test(v) ? "Uma unha " + v : "Um comprimento " + v : null);
    if (root.custom && !edges[n2]) return literal ? literal + " me fez pensar numa coisa completamente diferente." : "Eu tava pensando em " + v + " e me veio outra coisa \xE0 cabe\xE7a.";
    const first = {
      amendoa: "am\xEAndoas",
      natureza: "as coisas que a natureza produz",
      ima: "\xEDm\xE3s",
      luz: "luz",
      claridade: "claridade",
      transicao: "uma transi\xE7\xE3o",
      curto: "coisas que duram pouco",
      amizade: "a quest\xE3o do tamanho da amizade",
      formatura: "o fim de uma etapa",
      descanso: "a quest\xE3o do descanso"
    }[n2];
    if (!first) return (literal ?? v) + " me fez pensar numa coisa completamente diferente.";
    if (literal) return pick2([literal + " me fez pensar " + prep("em", first) + ".", "Pensando bem, " + literal[0].toLowerCase() + literal.slice(1) + " me fez lembrar " + prep("de", first) + "."], r);
    return pick2(["Eu ia falar de " + v + ", mas j\xE1 comecei a pensar " + prep("em", first) + ".", "Falando em " + v + ", me veio \xE0 cabe\xE7a uma coisa: " + first + "."], r);
  }
  function digredir(root, d, r) {
    const catalog = d.associacoes ?? [];
    const { v, n: n2 } = root;
    let current = n2, visited = /* @__PURE__ */ new Set([n2]), blocks = [abertura(root, d, r)], path = [v || "tempo"], usadas = [];
    const limite = d.extensao === "curta" ? 1 : d.extensao === "media" ? 2 : 3 + Math.floor(r() * 2);
    const estilo = d.estilo ?? 5;
    const max = d.estilo ? Math.min(limite, estilo === 2 ? 1 : estilo === 3 ? 2 : estilo === 4 ? 3 : 4) : limite;
    let blocosPseudo = 0, rupturas = 0;
    if (d.estilo && estilo < 5) {
      blocks.push(estilo === 4 ? pick2(["Uma coisa tem rela\xE7\xE3o com a outra, embora uma n\xE3o precise ser a outra.", "Uma associa\xE7\xE3o n\xE3o precisa ser exatamente a coisa que a gente associou.", "E uma coisa \xE9 uma coisa mesmo quando lembra outra coisa."], r) : raciocinioPseudo(root, r));
      blocosPseudo++;
      if (estilo === 2) {
        blocks.push(pick2(["O interessante \xE9 que a explica\xE7\xE3o da rela\xE7\xE3o tamb\xE9m acaba virando parte da rela\xE7\xE3o.", "E explicar por que uma coisa tem rela\xE7\xE3o com outra \xE9 uma outra coisa que j\xE1 tem rela\xE7\xE3o com as duas.", "Se a explica\xE7\xE3o fosse de outra coisa, a rela\xE7\xE3o provavelmente seria uma outra rela\xE7\xE3o."], r));
        blocosPseudo++;
      }
    }
    for (let i = 0; i < max; i++) {
      let custom = personalEdges(current, catalog).filter((e2) => !visited.has(e2.to) || i === 0 && root.custom && chave2(e2.label) !== chave2(v) && e2.to === current);
      if (i === 0 && root.custom) {
        const exact = fromCatalog(v, catalog);
        custom = custom.filter((e2) => e2.record === exact);
      }
      const standard = (edges[current] ?? []).filter((e2) => !visited.has(e2.to));
      const pool = [...standard, ...custom, ...custom, ...custom, ...custom];
      if (!pool.length) break;
      const e = pick2(pool, r);
      if (i === 0 && e.record) {
        const sub = subject(v, root.role);
        blocks[0] = sub && root.role !== "produto" && root.role !== "procedimento" ? sub + " me fez lembrar de uma coisa: " + e.label + "." : "Falando em " + v + ", me veio \xE0 cabe\xE7a: " + e.label + ".";
      } else blocks.push(pick2(e.frases, r));
      if (d.nexo === "quase_sem_nexo" && d.estilo && (i === 0 || i === 1 && estilo < 5)) {
        rupturas++;
        blocks.push(pick2(["E a parte que, quando foram das anteriores, j\xE1 tinha sido.", "Que anteriormente, entre os respectivos, eram quando foi.", "Das quais, antes de serem, j\xE1 haviam sido entre as primeiras.", "O que foi anteriormente ao qual, quando ainda eram."], r));
      }
      current = e.to;
      visited.add(current);
      path.push(e.label ?? current);
      if (e.record && !usadas.some((x) => x.termo === e.record.termo)) usadas.push(e.record);
    }
    if (path.length < 2) return null;
    const modo = d.modo, ultimo = finales[current] ?? ["Olha que coisa interessante.", "Enfim, j\xE1 fui parar em outro assunto.", "\xC9 impressionante a quantidade de assunto que aparece."];
    let tipo = "abandono";
    const chance = d.nexo === "quase_sem_nexo" ? 0 : d.nexo === "medio" ? 0.18 : 0.4;
    if (d.extensao === "curta") {
      if (r() < 0.45) blocks.push(pick2(ultimo, r));
    } else {
      blocks.push(pick2(ultimo, r));
      if (r() < chance) {
        tipo = "retorno";
        blocks.push(pick2(modo === "profissional" ? ["Ah, eu tava falando das unhas.", "Ah, sim. As unhas.", "Bom, voltando ao que eu tava mostrando."] : modo === "pessoal" ? ["Ah, eu tava falando da foto.", "Ah, sim. A foto.", "Bom, voltando ao assunto."] : ["Era s\xF3 isso que eu queria te dizer.", "Ah, sim. O recado.", "Bom, voltando ao assunto."], r));
      } else if (r() < 0.23) {
        tipo = "autointerrupcao";
        blocks.push(pick2(["U\xE9, como foi que eu cheguei nesse assunto?", "Gente, eu tava falando de outra coisa.", "Olha onde eu fui parar."], r));
      }
    }
    return { literal: v, kind: "digressao_progressiva", estiloReal: estilo, blocosPseudo, rupturas, generica: !!root.generica, id: "digressao:" + path.map(chave2).join(">") + ":" + tipo, blocks, percurso: path, remate: tipo, associacoesUsadas: usadas };
  }

  // Engines/0.5.5/ancoras-053.mjs
  var pick3 = (a, r) => a[Math.floor(r() * a.length)];
  var key = (s) => s.normalize("NFD").replace(new RegExp("\\p{M}", "gu"), "").toLocaleLowerCase("pt-BR").trim();
  var q = (s) => "\u201C" + s + "\u201D";
  var shuffle = (xs, r) => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  var bank = [
    ["natural", /^(?:natural|naturais|aspecto (?:mais )?natural|unhas? natur(?:al|ais)|naturalidade)$/i, (v, r) => {
      const assunto = key(v) === "natural" ? "um aspecto " + v : key(v) === "naturalidade" ? v : key(v) === "naturais" ? "coisas " + v : v;
      const alimento = pick3(["um suco de laranja", "uma salada de frutas", "um tomate com um salzinho", "uma manga bem madura", "um abacaxi geladinho"], r);
      const prato = pick3(["frutas e legumes", "um monte de coisa que tem na feira", "uma salada bem feita", "coisas que a natureza entrega sem precisar de embalagem"], r);
      return [
        ["Essa ideia de " + assunto + " j\xE1 me faz pensar em frutas, legumes, um suco de laranja. Tudo que \xE9 natural tem l\xE1 seu valor.", "Agora, se eu sou t\xE3o natural assim, j\xE1 \xE9 outra conversa.", "VIVA AO NATURAL!"],
        ["O interessante de " + assunto + " \xE9 que parece uma coisa que aconteceu naturalmente, mesmo quando d\xE1 trabalho pra chegar nela.", "Se fosse s\xF3 esperar a natureza agir, ia ser uma beleza.", "Mas acho melhor n\xE3o esperar."],
        ["Pensando em " + assunto + ", eu j\xE1 comecei a pensar nas coisas boas que a gente encontra na feira.", "Uma boa salada, um suquinho. Olha que nem era esse o assunto.", "Enfim, viva o natural!"],
        ["Eu gosto dessa ideia de " + assunto + ", principalmente porque um suco de laranja tamb\xE9m pode ser natural e nem precisou fazer as unhas pra isso.", "A ideia de naturalidade vai longe quando a gente t\xE1 com fome.", "Ali\xE1s, deu at\xE9 vontade de um suco."],
        ["Eu ia falar de " + assunto + ", mas agora t\xF4 pensando em " + alimento + ".", "A associa\xE7\xE3o veio t\xE3o naturalmente que eu nem vou discutir.", "Viva o natural!"],
        ["Tem uma coisa boa em " + assunto + ". D\xE1 at\xE9 pra come\xE7ar uma conversa sobre " + prato + ".", "N\xE3o que tenha sido esse o objetivo do atendimento.", "Mas tudo que \xE9 natural tem seu valor."],
        ["Pra quem gosta de " + prato + ", essa hist\xF3ria de " + assunto + " pode acabar tomando outro rumo.", "E olha que eu n\xE3o tava nem falando de comida.", "Enfim, agora bateu uma vontade de ir \xE0 feira."],
        ["A ideia de " + assunto + " parece simples. A natureza, por outro lado, resolveu criar " + alimento + " sem ningu\xE9m precisar fazer uma legenda pra explicar.", "E eu aqui tentando explicar a naturalidade.", "Uma coisa de cada vez."]
      ];
    }],
    ["magnetismo", /^(?:(?:esmalte|efeito) )?magn[eé]tic[oa]$|^magnetismo$/i, (v) => [
      ["Se " + q(v) + " tamb\xE9m servisse pra segurar um recado na geladeira, j\xE1 ter\xEDamos mais uma utilidade pra esse efeito.", "Mas a\xED ia faltar m\xE3o na hora de abrir a geladeira.", "Melhor deixar a lista de compras onde est\xE1."],
      ["Quando se fala em " + v + ", eu j\xE1 penso em \xEDm\xE3 de geladeira.", "A atra\xE7\xE3o aqui \xE9 visual, a da geladeira \xE9 outra hist\xF3ria.", "Cada uma com seus interesses."],
      ["O interessante de " + q(v) + " \xE9 poder falar de atra\xE7\xE3o e estar falando de \xEDm\xE3 mesmo.", "Ainda bem que d\xE1 pra explicar essa parte falando de geladeira.", "A geladeira j\xE1 tem bastante coisa pra segurar."]
    ]],
    ["transparencia", /^(?:transpar[eê]ncia|transparent[ea]|transl[uú]cid[oa])$/i, (v) => [
      ["Quero falar com toda sinceridade, mas com " + q(v) + " nessa hist\xF3ria acho que a concorr\xEAncia ficou meio desleal.", "Pelo menos a parte de esclarecer j\xE1 t\xE1 bem encaminhada.", "E eu nem precisei fazer muito discurso."],
      ["Tem " + v + " nessa hist\xF3ria e eu ainda t\xF4 aqui tentando esclarecer as coisas.", "Acho que j\xE1 d\xE1 pra ver bastante coisa sem a minha ajuda.", "Vou poupar voc\xEAs do resto da explica\xE7\xE3o."],
      ["Eu podia tentar ser mais transparente, mas a ideia de " + q(v) + " j\xE1 resolve boa parte desse problema.", "Ainda bem, porque explicar transpar\xEAncia demais \xE9 capaz de deixar a coisa menos clara.", "Deixa assim que t\xE1 bom."]
    ]],
    ["brilho", /^(?:brilho|extra brilho|brilhos[oa]|glitter)$/i, (v) => [
      ["Eu ia fazer uma reflex\xE3o a respeito de " + q(v) + ", mas a luz parece que chegou primeiro.", "E nem precisou pensar tanto quanto eu.", "A parte da reflex\xE3o ficou bem distribu\xEDda."],
      ["D\xE1 pra ver " + v + " e isso j\xE1 resolve uma parte bastante importante da hist\xF3ria.", "Imagina ter que ficar explicando um brilho que ningu\xE9m t\xE1 vendo.", "Ia dar um trabalho danado."],
      ["A quest\xE3o de " + q(v) + " merece certa aten\xE7\xE3o.", "Mas aten\xE7\xE3o demais tamb\xE9m n\xE3o, que daqui a pouco \xE9 a luz que vai chamar a gente de exagerado.", "Cada um brilha do seu jeito."]
    ]],
    ["amendoa", /^(?:amendoado|amendoada)$/i, (v) => [
      ["O formato " + v + " me fez pensar em am\xEAndoa. J\xE1 comecei a pensar nas laminadas, com um salzinho.", "Eu sei que o assunto \xE9 outro.", "Mas convenhamos, \xE9 uma del\xEDcia."],
      ["Tem uma coisa no formato " + v + " que me d\xE1 vontade de falar de am\xEAndoas.", "S\xF3 n\xE3o sei se \xE9 a geometria ou a proximidade da hora do almo\xE7o.", "A hora do almo\xE7o tem certa influ\xEAncia nessas coisas."],
      ["Eu acho interessante essa ideia de formato " + v + ", porque o nome j\xE1 abre espa\xE7o pra uma conversa completamente diferente.", "De repente estamos falando de comida.", "E olha que nem \xE9 hora de comer."]
    ]],
    ["esfumado", /^(?:esfumado|degrad[eê]|ombr[eé]|(?:unha )?quadrada com esfumado)$/i, (v) => [
      ["Com " + v + ", pelo menos a cor n\xE3o precisa marcar hora pra trocar de turno.", "Uma cor vai entrando e a outra vai saindo sem tanta burocracia.", "Ainda bem que n\xE3o tem ponto pra bater."],
      ["O interessante de " + v + " \xE9 que a gente pode falar de limites sem ter que fazer uma linha pra explicar onde um acaba e o outro come\xE7a.", "Ia ser bem contradit\xF3rio desenhar a linha s\xF3 pra mostrar que ela n\xE3o t\xE1 l\xE1.", "Melhor deixar as cores se entenderem."],
      ["Uma transi\xE7\xE3o de cor j\xE1 tem bastante coisa pra resolver. \xC9 o caso de " + v + ".", "N\xE3o precisa ainda participar de uma discuss\xE3o pra decidir onde a primeira cor parou.", "A cor n\xE3o precisa de reuni\xE3o."]
    ]],
    ["amiga", /^(?:amiga|grande amiga)$/i, (v) => [
      ["Falar de " + v + " como se fosse uma quest\xE3o de medida me parece um pouco complicado.", "Ainda bem que amizade n\xE3o exige fita m\xE9trica.", "Ia ser uma situa\xE7\xE3o bem esquisita."],
      ["Se a ideia \xE9 falar de " + v + ", eu podia tentar resumir a amizade.", "Mas amizade boa costuma dar mais assunto do que resumo.", "E eu ainda n\xE3o comecei direito."],
      ["A express\xE3o " + v + " j\xE1 d\xE1 uma ideia da import\xE2ncia da amizade.", "A quest\xE3o da altura eu prefiro deixar pra outra conversa.", "Nem trouxe a fita m\xE9trica."]
    ]],
    ["formatura", /^formatura$/i, (v) => [
      ["Uma " + v + " \xE9 um jeito bonito de comemorar que uma etapa acabou.", "Principalmente quando a etapa j\xE1 tava dando trabalho pra acabar.", "A parte de comemorar podia ter come\xE7ado antes."],
      ["Tem uma diferen\xE7a entre o fim de uma etapa e a " + v + ".", "Na segunda, pelo menos o fim tem uma festa.", "Acho justo."],
      ["Se a " + v + " celebra a conclus\xE3o, acho \xF3timo que ningu\xE9m precise fazer mais uma prova s\xF3 pra provar que concluiu.", "J\xE1 t\xE1 bom de prova.", "Agora a prova \xE9 que acabou."]
    ]],
    ["distancia", /^(?:essa |esta )?cliente que veio de longe$/i, (v) => [
      ["A dist\xE2ncia merece uma considera\xE7\xE3o especial. " + fim(v) + " A parte interessante de vir de longe \xE9 conseguir chegar.", "Porque continuar longe n\xE3o ia resolver muito.", "Ainda bem que a geografia tem esse lado pr\xE1tico."],
      ["A hist\xF3ria de " + v + " me faz pensar na diferen\xE7a entre longe e perto.", "Se fosse perto, eu j\xE1 teria que contar a hist\xF3ria de outro jeito.", "Mas n\xE3o vou mexer na geografia agora."],
      ["Eu podia tentar calcular a import\xE2ncia da dist\xE2ncia no caso de " + v + ".", "S\xF3 que dist\xE2ncia j\xE1 d\xE1 trabalho suficiente pra quem percorre, sem eu inventar mais conta.", "Vamos poupar a matem\xE1tica."]
    ]],
    ["constancia", /^(?:essa |esta )?cliente que sempre escolhe a mesma cor$/i, (v) => [
      ["Eu admiro a const\xE2ncia. " + fim(v) + " Uma escolha pode ser nova e continuar sendo da mesma cor.", "A cor n\xE3o tem obriga\xE7\xE3o de mudar s\xF3 porque passou mais um dia.", "E t\xE1 tudo certo."],
      ["A hist\xF3ria de " + v + " tem uma coisa interessante: escolher continua sendo escolher.", "Mesmo quando o resultado da escolha j\xE1 \xE9 conhecido.", "N\xE3o precisa trocar de cor s\xF3 pra provar que escolheu."],
      ["Existe uma certa vantagem na hist\xF3ria de " + v + ".", "A novidade n\xE3o precisa ser uma cor diferente pra ser uma nova ocasi\xE3o.", "A cor que continue trabalhando em paz."]
    ]],
    ["minimalismo", /^minimalismo$/i, (v) => [
      ["Eu podia detalhar bastante essa hist\xF3ria de " + v + ", mas n\xE3o sei se o excesso de detalhes ia colaborar com a proposta.", "De repente a legenda \xE9 que precisava de uma reforma.", "Melhor deixar um pouco de espa\xE7o."],
      ["A ideia de " + v + " tem uma coisa boa. O espa\xE7o vazio n\xE3o precisa ficar se justificando por n\xE3o ter nada dentro.", "Quem dera fosse t\xE3o f\xE1cil fazer uma legenda sem nada.", "Mas a\xED n\xE3o teria legenda."],
      ["Pra falar de " + v + ", eu tinha pensado em escrever muito menos.", "S\xF3 que a parte de explicar por que escrevi menos j\xE1 aumentou um pouco o texto.", "Vou parar antes que aumente mais."]
    ]],
    ["acabamento", /^acabamento$/i, (v) => [
      ["O " + v + " tem um nome bastante apropriado. Depois que a unha acaba, eu ainda tenho que achar um jeito de acabar essa legenda.", "Uma parte do trabalho t\xE1 bem mais adiantada que a outra.", "Agora sim."],
      ["Eu pensei bastante nessa quest\xE3o do " + v + ". Acabar as coisas \xE9 uma habilidade muito \xFAtil, principalmente quando a gente come\xE7a.", "Eu s\xF3 precisava aplicar isso tamb\xE9m no texto.", "Pronto."],
      ["O " + v + " merece uma aten\xE7\xE3o especial. \xC9 a parte que vem depois de boa parte do trabalho e antes de eu ficar falando sobre ele.", "A essa altura j\xE1 era pra eu ter acabado tamb\xE9m.", "Fim."]
    ]],
    ["nude", /^nude$/i, (v) => [
      ["O " + v + " tem essa facilidade de aparecer sem fazer muita quest\xE3o de anunciar a chegada.", "Se fosse uma pessoa entrando numa sala, acho que nem precisava interromper a conversa.", "E ainda assim a gente ia reparar."],
      ["A cor " + v + " me faz pensar em discri\xE7\xE3o. \xC9 uma coisa engra\xE7ada querer mostrar uma cor e valorizar justamente a capacidade de n\xE3o chamar tanta aten\xE7\xE3o.", "Tem que aparecer um pouquinho, sen\xE3o como \xE9 que a gente v\xEA?", "O necess\xE1rio t\xE1 \xF3timo."],
      ["Tem uma diferen\xE7a entre uma cor discreta e uma cor que decidiu n\xE3o comparecer. Com " + v + " d\xE1 pra brincar com essa diferen\xE7a.", "N\xE3o precisava se esconder de todo mundo.", "Ainda bem."]
    ]],
    ["comprimento", /^(?:curtinha|curtinho|curta|curto)$/i, (v) => [
      ["Essa ideia de " + v + " me faz pensar no tamanho das coisas, inclusive no tamanho que essa legenda poderia ter.", "S\xF3 que eu j\xE1 comecei a explicar demais pra uma coisa t\xE3o curta.", "Vou aproveitar que ainda d\xE1 tempo de parar."],
      ["Tem uma diferen\xE7a entre " + (/a$/iu.test(v) ? "uma unha " : "um comprimento ") + v + " e o tempo que a gente gasta pra falar do resultado.", "Uma coisa pode ser curta sem exigir que a outra seja.", "Mas vou tentar colaborar."],
      [(/a$/iu.test(v) ? "Uma unha " : "Um comprimento ") + v + " n\xE3o obriga ningu\xE9m a fazer um discurso igualmente curto.", "Embora seja uma boa oportunidade de exercitar essa habilidade.", "Pronto."]
    ]],
    ["descanso", /^(?:domingo|sofá|preguiça)$/i, (v) => [
      ["Eu podia pensar em v\xE1rias atividades pra combinar com " + v + ", mas algumas delas exigiriam levantar.", "A\xED j\xE1 come\xE7ou a ficar meio complicado.", "Deixa pra depois."],
      ["A ideia de " + q(v) + " merece um momento de reflex\xE3o.", "Preferencialmente um momento em que ningu\xE9m precise sair do lugar.", "D\xE1 pra pensar sentado."],
      ["Tem gente que organiza cada minuto de descanso. Com " + v + ", eu j\xE1 fico pensando se organizar demais n\xE3o conta como trabalho.", "Seria uma pena.", "Melhor n\xE3o fazer a conta."]
    ]]
  ];
  var roles = {
    cor: (v) => [
      ["A cor ficou " + v + ". O bom de ter uma foto \xE9 que eu n\xE3o preciso passar o resto do dia tentando explicar uma cor.", "Ela pode ser vista sem a minha explica\xE7\xE3o.", "E eu posso fazer outra coisa."],
      ["Eu podia gastar um temp\xE3o tentando explicar a cor " + v + ", mas quem vai olhar a foto j\xE1 vai estar olhando a cor.", "Acho que a foto chegou primeiro nessa parte.", "Deixa ela trabalhar."],
      ["Tem coisa que n\xE3o exige tanta conversa. A cor " + v + " \xE9 uma delas quando a foto t\xE1 bem ali pra mostrar.", "Eu \xE9 que fui inventar de explicar.", "J\xE1 falei mais do que precisava."]
    ],
    efeito: (v) => [
      ["Pra ver o efeito " + v + ", \xE9 bem mais f\xE1cil olhar a foto do que esperar a minha explica\xE7\xE3o terminar.", "At\xE9 porque eu ainda nem sei quando vou parar de explicar.", "Vou aproveitar que ainda d\xE1."],
      ["O efeito desse trabalho \xE9 " + v + ". Eu podia fazer um discurso, mas a imagem tem a vantagem de n\xE3o precisar falar pra mostrar.", "Acho que nessa parte a foto leva vantagem.", "E sem dizer uma palavra."],
      ["A parte visual do efeito " + v + " pode ficar por conta da foto.", "Se eu tentar resolver tudo por escrito, vou acabar escrevendo mais do que precisava.", "E a foto j\xE1 estava pronta."]
    ],
    acabamento: (v) => [
      ["O acabamento ficou " + v + ". Engra\xE7ado como depois de acabar a unha ainda falta acabar a legenda.", "Uma coisa de cada vez, sen\xE3o n\xE3o acaba nunca.", "Agora sim."],
      ["Com acabamento " + v + ", j\xE1 tem uma parte que terminou.", "A parte de falar sobre ela \xE9 que ainda n\xE3o aprendeu a terminar.", "Vou resolver isso agora."],
      ["Depois do acabamento " + v + ", o que falta acabar \xE9 a minha explica\xE7\xE3o.", "Eu podia come\xE7ar outra frase, mas a\xED j\xE1 seria outra parte pra acabar.", "Melhor parar por aqui."]
    ]
  };
  function unit(v, d, r, idx) {
    const hit = bank.find(([id, re]) => re.test(v) && (d.modo === "profissional" || !["amendoa", "esfumado", "magnetismo", "brilho", "transparencia", "natural", "minimalismo", "acabamento", "nude", "comprimento"].includes(id)));
    const role = Object.keys(roles).find((k3) => d.atributos?.[k3] === v);
    const statement = /[.!?…]$/u.test(v) || /^(?:eu |não |nunca |jamais |se |hoje |essa cliente |esta cliente |a cliente )/iu.test(v);
    let options, kind;
    if (hit) {
      kind = hit[0];
      options = hit[2](v, r);
    } else if (role) {
      kind = "papel_" + role;
      options = roles[role](v);
    } else if (statement) {
      kind = "declaracao";
      options = [
        [fim(v), "Eu ia explicar melhor, mas pelo menos a parte que eu queria dizer j\xE1 foi dita.", "Vou poupar a segunda explica\xE7\xE3o."],
        ["Tem coisa que eu consigo dizer de um jeito mais simples do que eu consigo explicar. " + fim(v), "Se eu explicar de novo, j\xE1 vai come\xE7ar a ficar comprido.", "E era pra ser simples."],
        ["Eu podia come\xE7ar por uma explica\xE7\xE3o enorme. " + fim(v), "Mas agora que j\xE1 falei, acho melhor n\xE3o come\xE7ar tudo outra vez.", "Seria uma economia de conversa."]
      ];
    } else {
      kind = "contexto_sem_definicao";
      const alvo = d.modo === "profissional" ? "o resultado" : d.modo === "pessoal" ? "essa foto" : "esse recado";
      options = [
        ["Se eu tentasse resumir " + alvo + " e " + q(v) + " numa frase s\xF3, j\xE1 ia ficar pensando em qual metade da frase eu deveria economizar.", "Na d\xFAvida, acho que economizar na explica\xE7\xE3o \xE9 uma boa.", "E olha que eu ainda t\xF4 explicando."],
        ["Se a explica\xE7\xE3o de " + q(v) + " fosse proporcional \xE0 quantidade de palavras que eu consigo escrever, j\xE1 dava um livro.", "Mas eu ainda quero que sobre tempo pra quem t\xE1 lendo fazer outras coisas.", "Vou economizar um cap\xEDtulo."],
        ["A ideia era falar de " + q(v) + " sem fazer um discurso.", "Mas se eu continuar explicando por que n\xE3o vou fazer um discurso, j\xE1 fa\xE7o um.", "Melhor n\xE3o."],
        ["Eu comecei a pensar em " + q(v) + " e no que mais caberia nessa legenda.", "Mas pensar no que cabe e sair colocando tudo que cabe s\xE3o duas coisas bem diferentes.", "Vou respeitar a segunda parte."],
        ["Se eu fosse fazer um discurso a respeito de " + q(v) + ", eu ia precisar escolher um momento pra respirar.", "E a essa altura acho que respirar j\xE1 estaria dando mais trabalho do que falar.", "Uma frase de cada vez."],
        ["A respeito de " + q(v) + ", eu tinha pensado numa explica\xE7\xE3o curta.", "Curta o suficiente pra n\xE3o precisar de uma introdu\xE7\xE3o explicando por que \xE9 curta.", "J\xE1 comecei errado, ent\xE3o vou parar."],
        ["Eu at\xE9 podia tentar falar de " + q(v) + " por mais " + pick3(["cinco", "dez", "quinze", "vinte"], r) + " minutos.", "O problema seria convencer algu\xE9m de que precisava de tudo isso.", "Melhor poupar o tempo de todo mundo."],
        ["Uma conversa sobre " + q(v) + " pode ter come\xE7o, meio e fim.", "Se eu continuar mudando o fim, daqui a pouco o meio vai ter que arrumar outro nome.", "Acho que chegou o fim."]
      ];
    }
    if (d.estilo === 1 && d.nexo !== "quase_sem_nexo") {
      const raiz = raizesDigressao(d).find((x) => x.v === v && !x.custom);
      if (raiz) {
        const abertura2 = pick3(["A quest\xE3o de " + q(v) + " \xE9 bastante interessante.", "Eu tava pensando nessa hist\xF3ria de " + q(v) + ".", "Tem uma coisa curiosa nessa ideia de " + q(v) + "."], r);
        options = Array.from({ length: 4 }, () => [abertura2 + " " + raciocinioPseudo(raiz, r), pick3(["Se a quest\xE3o fosse outra, provavelmente a explica\xE7\xE3o tamb\xE9m seria outra.", "O que importa \xE9 que a explica\xE7\xE3o n\xE3o precisa ser maior que o assunto.", "E olha que ainda dava pra explicar mais."], r), pick3(["Mas acho que j\xE1 deu pra entender.", "Enfim, era isso.", "N\xE3o vou complicar o que j\xE1 t\xE1 pronto."], r)]);
        kind = "pseudologica";
      }
    }
    const n2 = Math.floor(r() * options.length), [a, b, c] = options[n2];
    let blocks = [a];
    if (d.nexo === "quase_sem_nexo") {
      blocks = [pick3(["Na quest\xE3o de " + q(v) + ", foram quando as respectivas j\xE1 tinham sido daquelas.", "O que se refere a " + q(v) + " foi entre as primeiras que, anteriormente ao qual, j\xE1 eram.", "Em rela\xE7\xE3o a " + q(v) + ", tem uma parte que, quando foram das anteriores, se fez."], r)];
      if (d.extensao !== "curta") blocks.push(pick3(["\xC9 importante considerar o que se tornou dos primeiros entre os que anteriormente.", "E \xE9 nesse momento que os respectivos do qual anteriormente foram.", "Antes da ocasi\xE3o em que a parte das quais foi, houve entre aquelas."], r));
      if (d.extensao === "longa") blocks.push("O que tamb\xE9m faz parte das que foram quando ainda se tornaram.");
    } else {
      if (d.extensao !== "curta" || d.nexo === "medio" || a.split(/\s+/u).length < 16) blocks.push(b);
      if (d.nexo === "medio" && d.extensao !== "curta") blocks.splice(1, 0, pick3(["Mas a\xED eu j\xE1 tava pensando na parte que vinha depois daquilo que eu ainda ia explicar.", "E isso j\xE1 d\xE1 margem pra uma conversa que nem era a conversa que eu tinha come\xE7ado.", "S\xF3 que a parte de pensar sobre isso j\xE1 era outra parte da hist\xF3ria."], r));
      if (d.extensao === "longa") blocks.push(c);
    }
    return { literal: v, kind, id: kind + ":" + n2, blocks: blocks.filter(Boolean) };
  }
  var end = (s) => s.replace(/\n\n(?:@[\w.]+\s*)+$/u, "").trim().split(/(?<=[.!?…])\s+/u).at(-1)?.toLocaleLowerCase("pt-BR") ?? "";
  function temAncoras(d) {
    return Boolean(d.palavras.length || d.obrigatorios.length || /^(?:natural|naturais|aspecto (?:mais )?natural|unha natural|naturalidade)$/i.test(d.formato));
  }
  function gerarAncorado(d, r, opcoes, versao) {
    const passados = opcoes.historico ?? [], vistos = /* @__PURE__ */ new Set([...opcoes.anteriores ?? [], ...passados.map((x) => x.texto)]);
    const lote = opcoes.resultadosLote ?? [];
    const formaNatural = /^(?:natural|naturais|aspecto (?:mais )?natural|unha natural|naturalidade)$/i.test(d.formato);
    const raiz = opcoes.raizDigressao;
    const termos = [.../* @__PURE__ */ new Set([...d.palavras, ...d.obrigatorios, ...formaNatural ? [d.formato] : [], ...raiz?.v ? [raiz.v] : []])];
    let best, nota = -Infinity;
    for (let i = 0; i < 40; i++) {
      const grupos = [], ids = [], tipos = [], humor = [], percursos = [], associacoesUsadas = [];
      let grupoDigressao = null;
      const fatos = [d.procedimento ? "Fiz " + d.procedimento + "." : "", d.formato && !formaNatural && !(raiz?.role === "formato" && raiz.v === d.formato) ? "O formato ficou " + d.formato + "." : "", d.produtos.length ? "Usei " + unir(d.produtos) + "." : ""].filter(Boolean);
      if (d.textoBase) grupos.push([fim(d.textoBase)]);
      const conjunto = shuffle(termos, r);
      for (const v of conjunto) {
        const querDigressao = raiz?.v === v;
        if (!querDigressao && grupos.flat().some((s2) => incluiLiteral(s2, v))) continue;
        if (!querDigressao && fatos.some((s2) => incluiLiteral(s2, v)) && !bank.some(([, re]) => re.test(v))) continue;
        const u = (querDigressao ? digredir(raiz, d, r) : null) ?? unit(v, d, r, i);
        if (u.percurso) {
          percursos.push({ termo: v, nos: u.percurso, remate: u.remate, blocosPseudo: u.blocosPseudo, rupturas: u.rupturas });
          associacoesUsadas.push(...u.associacoesUsadas);
          grupoDigressao = u.blocks;
        }
        grupos.push(u.blocks);
        ids.push(u.id);
        tipos.push(u.kind);
        humor.push(...u.blocks);
      }
      if (raiz?.generica) {
        const u = digredir(raiz, d, r);
        if (u?.percurso) {
          grupos.push(u.blocks);
          ids.push(u.id);
          tipos.push(u.kind);
          humor.push(...u.blocks);
          percursos.push({ termo: "", nos: u.percurso, remate: u.remate, blocosPseudo: u.blocosPseudo, rupturas: u.rupturas, generica: true });
          grupoDigressao = u.blocks;
        }
      }
      if (!humor.length) {
        const frase = pick3(["Uma coisa \xE9 fazer o trabalho, outra \xE9 achar que eu consigo explicar tudo sem come\xE7ar a explicar demais.", "Eu podia tentar resumir essa hist\xF3ria, mas j\xE1 comecei a acrescentar coisas s\xF3 pra falar que ia resumir.", "Dava pra deixar por aqui. O problema \xE9 que eu fui pensar no que mais dava pra dizer."], r);
        const b = [frase];
        if (d.extensao !== "curta") b.push(d.modo === "mensagem" ? "Pelo menos a parte principal do recado j\xE1 t\xE1 aqui." : "A foto n\xE3o precisa fazer essa parte da explica\xE7\xE3o.");
        if (d.extensao === "longa") b.push("Pelo menos algu\xE9m aqui sabe a hora de terminar.");
        grupos.push(b);
        humor.push(...b);
        ids.push("base");
        tipos.push("base");
      }
      const pos = Math.floor(r() * (grupos.length + 1));
      if (fatos.length) {
        const f = shuffle(fatos, r);
        if (f.length > 1 && r() < 0.55) {
          grupos.splice(pos, 0, [f.shift()]);
          grupos.splice(Math.floor(r() * (grupos.length + 1)), 0, f);
        } else grupos.splice(pos, 0, f);
      }
      const encerramento = d.nexo === "quase_sem_nexo" && !grupoDigressao ? pick3(["Parab\xE9ns pela ocasi\xE3o.", "\xC9 uma honra prestigiar os respectivos.", "Agrade\xE7o a todos os momentos envolvidos.", "Muito importante esse momento.", "Parab\xE9ns aos demais anteriormente.", "Uma satisfa\xE7\xE3o aos que foram."], r) : "";
      if (grupoDigressao && percursos[0].remate !== "retorno") {
        grupos.splice(grupos.indexOf(grupoDigressao), 1);
        grupos.push(grupoDigressao);
      }
      const corpo = [...grupos.flat(), encerramento].filter(Boolean).join(" ");
      const menc = d.mencoes.filter((m) => !contas(corpo).includes(m));
      const texto = corpo + (menc.length ? "\n\n" + menc.join(" ") : "");
      if (!verificar(texto, d).ok) continue;
      const ideia = "ancoras:" + ids.join("|");
      const comp = tipos.join(">") + ":" + pos;
      const c = { texto, humor, ideia, percursos, associacoesUsadas, estiloReal: percursos.length ? d.estilo ?? 5 : 1, termosSemAssociacao: termos.filter((v) => !bank.some(([id, re]) => re.test(v) && (d.modo === "profissional" || !["amendoa", "esfumado", "magnetismo", "brilho", "transparencia", "natural", "minimalismo", "acabamento", "nude", "comprimento"].includes(id))) && !percursos.some((p) => p.termo === v) && !(d.associacoes ?? []).some((x) => x.termo.normalize("NFD").replace(new RegExp("\\p{M}", "gu"), "").toLowerCase() === v.normalize("NFD").replace(new RegExp("\\p{M}", "gu"), "").toLowerCase()) && !d.textoBase.includes(v) && !fatos.some((f) => incluiLiteral(f, v))), estrutura: d.nexo === "com_nexo" ? "convergente" : d.nexo === "medio" ? "digressao_com_retorno" : "deriva_semantica", mecanismos: tipos.map((t) => t === "contexto_sem_definicao" ? "falsa_explicacao" : t === "digressao_progressiva" ? "digressao_progressiva" : t === "pseudologica" ? "pseudologica" : "associacao_semantica"), regras: ids, foco: tipos[0] ?? "base", abertura: grupos[0]?.[0] === fatos[0] ? "fato" : "ancora", composicao: comp, integracao: tipos.length, ordemFatos: "ancoras", contextual: true, nexo: d.nexo, origem: "ancoragem_previa", versao, ramo: d.modo === "profissional" ? "profissional_055" : "secundario_055", repetido: vistos.has(texto) };
      let s = r() * 4 - (c.repetido ? 1e4 : 0) + (associacoesUsadas.length ? 2 : 0);
      for (const a of lote) {
        if (end(a.texto) === end(texto)) s -= 100;
        if (a.ideia === ideia) s -= 20;
        for (const v of termos) {
          const faixa = (t) => Math.min(2, Math.floor(3 * t.indexOf(v) / Math.max(1, t.length)));
          if (faixa(a.texto) === faixa(texto)) s -= 3 / Math.max(1, termos.length);
        }
      }
      for (const [j, a] of passados.slice(-18).reverse().entries()) {
        const w = 1 / (1 + j * 0.3);
        if (a.ideia === ideia) s -= 5 * w;
        if (end(a.texto) === end(texto)) s -= 4 * w;
      }
      if (s > nota) {
        nota = s;
        best = c;
      }
    }
    if (!best) throw new EntradaInvalida("resultado", "N\xE3o foi poss\xEDvel compor os termos sem alterar os dados.");
    return best;
  }

  // Engines/0.5.5/desdobramentos.mjs
  var rotas = {
    unidade: ["a contagem", "contar", "uma vez a mais", "uma coisa a mais"],
    medida: ["a medida", "medir", "um n\xFAmero maior", "uma coisa maior"],
    escala: ["a medida", "medir", "um n\xFAmero maior", "uma coisa maior"],
    ordem: ["a ordem", "ordenar", "um lugar na frase", "um lugar no tempo"],
    adiamento: ["o prazo", "adiar", "deixar pra depois", "chegar ao depois"],
    troca: ["a troca", "trocar", "mudar o nome", "mudar a coisa"],
    nome: ["o nome", "nomear", "dar um nome", "dar outro sentido"],
    escopo: ["a diferen\xE7a", "distinguir", "dizer que fiz", "fazer o que eu disse"],
    economia: ["a economia", "encurtar", "encurtar a frase", "encurtar o assunto"],
    recorte: ["o resumo", "resumir", "o que coube aqui", "tudo o que caberia"],
    prova: ["a prova", "conferir", "reler o que eu disse", "descobrir outra coisa"],
    volta: ["a volta", "voltar", "voltar ao come\xE7o", "inventar outro come\xE7o"],
    fim: ["o fim", "terminar", "parar de escrever", "escrever que eu parei"],
    limite: ["o limite", "delimitar", "passar do ponto", "mudar o ponto de lugar"],
    exclusao: ["a escolha", "escolher", "poder escolher outro", "ter escolhido outro"],
    esforco: ["o esfor\xE7o", "calcular", "trabalho em dobro", "resultado em dobro"],
    distancia: ["a dist\xE2ncia", "medir", "ir mais longe na frase", "sair do assunto"],
    orientacao: ["a dire\xE7\xE3o", "voltar", "saber de onde vim", "saber aonde eu ia"],
    eco: ["a repeti\xE7\xE3o", "repetir", "dizer de novo", "dizer algo novo"],
    ausencia: ["a falta", "conferir", "sentir falta", "achar o que faltou"],
    resposta: ["a pergunta", "responder", "lembrar da pergunta", "lembrar da resposta"],
    hipotese: ["a hip\xF3tese", "imaginar", "pensar que pode acontecer", "dizer que aconteceu"]
  };
  function continuar(r, f, escolher4, rng, ocupados) {
    const [n2, v, a, b] = rotas[r.ideia] ?? rotas.prova;
    const opcoes = [
      ["falsa_explicacao", "distincao", "Ainda tem uma diferen\xE7a entre " + a + " e " + b + ". Fui explicar " + f.sujeito + " e ganhei outra coisa pra explicar."],
      ["circularidade", "retorno", "Pra entender " + n2 + ", voltei ao que eu tinha dito sobre " + f.sujeito + ". Era de l\xE1 que eu estava tentando sair."],
      ["confusao_temporal", "tempo", "Na hora de " + v + " eu ainda n\xE3o tinha chegado nesta parte. Agora j\xE1 posso dizer isso no passado."],
      ["redundancia", "contagem", "Falei " + f.de + " e ainda expliquei " + n2 + ". Se eu juntar as explica\xE7\xF5es, o que eu tenho com certeza \xE9 mais explica\xE7\xE3o."],
      ["falsa_profundidade", "limite", "Pensando mais fundo, " + a + " j\xE1 \xE9 bastante coisa. Pra virar " + b + ", ainda falta justamente essa diferen\xE7a."]
    ].filter(([m]) => !ocupados.includes(m));
    return escolher4(opcoes, rng);
  }

  // Engines/0.5.5/enunciados.mjs
  var citar = (s) => "\u201C" + s + "\u201D";
  function enunciados(d, f) {
    const planos3 = [];
    function por(ideia, mecanismo, forma, texto, volta) {
      planos3.push({ ideia, mecanismo, forma, texto, volta, incorpora: f.id });
    }
    if (f.id === "formato") {
      const v = d.formato, nome = citar(v);
      por("troca", "falsa_explicacao", "contrafactual", "O formato escolhido foi " + nome + ". Se eu escrevesse outro nome aqui, mudava a legenda com uma rapidez que o formato n\xE3o acompanha.", "Conferi pela legenda e tive que voltar ao primeiro nome.");
      por("unidade", "redundancia", "contagem", "O formato \xE9 " + nome + ". Se eu disser " + nome + " de novo, s\xE3o dois nomes pro mesmo formato.", "Contei os nomes porque formato s\xF3 tinha um pra contar.");
      por("limite", "falsa_profundidade", "definicao", "O formato ficou " + nome + ", inclusive bem naquela parte em que d\xE1 pra ver o formato.", "Fora dali j\xE1 \xE9 pelo lado de fora.");
      if (v.toLowerCase() === "quadrado") por("exclusao", "falsa_explicacao", "correcao", "O formato escolhido foi " + v + ". Redondo tamb\xE9m explicaria um formato, s\xF3 que eu teria que explicar outra unha.", "Fiquei com a explica\xE7\xE3o que cabe nesta.");
    } else if (f.id === "produtos") {
      const nomes2 = unir(d.produtos);
      por("ordem", "confusao_temporal", "temporal", "Usei " + nomes2 + ". A ordem aqui \xE9 a ordem em que eu escrevi. Da escrita eu tenho certeza.", "Acabei de consultar a ordem lendo a pr\xF3pria frase.");
      por("unidade", "redundancia", "contagem", "Usei " + nomes2 + ". Somando tudo de novo, o que aumenta \xE9 o tanto de vezes que eu somei.", "A segunda soma deu uma soma a mais.");
      por("escopo", "falsa_explicacao", "distincao", "Usei " + nomes2 + ". Dava pra enfeitar a lista, mas eu ia precisar de uma lista s\xF3 pros enfeites da lista.", "E essa aqui \xE9 s\xF3 do que eu usei.");
      if (d.produtos.some((p) => p.toLowerCase() === "esmalte nude"))
        por("nome", "repeticao_semantica", "definicao", "Usei " + nomes2 + ". Fui explicar o nude e cheguei numa cor que eu explicaria como nude.", "Tinha at\xE9 um nome pra ela. Era esse.");
    } else if (f.id === "procedimento") {
      const v = citar(d.procedimento);
      por("fim", "repeticao_semantica", "definicao", "O procedimento foi " + v + ". O acabamento foi a parte de acabar o que, at\xE9 ali, eu ainda estava acabando.", "Terminada a explica\xE7\xE3o, d\xE1 pra considerar essa parte acabada tamb\xE9m.");
      por("recorte", "conclusao_vazia", "balanco", "O procedimento foi " + v + ". Resumi o trabalho em poucas palavras. O trabalho mesmo, s\xF3 de resumir, n\xE3o encurta.", "Economizei foi legenda.");
    } else if (f.id === "palavras") {
      const itens = d.palavras.map(citar), a = itens[0], lista = unir(itens);
      por("distancia", "circularidade", "retorno", "Parti de " + lista + " pra ver at\xE9 onde ia o assunto. Fui longe o suficiente pra precisar voltar a " + a + ".", "Perto do come\xE7o eu j\xE1 sabia voltar.");
      por("economia", "conclusao_vazia", "contrafactual", "Eu ia resumir " + lista + " em uma palavra. A parte que explica o resumo estragou a contagem.", "Na conta nova j\xE1 entrou esta frase.");
      if (itens.length > 1) {
        por("ordem", "confusao_temporal", "inversao", "Pus " + a + " antes de " + unir(itens.slice(1)) + ". Se eu ler de tr\xE1s pra frente, a primeira coisa que muda \xE9 a primeira coisa.", "At\xE9 o fim muda de ponta.");
        por("escopo", "falsa_profundidade", "distincao", "O que " + lista + " t\xEAm em comum? Pelo menos esta frase. Fiz quest\xE3o de p\xF4r tudo junto pra sustentar a teoria.", "Fora da frase eu j\xE1 precisaria de outra teoria.");
      }
      if (itens.length === 1 && d.palavras[0].toLowerCase() === "caf\xE9")
        por("ordem", "confusao_temporal", "antecipacao", "Pensei em " + d.palavras[0] + " antes de pensar no que dizer sobre caf\xE9. A primeira parte j\xE1 saiu.", "A segunda foi eu contando da primeira.");
    } else if (f.id === "base") {
      const b = fim(d.textoBase), neg = new RegExp("(?:^|[^\\p{L}])n\xE3o(?!\\p{L})", "iu").test(b);
      if (neg) por("escopo", "falsa_explicacao", "correcao", b + " O n\xE3o est\xE1 a\xED por um motivo. Sem ele eu teria que querer dizer outra coisa.", "E eu j\xE1 tive o trabalho de querer dizer esta.");
      por("prova", "circularidade", "retorno", b + " Se voc\xEA reler, eu confirmo sem precisar dizer de novo. S\xF3 precisava ter avisado isso antes da releitura.", "Mas pra avisar eu precisei voltar.");
      por("recorte", "conclusao_vazia", "balanco", b + " A vers\xE3o curta acaba ali. Esta aqui \xE9 a vers\xE3o que explica onde acabava a curta.", "E acabou passando do lugar.");
    }
    return planos3;
  }

  // Engines/0.5.5/operacoes.mjs
  var aspas2 = (s) => "\u201C" + s + "\u201D";
  function predicados(d, f) {
    const primeiro = d.produtos[0], palavra = d.palavras[0];
    switch (f.id) {
      case "produtos":
        return [
          ["contar " + (d.produtos.length === 1 ? "o produto" : "os produtos"), "a contagem", "o que eu usei", "contando"],
          ["escrever " + aspas2(primeiro), "o espa\xE7o na legenda", "o que foi usado", "escrevendo"],
          ["reler a lista", "o n\xFAmero de leituras", "a lista", "relendo"]
        ];
      case "formato":
        return [
          ["escrever " + aspas2(d.formato), "a legenda", "o formato", "escrevendo"],
          ["explicar o formato", "o tamanho da explica\xE7\xE3o", "o formato informado", "explicando"],
          ["repetir o nome do formato", "a quantidade de vezes que eu disse " + aspas2(d.formato), "o formato", "repetindo"]
        ];
      case "procedimento":
        return [
          ["resumir " + aspas2(d.procedimento), "o tamanho do resumo", "o que eu fiz", "resumindo"],
          ["contar o procedimento de tr\xE1s pra frente", "a ordem da hist\xF3ria", "o procedimento", "contando"]
        ];
      case "palavras":
        return [
          ["soletrar " + aspas2(palavra), "o tempo de leitura", "o assunto", "soletrando"],
          ["abreviar a conversa", "o tamanho da conversa", "o assunto", "abreviando"],
          ["trocar " + aspas2(palavra) + " de lugar", "a ordem das palavras", "o sentido que eu quis dar", "trocando"]
        ];
      case "base":
        return [
          ["reler a frase", "o n\xFAmero de leituras", "o que eu quis dizer", "relendo"],
          ["explicar a frase", "o espa\xE7o da explica\xE7\xE3o", "a frase que eu escrevi", "explicando"]
        ];
      case "termos":
        return [["repetir " + aspas2(d.obrigatorios[0]), "a quantidade de men\xE7\xF5es ao trecho", "o que estava escrito", "repetindo"]];
      default:
        return [
          ["explicar " + f.sujeito, "o tamanho da explica\xE7\xE3o", "o assunto", "explicando"],
          ["encurtar " + f.sujeito, "o tamanho do texto", "o que eu quis dizer", "encurtando"]
        ];
    }
  }
  var planos2 = [
    ["medida", "falsa_profundidade", (a, b, c) => ["Se eu resolver " + a + ", o que muda?", "Muda " + b + ". Pra mudar " + c + " eu teria que fazer bem mais do que isso.", "J\xE1 deu trabalho s\xF3 de explicar a diferen\xE7a."]],
    ["prova", "circularidade", (a, b, c, g) => ["Como \xE9 que se faz pra " + a + "?", "Come\xE7a " + g + ". Se isso der certo, j\xE1 comecei.", "Se continuar dando certo, j\xE1 continuei."]],
    ["esforco", "redundancia", (a, b, c) => ["Quanto trabalho d\xE1 " + a + "?", "O dobro, se eu fizer duas vezes e resolver contar as duas.", "Uma economia boa seria parar na primeira."]],
    ["ordem", "confusao_temporal", (a, b, c, g) => ["Era pra " + a + " antes ou depois?", "Enquanto eu estava " + g + ", j\xE1 era tarde pra fazer antes.", "Depois ainda dava tempo de explicar que era tarde."]],
    ["adiamento", "confusao_temporal", (a, b, c) => ["E se eu deixar pra " + a + " depois?", "J\xE1 posso adiantar uma coisa. Vai ficar pra depois.", "A \xFAnica coisa adiantada \xE9 o aviso."]],
    ["economia", "conclusao_vazia", (a, b, c) => ["Eu podia " + a + " em menos palavras?", "Podia. O espa\xE7o que eu ia economizar ficou todo nessa pergunta.", "Ainda bem que eu n\xE3o prometi economia."]],
    ["unidade", "repeticao_semantica", (a, b, c) => ["Pra que " + a + " outra vez?", "Pra poder dizer \u201Coutra vez\u201D com toda a precis\xE3o que a segunda vez permite.", "Na primeira faltava justamente a outra."]],
    ["escopo", "falsa_explicacao", (a, b, c) => ["Tem diferen\xE7a entre " + a + " e dizer que vou fazer isso?", "Tem. At\xE9 aqui eu s\xF3 gastei a parte de dizer.", "A diferen\xE7a est\xE1 bem aqui na frase."]],
    ["troca", "falsa_explicacao", (a, b, c) => ["O que mudaria se eu resolvesse " + a + "?", "Mudaria " + b + ". " + inicial(c) + " fica fora dessa conta.", "A conta era s\xF3 das palavras."]],
    ["limite", "falsa_profundidade", (a, b, c) => ["D\xE1 pra " + a + " at\xE9 onde?", "At\xE9 o ponto em que eu paro. Posso at\xE9 passar do ponto, mas a\xED parei mais adiante.", "Visto daqui, o limite andou junto."]]
  ];
  var inicial = (s) => s[0].toUpperCase() + s.slice(1);
  function alternativa(id, [ato, medida, alvo, gerundio]) {
    switch (id) {
      case "medida":
        return ["condicional", "Se eu resolver " + ato + ", muda " + medida + ". " + inicial(alvo) + " n\xE3o entra nessa conta."];
      case "prova":
        return ["instrucao", "Pra " + ato + ", eu come\xE7aria " + gerundio + ". \xC9 cedo pra saber se terminei, mas que comecei, comecei."];
      case "esforco":
        return ["correcao", "Ia " + ato + " duas vezes pra ter menos trabalho. Pensando na parte do duas vezes, vou rever essa economia."];
      case "ordem":
        return ["temporal", "Antes de " + ato + ", ainda dava pra dizer \u201Cdepois eu fa\xE7o\u201D. Durante j\xE1 fica meio tarde pra esse depois."];
      case "adiamento":
        return ["antecipacao", "Resolvi deixar pra depois essa hist\xF3ria de " + ato + ". A parte de resolver eu j\xE1 adiantei."];
      case "economia":
        return ["contrafactual", "Se eu gastasse menos palavras pra dizer que ia " + ato + ", sobrava o espa\xE7o que eu acabei de ocupar."];
      case "unidade":
        return ["contagem", "Uma vez era s\xF3 " + ato + ". Duas j\xE1 d\xE1 pra chamar de repeti\xE7\xE3o sem exagerar na conta."];
      case "escopo":
        return ["distincao", "Uma coisa \xE9 " + ato + ". Outra \xE9 anunciar que vou fazer isso. No an\xFAncio eu j\xE1 avancei bastante."];
      case "troca":
        return ["balanco", "S\xF3 de " + ato + " j\xE1 muda " + medida + ". Pra mudar " + alvo + ", essa manobra toda \xE9 bem pouca coisa."];
      case "limite":
        return ["definicao", "Meu limite pra " + ato + " \xE9 a hora em que eu paro. Bastante preciso, depois que eu paro."];
    }
  }
  function comporOperacoes(d, f) {
    return predicados(d, f).flatMap((args) => planos2.map(([ideia, mecanismo, realizar2]) => {
      const [pergunta, resposta, volta] = realizar2(...args);
      return { ideia, mecanismo, pergunta, resposta, volta, alternativa: alternativa(ideia, args) };
    }));
  }

  // Engines/0.5.5/gramatica.mjs
  var MECANISMOS = Object.freeze(["redundancia", "falsa_explicacao", "circularidade", "confusao_temporal", "conclusao_vazia", "falsa_profundidade", "repeticao_semantica"]);
  function relacoes(f) {
    const { sujeito: s, de, aparecer } = f;
    const op = (ideia, mecanismo, pergunta, resposta, volta) => ({ ideia, mecanismo, pergunta, resposta, volta });
    return [
      op("unidade", "redundancia", "Se eu falar " + de + " duas vezes, o que \xE9 que dobra?", "Dobra a explica\xE7\xE3o. " + inicial2(s) + " j\xE1 estava" + (f.ser === "s\xE3o" ? "m" : "") + " aqui da primeira vez.", "A segunda vez conta s\xF3 como segunda vez."),
      op("recorte", "conclusao_vazia", "O que ficou de fora quando eu falei " + de + "?", "A parte que eu deixei de fora.", "Se eu contar essa parte agora, ela j\xE1 entra."),
      op("prova", "circularidade", "Onde foi que eu falei " + de + "?", "Fui procurar e encontrei justo na parte em que eu estava falando disso.", "A pista era eu ter falado."),
      op("ordem", "confusao_temporal", "Quando foi que " + s + (f.ser === "s\xE3o" ? " entraram" : " entrou") + " na conversa?", "Logo depois da parte em que eu ainda ia falar disso.", "Naquela hora ainda era depois."),
      op("troca", "falsa_explicacao", "Dava pra falar de outra coisa no lugar " + de + "?", "Dava. O que complicava era continuar no mesmo assunto.", "A\xED eu tinha que voltar."),
      op("limite", "falsa_profundidade", "At\xE9 onde vai a explica\xE7\xE3o " + de + "?", "Eu ia dizer que vai longe. S\xF3 que ela acaba exatamente onde eu paro de explicar.", "Daqui pra frente seria continua\xE7\xE3o."),
      op("eco", "repeticao_semantica", "Como resumir " + s + " sem perder o resumo?", "Resumindo. O dif\xEDcil \xE9 resumir a parte em que eu explico que resumi.", "Essa parte cresceu no resumo."),
      op("escala", "falsa_profundidade", "E o tamanho " + de + " nessa conversa?", "Em palavras d\xE1 pra medir. O problema \xE9 que medir em palavras j\xE1 acrescenta palavras.", "Acrescentei mais umas s\xF3 de fazer a conta."),
      op("ausencia", "falsa_explicacao", "Como saber se " + s + " " + aparecer + " aqui?", "Imagina se eu n\xE3o tivesse falado nisso. Era isso que estaria faltando.", "Falei pra n\xE3o precisar imaginar."),
      op("fim", "conclusao_vazia", "Quando \xE9 que eu termino de falar " + de + "?", "Eu podia terminar agora. Podia at\xE9 ter terminado antes de dizer agora.", "Agora j\xE1 passou aquele agora."),
      op("volta", "circularidade", "Pra onde ia essa conversa sobre " + s + "?", "Eu dei a volta toda e achei o come\xE7o. Acho que era pra c\xE1.", "Pelo menos o come\xE7o eu reconheci."),
      op("economia", "redundancia", "Precisa mesmo explicar " + s + "?", "Claro que dava pra poupar uma explica\xE7\xE3o. S\xF3 gastei uma pra explicar a economia.", "No total ficou elas por elas."),
      op("nome", "repeticao_semantica", "Qual \xE9 o nome dessa parte em que eu explico " + s + "?", "Explica\xE7\xE3o. Fui pela explica\xE7\xE3o mais f\xE1cil de explicar.", "O nome explica a escolha do nome."),
      op("adiamento", "confusao_temporal", "Posso deixar " + s + " pra depois?", "Podia antes de mencionar. Agora o depois vai ter que valer pra pr\xF3xima vez.", "Desta vez j\xE1 foi."),
      op("escopo", "falsa_explicacao", "E se eu tirar " + s + " do texto?", "A\xED vai faltar precisamente o que eu tirei.", "Se eu puser de volta, resolvo o problema que acabei de criar."),
      op("distancia", "falsa_profundidade", "Existe alguma coisa por tr\xE1s " + de + "?", "Aqui atr\xE1s s\xF3 vem a pr\xF3xima frase.", "Que no caso \xE9 esta.")
    ];
  }
  var inicial2 = (s) => s.charAt(0).toLocaleUpperCase("pt-BR") + s.slice(1);
  function realizar(f, r, grau, rng) {
    const n2 = rng(), q2 = r.pergunta, a = r.resposta;
    let forma = "pergunta", principal = q2 + " " + a;
    if (r.alternativa && n2 < 0.55) [forma, principal] = r.alternativa;
    else if (n2 > 0.86 && grau >= 2) {
      forma = "deliberacao";
      principal = "Fiquei pensando. " + q2 + " " + a;
    } else if (n2 > 0.65 && grau >= 3) {
      forma = "dialogo";
      principal = q2 + " Eu diria o seguinte. " + a;
    }
    if (grau >= 4) principal += " " + r.volta;
    if (grau === 5) principal += " " + (rng() < 0.5 ? "Agora reli a pergunta que eu tinha na cabe\xE7a e quase respondi de novo." : "Fui ver de onde veio essa certeza. Veio do que eu acabei de dizer.");
    return { principal, forma };
  }

  // Engines/0.5.5/operacoes-contextuais.mjs
  var R2 = "redundancia";
  var F2 = "falsa_explicacao";
  var C2 = "circularidade";
  var T2 = "confusao_temporal";
  var V2 = "conclusao_vazia";
  var P3 = "falsa_profundidade";
  var S2 = "repeticao_semantica";
  var n = (s) => String(s ?? "").normalize("NFC").toLocaleLowerCase("pt-BR").trim();
  var unidade = (id, acao, consequencia, oposto, medida, antes, gerundio) => ({ id, acao, consequencia, oposto, medida, antes, gerundio });
  var lex = {
    formato: [
      unidade("contorno", "definir o contorno", "o contorno ficar definido", "deixar o contorno indefinido", "a defini\xE7\xE3o do contorno", "o contorno estar definido", "definindo o contorno"),
      unidade("geometria", "mudar de formato", "ter outro formato", "manter o mesmo formato", "a diferen\xE7a de formato", "o formato mudar", "mudando de formato")
    ],
    procedimento: [
      unidade("finalizacao", "terminar o procedimento", "o procedimento ficar terminado", "deixar o procedimento por terminar", "a parte que falta terminar", "o procedimento terminar", "terminando o procedimento"),
      unidade("execucao", "realizar o procedimento", "o procedimento estar realizado", "deixar o procedimento por realizar", "o que falta realizar", "o procedimento estar realizado", "realizando o procedimento"),
      unidade("detalhes", "acrescentar um detalhe", "ter um detalhe a mais", "n\xE3o acrescentar esse detalhe", "a quantidade de detalhes", "o detalhe ser acrescentado", "acrescentando um detalhe")
    ],
    produtos: [
      unidade("uso", "utilizar um produto", "ter utilizado esse produto", "n\xE3o utilizar esse produto", "a quantidade de produtos utilizados", "o produto ser utilizado", "utilizando um produto"),
      unidade("contagem", "contar os produtos", "chegar \xE0 quantidade de produtos", "deixar a quantidade sem contar", "a quantidade de contagens", "a contagem terminar", "contando os produtos")
    ],
    sofa: [
      unidade("repouso", "descansar", "estar descansando", "fazer alguma coisa que n\xE3o seja descansar", "o tempo de descanso", "o descanso come\xE7ar", "descansando"),
      unidade("posicao", "continuar sentado", "permanecer sentado", "deixar de estar sentado", "a quantidade de movimentos", "a pessoa se levantar", "continuando sentado")
    ],
    cafe: [
      unidade("bebida", "tomar caf\xE9", "ter tomado caf\xE9", "deixar o caf\xE9 sem tomar", "a quantidade de caf\xE9", "o caf\xE9 ser tomado", "tomando caf\xE9"),
      unidade("espera", "esperar pelo caf\xE9", "passar um tempo esperando pelo caf\xE9", "n\xE3o esperar pelo caf\xE9", "o tempo de espera", "a espera terminar", "esperando pelo caf\xE9")
    ],
    chuva: [
      unidade("abrigo", "ficar ao abrigo da chuva", "estar protegido da chuva", "ficar exposto \xE0 chuva", "o tempo ao abrigo", "a chuva passar", "ficando ao abrigo da chuva")
    ],
    domingo: [
      unidade("calendario", "chegar ao domingo", "estar no domingo", "estar em outro dia", "o tempo at\xE9 domingo", "o domingo chegar", "chegando ao domingo")
    ],
    amizade: [
      unidade("companhia", "fazer companhia", "estar fazendo companhia", "deixar a outra pessoa sem essa companhia", "o tempo de companhia", "a companhia come\xE7ar", "fazendo companhia")
    ],
    sono: [
      unidade("dormir", "come\xE7ar a dormir", "j\xE1 n\xE3o estar come\xE7ando a dormir", "continuar acordado", "o tempo de sono", "o sono come\xE7ar", "come\xE7ando a dormir"),
      unidade("acordar", "acordar", "deixar de estar dormindo", "continuar dormindo", "o tempo acordado", "a pessoa acordar", "acordando")
    ],
    casa: [
      unidade("ficar", "permanecer em casa", "continuar em casa", "sair de casa", "o tempo em casa", "a pessoa sair de casa", "permanecendo em casa"),
      unidade("voltar", "voltar para casa", "chegar novamente em casa", "n\xE3o ter sa\xEDdo de casa", "a dist\xE2ncia da volta", "a pessoa voltar", "voltando para casa")
    ],
    festa: [
      unidade("vontade", "querer ir \xE0 festa", "ter vontade de ir", "n\xE3o querer ir", "a diferen\xE7a de vontade", "a vontade mudar", "querendo ir \xE0 festa")
    ]
  };
  var ops = [
    ["identidade", S2, "afirmacao", (x) => `A particularidade de ${x.acao} \xE9 justamente ${x.consequencia}.`, (x) => `E a parte contr\xE1ria seria ${x.oposto}.`],
    ["tempo", T2, "temporal", (x) => `Antes de ${x.antes}, ainda \xE9 cedo para tratar isso como algo que j\xE1 aconteceu.`, (x) => `Depois desse momento, o antes j\xE1 ficou para tr\xE1s.`],
    ["distincao", F2, "contraste", (x) => `Uma coisa \xE9 ${x.acao}. Outra coisa \xE9 ${x.oposto}. A diferen\xE7a entre as duas est\xE1 justamente nessa diferen\xE7a.`, (x) => `N\xE3o s\xE3o a mesma coisa, principalmente por serem coisas diferentes.`],
    ["consequencia", C2, "condicional", (x) => `Se a ideia \xE9 ${x.acao}, um bom resultado seria ${x.consequencia}. At\xE9 porque, se fosse outra ideia, seria outra ideia.`, (x) => `O resultado volta justamente ao que se pretendia como resultado.`],
    ["medida", P3, "pergunta_resposta", (x) => `Qual \xE9 a medida mais adequada? Depende da medida em quest\xE3o: ${x.medida}. Para medir isso, seria preciso considerar justamente o que se quer medir.`, (x) => `A conta continua dependendo daquilo que entra na conta.`],
    ["processo", R2, "ressalva", (x) => `Para ${x.acao}, existe uma parte fundamental, que \xE9 a parte de estar ${x.gerundio}.`, (x) => `Antes dessa parte, ainda n\xE3o se chegou a essa parte.`],
    ["final", V2, "conclusao", (x) => `No fim das contas, ${x.acao} e ${x.oposto} s\xE3o possibilidades diferentes. E essa \xE9 justamente a conclus\xE3o da diferen\xE7a.`, (x) => `Se fosse a mesma coisa, a conclus\xE3o seria outra.`]
  ];
  var alternativas = [
    (x) => `Existe uma rela\xE7\xE3o bastante direta entre ${x.acao} e ${x.consequencia}. \xC9 praticamente a rela\xE7\xE3o de uma coisa com ela mesma.`,
    (x) => `Quando se chega ao momento de ${x.acao}, a parte que veio antes j\xE1 passou da condi\xE7\xE3o de ainda n\xE3o ter vindo.`,
    (x) => `Se algu\xE9m resolver ${x.oposto}, a conclus\xE3o j\xE1 n\xE3o ser\xE1 sobre ${x.acao}. Teria que ser outra conclus\xE3o.`,
    (x) => `O objetivo de ${x.acao} pode muito bem ser ${x.consequencia}. Se esse objetivo for atingido, j\xE1 se atingiu o objetivo.`,
    (x) => `Considerando ${x.medida}, existe uma diferen\xE7a importante entre medir e n\xE3o medir. Sem a primeira parte, a medida fica por medir.`,
    (x) => `A diferen\xE7a entre ${x.acao} e come\xE7ar a fazer isso \xE9 que, na segunda op\xE7\xE3o, a parte do come\xE7o j\xE1 come\xE7ou.`,
    (x) => `A conclus\xE3o sobre ${x.acao} depende muito de qual conclus\xE3o se tira de ${x.acao}. No fim, a conclus\xE3o \xE9 essa.`
  ];
  function operacoesContextuais(d, f) {
    let keys = [];
    if (["formato", "procedimento", "produtos"].includes(f.id)) keys = [f.id];
    if (f.id === "palavras") {
      const a = new Set(d.palavras.map(n));
      if (a.has("sof\xE1") || a.has("pregui\xE7a") || a.has("descanso")) keys.push("sofa");
      if (a.has("caf\xE9")) keys.push("cafe");
      if (a.has("chuva") || a.has("guarda-chuva")) keys.push("chuva");
      if (a.has("domingo")) keys.push("domingo");
      if (a.has("amizade") || a.has("amigo") || a.has("amigos")) keys.push("amizade");
    }
    if (f.id === "base") {
      const k3 = n(d.textoBase).replace(/[.!…]+$/u, "");
      if (/^(?:hoje )?(?:eu )?não vou sair de casa$/u.test(k3)) keys = ["casa"];
      if (/^(?:eu )?(?:estou|tô) com sono$/u.test(k3)) keys = ["sono"];
      if (/^(?:eu )?não quero ir à festa(?: amanhã)?$/u.test(k3)) keys = ["festa"];
    }
    return keys.flatMap((k3) => lex[k3].flatMap((x) => ops.flatMap(([id, m, forma, principal, volta], i) => [principal(x), alternativas[i](x)].map((texto, j) => ({
      ideia: "op_" + x.id + "_" + id,
      mecanismo: m,
      forma: j ? "afirmacao" : forma,
      texto,
      volta: volta(x),
      fecho: "E \xE9 exatamente essa a diferen\xE7a que faz diferen\xE7a.",
      contextoReal: true,
      composicional: true,
      dominio: f.id
    })))));
  }

  // Engines/0.5.5/contextual.mjs
  var norm2 = (s) => String(s ?? "").normalize("NFC").trim().toLocaleLowerCase("pt-BR");
  var unir2 = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " e " + a.at(-1);
  var fim2 = (s) => /[.!?…]$/u.test(s) ? s : s + ".";
  var R3 = "redundancia";
  var F3 = "falsa_explicacao";
  var C3 = "circularidade";
  var T3 = "confusao_temporal";
  var V3 = "conclusao_vazia";
  var P4 = "falsa_profundidade";
  var S3 = "repeticao_semantica";
  var registro = (ideia, mecanismo, formas4, voltas, fechos) => ({ ideia, mecanismo, formas: formas4, voltas, fechos });
  var formas3 = {
    quadrado: { contraste: "redondo", aspecto: "quatro lados", limite: "os cantos" },
    redondo: { contraste: "quadrado", aspecto: "o contorno arredondado", limite: "o contorno" },
    oval: { contraste: "quadrado", aspecto: "o contorno oval", limite: "o contorno" },
    amendoado: { contraste: "quadrado", aspecto: "o contorno amendoado", limite: "o contorno" },
    bailarina: { contraste: "redondo", aspecto: "o formato bailarina", limite: "o contorno" },
    stiletto: { contraste: "quadrado", aspecto: "a ponta", limite: "a ponta" }
  };
  function geometria(v) {
    const g = formas3[norm2(v)];
    const out = [
      registro("identidade_final", R3, [`O formato final ficou ${v}, inclusive na parte em que o formato ficou definido.`, `O formato foi ${v}. Depois de definido o formato, ficou definido tamb\xE9m qual era o formato.`], ["Afinal, o que define o formato \xE9 justamente o formato."], ["No fim, o formato ficou sendo o formato final."]),
      registro("alternativa_contrafactual", F3, [`O formato ficou ${v}. Se tivesse ficado de outro formato, j\xE1 seria outro formato.`, `O formato final foi ${v}, com a particularidade de que outro formato seria um formato diferente.`], ["A diferen\xE7a entre os dois seria principalmente a diferen\xE7a."], ["E a\xED a conclus\xE3o dependeria do formato que tivesse ficado."]),
      registro("processo_resultado", T3, [`O formato ficou ${v}. A parte de chegar ao formato termina na hora em que se chega ao formato.`, `O formato final foi ${v}. Antes de chegar ao resultado final, ainda se estava antes do resultado final.`], ["Depois desse ponto, a chegada j\xE1 fica no passado."], ["O final, no caso, ficou para o final."]),
      registro("criterio_circular", C3, [`O formato foi ${v}. \xC9 justamente por esse formato que d\xE1 para saber qual foi o formato.`, `O formato ficou ${v}. A resposta para a quest\xE3o do formato acabou sendo o pr\xF3prio formato.`], ["Quando a quest\xE3o retorna, a resposta continua no mesmo lugar."], ["A conclus\xE3o acaba voltando ao ponto de partida."])
    ];
    if (g) out.push(
      registro("exclusao_geometrica", F3, [`O formato ficou ${v}. A diferen\xE7a para o ${g.contraste} \xE9 principalmente a de ser outro formato.`, `Formato ${v}. Se fosse ${g.contraste}, seria um excelente exemplo de outro formato.`], ["A distin\xE7\xE3o faz uma diferen\xE7a bastante diferente."], ["O resultado ficou de um lado dessa diferen\xE7a."]),
      registro("parte_todo_geometria", P4, [`Existe muita coisa por tr\xE1s de um formato ${v}. Principalmente ${g.aspecto}.`, `O formato ${v} tem uma rela\xE7\xE3o muito pr\xF3xima com ${g.aspecto}, principalmente na parte em que um depende do outro.`], ["Sem essa parte, a an\xE1lise j\xE1 teria que considerar outra parte."], ["No fim, o conjunto continua sendo o conjunto."]),
      registro("limite_geometrico", V3, [`O formato ${v} vai at\xE9 onde termina o formato. Fora desse limite, a an\xE1lise j\xE1 \xE9 sobre o que fica de fora.`, `O formato ${v} tem limites. O que fica fora deles j\xE1 n\xE3o fica dentro.`], ["O limite tem essa fun\xE7\xE3o muito espec\xEDfica de limitar."], ["At\xE9 aqui, pelo menos, chegamos ao limite."])
    );
    return out;
  }
  function procedimento(v) {
    const x = fim2(v);
    return [
      registro("acabamento_fim", S3, [`${x} O acabamento foi de acabar mesmo.`, `${x} O acabamento \xE9 aquela parte que acaba o que ainda estava sendo acabado.`], ["Porque se ainda falta acabar, ainda n\xE3o acabou."], ["Acabado o que faltava, acaba inclusive o que faltava acabar."]),
      registro("etapas_fim", T3, [`${x} O procedimento chega ao fim depois da parte que ainda n\xE3o era o fim.`, `${x} Antes da \xFAltima etapa, ainda existe a etapa de chegar \xE0 \xFAltima etapa.`], ["Da\xED em diante, a etapa anterior j\xE1 ficou para tr\xE1s."], ["E essa \xE9 a \xFAltima parte da quest\xE3o da \xFAltima parte."]),
      registro("detalhe_diferenca", P4, [`${x} S\xE3o pequenos detalhes que fazem toda a diferen\xE7a entre ter e n\xE3o ter esses pequenos detalhes.`, `${x} A diferen\xE7a que um detalhe faz \xE9 especialmente vis\xEDvel quando a compara\xE7\xE3o \xE9 com a falta dele.`], ["Um detalhe a mais \xE9, nesse sentido, um detalhe a mais."], ["E a diferen\xE7a acaba ficando nos detalhes."]),
      registro("resultado_identidade", C3, [`${x} O resultado ficou assim porque foi assim que ficou.`, `${x} Existem resultados que v\xE3o al\xE9m do resultado. Esse, por exemplo, ficou exatamente nele.`], ["Se fosse outro resultado, a conclus\xE3o j\xE1 seria sobre outro."], ["No fim das contas, voltamos ao resultado."]),
      registro("esforco_processo", R3, [`${x} O processo d\xE1 trabalho justamente na parte em que o trabalho precisa ser feito.`, `${x} Uma parte importante de realizar o procedimento \xE9 a parte em que ele \xE9 realizado.`], ["\xC9 nessa parte que fazer deixa de ser apenas uma possibilidade."], ["O feito fica feito e o resto j\xE1 \xE9 outra quest\xE3o."]),
      registro("conclusao_importancia", V3, [`${x} E o mais importante de tudo isso \xE9 justamente a import\xE2ncia que tudo isso tem.`, `${x} No fim, a conclus\xE3o \xE9 que o resultado final \xE9 a parte final do resultado.`], ["A conclus\xE3o s\xF3 fica mais longa se a gente continuar concluindo."], ["O que encerra a quest\xE3o \xE9 justamente o encerramento."])
    ];
  }
  function produtos(a) {
    const lista = unir2(a), inicio = "Usei " + lista + ".", pl = a.length > 1;
    const out = [
      registro("uso_selecao", F3, [`${inicio} O crit\xE9rio para entrar na lista do que usei foi ter sido usado.`, `${inicio} A rela\xE7\xE3o entre os produtos utilizados e o que utilizei \xE9 principalmente a utiliza\xE7\xE3o.`], ["O que n\xE3o foi usado ficaria em outra categoria."], ["Uma categoria que, no caso, n\xE3o \xE9 esta."]),
      registro("quantidade_constante", R3, [`${inicio} Se eu contar ${pl ? "os produtos" : "o produto"} duas vezes, vou ter duas contagens e a mesma quantidade.`, `${inicio} Uma segunda contagem n\xE3o aumenta o que foi utilizado. Aumenta o trabalho de contar.`], ["J\xE1 a terceira contagem seria uma terceira contagem."], ["A quantidade continua onde estava."]),
      registro("ordem_uso", T3, [`${inicio} A parte de utilizar vem antes da parte de ter utilizado.`, `${inicio} Depois de usar, j\xE1 d\xE1 para considerar o uso como algo que aconteceu antes.`], ["Antes disso, ainda seria cedo para dizer depois."], ["O depois, no caso, j\xE1 veio depois."]),
      registro("ausencia_uso", V3, [`${inicio} Se algum outro produto tivesse sido usado, j\xE1 estar\xEDamos considerando algum outro produto.`, `${inicio} O que ficou de fora dessa rela\xE7\xE3o ficou de fora da rela\xE7\xE3o.`], ["Acrescentar outra possibilidade n\xE3o acrescenta outro fato."], ["E o que foi usado continua sendo o que foi usado."])
    ];
    if (a.some((p) => norm2(p) === "esmalte nude")) out.push(registro("cor_identidade", S3, [`${inicio} A particularidade do nude \xE9 justamente a tonalidade nude.`, `${inicio} O esmalte nude tem essa caracter\xEDstica muito espec\xEDfica de ser nude.`], ["Se fosse outra tonalidade, j\xE1 n\xE3o estar\xEDamos falando da mesma tonalidade."], ["A quest\xE3o da cor acaba sendo uma quest\xE3o de cor."]));
    return out;
  }
  var cenas = [
    { chaves: ["domingo", "s\xE1bado", "fim de semana"], grupo: "tempo_livre", rels: [
      registro("dia_calendario", T3, ["A vantagem do fim de semana \xE9 que ele chega na semana em que a semana chega ao fim.", "O domingo tem um lugar muito espec\xEDfico na semana, principalmente no dia que \xE9 domingo."], ["Antes dele ainda n\xE3o era esse dia."], ["Depois, j\xE1 \xE9 depois desse dia."]),
      registro("tempo_descanso", C3, ["O descanso \xE9 um intervalo entre fazer alguma coisa e voltar a fazer alguma coisa. O intervalo \xE9 justamente a parte entre as duas.", "O tempo livre \xE9 uma \xF3tima oportunidade para deixar o tempo livre de ocupar o tempo livre."], ["Ocupado o tempo, sobra menos tempo desocupado."], ["E a quest\xE3o volta ao tempo que estava livre."])
    ] },
    { chaves: ["sof\xE1", "pregui\xE7a", "descanso"], grupo: "repouso", rels: [
      registro("economia_movimento", F3, ["O sof\xE1 permite uma economia consider\xE1vel de movimento, sobretudo na parte em que n\xE3o \xE9 preciso se movimentar.", "A vantagem de descansar sem levantar \xE9 que a parte de levantar pode ficar para quando for necess\xE1rio levantar."], ["A quest\xE3o de levantar ainda pode ficar onde estava."], ["Quanto menos movimento, menor a movimenta\xE7\xE3o."]),
      registro("medida_repouso", P4, ["Medir o descanso d\xE1 um certo trabalho, o que atrapalha um pouco a ideia de medir o descanso.", "Existe uma diferen\xE7a importante entre descansar e trabalhar para conseguir descansar. O trabalho \xE9 a parte que n\xE3o \xE9 descanso."], ["O esfor\xE7o de medir j\xE1 entraria em outra conta."], ["E a conta pode ficar para depois."]),
      registro("posicao_constante", C3, ["A ideia de permanecer no sof\xE1 \xE9 excelente para quem pretende continuar no lugar em que pretende permanecer.", "Para continuar sentado, a primeira provid\xEAncia \xE9 evitar a parte em que se deixa de estar sentado."], ["Uma mudan\xE7a de posi\xE7\xE3o mudaria principalmente a posi\xE7\xE3o."], ["O ponto de chegada pode ser o pr\xF3prio ponto de partida."])
    ] },
    { chaves: ["caf\xE9"], grupo: "cafe", rels: [
      registro("antes_depois_cafe", T3, ["O melhor momento para considerar o depois do caf\xE9 \xE9 quando o caf\xE9 j\xE1 deixou de ser uma coisa para depois.", "Antes do caf\xE9 ainda n\xE3o d\xE1 para falar do depois como uma coisa que j\xE1 aconteceu."], ["A ordem faz diferen\xE7a principalmente na ordem."], ["O caf\xE9 fica entre o antes e o depois."]),
      registro("unidade_cafe", R3, ["Um caf\xE9 tem uma particularidade importante na contagem de caf\xE9s. \xC9 um caf\xE9 a mais do que nenhum caf\xE9.", "A diferen\xE7a entre um caf\xE9 e dois caf\xE9s \xE9, em termos de caf\xE9, um caf\xE9."], ["Mais um mudaria principalmente a quantidade."], ["Por enquanto a matem\xE1tica fica no caf\xE9."]),
      registro("essencia_cafe", S3, ["O caf\xE9 tem essa particularidade bastante espec\xEDfica de ser caf\xE9.", "Existe uma quest\xE3o fundamental no caf\xE9: a parte que faz dele caf\xE9."], ["Se essa parte fosse outra, j\xE1 seria outra quest\xE3o."], ["A conclus\xE3o retorna ao caf\xE9."])
    ] },
    { chaves: ["chuva", "guarda-chuva"], grupo: "chuva", rels: [
      registro("molhado_seco", F3, ["A diferen\xE7a entre a chuva e a falta de chuva fica especialmente percept\xEDvel na parte em que chove.", "Um guarda-chuva tem uma rela\xE7\xE3o muito direta com a chuva, especialmente na hora em que existe chuva para ele guardar do lado de fora."], ["Sem chuva, essa rela\xE7\xE3o fica para outra ocasi\xE3o."], ["A quest\xE3o toda depende da quest\xE3o da chuva."]),
      registro("tempo_chuva", T3, ["Quando a chuva termina, o per\xEDodo de chuva passa a ser o per\xEDodo em que estava chovendo.", "Antes de chover, o depois da chuva ainda est\xE1 antes de chover."], ["Depois disso, o antes j\xE1 ficou para tr\xE1s."], ["\xC9 uma quest\xE3o de tempo, inclusive meteorol\xF3gico."])
    ] },
    { chaves: ["mar\xE9", "praia", "mar"], grupo: "mar", rels: [
      registro("limite_agua", P4, ["O mar tem uma profundidade muito maior quando a compara\xE7\xE3o \xE9 com a parte que n\xE3o \xE9 profunda.", "A mar\xE9 tem essa rela\xE7\xE3o com a altura que depende bastante de at\xE9 onde ela chega."], ["O limite muda quando muda o limite."], ["A profundidade da quest\xE3o acaba sendo bastante literal."])
    ] },
    { chaves: ["amizade", "amigo", "amigos", "amiga", "amigas"], grupo: "amizade", rels: [
      registro("reciprocidade_amizade", C3, ["Amizade \xE9 uma rela\xE7\xE3o em que o outro lado tamb\xE9m \xE9 um lado da rela\xE7\xE3o.", "A amizade tem duas pontas, principalmente quando se considera que cada pessoa est\xE1 em uma ponta diferente."], ["O encontro das duas pontas \xE9 justamente o encontro."], ["No fim, \xE9 uma quest\xE3o de estar dos dois lados."]),
      registro("companhia", P4, ["A diferen\xE7a que uma companhia faz \xE9 muito diferente quando a compara\xE7\xE3o \xE9 com a falta de companhia.", "Ter companhia \xE9 uma forma bastante eficaz de n\xE3o estar sem companhia."], ["Na aus\xEAncia dela, o resultado seria outro."], ["E a diferen\xE7a \xE9 justamente essa diferen\xE7a."])
    ] },
    { chaves: ["saudade"], grupo: "saudade", rels: [
      registro("ausencia", P4, ["A saudade \xE9 curiosa porque a parte que mais faz falta \xE9 justamente a parte que est\xE1 faltando.", "O que falta na saudade tem uma presen\xE7a muito grande, principalmente pela aus\xEAncia."], ["Se n\xE3o faltasse, a explica\xE7\xE3o da falta mudaria."], ["E voltamos justamente ao que faz falta."])
    ] },
    { chaves: ["foto", "selfie", "fotografia"], grupo: "foto", rels: [
      registro("momento_foto", T3, ["Uma foto \xE9 uma maneira de guardar o momento em que o momento estava acontecendo.", "Depois da foto, o momento fotografado j\xE1 \xE9 o momento de antes da foto."], ["O instante continua sendo aquele instante."], ["Mesmo depois, o antes fica registrado."]),
      registro("quadro_foto", P4, ["A foto tem uma rela\xE7\xE3o muito importante com o que aparece nela, principalmente na parte que aparece.", "O que ficou fora do enquadramento ficou fora justamente da parte enquadrada."], ["Para mostrar o que ficou fora seria preciso outro enquadramento."], ["O limite da quest\xE3o est\xE1 no limite da imagem."])
    ] }
  ];
  function pessoais(a) {
    const ks = new Set(a.map(norm2));
    const grupos = cenas.filter((c) => c.chaves.some((k3) => ks.has(k3)));
    return grupos.flatMap((c) => c.rels).filter((r) => {
      const need = { "dia_calendario": "domingo", "limite_agua": "mar\xE9", "molhado_seco": "chuva" };
      return !need[r.ideia] || ks.has(need[r.ideia]);
    });
  }
  function base(s) {
    const k3 = norm2(s).replace(/[.!…]+$/u, "");
    if (/^(?:hoje )?(?:eu )?não vou sair de casa$/u.test(k3)) return [
      registro("dentro_fora", F3, ["Por uma quest\xE3o de continuar em casa, sair de casa n\xE3o seria a alternativa mais adequada.", "Sair de casa implicaria diretamente no fato de eu n\xE3o estar mais em casa."], ["Para permanecer aqui, \xE9 importante n\xE3o deixar de estar aqui."], ["E a ideia continua sendo permanecer."]),
      registro("deslocamento", P4, ["A dist\xE2ncia entre mim e a possibilidade de sair pode continuar exatamente como est\xE1, sem deslocamento.", "Uma vantagem de n\xE3o sair \xE9 que o caminho de volta fica bastante reduzido."], ["Principalmente se n\xE3o houver caminho de ida."], ["O ponto final coincide com o ponto de partida."]),
      registro("decisao_constante", C3, ["A decis\xE3o de ficar em casa levou em considera\xE7\xE3o principalmente a possibilidade de ficar em casa.", "Quanto \xE0 possibilidade de sair, ela permanece uma possibilidade justamente porque n\xE3o se tornou uma sa\xEDda."], ["Se a decis\xE3o mudasse, mudaria a decis\xE3o."], ["Por enquanto, ela continua onde estava."])
    ];
    if (/^(?:eu )?(?:estou|tô) com sono$/u.test(k3)) return [
      registro("sono_esforco", F3, ["A parte de explicar o sono n\xE3o pode dar tanto trabalho a ponto de tirar o sono.", "Dormir seria uma solu\xE7\xE3o bastante espec\xEDfica para a quest\xE3o de continuar com sono."], ["Se eu continuar pensando muito nisso, o pensamento pode ocupar o lugar do descanso."], ["A conclus\xE3o pode descansar tamb\xE9m."])
    ];
    if (/^(?:eu )?não quero ir à festa(?: amanhã)?$/u.test(k3)) return [
      registro("vontade_decisao", F3, ["Mesmo que exista a possibilidade de ir, a parte de querer ir n\xE3o est\xE1 acompanhando essa possibilidade.", "Para ir por vontade pr\xF3pria, faltaria justamente a parte da vontade."], ["E sem essa parte j\xE1 n\xE3o seria a mesma vontade."], ["Por enquanto a decis\xE3o continua sendo essa."])
    ];
    return [];
  }
  var continuacoes = {
    [R3]: [C3, V3],
    [F3]: [C3, V3],
    [C3]: [R3, V3],
    [T3]: [C3, V3],
    [V3]: [C3, R3],
    [P4]: [R3, V3],
    [S3]: [R3, V3]
  };
  function planosContextuais(d, f) {
    let regs = [], prefix = "", cobre = false;
    switch (f.id) {
      case "formato":
        regs = geometria(d.formato);
        cobre = true;
        break;
      case "procedimento":
        regs = procedimento(d.procedimento);
        cobre = true;
        break;
      case "produtos":
        regs = produtos(d.produtos);
        cobre = true;
        break;
      case "palavras":
        regs = pessoais(d.palavras);
        cobre = true;
        break;
      case "base":
        regs = base(d.textoBase);
        prefix = fim2(d.textoBase) + " ";
        cobre = true;
        break;
      default:
        return [];
    }
    const novas = [];
    if (f.id === "formato") {
      const v = d.formato;
      novas.push(
        registro("ressalva_obvia", R3, [`O formato ficou ${v}, ressalvada a possibilidade de que outro formato n\xE3o seria esse.`, `Formato ${v}. Com a ressalva de que, se fosse outro, j\xE1 n\xE3o seria esse.`], ["A ressalva s\xF3 faz diferen\xE7a se houver alguma diferen\xE7a."], ["De resto, continua sendo esse."]),
        registro("autocorrecao_inutil", S3, [`O formato ficou ${v}. Ou melhor, ficou no formato ${v}.`, `O formato \xE9 ${v}, ou, sendo mais preciso, \xE9 esse mesmo formato.`], ["A corre\xE7\xE3o n\xE3o chegou a alterar o que estava correto."], ["E seguimos com a mesma informa\xE7\xE3o."]),
        registro("precisao_exagerada", P4, [`O formato final foi ${v}. Em termos de precis\xE3o, o formato coincide com o pr\xF3prio formato.`, `Formato ${v}, com uma margem de diferen\xE7a bastante pequena em rela\xE7\xE3o a ele mesmo.`], ["A margem s\xF3 aumentaria se a compara\xE7\xE3o fosse com outra coisa."], ["A compara\xE7\xE3o termina onde come\xE7ou."]),
        registro("comparacao_vazia", C3, [`O formato ${v} ficou diferente de como ficaria se tivesse ficado diferente.`, `Formato ${v}. Comparando com a hip\xF3tese de outro formato, temos um formato e a hip\xF3tese de outro.`], ["E s\xE3o duas coisas diferentes por serem duas coisas diferentes."], ["Ficamos com a primeira."])
      );
    }
    if (f.id === "procedimento") {
      const v = fim2(d.procedimento);
      novas.push(
        registro("suspense_anticlimatico", T3, [`${v} Depois de todo o processo, aconteceu a parte que acontece quando o processo termina.`, `${v} E no fim, depois de tudo aquilo que veio antes, chegamos ao fim.`], ["Foi exatamente a hora em que o antes passou a ser antes."], ["Depois do fim j\xE1 seria uma continua\xE7\xE3o."]),
        registro("argumentacao_inutil", F3, [`${v} A principal raz\xE3o para considerar que um procedimento foi feito \xE9 a realiza\xE7\xE3o dele.`, `${v} Considerando todos os aspectos do procedimento, o aspecto mais decisivo \xE9 ter sido realizado.`], ["Sem essa parte, a conclus\xE3o seria sobre uma possibilidade."], ["A quest\xE3o do fazer acaba sendo a quest\xE3o do feito."]),
        registro("condicao_obvia", V3, [`${v} Se ainda faltasse terminar, ainda n\xE3o estaria terminado.`, `${v} Se faltasse fazer alguma coisa para finalizar, essa coisa faria parte do que faltava fazer.`], ["A diferen\xE7a est\xE1 precisamente na parte que falta."], ["E o que falta fica para antes da conclus\xE3o."])
      );
    }
    if (f.id === "base" && /^(?:hoje )?(?:eu )?não vou sair de casa[.!…]*$/u.test(norm2(d.textoBase))) {
      novas.push(registro("perda_raciocinio", C3, ["Eu ia pensar no que faria depois de sair, mas lembrei que o depois de sair n\xE3o est\xE1 nos planos de n\xE3o sair.", "Eu estava considerando a volta. A\xED lembrei que, para voltar, teria que ter ido."], ["A possibilidade de ida acaba ficando na possibilidade."], ["E o plano continua sendo ficar."]));
    }
    regs.push(...novas);
    const autorais = regs.flatMap((r) => r.formas.map((texto, i) => ({
      ideia: r.ideia,
      mecanismo: r.mecanismo,
      forma: "contexto_" + (i === 0 ? "afirmacao" : "contraste"),
      texto: (f.id === "palavras" && !d.palavras.every((p) => texto.includes(p)) ? "Sobre " + unir2(d.palavras) + ". " : "") + prefix + texto,
      volta: r.voltas[0],
      fecho: r.fechos[0],
      mecanismosExtras: continuacoes[r.mecanismo],
      incorpora: cobre ? f.id : null,
      contextoReal: true,
      dominio: f.id
    })));
    return [...autorais, ...operacoesContextuais(d, f).map((r) => ({ ...r, incorpora: null, mecanismosExtras: continuacoes[r.mecanismo] }))];
  }
  function contextualizarPlano(r, grau, extensao, rng) {
    const questoes = { formato: "O que define o formato?", procedimento: "Quando se chega ao resultado?", produtos: "O que entra na conta dos produtos?", palavras: "E qual \xE9 a quest\xE3o aqui?", base: "E pensando melhor?" };
    const sujeito = { formato: "o formato", procedimento: "o procedimento", produtos: "os produtos", palavras: "a situa\xE7\xE3o", base: "a situa\xE7\xE3o" }[r.dominio] || "a situa\xE7\xE3o";
    const estruturas = [
      ["afirmacao", r.texto],
      ["pergunta_resposta", questoes[r.dominio] + " " + r.texto],
      ["condicional", "Se a quest\xE3o \xE9 " + sujeito + ", vale considerar o seguinte. " + r.texto],
      ["temporal", "Antes de chegar a qualquer conclus\xE3o, tem essa parte. " + r.texto],
      ["contraste", "Uma coisa \xE9 considerar " + sujeito + ". Outra coisa \xE9 considerar o que isso significa. " + r.texto],
      ["ressalva", r.texto + " S\xF3 tem uma ressalva. " + r.volta],
      ["conclusao", "No fim das contas, a conclus\xE3o \xE9 esta. " + r.texto],
      ["autocorrecao", "Eu ia chegar a outra conclus\xE3o. Ou melhor, a esta. " + r.texto]
    ];
    const disponiveis = r.dominio === "base" ? estruturas.filter((x) => ["afirmacao", "ressalva", "conclusao"].includes(x[0])) : estruturas;
    const [forma, principal] = r.composicional ? [r.forma, r.texto] : disponiveis[Math.floor(rng() * disponiveis.length)];
    const blocos = [principal], mecanismos = [r.mecanismo], regras = [forma];
    if (grau >= 4) blocos[0] += " " + (grau === 5 ? "Pensando melhor, a diferen\xE7a continua sendo a diferen\xE7a." : "A quest\xE3o parece simples at\xE9 a gente considerar a pr\xF3pria quest\xE3o.");
    if (extensao === "curta" && grau >= 4 && forma !== "ressalva") blocos[0] += " " + r.volta;
    if (extensao === "media" && grau === 5) blocos[0] += " " + r.fecho;
    if (extensao !== "curta") {
      blocos.push(forma === "ressalva" ? "Ainda assim, a quest\xE3o continua sendo a mesma." : r.volta);
      mecanismos.push(r.mecanismosExtras[0]);
      regras.push("retomada_contextual");
    }
    if (extensao === "longa") {
      blocos.push(r.fecho);
      mecanismos.push(r.mecanismosExtras[1]);
      regras.push("fecho_contextual");
    }
    return { blocos, mecanismos, regras, forma };
  }

  // Engines/0.5.5/motor-legado.mjs
  var VERSION = "0.3.1";
  function sorteio(seed) {
    if (seed === void 0) return Math.random;
    if (!Number.isSafeInteger(seed)) throw new EntradaInvalida("seed", "Informe uma semente inteira.");
    let n2 = seed >>> 0;
    return () => {
      n2 = n2 + 1831565813 >>> 0;
      let x = Math.imul(n2 ^ n2 >>> 15, 1 | n2);
      x ^= x + Math.imul(x ^ x >>> 7, 61 | x);
      return ((x ^ x >>> 14) >>> 0) / 4294967296;
    };
  }
  var escolher = (a, r) => a[Math.floor(r() * a.length)];
  function linhas(d, focos, f, rng, incorporado, humor) {
    const partes = new Map(focos.map((x) => [x.id, x.linha]));
    if (incorporado) partes.delete(incorporado);
    if (d.produtos.length && d.procedimento && partes.has("produtos") && partes.has("procedimento") && rng() < 0.75) {
      const frase = "Para o procedimento \u201C" + d.procedimento + "\u201D, usei " + unir(d.produtos) + ".";
      partes.delete("produtos");
      partes.delete("procedimento");
      partes.set(["produtos", "procedimento"].includes(f.id) ? f.id : "trabalho", frase);
    }
    partes.delete("termos");
    const base2 = partes.get("base"), foco2 = partes.get(f.id);
    partes.delete("base");
    partes.delete(f.id);
    const fatos = [f.id === "base" ? "" : base2, ...partes.values(), foco2].filter(Boolean).join(" ");
    const cobertos = fatos + " " + humor.join(" ");
    const faltam = d.obrigatorios.filter((t) => !incluiLiteral(cobertos, t));
    if (!faltam.length) return fatos;
    const frases = faltam.filter((t) => /[.!?…]$/u.test(t) || t.split(/\s+/u).length >= 4);
    const termos = faltam.filter((t) => !frases.includes(t)).map((t) => "\u201C" + t + "\u201D");
    const entrada = termos.length ? escolher(["E por falar em ", "Agora, sobre ", "Voltando a "], rng) + unir(termos) + ":" : "";
    return [fatos, ...frases.map(fim), entrada].filter(Boolean).join(" ");
  }
  var pontes = {
    falsa_explicacao: ["Se eu mudar o motivo agora, a explica\xE7\xE3o precisa come\xE7ar de novo.", "Eu podia explicar o porqu\xEA desse porqu\xEA. A\xED eram dois."],
    circularidade: ["Eu ia seguir daqui, mas daqui eu j\xE1 tinha sa\xEDdo.", "No caminho de volta deu pra reconhecer a ida."],
    confusao_temporal: ["Quando eu comecei a dizer isso, essa \xFAltima parte ainda era futuro.", "Antes de eu escrever \u201Cantes\u201D, a ordem parecia mais f\xE1cil."],
    conclusao_vazia: ["Eu tinha mais uma conclus\xE3o. Ficou pra depois do fim.", "Se eu acrescentar s\xF3 mais uma coisa, preciso achar outro fim."],
    falsa_profundidade: ["Fui um pouco mais fundo. L\xE1 embaixo eu continuava pensando a mesma coisa.", "Por esse \xE2ngulo at\xE9 parece outra ideia. De frente \xE9 a mesma."],
    repeticao_semantica: ["Eu ia escolher outra palavra, mas a\xED a palavra repetida ficava sem repeti\xE7\xE3o.", "Li de novo pra ver se repetia. Repetiu na leitura."],
    redundancia: ["Dava pra economizar essa frase inteira. Principalmente se eu n\xE3o tivesse escrito.", "A segunda explica\xE7\xE3o tem a vantagem de vir com a primeira j\xE1 explicada."]
  };
  var mecanismoPonte = { falsa_explicacao: "redundancia", circularidade: "confusao_temporal", confusao_temporal: "circularidade", conclusao_vazia: "confusao_temporal", falsa_profundidade: "circularidade", repeticao_semantica: "redundancia", redundancia: "repeticao_semantica" };
  var mecanismoFecho = { falsa_explicacao: "circularidade", circularidade: "conclusao_vazia", confusao_temporal: "conclusao_vazia", conclusao_vazia: "circularidade", falsa_profundidade: "redundancia", repeticao_semantica: "circularidade", redundancia: "conclusao_vazia" };
  var remates = {
    falsa_explicacao: ["Deixei o segundo motivo pra quando o primeiro precisar de companhia.", "Por enquanto a explica\xE7\xE3o se explica sozinha."],
    circularidade: ["Cheguei. Pelo ponto de partida, cheguei.", "Se eu voltar mais uma vez, j\xE1 sei de onde vou sair."],
    confusao_temporal: ["Agora j\xE1 deu tempo de virar antes.", "Essa parte ficou pro fim porque na hora do come\xE7o ela ainda n\xE3o estava escrita."],
    conclusao_vazia: ["Vou parar por aqui enquanto aqui ainda \xE9 o fim.", "A \xFAltima palavra sobre isso vai ser esta."],
    falsa_profundidade: ["Pra ir al\xE9m disso eu precisava passar daqui.", "Olhando bem de perto, a dist\xE2ncia diminui bastante."],
    repeticao_semantica: ["Em outras palavras eu at\xE9 diria, mas a\xED seriam outras palavras.", "A \xFAltima vez que eu disse isso foi uma frase atr\xE1s."],
    redundancia: ["Deixei as duas vers\xF5es. Assim d\xE1 pra ver que eram duas.", "Encurtei o resto at\xE9 ele virar justamente o resto que faltou."]
  };
  function montar(d, focos, planos3, rng) {
    const f = escolher(focos, rng), banco = planos3.get(f);
    const via = rng();
    const tipo = via < 0.24 && banco.direto.length ? "direto" : via < 0.45 && f.cenas.length ? "cena" : via < 0.88 ? "predicado" : "discurso";
    const r = escolher(banco[tipo], rng);
    const { principal, forma } = r.incorpora ? { principal: r.texto + (d.intensidade >= 4 ? " " + r.volta : "") + (d.intensidade === 5 ? " E pensar que eu ia deixar s\xF3 a primeira parte." : ""), forma: r.forma } : realizar(f, r, d.intensidade, rng);
    const blocos = [principal], mecanismos = [r.mecanismo], regras = [forma];
    if (d.extensao !== "curta" && rng() < 0.68) {
      const [m, forma2, p] = continuar(r, f, escolher, rng, [r.mecanismo]);
      blocos.push(p);
      mecanismos.push(m);
      regras.push(forma2);
    } else if (d.extensao !== "curta") {
      const p = escolher(pontes[r.mecanismo], rng);
      blocos.push(p);
      mecanismos.push(mecanismoPonte[r.mecanismo]);
      regras.push("retomada" + pontes[r.mecanismo].indexOf(p));
    }
    if (d.extensao === "longa" && (mecanismos.includes(mecanismoFecho[r.mecanismo]) || rng() < 0.34)) {
      const [m, forma2, p] = continuar(r, f, escolher, rng, mecanismos);
      blocos.push(p);
      mecanismos.push(m);
      regras.push(forma2);
    } else if (d.extensao === "longa") {
      const p = escolher(remates[r.mecanismo], rng);
      blocos.push(p);
      mecanismos.push(mecanismoFecho[r.mecanismo]);
      regras.push("fecho" + remates[r.mecanismo].indexOf(p));
    }
    const corpo = [linhas(d, focos, f, rng, r.incorpora, blocos), ...blocos].filter(Boolean).join(" ");
    const existentes = new Set(contas(corpo));
    const mencoes = d.mencoes.filter((x) => !existentes.has(x));
    const texto = corpo + (mencoes.length ? "\n\n" + mencoes.join(" ") : "");
    return { texto, humor: blocos, mecanismos, regras, ideia: r.ideia, estrutura: forma, foco: f.id, contextual: tipo !== "discurso", origem: tipo, versao: VERSION };
  }
  function gerar(input, { seed, anteriores = [], historico = [] } = {}) {
    const d = preparar(input), rng = sorteio(seed), focos = contextos(d);
    if (!Array.isArray(historico) || !Array.isArray(anteriores)) throw new EntradaInvalida("historico", "Informe listas de hist\xF3rico.");
    const passados = historico.slice(-256).filter((x) => x && typeof x.texto === "string");
    const vistos = /* @__PURE__ */ new Set([...anteriores, ...passados.map((x) => x.texto)]);
    const planos3 = new Map(focos.map((f) => [f, { direto: enunciados(d, f), cena: f.cenas, predicado: comporOperacoes(d, f), discurso: relacoes(f) }]));
    const ideias2 = [...new Set([...planos3.values()].flatMap((b) => Object.values(b).flatMap((a) => a.map((r) => r.ideia))))];
    const alvo = passados.length ? null : escolher(ideias2, rng);
    let melhor, maior = -Infinity;
    for (let i = 0; i < 32 || i < 128 && melhor && vistos.has(melhor.texto); i++) {
      const c = montar(d, focos, planos3, rng);
      let nota = (c.contextual ? 0.7 : 0) + (["cena", "direto"].includes(c.origem) ? 0.25 : 0) + (c.foco === "termos" && focos.length > 1 ? -2 : 0) + Math.min(8, -Math.log(-Math.log(Math.max(1e-12, rng()))) * 1.4);
      if (c.ideia === alvo) nota += 20;
      if (c.estrutura === "dialogo" || c.estrutura === "deliberacao") nota -= 0.3;
      if (vistos.has(c.texto)) nota -= 1e3;
      for (const [j, p] of passados.slice(-16).reverse().entries()) {
        const peso = 1 / (1 + j * 0.3);
        if (p.ideia === c.ideia) nota -= 10 * peso;
        if (p.estrutura === c.estrutura) nota -= 1.4 * peso;
        if (p.humor?.[0] === c.humor[0]) nota -= 7 * peso;
      }
      if (nota > maior) {
        maior = nota;
        melhor = c;
      }
    }
    if (!verificar(melhor.texto, d).ok) throw new EntradaInvalida("resultado", "N\xE3o foi poss\xEDvel combinar os campos sem alterar os dados.");
    return { ...melhor, repetido: vistos.has(melhor.texto) };
  }

  // Engines/0.5.5/motor-040.mjs
  var VERSION2 = "0.4.0";
  function sorteio2(seed) {
    if (seed === void 0) return Math.random;
    if (!Number.isSafeInteger(seed)) throw new EntradaInvalida("seed", "Informe uma semente inteira.");
    let n2 = seed >>> 0;
    return () => {
      n2 = n2 + 1831565813 >>> 0;
      let x = Math.imul(n2 ^ n2 >>> 15, 1 | n2);
      x ^= x + Math.imul(x ^ x >>> 7, 61 | x);
      return ((x ^ x >>> 14) >>> 0) / 4294967296;
    };
  }
  var escolher2 = (a, r) => a[Math.floor(r() * a.length)];
  function linhas2(d, focos, f, rng, incorporado, humor) {
    const partes = new Map(focos.map((x) => [x.id, x.linha]));
    if (incorporado) partes.delete(incorporado);
    if (d.produtos.length && d.procedimento && partes.has("produtos") && partes.has("procedimento") && rng() < 0.75) {
      const frase = "Para o procedimento \u201C" + d.procedimento + "\u201D, usei " + unir(d.produtos) + ".";
      partes.delete("produtos");
      partes.delete("procedimento");
      partes.set(["produtos", "procedimento"].includes(f.id) ? f.id : "trabalho", frase);
    }
    partes.delete("termos");
    const base2 = partes.get("base"), foco2 = partes.get(f.id);
    partes.delete("base");
    partes.delete(f.id);
    const fatos = [f.id === "base" ? "" : base2, ...partes.values(), foco2].filter(Boolean).join(" ");
    const cobertos = fatos + " " + humor.join(" ");
    const faltam = d.obrigatorios.filter((t) => !incluiLiteral(cobertos, t));
    if (!faltam.length) return fatos;
    const frases = faltam.filter((t) => /[.!?…]$/u.test(t) || t.split(/\s+/u).length >= 4);
    const termos = faltam.filter((t) => !frases.includes(t)).map((t) => "\u201C" + t + "\u201D");
    const curtos = faltam.filter((t) => !frases.includes(t));
    const conhecidos = [], livres = [];
    for (const t of curtos) {
      const k3 = t.toLocaleLowerCase("pt-BR");
      if (d.modo === "profissional" && k3 === "acabamento") conhecidos.push("O " + t + " tem muito a ver com a parte de acabar.");
      else if (d.modo === "profissional" && k3 === "naturalidade") conhecidos.push("A quest\xE3o da " + t + " \xE9 justamente a parte natural da quest\xE3o.");
      else livres.push(t);
    }
    const entrada = [...conhecidos, livres.length ? "Detalhes: " + unir(livres) + "." : ""].filter(Boolean).join(" ");
    return [fatos, ...frases.map(fim), entrada].filter(Boolean).join(" ");
  }
  var pontes2 = {
    falsa_explicacao: ["Se eu mudar o motivo agora, a explica\xE7\xE3o precisa come\xE7ar de novo.", "Eu podia explicar o porqu\xEA desse porqu\xEA. A\xED eram dois."],
    circularidade: ["Eu ia seguir daqui, mas daqui eu j\xE1 tinha sa\xEDdo.", "No caminho de volta deu pra reconhecer a ida."],
    confusao_temporal: ["Quando eu comecei a dizer isso, essa \xFAltima parte ainda era futuro.", "Antes de eu escrever \u201Cantes\u201D, a ordem parecia mais f\xE1cil."],
    conclusao_vazia: ["Eu tinha mais uma conclus\xE3o. Ficou pra depois do fim.", "Se eu acrescentar s\xF3 mais uma coisa, preciso achar outro fim."],
    falsa_profundidade: ["Fui um pouco mais fundo. L\xE1 embaixo eu continuava pensando a mesma coisa.", "Por esse \xE2ngulo at\xE9 parece outra ideia. De frente \xE9 a mesma."],
    repeticao_semantica: ["Eu ia escolher outra palavra, mas a\xED a palavra repetida ficava sem repeti\xE7\xE3o.", "Li de novo pra ver se repetia. Repetiu na leitura."],
    redundancia: ["Dava pra economizar essa frase inteira. Principalmente se eu n\xE3o tivesse escrito.", "A segunda explica\xE7\xE3o tem a vantagem de vir com a primeira j\xE1 explicada."]
  };
  var mecanismoPonte2 = { falsa_explicacao: "redundancia", circularidade: "confusao_temporal", confusao_temporal: "circularidade", conclusao_vazia: "confusao_temporal", falsa_profundidade: "circularidade", repeticao_semantica: "redundancia", redundancia: "repeticao_semantica" };
  var mecanismoFecho2 = { falsa_explicacao: "circularidade", circularidade: "conclusao_vazia", confusao_temporal: "conclusao_vazia", conclusao_vazia: "circularidade", falsa_profundidade: "redundancia", repeticao_semantica: "circularidade", redundancia: "conclusao_vazia" };
  var remates2 = {
    falsa_explicacao: ["Deixei o segundo motivo pra quando o primeiro precisar de companhia.", "Por enquanto a explica\xE7\xE3o se explica sozinha."],
    circularidade: ["Cheguei. Pelo ponto de partida, cheguei.", "Se eu voltar mais uma vez, j\xE1 sei de onde vou sair."],
    confusao_temporal: ["Agora j\xE1 deu tempo de virar antes.", "Essa parte ficou pro fim porque na hora do come\xE7o ela ainda n\xE3o estava escrita."],
    conclusao_vazia: ["Vou parar por aqui enquanto aqui ainda \xE9 o fim.", "A \xFAltima palavra sobre isso vai ser esta."],
    falsa_profundidade: ["Pra ir al\xE9m disso eu precisava passar daqui.", "Olhando bem de perto, a dist\xE2ncia diminui bastante."],
    repeticao_semantica: ["Em outras palavras eu at\xE9 diria, mas a\xED seriam outras palavras.", "A \xFAltima vez que eu disse isso foi uma frase atr\xE1s."],
    redundancia: ["Deixei as duas vers\xF5es. Assim d\xE1 pra ver que eram duas.", "Encurtei o resto at\xE9 ele virar justamente o resto que faltou."]
  };
  function montarContexto(d, focos, f, r, rng) {
    const { blocos, mecanismos, regras, forma } = contextualizarPlano(r, d.intensidade, d.extensao, rng);
    const corpo = [linhas2(d, focos, f, rng, r.incorpora, blocos), ...blocos].filter(Boolean).join(" ");
    const existentes = new Set(contas(corpo)), mencoes = d.mencoes.filter((x) => !existentes.has(x));
    const texto = corpo + (mencoes.length ? "\n\n" + mencoes.join(" ") : "");
    return { texto, humor: blocos, mecanismos, regras, ideia: r.ideia, estrutura: forma, foco: f.id, contextual: true, origem: "contexto_real", versao: VERSION2 };
  }
  function montar2(d, focos, planos3, rng, alvoForcado = null) {
    const ricos = focos.filter((f2) => planos3.get(f2).contextual.length);
    const dirigidos = alvoForcado ? ricos.flatMap((f2) => planos3.get(f2).contextual.filter((r2) => r2.ideia === alvoForcado).map((r2) => ({ f: f2, r: r2 }))) : [];
    const escolhido = dirigidos.length ? escolher2(dirigidos, rng) : null;
    const f = escolhido?.f ?? escolher2(ricos.length && rng() < 0.5 ? ricos : focos, rng), banco = planos3.get(f);
    if (escolhido || banco.contextual.length && rng() < 0.55) {
      const r2 = escolhido?.r ?? escolher2(banco.contextual, rng);
      return montarContexto(d, focos, f, r2, rng);
    }
    const via = rng();
    const tipo = via < 0.24 && banco.direto.length ? "direto" : via < 0.45 && f.cenas.length ? "cena" : via < 0.88 ? "predicado" : "discurso";
    const r = escolher2(banco[tipo], rng);
    const { principal, forma } = r.incorpora ? { principal: r.texto + (d.intensidade >= 4 ? " " + r.volta : "") + (d.intensidade === 5 ? " E pensar que eu ia deixar s\xF3 a primeira parte." : ""), forma: r.forma } : realizar(f, r, d.intensidade, rng);
    const blocos = [principal], mecanismos = [r.mecanismo], regras = [forma];
    if (d.extensao !== "curta" && rng() < 0.68) {
      const [m, forma2, p] = continuar(r, f, escolher2, rng, [r.mecanismo]);
      blocos.push(p);
      mecanismos.push(m);
      regras.push(forma2);
    } else if (d.extensao !== "curta") {
      const p = escolher2(pontes2[r.mecanismo], rng);
      blocos.push(p);
      mecanismos.push(mecanismoPonte2[r.mecanismo]);
      regras.push("retomada" + pontes2[r.mecanismo].indexOf(p));
    }
    if (d.extensao === "longa" && (mecanismos.includes(mecanismoFecho2[r.mecanismo]) || rng() < 0.34)) {
      const [m, forma2, p] = continuar(r, f, escolher2, rng, mecanismos);
      blocos.push(p);
      mecanismos.push(m);
      regras.push(forma2);
    } else if (d.extensao === "longa") {
      const p = escolher2(remates2[r.mecanismo], rng);
      blocos.push(p);
      mecanismos.push(mecanismoFecho2[r.mecanismo]);
      regras.push("fecho" + remates2[r.mecanismo].indexOf(p));
    }
    const corpo = [linhas2(d, focos, f, rng, r.incorpora, blocos), ...blocos].filter(Boolean).join(" ");
    const existentes = new Set(contas(corpo));
    const mencoes = d.mencoes.filter((x) => !existentes.has(x));
    const texto = corpo + (mencoes.length ? "\n\n" + mencoes.join(" ") : "");
    return { texto, humor: blocos, mecanismos, regras, ideia: r.ideia, estrutura: forma, foco: f.id, contextual: tipo !== "discurso", origem: tipo, versao: VERSION2 };
  }
  function gerarContextual(input, { seed, anteriores = [], historico = [] } = {}) {
    const d = preparar(input), rng = sorteio2(seed), focos = contextos(d);
    if (!Array.isArray(historico) || !Array.isArray(anteriores)) throw new EntradaInvalida("historico", "Informe listas de hist\xF3rico.");
    const passados = historico.slice(-256).filter((x) => x && typeof x.texto === "string");
    const vistos = /* @__PURE__ */ new Set([...anteriores, ...passados.map((x) => x.texto)]);
    const planos3 = new Map(focos.map((f) => [f, { contextual: planosContextuais(d, f), direto: enunciados(d, f), cena: f.cenas, predicado: comporOperacoes(d, f), discurso: relacoes(f) }]));
    const ricos = [...planos3.values()].flatMap((b) => b.contextual);
    const ideias2 = [...new Set([...planos3.values()].flatMap((b) => Object.values(b).flatMap((a) => a.map((r) => r.ideia))))];
    const alvo = passados.length ? null : escolher2(ideias2, rng);
    const palavras = (s) => new Set((s || "").toLocaleLowerCase("pt-BR").match(/[\p{L}\p{N}]+/gu) || []);
    const ultimos = passados.slice(-16).reverse().map((p) => ({ p, palavras: palavras(p.humor?.[0]) }));
    let melhor, maior = -Infinity;
    for (let i = 0; i < 32 || i < 128 && melhor && vistos.has(melhor.texto); i++) {
      const c = montar2(d, focos, planos3, rng, i < 4 ? alvo : null);
      let nota = (c.contextual ? 0.7 : 0) + (["cena", "direto"].includes(c.origem) ? 0.25 : 0) + (c.foco === "termos" && focos.length > 1 ? -2 : 0) + Math.min(8, -Math.log(-Math.log(Math.max(1e-12, rng()))) * 1.4);
      if (c.ideia === alvo) nota += 20;
      if (c.origem === "contexto_real") nota += 1.6;
      const atual = ultimos.length ? palavras(c.humor[0]) : null;
      for (const [j, item] of ultimos.entries()) {
        const anterior = item.palavras;
        let comuns = 0;
        for (const w of atual) if (anterior.has(w)) comuns++;
        const sim = comuns / Math.max(1, atual.size + anterior.size - comuns);
        if (sim > 0.65) nota -= 8 * sim / (1 + j * 0.3);
      }
      if (c.estrutura === "dialogo" || c.estrutura === "deliberacao") nota -= 0.3;
      if (vistos.has(c.texto)) nota -= 1e3;
      for (const [j, p] of passados.slice(-16).reverse().entries()) {
        const peso = 1 / (1 + j * 0.3);
        if (p.ideia === c.ideia) nota -= 10 * peso;
        if (p.estrutura === c.estrutura) nota -= 1.4 * peso;
        if (p.humor?.[0] === c.humor[0]) nota -= 7 * peso;
      }
      if (nota > maior) {
        maior = nota;
        melhor = c;
      }
    }
    if (!verificar(melhor.texto, d).ok) throw new EntradaInvalida("resultado", "N\xE3o foi poss\xEDvel combinar os campos sem alterar os dados.");
    return { ...melhor, repetido: vistos.has(melhor.texto) };
  }
  function gerar2(input, opcoes = {}) {
    const { seed, anteriores = [], historico = [] } = opcoes;
    const d = preparar(input), rng = sorteio2(seed);
    if (!Array.isArray(historico) || !Array.isArray(anteriores)) throw new EntradaInvalida("historico", "Informe listas de hist\xF3rico.");
    const focos = contextos(d);
    const ricos = focos.flatMap((f) => planosContextuais(d, f).map((r) => ({ f, r })));
    const temContexto = ricos.length > 0;
    const antigo = () => ({ ...gerar(input, opcoes), versao: VERSION2, ramo: "legado" });
    if (!temContexto) return antigo();
    if (!historico.length && !anteriores.length) {
      const peso = Math.min(0.55, Math.max(0.25, ricos.length / 160));
      if (rng() >= peso) return antigo();
      const ideias2 = [...new Set(ricos.map((x) => x.r.ideia))];
      const alvo = escolher2(ideias2, rng), escolha = escolher2(ricos.filter((x) => x.r.ideia === alvo), rng);
      const novo2 = montarContexto(d, focos, escolha.f, escolha.r, rng);
      if (!verificar(novo2.texto, d).ok) return antigo();
      return { ...novo2, repetido: false, ramo: "contextual" };
    }
    const novo = { ...gerarContextual(input, opcoes), ramo: "contextual" };
    if (novo.repetido) {
      const outro = antigo();
      if (!outro.repetido) return outro;
    }
    return novo;
  }

  // Engines/0.5.5/motor.mjs
  var VERSION3 = "0.5.5";
  var NEXOS = ["com_nexo", "medio", "quase_sem_nexo"];
  var niveis = { com_nexo: 1, medio: 3, quase_sem_nexo: 5 };
  var k2 = (s) => s.normalize("NFD").replace(new RegExp("\\p{M}", "gu"), "").toLocaleLowerCase("pt-BR").trim();
  var pick4 = (xs, r) => xs[Math.floor(r() * xs.length)];
  function aleatorio(seed) {
    if (seed === void 0) return Math.random;
    if (!Number.isSafeInteger(seed)) throw new EntradaInvalida("seed", "Informe uma semente inteira.");
    let n2 = seed >>> 0;
    return () => {
      n2 = n2 + 1831565813 >>> 0;
      let x = Math.imul(n2 ^ n2 >>> 15, 1 | n2);
      x ^= x + Math.imul(x ^ x >>> 7, 61 | x);
      return ((x ^ x >>> 14) >>> 0) / 4294967296;
    };
  }
  function contexto(input) {
    const nexo = input?.nexo;
    if (nexo !== void 0 && !NEXOS.includes(nexo)) throw new EntradaInvalida("nexo", "Escolha um dos tr\xEAs n\xEDveis de nexo.");
    const d = preparar(input);
    const estilo = input.estilo ?? null;
    if (estilo !== null && (!Number.isInteger(estilo) || estilo < 1 || estilo > 5)) throw new EntradaInvalida("estilo", "Escolha um dos n\xEDveis de estilo.");
    const atributos = Object.fromEntries(["cor", "efeito", "acabamento"].filter((k3) => typeof input[k3] === "string" && d.obrigatorios.includes(input[k3].trim())).map((k3) => [k3, input[k3].trim()]));
    return { ...d, atributos, estilo, associacoes: validarAssociacoes(input.associacoes ?? []), nexo: nexo ?? (d.intensidade <= 2 ? "com_nexo" : d.intensidade <= 3 ? "medio" : "quase_sem_nexo"), intensidade: nexo === void 0 ? d.intensidade : niveis[nexo] };
  }
  var especiais = {
    nude: [
      ["aparicao", "paradoxo", "O nude tem que aparecer o suficiente pra dar pra ver que ele n\xE3o apareceu demais.", "Se ningu\xE9m reparar, como \xE9 que algu\xE9m vai saber que a cor foi discreta?", "A discri\xE7\xE3o tamb\xE9m precisa de um m\xEDnimo de exposi\xE7\xE3o."],
      ["discreto", "personificacao", "O nude chama pouca aten\xE7\xE3o, mas o pouco de aten\xE7\xE3o que ele chama j\xE1 \xE9 a aten\xE7\xE3o que ele precisava chamar.", "O restante da aten\xE7\xE3o pode continuar cuidando dos pr\xF3prios assuntos.", "\xC9 uma divis\xE3o bastante discreta de responsabilidades."],
      ["presenca2", "ressalva", "O nude \xE9 uma cor de presen\xE7a discreta. Se a presen\xE7a for discreta demais, fica s\xF3 a parte da aus\xEAncia.", "E aus\xEAncia \xE9 uma coisa que, visualmente, d\xE1 um pouco mais de trabalho pra localizar.", "A cor ainda precisa estar ali."]
    ],
    brilho: [
      ["refletir", "jogo_palavras", "O brilho n\xE3o precisa refletir muito sobre a quest\xE3o de chamar aten\xE7\xE3o. Refletir j\xE1 \xE9 a quest\xE3o.", "\xC9 curioso como uma propriedade visual consegue resolver isso sem nenhum processo reflexivo al\xE9m do reflexo.", "O pensamento, nesse caso, pode ficar por conta de quem olha."],
      ["destaque", "personificacao", "O brilho tem uma facilidade pra se destacar que talvez fosse inconveniente em outras profiss\xF5es.", "Mas nessa \xE1rea de refletir luz, aparecer faz bastante parte da fun\xE7\xE3o.", "Seria estranho exigir que o brilho fosse t\xEDmido justamente no hor\xE1rio de trabalho."],
      ["ofuscar2", "paradoxo", "Existe uma linha entre brilhar e ofuscar. O problema \xE9 que a linha tamb\xE9m pode brilhar.", "Dependendo da luz, fica um pouco dif\xEDcil identificar onde terminou uma coisa e come\xE7ou a outra.", "At\xE9 porque a luz participa das duas."]
    ],
    naturalidade: [
      ["esforco", "paradoxo", "O interessante da naturalidade \xE9 que o esfor\xE7o pode estar todo na parte que n\xE3o parece ter dado esfor\xE7o nenhum.", "E se o esfor\xE7o aparecesse, talvez precisasse de mais esfor\xE7o pra ele n\xE3o aparecer.", "A apar\xEAncia de facilidade n\xE3o explica a facilidade do processo."],
      ["espontaneo", "ressalva", "Parecer espont\xE2neo n\xE3o significa que a espontaneidade tenha tido a iniciativa de acontecer sozinha.", "A apar\xEAncia n\xE3o necessariamente vem acompanhada de informa\xE7\xF5es sobre o processo.", "A naturalidade, pelo menos visualmente, n\xE3o precisa apresentar curr\xEDculo."],
      ["trabalho", "contraste", "Naturalidade e facilidade n\xE3o s\xE3o a mesma coisa, embora visualmente uma possa se passar pela outra.", "O olhar n\xE3o tem acesso ao relat\xF3rio de atividades da naturalidade.", "\xC9 uma quest\xE3o de apar\xEAncia, n\xE3o de expediente."]
    ],
    minimalismo: [
      ["ausencia2", "paradoxo", "No minimalismo, o espa\xE7o vazio tamb\xE9m faz parte do resultado, apesar de n\xE3o ter vindo com nada dentro.", "Se fosse preenchido s\xF3 pra mostrar que foi considerado, j\xE1 n\xE3o estaria t\xE3o vazio.", "\xC0s vezes a contribui\xE7\xE3o do vazio \xE9 continuar vazio."],
      ["menos2", "circularidade", "No minimalismo, o que sobra depois de tirar o excesso \xE9 justamente o que n\xE3o precisou sair.", "A quest\xE3o \xE9 que colocar de volta o que saiu pra valorizar o que ficou pode comprometer a parte de ter tirado.", "Ent\xE3o o menos continua tendo bastante responsabilidade."],
      ["detalhar", "jogo_palavras", "\xC9 curioso detalhar uma proposta de minimalismo, considerando que detalhar demais pode contrariar um pouco a proposta.", "O excesso, nesse caso, pode ficar na explica\xE7\xE3o e n\xE3o necessariamente nos detalhes.", "A quantidade de palavras e a quantidade de elementos n\xE3o precisam combinar."]
    ],
    quadrado: [
      ["canto2", "personificacao", "O quadrado \xE9 um formato bastante resolvido com os pr\xF3prios cantos. O redondo, nesse aspecto, segue outra linha.", "N\xE3o que seja uma quest\xE3o de empenho, \xE9 mais uma quest\xE3o de curva mesmo.", "Cada forma tem suas compet\xEAncias geom\xE9tricas."],
      ["angulo", "jogo_palavras", "O quadrado tem v\xE1rios \xE2ngulos pelos quais a gente pode analisar a quest\xE3o. Literalmente.", "E dependendo do \xE2ngulo, a gente pode acabar analisando justamente outro \xE2ngulo.", "Continua sendo uma quest\xE3o do quadrado."],
      ["virada", "contraste", "O quadrado consegue mudar de dire\xE7\xE3o sem precisar passar por toda aquela burocracia de fazer uma curva.", "O canto \xE9 uma solu\xE7\xE3o bastante direta pra uma mudan\xE7a que n\xE3o continua na mesma dire\xE7\xE3o.", "A reta segue reta at\xE9 o momento em que deixa de seguir reto."]
    ]
  };
  var desvioMedio = [
    ["E existe uma diferen\xE7a entre essa diferen\xE7a e o motivo pelo qual ela existe.", "O motivo, nesse caso, tem bastante rela\xE7\xE3o com a pr\xF3pria diferen\xE7a."],
    ["O curioso \xE9 que, se a gente considerar a quest\xE3o por outro lado, esse outro lado j\xE1 faz parte da quest\xE3o.", "A quest\xE3o n\xE3o deixa de ser a mesma s\xF3 porque a considera\xE7\xE3o mudou de lado."],
    ["Tem uma parte dessa ideia que \xE9 importante principalmente por causa da outra parte.", "Uma explica a outra sem necessariamente precisar de uma terceira."]
  ];
  var desviosQuase = [
    ["Eu ia entrar na quest\xE3o, mas a quest\xE3o da entrada j\xE1 \xE9 outra quest\xE3o.", "A parte que vinha depois ficou um pouco antes do que eu estava querendo dizer.", "Ent\xE3o chegamos a uma parte que era justamente uma das partes."],
    ["Se for considerar isso considerando o que j\xE1 foi considerado, ainda falta considerar a parte que considera.", "E essa parte, por uma quest\xE3o de parte, n\xE3o \xE9 necessariamente o todo do que eu ia dizer.", "O principal disso tudo \xE9 que disso tudo existe um principal."],
    ["Tem uma quest\xE3o que vem antes da quest\xE3o que eu ia levantar, s\xF3 que eu j\xE1 levantei a quest\xE3o de qual vinha antes.", "Se eu voltar pra primeira parte, a parte anterior \xE0 primeira ainda n\xE3o teria come\xE7ado.", "E era mais ou menos a partir dessa quest\xE3o que se tratava."],
    ["A quest\xE3o de chegar a uma conclus\xE3o depende de qual conclus\xE3o a gente considera que chegou.", "S\xF3 que antes de chegar a essa parte, essa parte ainda era a parte que faltava chegar.", "O importante \xE9 que a quest\xE3o ficou na parte em que ficou."],
    ["\xC9 uma quest\xE3o de rela\xE7\xE3o entre uma coisa e aquilo que, em rela\xE7\xE3o \xE0 coisa, ainda n\xE3o era a outra coisa.", "A outra parte seria justamente a parte que eu estava considerando quando comecei a considerar.", "E o que foi considerado fica por conta da considera\xE7\xE3o."]
  ];
  var nomes = { quadrado: "o quadrado", oval: "o oval", redondo: "o redondo", amendoado: "o amendoado", bailarina: "a bailarina", stiletto: "o stiletto", nude: "o nude", brilho: "o brilho", naturalidade: "a naturalidade", minimalismo: "o minimalismo", acabamento: "o acabamento", alongamento: "o alongamento", manutencao: "a manuten\xE7\xE3o", esmatacao: "a esmalta\xE7\xE3o", gel: "o gel", transparencia: "a transpar\xEAncia", unhas: "as unhas", produtos: "os produtos" };
  function curtoQuase(p, r) {
    const t = nomes[p.tema];
    const [art, ...resto] = t.split(" "), n2 = resto.join(" ");
    const de = { o: "do", a: "da", os: "dos", as: "das" }[art] + " " + n2;
    const aa = { o: "ao", a: "\xE0", os: "aos", as: "\xE0s" }[art] + " " + n2;
    return pick4([
      "Sobre " + t + ", tem uma quest\xE3o que, antes de ser a quest\xE3o, j\xE1 estava na parte que vinha depois da quest\xE3o.",
      "A quest\xE3o " + de + " envolve justamente a parte que, quando foi envolvida, j\xE1 era a quest\xE3o que estava sendo envolvida.",
      "Sobre " + t + ", antes de considerar a parte que considerei, ainda n\xE3o tinha considerado que seria essa a considera\xE7\xE3o.",
      "A parte " + de + " que faz parte dessa parte \xE9 justamente a que, antes de fazer parte, n\xE3o fazia parte.",
      "Em rela\xE7\xE3o " + aa + ", se a gente for chegar onde chegaria, ainda falta a parte de chegar at\xE9 l\xE1.",
      "Falando " + de + ", o que ficou pra depois foi justamente o que, at\xE9 o momento anterior, ainda n\xE3o tinha ficado.",
      "Em se tratando " + de + ", tem a quest\xE3o de que a quest\xE3o se trata do que trata quando se trata dessa quest\xE3o.",
      "Sobre " + t + ", a conclus\xE3o vem logo depois da parte que, por n\xE3o ser conclusiva, ainda n\xE3o chegou na conclus\xE3o.",
      "A quest\xE3o " + de + " tem a ver com a quest\xE3o da parte em que, de uma quest\xE3o pra outra, a quest\xE3o ainda \xE9 essa.",
      "E sobre " + t + ", a import\xE2ncia dessa quest\xE3o \xE9 que a parte importante ainda estava na quest\xE3o da import\xE2ncia.",
      "Em rela\xE7\xE3o " + aa + ", tem uma coisa que vai al\xE9m daquela coisa que, antes de ir al\xE9m, ainda estava por ali.",
      "Falando " + de + ", antes de chegar \xE0 segunda parte, a primeira j\xE1 tinha sido a parte que veio antes.",
      "Sobre " + t + ", o ponto de partida \xE9 mais ou menos a parte em que come\xE7a o come\xE7o da parte que vai come\xE7ar.",
      "Em rela\xE7\xE3o " + aa + ", existe uma rela\xE7\xE3o entre o que se relaciona e a parte que ainda estava por se relacionar.",
      "Falando sobre " + t + ", eu ia chegar na parte em que a parte que vinha antes j\xE1 n\xE3o era a parte que estava por vir.",
      "E sobre " + t + ", \xE9 exatamente aquela quest\xE3o de quando a quest\xE3o come\xE7a a ser a quest\xE3o que come\xE7ou."
    ], r);
  }
  function ideias(d) {
    const p = planos(d);
    const especiaisValidos = [...new Set(p.map((x) => x.tema))].flatMap((t) => [...especiais[t] ?? [], ...extras[t] ?? []].map(([id, m, a, b, c]) => ({ id, tema: t, ideia: t + ":" + id, m, nucleo: [a], volta: [b], fecho: [c], desvio: [b], forte: true })));
    return [...planosCompostos(d), ...especiaisValidos, ...p];
  }
  function humorDoPlano(p, d, r) {
    const n2 = pick4(p.nucleo, r), v = pick4(p.volta, r), f = pick4(p.fecho, r), x = pick4(p.desvio, r);
    let blocos, estrutura;
    if (d.nexo === "com_nexo") {
      estrutura = "convergente";
      blocos = d.extensao === "curta" ? r() < 0.38 && (n2 + " " + v).split(/\s+/u).length <= 37 ? [n2, v] : [n2] : d.extensao === "media" ? [n2, v, f] : [n2, v, x === v ? pick4(desvioMedio, r)[0] : x, f];
    } else if (d.nexo === "medio") {
      estrutura = "digressao_com_retorno";
      const [a, b] = pick4(desvioMedio, r);
      blocos = d.extensao === "curta" ? [n2, pick4([x, v, f, a], r).split(/(?<=[.!?])\s+/u)[0]] : d.extensao === "media" ? [n2, p.forte ? a : x, v === x ? b : v, f] : [n2, x, a, b, f];
    } else {
      estrutura = "deriva_semantica";
      const [a, b, c] = pick4(desviosQuase, r);
      blocos = d.extensao === "curta" ? [curtoQuase(p, r)] : d.extensao === "media" ? [n2, curtoQuase(p, r), c] : [n2, x, a, b, c];
    }
    blocos = [...new Set(blocos)];
    return { humor: blocos, estrutura, mecanismos: [p.m], regras: blocos.map((_, i) => estrutura + ":" + i) };
  }
  var fecho = (s) => s.replace(/\n\n(?:@[\w.]+\s*)+$/u, "").trim().split(/(?<=[.!?…])\s+/u).at(-1)?.normalize("NFC").toLocaleLowerCase("pt-BR") ?? "";
  function posicoes(texto, d) {
    const corpo = texto.replace(/\n\n(?:@[\w.]+\s*)+$/u, "").trim();
    return [...new Set([d.formato, d.procedimento, ...d.produtos, ...d.palavras, ...d.obrigatorios].filter(Boolean))].map((v) => [v, Math.min(2, Math.floor(3 * Math.max(0, corpo.indexOf(v)) / Math.max(1, corpo.length)))]);
  }
  var vocab = (s) => new Set(k2(s).match(/[\p{L}\p{N}]+/gu) || []);
  function similar(a, b) {
    let n2 = 0;
    for (const x of a) if (b.has(x)) n2++;
    return n2 / Math.max(1, a.size + b.size - n2);
  }
  function escolher3(d, opcoes) {
    const { seed, anteriores = [], historico = [] } = opcoes;
    if (!Array.isArray(anteriores) || !Array.isArray(historico)) throw new EntradaInvalida("historico", "Informe listas de hist\xF3rico.");
    const r = aleatorio(seed);
    if (!opcoes.semAncoras && opcoes.usarDigressao !== false) {
      const encontradas = raizesDigressao(d);
      const raizes = encontradas.length ? encontradas : d.estilo > 1 ? [raizDiscurso(d)] : [];
      if (d.estilo !== 1 && raizes.length && (opcoes.usarDigressao === true || r() < 0.35)) {
        const pool = [...raizes, ...raizes.filter((x) => x.custom), ...raizes.filter((x) => x.custom), ...raizes.filter((x) => x.custom)];
        const raizDigressao = pick4(pool, r);
        const novo = gerarAncorado(d, r, { ...opcoes, raizDigressao }, VERSION3);
        if (novo.percursos?.length) return novo;
      }
    }
    if (temAncoras(d) && !opcoes.semAncoras) {
      const novo = gerarAncorado(d, r, opcoes, VERSION3);
      const livres = [.../* @__PURE__ */ new Set([...d.palavras, ...d.obrigatorios])];
      const conhecidos = /* @__PURE__ */ new Set(["brilho", "naturalidade", "minimalismo", "acabamento", "transparencia", "nude", "gel"]);
      if (d.modo === "profissional" && livres.length && livres.every((v) => conhecidos.has(k2(v)))) {
        try {
          const antigo = escolher3(d, { ...opcoes, semAncoras: true, seed: Math.floor(r() * 4294967296) });
          const finais = opcoes.resultadosLote ?? [];
          const novoRep = finais.some((x) => fecho(x.texto) === fecho(novo.texto));
          const antRep = finais.some((x) => fecho(x.texto) === fecho(antigo.texto));
          if (!antigo.repetido && !antRep && (novo.repetido || novoRep || r() < 0.55)) return antigo;
        } catch (e) {
          if (!(e instanceof EntradaInvalida)) throw e;
        }
      }
      return novo;
    }
    if (d.modo !== "profissional") {
      const { nexo, ...entrada } = d;
      let escolhido = gerar2(entrada, opcoes);
      if (d.estilo === 1 && opcoes.resultadosLote?.length) {
        const finais = new Set(opcoes.resultadosLote.map((x) => fecho(x.texto)));
        for (let j = 0; j < 10 && finais.has(fecho(escolhido.texto)); j++) {
          const candidato = gerar2(entrada, { ...opcoes, seed: Math.floor(r() * 4294967296) });
          if (!opcoes.resultadosLote.some((x) => x.texto === candidato.texto)) escolhido = candidato;
        }
      }
      return { ...escolhido, versao: VERSION3, nexo, ramo: "secundario_040" };
    }
    const planos3 = ideias(d), recentes = historico.slice(-32).reverse(), vistos = /* @__PURE__ */ new Set([...anteriores, ...historico.map((x) => x?.texto)]);
    let melhor = null, nota = -Infinity;
    const pesoIdeia = /* @__PURE__ */ new Map(), pesoFoco = /* @__PURE__ */ new Map(), pesoAbertura = /* @__PURE__ */ new Map(), pesoComposicao = /* @__PURE__ */ new Map(), lexicos = [], penalidades = /* @__PURE__ */ new Map();
    for (const [j, a] of recentes.entries()) {
      const w = 1 / (1 + j * 0.28);
      pesoIdeia.set(a.ideia, (pesoIdeia.get(a.ideia) || 0) + 10 * w);
      pesoFoco.set(a.foco, (pesoFoco.get(a.foco) || 0) + 1.5 * w);
      pesoAbertura.set(a.abertura, (pesoAbertura.get(a.abertura) || 0) + 7 * w);
      pesoComposicao.set(a.composicao, (pesoComposicao.get(a.composicao) || 0) + 4 * w);
      if (a.humor?.[0]) lexicos.push([vocab(a.humor[0]), w]);
    }
    function penalidade(txt) {
      if (penalidades.has(txt)) return penalidades.get(txt);
      const tokens = vocab(txt);
      let p = 0;
      for (const [t, w] of lexicos) if (similar(t, tokens) > 0.72) p += 5 * w;
      penalidades.set(txt, p);
      return p;
    }
    for (let i = 0; i < Math.max(48, planos3.length * 4); i++) {
      const p = i < planos3.length ? planos3[i] : pick4(planos3, r);
      const h = p.composto ? humorComposto(p, d, r) : humorDoPlano(p, d, r);
      const comp = compor(d, h, p, r), texto = comp.texto;
      if (!verificar(texto, d).ok) continue;
      const c = { ...comp, ...h, ideia: p.ideia, foco: p.tema, nexo: d.nexo, contextual: true, origem: "relacao_profissional", versao: VERSION3, ramo: "profissional_055", repetido: vistos.has(texto) };
      let s = (p.forte ? 1.8 : 0) + (p.composto ? 2.4 : 0) + (comp.integracao ? 0.8 : 0) + Math.min(7, -Math.log(-Math.log(Math.max(r(), 1e-12))) * 1.2);
      if (c.repetido) s -= 1e4;
      if (opcoes.aberturasLote?.includes(c.abertura)) s -= 20;
      const lote = opcoes.resultadosLote ?? [];
      const fimAtual = fecho(texto), pos = posicoes(texto, d);
      if (lote.some((a) => fecho(a.texto) === fimAtual)) s -= 200;
      for (const a of lote) {
        const anterior = new Map(posicoes(a.texto, d));
        const iguais = pos.filter(([v, i2]) => anterior.get(v) === i2).length;
        if (pos.length) s -= 7 * iguais / pos.length;
      }
      s -= (pesoIdeia.get(c.ideia) || 0) + (pesoFoco.get(c.foco) || 0) + (pesoAbertura.get(c.abertura) || 0) + (pesoComposicao.get(c.composicao) || 0) + penalidade(h.humor[0]);
      if (s > nota) {
        nota = s;
        melhor = c;
      }
    }
    if (!melhor) throw new EntradaInvalida("resultado", "N\xE3o foi poss\xEDvel combinar os dados sem altera\xE7\xE3o.");
    return melhor;
  }
  function gerar3(input, opcoes = {}) {
    const d = contexto(input);
    const out = escolher3(d, { ...opcoes, ...d.estilo !== null ? { usarDigressao: d.estilo > 1 } : {} });
    return { ...out, estilo: d.estilo, estiloReal: out.estiloReal ?? (out.percursos?.length ? 5 : 1) };
  }
  function gerarVariacoes(input, opcoes = {}) {
    if (opcoes.historico !== void 0 && !Array.isArray(opcoes.historico) || opcoes.anteriores !== void 0 && !Array.isArray(opcoes.anteriores)) throw new EntradaInvalida("historico", "Informe listas de hist\xF3rico.");
    const d = contexto(input), h = [...opcoes.historico ?? []], a = [...opcoes.anteriores ?? []], resultados = [];
    const r = aleatorio(opcoes.seed);
    const alvo = !d.estilo && raizesDigressao(d).length ? Math.floor(r() * 3) : -1;
    const usar = (i) => d.estilo !== null ? d.estilo > 1 : i === alvo;
    for (let i = 0; i < 3; i++) {
      let out = escolher3(d, { ...opcoes, seed: Math.floor(r() * 4294967296), historico: h, anteriores: a, aberturasLote: resultados.map((x) => x.abertura), resultadosLote: resultados, usarDigressao: usar(i) });
      for (let j = 0; j < 12 && resultados.some((x) => x.texto === out.texto); j++) out = escolher3(d, { ...opcoes, seed: Math.floor(r() * 4294967296), historico: h, anteriores: a, aberturasLote: resultados.map((x) => x.abertura), resultadosLote: resultados, usarDigressao: usar(i) });
      if (resultados.some((x) => x.texto === out.texto)) throw new EntradaInvalida("resultado", "O repert\xF3rio atual n\xE3o conseguiu produzir tr\xEAs alternativas distintas.");
      out = { ...out, estilo: d.estilo, estiloReal: out.estiloReal ?? (out.percursos?.length ? 5 : 1) };
      resultados.push(out);
      h.push(out);
      a.push(out.texto);
    }
    return resultados;
  }

  // bridge-0.5.5.js
  globalThis.QS = { version: "0.5.5", run(input, history = [], seed = null) {
    const options = { anteriores: history.map((x) => x.texto), historico: history };
    if (seed !== null) options.seed = seed;
    let results = [];
    if (false) {
      let r = Math.random;
      if (seed !== null) {
        let n2 = seed >>> 0;
        r = () => {
          n2 = Math.imul(n2, 1664525) + 1013904223 >>> 0;
          return n2 / 4294967296;
        };
      }
      for (let i = 0; i < 150 && results.length < 3; i++) {
        let texto = (void 0)(input, r);
        if (!results.some((x) => x.texto === texto)) results.push({ texto, versao: "original" });
      }
    } else if (typeof gerarVariacoes === "function") {
      results = gerarVariacoes(input, options);
    } else {
      for (let i = 0; i < 3; i++) {
        const op = { ...options, anteriores: [...options.anteriores, ...results.map((x2) => x2.texto)], historico: [...history, ...results] };
        if (seed !== null) op.seed = seed + i >>> 0;
        const x = gerar3(input, op);
        results.push(x);
      }
    }
    if (results.length !== 3 || new Set(results.map((x) => x.texto)).size !== 3) throw Error("N\xE3o foi poss\xEDvel gerar tr\xEAs op\xE7\xF5es distintas. Tente novamente.");
    if (!results.every((x) => validar(x.texto, input).ok)) throw Error("Falha na verifica\xE7\xE3o dos dados obrigat\xF3rios.");
    return JSON.stringify(results);
  }, validateAssociations(a) {
    return JSON.stringify(validarAssociacoes(a));
  }, importAssociations(s) {
    return JSON.stringify(importarAssociacoes(s));
  }, exportAssociations(a) {
    return exportarAssociacoes(a);
  }, validateCatalog(a) {
    return JSON.stringify(listaEntrada(a, "cat\xE1logo", 500));
  } };
})();
