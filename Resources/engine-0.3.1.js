(() => {
  // Engines/0.3.1/entrada.mjs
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
    for (const k of ["procedimento", "formato", "textoBase"]) d[k] = campo(input[k], k);
    for (const k of ["produtos", "obrigatorios", "palavras"]) d[k] = listaEntrada(input[k], k);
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
      const fim2 = i + valor.length;
      if (!(palavra.test(valor[0]) && i > 0 && palavra.test(texto[i - 1])) && !(palavra.test(valor.at(-1)) && fim2 < texto.length && palavra.test(texto[fim2]))) return true;
      inicio = i + 1;
    }
    return false;
  }
  function verificar(texto, d) {
    const pontuacao = pontuacaoValida(texto);
    const s = typeof texto === "string" ? texto : "";
    const presentes = new Set(contas(s)), esperadas = new Set(literais(d).flatMap(contas));
    const ausentes = literais(d).filter((v) => !incluiLiteral(s, v) || d.mencoes.includes(v) && !presentes.has(v));
    const extras = [...presentes].filter((x) => !esperadas.has(x));
    return { ok: !!s.trim() && pontuacao && !ausentes.length && !extras.length, ausentes, pontuacao, extras };
  }
  var validar = (texto, input) => verificar(texto, preparar(input));

  // Engines/0.3.1/desdobramentos.mjs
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
  function continuar(r, f, escolher2, rng, ocupados) {
    const [n, v, a, b] = rotas[r.ideia] ?? rotas.prova;
    const opcoes = [
      ["falsa_explicacao", "distincao", "Ainda tem uma diferen\xE7a entre " + a + " e " + b + ". Fui explicar " + f.sujeito + " e ganhei outra coisa pra explicar."],
      ["circularidade", "retorno", "Pra entender " + n + ", voltei ao que eu tinha dito sobre " + f.sujeito + ". Era de l\xE1 que eu estava tentando sair."],
      ["confusao_temporal", "tempo", "Na hora de " + v + " eu ainda n\xE3o tinha chegado nesta parte. Agora j\xE1 posso dizer isso no passado."],
      ["redundancia", "contagem", "Falei " + f.de + " e ainda expliquei " + n + ". Se eu juntar as explica\xE7\xF5es, o que eu tenho com certeza \xE9 mais explica\xE7\xE3o."],
      ["falsa_profundidade", "limite", "Pensando mais fundo, " + a + " j\xE1 \xE9 bastante coisa. Pra virar " + b + ", ainda falta justamente essa diferen\xE7a."]
    ].filter(([m]) => !ocupados.includes(m));
    return escolher2(opcoes, rng);
  }

  // Engines/0.3.1/contextos.mjs
  var unir = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " e " + a.at(-1);
  var fim = (s) => /[.!?…][”"')\]]?$/u.test(s) ? s : s + ".";
  var aspas = (s) => "\u201C" + s + "\u201D";
  var chave = (s) => s.normalize("NFC").toLocaleLowerCase("pt-BR");
  var formas2 = /* @__PURE__ */ new Set(["quadrado", "oval", "redondo", "amendoado", "bailarina", "stiletto"]);
  function foco(id, linha, nome, genero, plural, cenas = []) {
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
      cenas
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
    const k = chave(p);
    if (k === "caf\xE9") return [
      cena("ordem", T, "Quando \xE9 que come\xE7a o depois do caf\xE9?", "Antes do caf\xE9 eu garanto que n\xE3o.", "Essa parte ainda \xE9 o antes."),
      cena("exclusao", F, "D\xE1 pra tirar o caf\xE9 do assunto?", "D\xE1, mas a\xED eu teria que arrumar outro assunto pra p\xF4r no lugar do caf\xE9.", "Por economia de assunto, fica o caf\xE9."),
      cena("unidade", R, "Quantos caf\xE9s cabem na palavra caf\xE9?", "Escrevi uma vez e j\xE1 deu um caf\xE9 inteiro de conversa.", "Pra falar de outro eu teria que continuar.")
    ];
    if (k === "sof\xE1" || k === "pregui\xE7a") return [
      cena("esforco", F, "Pra que levantar essa quest\xE3o?", "S\xF3 de pensar no verbo levantar eu j\xE1 prefiro deixar a quest\xE3o onde est\xE1.", "Ali\xE1s, ela estava t\xE3o bem ali."),
      cena("medida", P, "Qual \xE9 a medida do descanso?", "Eu ia calcular, mas a\xED entrava trabalho na conta.", "A conta pode descansar tamb\xE9m.")
    ];
    if (k === "domingo" || k === "s\xE1bado") return [cena("ordem", T, "D\xE1 pra adiantar o fim de semana?", "At\xE9 d\xE1 pra falar dele antes. J\xE1 o dia s\xF3 chega no dia.", "No calend\xE1rio isso funciona toda vez.")];
    if (k === "astrol\xE1bio") return [cena("orientacao", C, "Ser\xE1 que d\xE1 pra orientar a conversa por um astrol\xE1bio?", "D\xE1 pelo menos pra apontar onde a conversa come\xE7ou.", "Olha o astrol\xE1bio ali de novo.")];
    if (k === "mar\xE9") return [cena("escala", P, "At\xE9 onde vai uma conversa sobre mar\xE9?", "Se eu disser que depende da altura, a conversa j\xE1 ganhou profundidade.", "De conversa, pelo menos.")];
    if (k === "chuva" || k === "guarda-chuva") return [cena("hipotese", F, "E se chover nessa legenda?", "Eu teria acertado em levantar a hip\xF3tese de chuva.", "Enquanto isso s\xF3 chove no exemplo.")];
    if (k === "saudade") return [cena("ausencia", P, "O que \xE9 que falta pra explicar a saudade?", "Justamente a parte que faz falta.", "Se n\xE3o fizesse falta, eu precisava de outra explica\xE7\xE3o.")];
    return [];
  }
  function cenasBase(s) {
    const k = chave(s).replace(/[.!…]+$/u, "");
    if (/^(?:hoje )?(?:eu )?não (?:vou sair(?: de casa)?|quero (?:ir à festa(?: amanhã)?|sair))$/u.test(k))
      return [
        cena("escopo", F, "A parte do n\xE3o ficou clara?", "Se eu tirar o n\xE3o, j\xE1 estou dizendo outra coisa.", "E a\xED j\xE1 n\xE3o \xE9 o que eu disse."),
        cena("ordem", T, "Precisa confirmar outra vez?", "Se eu confirmar de novo, o que muda \xE9 o n\xFAmero de confirma\xE7\xF5es.", "A resposta continua na primeira frase.")
      ];
    if (/^(?:eu )?(?:tô|estou) com sono$/u.test(k)) return [cena("esforco", F, "Vale a pena explicar o sono?", "Vale at\xE9 a hora em que explicar come\xE7a a tirar o sono.", "A\xED eu teria que refazer a explica\xE7\xE3o.")];
    if (/\?$/.test(s)) return [cena("resposta", V, "E a resposta?", "Se eu j\xE1 tivesse respondido, a pergunta teria companhia.", "Por enquanto ela vai assim mesmo.")];
    if (new RegExp("(?:^|[^\\p{L}])(?:n\xE3o|nunca|jamais|sem)(?!\\p{L})", "u").test(k)) return [cena("escopo", F, "E se eu disser o contr\xE1rio?", "A\xED \xE9 bem capaz de sair o contr\xE1rio do que eu quis dizer.", "Por via das d\xFAvidas fica do jeito que eu disse.")];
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
      const n = d.produtos.length, plural = n > 1;
      a.push(foco("produtos", fim("Usei " + unir(d.produtos)), plural ? "produtos" : "produto", "m", plural, [
        cena("unidade", R, "Se eu contar de novo, muda a quantidade?", "S\xF3 muda a quantidade de vezes que eu contei.", "Na segunda contagem j\xE1 s\xE3o duas contagens."),
        cena("escopo", F, "Cabe mais um nome nessa lista?", "Caber no texto at\xE9 cabe. Ter sido usado j\xE1 \xE9 outro crit\xE9rio.", "Fiquei com o segundo crit\xE9rio."),
        cena("ordem", T, "Onde termina a lista do que usei?", "Logo depois do \xFAltimo nome. Antes dele eu ainda estava listando.", "Foi por isso que eu parei ali.")
      ]));
    }
    if (d.palavras.length) {
      const palavras = d.palavras, junta = unir(palavras.map(aspas)), n = palavras.length;
      a.push(foco("palavras", fim(n === 1 ? "O assunto \xE9 " + junta : "Entre " + junta + ", j\xE1 tenho por onde come\xE7ar"), n === 1 ? "assunto" : "palavras", n === 1 ? "m" : "f", n > 1, [
        ...palavras.flatMap(cenasPalavra),
        cena("troca", F, "E se eu trocasse " + aspas(palavras[0]) + " por outra palavra?", "Eu teria uma novidade enorme. Outra palavra.", "A novidade toda estaria na troca."),
        cena("recorte", V, "Quanto desse assunto cabe aqui?", "Pelo menos a parte que j\xE1 coube.", "O espa\xE7o que sobrou eu gastei explicando isso."),
        ...n > 1 ? [cena("ordem", T, "Qual dessas palavras vem primeiro?", "Na ordem em que eu contei, foi " + aspas(palavras[0]) + ".", "Se eu contar do outro lado, j\xE1 come\xE7a diferente.")] : []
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

  // Engines/0.3.1/enunciados.mjs
  var citar = (s) => "\u201C" + s + "\u201D";
  function enunciados(d, f) {
    const planos2 = [];
    function por(ideia, mecanismo, forma, texto, volta) {
      planos2.push({ ideia, mecanismo, forma, texto, volta, incorpora: f.id });
    }
    if (f.id === "formato") {
      const v = d.formato, nome = citar(v);
      por("troca", "falsa_explicacao", "contrafactual", "O formato escolhido foi " + nome + ". Se eu escrevesse outro nome aqui, mudava a legenda com uma rapidez que o formato n\xE3o acompanha.", "Conferi pela legenda e tive que voltar ao primeiro nome.");
      por("unidade", "redundancia", "contagem", "O formato \xE9 " + nome + ". Se eu disser " + nome + " de novo, s\xE3o dois nomes pro mesmo formato.", "Contei os nomes porque formato s\xF3 tinha um pra contar.");
      por("limite", "falsa_profundidade", "definicao", "O formato ficou " + nome + ", inclusive bem naquela parte em que d\xE1 pra ver o formato.", "Fora dali j\xE1 \xE9 pelo lado de fora.");
      if (v.toLowerCase() === "quadrado") por("exclusao", "falsa_explicacao", "correcao", "O formato escolhido foi " + v + ". Redondo tamb\xE9m explicaria um formato, s\xF3 que eu teria que explicar outra unha.", "Fiquei com a explica\xE7\xE3o que cabe nesta.");
    } else if (f.id === "produtos") {
      const nomes = unir(d.produtos);
      por("ordem", "confusao_temporal", "temporal", "Usei " + nomes + ". A ordem aqui \xE9 a ordem em que eu escrevi. Da escrita eu tenho certeza.", "Acabei de consultar a ordem lendo a pr\xF3pria frase.");
      por("unidade", "redundancia", "contagem", "Usei " + nomes + ". Somando tudo de novo, o que aumenta \xE9 o tanto de vezes que eu somei.", "A segunda soma deu uma soma a mais.");
      por("escopo", "falsa_explicacao", "distincao", "Usei " + nomes + ". Dava pra enfeitar a lista, mas eu ia precisar de uma lista s\xF3 pros enfeites da lista.", "E essa aqui \xE9 s\xF3 do que eu usei.");
      if (d.produtos.some((p) => p.toLowerCase() === "esmalte nude"))
        por("nome", "repeticao_semantica", "definicao", "Usei " + nomes + ". Fui explicar o nude e cheguei numa cor que eu explicaria como nude.", "Tinha at\xE9 um nome pra ela. Era esse.");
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
    return planos2;
  }

  // Engines/0.3.1/operacoes.mjs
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
  var planos = [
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
    return predicados(d, f).flatMap((args) => planos.map(([ideia, mecanismo, realizar2]) => {
      const [pergunta, resposta, volta] = realizar2(...args);
      return { ideia, mecanismo, pergunta, resposta, volta, alternativa: alternativa(ideia, args) };
    }));
  }

  // Engines/0.3.1/gramatica.mjs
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
    const n = rng(), q = r.pergunta, a = r.resposta;
    let forma = "pergunta", principal = q + " " + a;
    if (r.alternativa && n < 0.55) [forma, principal] = r.alternativa;
    else if (n > 0.86 && grau >= 2) {
      forma = "deliberacao";
      principal = "Fiquei pensando. " + q + " " + a;
    } else if (n > 0.65 && grau >= 3) {
      forma = "dialogo";
      principal = q + " Eu diria o seguinte. " + a;
    }
    if (grau >= 4) principal += " " + r.volta;
    if (grau === 5) principal += " " + (rng() < 0.5 ? "Agora reli a pergunta que eu tinha na cabe\xE7a e quase respondi de novo." : "Fui ver de onde veio essa certeza. Veio do que eu acabei de dizer.");
    return { principal, forma };
  }

  // Engines/0.3.1/motor.mjs
  var VERSION = "0.3.1";
  function sorteio(seed) {
    if (seed === void 0) return Math.random;
    if (!Number.isSafeInteger(seed)) throw new EntradaInvalida("seed", "Informe uma semente inteira.");
    let n = seed >>> 0;
    return () => {
      n = n + 1831565813 >>> 0;
      let x = Math.imul(n ^ n >>> 15, 1 | n);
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
    const base = partes.get("base"), foco2 = partes.get(f.id);
    partes.delete("base");
    partes.delete(f.id);
    const fatos = [f.id === "base" ? "" : base, ...partes.values(), foco2].filter(Boolean).join(" ");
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
  function montar(d, focos, planos2, rng) {
    const f = escolher(focos, rng), banco = planos2.get(f);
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
    const planos2 = new Map(focos.map((f) => [f, { direto: enunciados(d, f), cena: f.cenas, predicado: comporOperacoes(d, f), discurso: relacoes(f) }]));
    const ideias = [...new Set([...planos2.values()].flatMap((b) => Object.values(b).flatMap((a) => a.map((r) => r.ideia))))];
    const alvo = passados.length ? null : escolher(ideias, rng);
    let melhor, maior = -Infinity;
    for (let i = 0; i < 32 || i < 128 && melhor && vistos.has(melhor.texto); i++) {
      const c = montar(d, focos, planos2, rng);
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

  // bridge-0.3.1.js
  globalThis.QS = { version: "0.3.1", run(input, history = [], seed = null) {
    const options = { anteriores: history.map((x) => x.texto), historico: history };
    if (seed !== null) options.seed = seed;
    let results = [];
    if (false) {
      let r = Math.random;
      if (seed !== null) {
        let n = seed >>> 0;
        r = () => {
          n = Math.imul(n, 1664525) + 1013904223 >>> 0;
          return n / 4294967296;
        };
      }
      for (let i = 0; i < 150 && results.length < 3; i++) {
        let texto = (void 0)(input, r);
        if (!results.some((x) => x.texto === texto)) results.push({ texto, versao: "original" });
      }
    } else if (typeof void 0 === "function") {
      results = (void 0)(input, options);
    } else {
      for (let i = 0; i < 3; i++) {
        const op = { ...options, anteriores: [...options.anteriores, ...results.map((x2) => x2.texto)], historico: [...history, ...results] };
        if (seed !== null) op.seed = seed + i >>> 0;
        const x = gerar(input, op);
        results.push(x);
      }
    }
    if (results.length !== 3 || new Set(results.map((x) => x.texto)).size !== 3) throw Error("N\xE3o foi poss\xEDvel gerar tr\xEAs op\xE7\xF5es distintas. Tente novamente.");
    if (!results.every((x) => validar(x.texto, input).ok)) throw Error("Falha na verifica\xE7\xE3o dos dados obrigat\xF3rios.");
    return JSON.stringify(results);
  } };
})();
