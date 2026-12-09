(() => {
  // Engines/0.4.0/entrada.mjs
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
    const extras = [...presentes].filter((x) => !esperadas.has(x));
    return { ok: !!s.trim() && pontuacao && !ausentes.length && !extras.length, ausentes, pontuacao, extras };
  }
  var validar = (texto, input) => verificar(texto, preparar(input));

  // Engines/0.4.0/desdobramentos.mjs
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
  function continuar(r, f, escolher3, rng, ocupados) {
    const [n2, v, a, b] = rotas[r.ideia] ?? rotas.prova;
    const opcoes = [
      ["falsa_explicacao", "distincao", "Ainda tem uma diferen\xE7a entre " + a + " e " + b + ". Fui explicar " + f.sujeito + " e ganhei outra coisa pra explicar."],
      ["circularidade", "retorno", "Pra entender " + n2 + ", voltei ao que eu tinha dito sobre " + f.sujeito + ". Era de l\xE1 que eu estava tentando sair."],
      ["confusao_temporal", "tempo", "Na hora de " + v + " eu ainda n\xE3o tinha chegado nesta parte. Agora j\xE1 posso dizer isso no passado."],
      ["redundancia", "contagem", "Falei " + f.de + " e ainda expliquei " + n2 + ". Se eu juntar as explica\xE7\xF5es, o que eu tenho com certeza \xE9 mais explica\xE7\xE3o."],
      ["falsa_profundidade", "limite", "Pensando mais fundo, " + a + " j\xE1 \xE9 bastante coisa. Pra virar " + b + ", ainda falta justamente essa diferen\xE7a."]
    ].filter(([m]) => !ocupados.includes(m));
    return escolher3(opcoes, rng);
  }

  // Engines/0.4.0/contextos.mjs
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
      const n2 = d.produtos.length, plural = n2 > 1;
      a.push(foco("produtos", fim("Usei " + unir(d.produtos)), plural ? "produtos" : "produto", "m", plural, [
        cena("unidade", R, "Se eu contar de novo, muda a quantidade?", "S\xF3 muda a quantidade de vezes que eu contei.", "Na segunda contagem j\xE1 s\xE3o duas contagens."),
        cena("escopo", F, "Cabe mais um nome nessa lista?", "Caber no texto at\xE9 cabe. Ter sido usado j\xE1 \xE9 outro crit\xE9rio.", "Fiquei com o segundo crit\xE9rio."),
        cena("ordem", T, "Onde termina a lista do que usei?", "Logo depois do \xFAltimo nome. Antes dele eu ainda estava listando.", "Foi por isso que eu parei ali.")
      ]));
    }
    if (d.palavras.length) {
      const palavras = d.palavras, junta = unir(palavras.map(aspas)), n2 = palavras.length;
      a.push(foco("palavras", fim(n2 === 1 ? "O assunto \xE9 " + junta : "Entre " + junta + ", j\xE1 tenho por onde come\xE7ar"), n2 === 1 ? "assunto" : "palavras", n2 === 1 ? "m" : "f", n2 > 1, [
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

  // Engines/0.4.0/enunciados.mjs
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

  // Engines/0.4.0/operacoes.mjs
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

  // Engines/0.4.0/gramatica.mjs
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
    const n2 = rng(), q = r.pergunta, a = r.resposta;
    let forma = "pergunta", principal = q + " " + a;
    if (r.alternativa && n2 < 0.55) [forma, principal] = r.alternativa;
    else if (n2 > 0.86 && grau >= 2) {
      forma = "deliberacao";
      principal = "Fiquei pensando. " + q + " " + a;
    } else if (n2 > 0.65 && grau >= 3) {
      forma = "dialogo";
      principal = q + " Eu diria o seguinte. " + a;
    }
    if (grau >= 4) principal += " " + r.volta;
    if (grau === 5) principal += " " + (rng() < 0.5 ? "Agora reli a pergunta que eu tinha na cabe\xE7a e quase respondi de novo." : "Fui ver de onde veio essa certeza. Veio do que eu acabei de dizer.");
    return { principal, forma };
  }

  // Engines/0.4.0/operacoes-contextuais.mjs
  var R2 = "redundancia";
  var F2 = "falsa_explicacao";
  var C2 = "circularidade";
  var T2 = "confusao_temporal";
  var V2 = "conclusao_vazia";
  var P2 = "falsa_profundidade";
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
    ["medida", P2, "pergunta_resposta", (x) => `Qual \xE9 a medida mais adequada? Depende da medida em quest\xE3o: ${x.medida}. Para medir isso, seria preciso considerar justamente o que se quer medir.`, (x) => `A conta continua dependendo daquilo que entra na conta.`],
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
      const k = n(d.textoBase).replace(/[.!…]+$/u, "");
      if (/^(?:hoje )?(?:eu )?não vou sair de casa$/u.test(k)) keys = ["casa"];
      if (/^(?:eu )?(?:estou|tô) com sono$/u.test(k)) keys = ["sono"];
      if (/^(?:eu )?não quero ir à festa(?: amanhã)?$/u.test(k)) keys = ["festa"];
    }
    return keys.flatMap((k) => lex[k].flatMap((x) => ops.flatMap(([id, m, forma, principal, volta], i) => [principal(x), alternativas[i](x)].map((texto, j) => ({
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

  // Engines/0.4.0/contextual.mjs
  var norm = (s) => String(s ?? "").normalize("NFC").trim().toLocaleLowerCase("pt-BR");
  var unir2 = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " e " + a.at(-1);
  var fim2 = (s) => /[.!?…]$/u.test(s) ? s : s + ".";
  var R3 = "redundancia";
  var F3 = "falsa_explicacao";
  var C3 = "circularidade";
  var T3 = "confusao_temporal";
  var V3 = "conclusao_vazia";
  var P3 = "falsa_profundidade";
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
    const g = formas3[norm(v)];
    const out = [
      registro("identidade_final", R3, [`O formato final ficou ${v}, inclusive na parte em que o formato ficou definido.`, `O formato foi ${v}. Depois de definido o formato, ficou definido tamb\xE9m qual era o formato.`], ["Afinal, o que define o formato \xE9 justamente o formato."], ["No fim, o formato ficou sendo o formato final."]),
      registro("alternativa_contrafactual", F3, [`O formato ficou ${v}. Se tivesse ficado de outro formato, j\xE1 seria outro formato.`, `O formato final foi ${v}, com a particularidade de que outro formato seria um formato diferente.`], ["A diferen\xE7a entre os dois seria principalmente a diferen\xE7a."], ["E a\xED a conclus\xE3o dependeria do formato que tivesse ficado."]),
      registro("processo_resultado", T3, [`O formato ficou ${v}. A parte de chegar ao formato termina na hora em que se chega ao formato.`, `O formato final foi ${v}. Antes de chegar ao resultado final, ainda se estava antes do resultado final.`], ["Depois desse ponto, a chegada j\xE1 fica no passado."], ["O final, no caso, ficou para o final."]),
      registro("criterio_circular", C3, [`O formato foi ${v}. \xC9 justamente por esse formato que d\xE1 para saber qual foi o formato.`, `O formato ficou ${v}. A resposta para a quest\xE3o do formato acabou sendo o pr\xF3prio formato.`], ["Quando a quest\xE3o retorna, a resposta continua no mesmo lugar."], ["A conclus\xE3o acaba voltando ao ponto de partida."])
    ];
    if (g) out.push(
      registro("exclusao_geometrica", F3, [`O formato ficou ${v}. A diferen\xE7a para o ${g.contraste} \xE9 principalmente a de ser outro formato.`, `Formato ${v}. Se fosse ${g.contraste}, seria um excelente exemplo de outro formato.`], ["A distin\xE7\xE3o faz uma diferen\xE7a bastante diferente."], ["O resultado ficou de um lado dessa diferen\xE7a."]),
      registro("parte_todo_geometria", P3, [`Existe muita coisa por tr\xE1s de um formato ${v}. Principalmente ${g.aspecto}.`, `O formato ${v} tem uma rela\xE7\xE3o muito pr\xF3xima com ${g.aspecto}, principalmente na parte em que um depende do outro.`], ["Sem essa parte, a an\xE1lise j\xE1 teria que considerar outra parte."], ["No fim, o conjunto continua sendo o conjunto."]),
      registro("limite_geometrico", V3, [`O formato ${v} vai at\xE9 onde termina o formato. Fora desse limite, a an\xE1lise j\xE1 \xE9 sobre o que fica de fora.`, `O formato ${v} tem limites. O que fica fora deles j\xE1 n\xE3o fica dentro.`], ["O limite tem essa fun\xE7\xE3o muito espec\xEDfica de limitar."], ["At\xE9 aqui, pelo menos, chegamos ao limite."])
    );
    return out;
  }
  function procedimento(v) {
    const x = fim2(v);
    return [
      registro("acabamento_fim", S3, [`${x} O acabamento foi de acabar mesmo.`, `${x} O acabamento \xE9 aquela parte que acaba o que ainda estava sendo acabado.`], ["Porque se ainda falta acabar, ainda n\xE3o acabou."], ["Acabado o que faltava, acaba inclusive o que faltava acabar."]),
      registro("etapas_fim", T3, [`${x} O procedimento chega ao fim depois da parte que ainda n\xE3o era o fim.`, `${x} Antes da \xFAltima etapa, ainda existe a etapa de chegar \xE0 \xFAltima etapa.`], ["Da\xED em diante, a etapa anterior j\xE1 ficou para tr\xE1s."], ["E essa \xE9 a \xFAltima parte da quest\xE3o da \xFAltima parte."]),
      registro("detalhe_diferenca", P3, [`${x} S\xE3o pequenos detalhes que fazem toda a diferen\xE7a entre ter e n\xE3o ter esses pequenos detalhes.`, `${x} A diferen\xE7a que um detalhe faz \xE9 especialmente vis\xEDvel quando a compara\xE7\xE3o \xE9 com a falta dele.`], ["Um detalhe a mais \xE9, nesse sentido, um detalhe a mais."], ["E a diferen\xE7a acaba ficando nos detalhes."]),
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
    if (a.some((p) => norm(p) === "esmalte nude")) out.push(registro("cor_identidade", S3, [`${inicio} A particularidade do nude \xE9 justamente a tonalidade nude.`, `${inicio} O esmalte nude tem essa caracter\xEDstica muito espec\xEDfica de ser nude.`], ["Se fosse outra tonalidade, j\xE1 n\xE3o estar\xEDamos falando da mesma tonalidade."], ["A quest\xE3o da cor acaba sendo uma quest\xE3o de cor."]));
    return out;
  }
  var cenas = [
    { chaves: ["domingo", "s\xE1bado", "fim de semana"], grupo: "tempo_livre", rels: [
      registro("dia_calendario", T3, ["A vantagem do fim de semana \xE9 que ele chega na semana em que a semana chega ao fim.", "O domingo tem um lugar muito espec\xEDfico na semana, principalmente no dia que \xE9 domingo."], ["Antes dele ainda n\xE3o era esse dia."], ["Depois, j\xE1 \xE9 depois desse dia."]),
      registro("tempo_descanso", C3, ["O descanso \xE9 um intervalo entre fazer alguma coisa e voltar a fazer alguma coisa. O intervalo \xE9 justamente a parte entre as duas.", "O tempo livre \xE9 uma \xF3tima oportunidade para deixar o tempo livre de ocupar o tempo livre."], ["Ocupado o tempo, sobra menos tempo desocupado."], ["E a quest\xE3o volta ao tempo que estava livre."])
    ] },
    { chaves: ["sof\xE1", "pregui\xE7a", "descanso"], grupo: "repouso", rels: [
      registro("economia_movimento", F3, ["O sof\xE1 permite uma economia consider\xE1vel de movimento, sobretudo na parte em que n\xE3o \xE9 preciso se movimentar.", "A vantagem de descansar sem levantar \xE9 que a parte de levantar pode ficar para quando for necess\xE1rio levantar."], ["A quest\xE3o de levantar ainda pode ficar onde estava."], ["Quanto menos movimento, menor a movimenta\xE7\xE3o."]),
      registro("medida_repouso", P3, ["Medir o descanso d\xE1 um certo trabalho, o que atrapalha um pouco a ideia de medir o descanso.", "Existe uma diferen\xE7a importante entre descansar e trabalhar para conseguir descansar. O trabalho \xE9 a parte que n\xE3o \xE9 descanso."], ["O esfor\xE7o de medir j\xE1 entraria em outra conta."], ["E a conta pode ficar para depois."]),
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
      registro("limite_agua", P3, ["O mar tem uma profundidade muito maior quando a compara\xE7\xE3o \xE9 com a parte que n\xE3o \xE9 profunda.", "A mar\xE9 tem essa rela\xE7\xE3o com a altura que depende bastante de at\xE9 onde ela chega."], ["O limite muda quando muda o limite."], ["A profundidade da quest\xE3o acaba sendo bastante literal."])
    ] },
    { chaves: ["amizade", "amigo", "amigos", "amiga", "amigas"], grupo: "amizade", rels: [
      registro("reciprocidade_amizade", C3, ["Amizade \xE9 uma rela\xE7\xE3o em que o outro lado tamb\xE9m \xE9 um lado da rela\xE7\xE3o.", "A amizade tem duas pontas, principalmente quando se considera que cada pessoa est\xE1 em uma ponta diferente."], ["O encontro das duas pontas \xE9 justamente o encontro."], ["No fim, \xE9 uma quest\xE3o de estar dos dois lados."]),
      registro("companhia", P3, ["A diferen\xE7a que uma companhia faz \xE9 muito diferente quando a compara\xE7\xE3o \xE9 com a falta de companhia.", "Ter companhia \xE9 uma forma bastante eficaz de n\xE3o estar sem companhia."], ["Na aus\xEAncia dela, o resultado seria outro."], ["E a diferen\xE7a \xE9 justamente essa diferen\xE7a."])
    ] },
    { chaves: ["saudade"], grupo: "saudade", rels: [
      registro("ausencia", P3, ["A saudade \xE9 curiosa porque a parte que mais faz falta \xE9 justamente a parte que est\xE1 faltando.", "O que falta na saudade tem uma presen\xE7a muito grande, principalmente pela aus\xEAncia."], ["Se n\xE3o faltasse, a explica\xE7\xE3o da falta mudaria."], ["E voltamos justamente ao que faz falta."])
    ] },
    { chaves: ["foto", "selfie", "fotografia"], grupo: "foto", rels: [
      registro("momento_foto", T3, ["Uma foto \xE9 uma maneira de guardar o momento em que o momento estava acontecendo.", "Depois da foto, o momento fotografado j\xE1 \xE9 o momento de antes da foto."], ["O instante continua sendo aquele instante."], ["Mesmo depois, o antes fica registrado."]),
      registro("quadro_foto", P3, ["A foto tem uma rela\xE7\xE3o muito importante com o que aparece nela, principalmente na parte que aparece.", "O que ficou fora do enquadramento ficou fora justamente da parte enquadrada."], ["Para mostrar o que ficou fora seria preciso outro enquadramento."], ["O limite da quest\xE3o est\xE1 no limite da imagem."])
    ] }
  ];
  function pessoais(a) {
    const ks = new Set(a.map(norm));
    const grupos = cenas.filter((c) => c.chaves.some((k) => ks.has(k)));
    return grupos.flatMap((c) => c.rels).filter((r) => {
      const need = { "dia_calendario": "domingo", "limite_agua": "mar\xE9", "molhado_seco": "chuva" };
      return !need[r.ideia] || ks.has(need[r.ideia]);
    });
  }
  function base(s) {
    const k = norm(s).replace(/[.!…]+$/u, "");
    if (/^(?:hoje )?(?:eu )?não vou sair de casa$/u.test(k)) return [
      registro("dentro_fora", F3, ["Por uma quest\xE3o de continuar em casa, sair de casa n\xE3o seria a alternativa mais adequada.", "Sair de casa implicaria diretamente no fato de eu n\xE3o estar mais em casa."], ["Para permanecer aqui, \xE9 importante n\xE3o deixar de estar aqui."], ["E a ideia continua sendo permanecer."]),
      registro("deslocamento", P3, ["A dist\xE2ncia entre mim e a possibilidade de sair pode continuar exatamente como est\xE1, sem deslocamento.", "Uma vantagem de n\xE3o sair \xE9 que o caminho de volta fica bastante reduzido."], ["Principalmente se n\xE3o houver caminho de ida."], ["O ponto final coincide com o ponto de partida."]),
      registro("decisao_constante", C3, ["A decis\xE3o de ficar em casa levou em considera\xE7\xE3o principalmente a possibilidade de ficar em casa.", "Quanto \xE0 possibilidade de sair, ela permanece uma possibilidade justamente porque n\xE3o se tornou uma sa\xEDda."], ["Se a decis\xE3o mudasse, mudaria a decis\xE3o."], ["Por enquanto, ela continua onde estava."])
    ];
    if (/^(?:eu )?(?:estou|tô) com sono$/u.test(k)) return [
      registro("sono_esforco", F3, ["A parte de explicar o sono n\xE3o pode dar tanto trabalho a ponto de tirar o sono.", "Dormir seria uma solu\xE7\xE3o bastante espec\xEDfica para a quest\xE3o de continuar com sono."], ["Se eu continuar pensando muito nisso, o pensamento pode ocupar o lugar do descanso."], ["A conclus\xE3o pode descansar tamb\xE9m."])
    ];
    if (/^(?:eu )?não quero ir à festa(?: amanhã)?$/u.test(k)) return [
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
    [P3]: [R3, V3],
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
        registro("precisao_exagerada", P3, [`O formato final foi ${v}. Em termos de precis\xE3o, o formato coincide com o pr\xF3prio formato.`, `Formato ${v}, com uma margem de diferen\xE7a bastante pequena em rela\xE7\xE3o a ele mesmo.`], ["A margem s\xF3 aumentaria se a compara\xE7\xE3o fosse com outra coisa."], ["A compara\xE7\xE3o termina onde come\xE7ou."]),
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
    if (f.id === "base" && /^(?:hoje )?(?:eu )?não vou sair de casa[.!…]*$/u.test(norm(d.textoBase))) {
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

  // Engines/0.4.0/motor-legado.mjs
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

  // Engines/0.4.0/motor.mjs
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
      const k = t.toLocaleLowerCase("pt-BR");
      if (d.modo === "profissional" && k === "acabamento") conhecidos.push("O " + t + " tem muito a ver com a parte de acabar.");
      else if (d.modo === "profissional" && k === "naturalidade") conhecidos.push("A quest\xE3o da " + t + " \xE9 justamente a parte natural da quest\xE3o.");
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
  function montar2(d, focos, planos2, rng, alvoForcado = null) {
    const ricos = focos.filter((f2) => planos2.get(f2).contextual.length);
    const dirigidos = alvoForcado ? ricos.flatMap((f2) => planos2.get(f2).contextual.filter((r2) => r2.ideia === alvoForcado).map((r2) => ({ f: f2, r: r2 }))) : [];
    const escolhido = dirigidos.length ? escolher2(dirigidos, rng) : null;
    const f = escolhido?.f ?? escolher2(ricos.length && rng() < 0.5 ? ricos : focos, rng), banco = planos2.get(f);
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
    const planos2 = new Map(focos.map((f) => [f, { contextual: planosContextuais(d, f), direto: enunciados(d, f), cena: f.cenas, predicado: comporOperacoes(d, f), discurso: relacoes(f) }]));
    const ricos = [...planos2.values()].flatMap((b) => b.contextual);
    const ideias = [...new Set([...planos2.values()].flatMap((b) => Object.values(b).flatMap((a) => a.map((r) => r.ideia))))];
    const alvo = passados.length ? null : escolher2(ideias, rng);
    const palavras = (s) => new Set((s || "").toLocaleLowerCase("pt-BR").match(/[\p{L}\p{N}]+/gu) || []);
    const ultimos = passados.slice(-16).reverse().map((p) => ({ p, palavras: palavras(p.humor?.[0]) }));
    let melhor, maior = -Infinity;
    for (let i = 0; i < 32 || i < 128 && melhor && vistos.has(melhor.texto); i++) {
      const c = montar2(d, focos, planos2, rng, i < 4 ? alvo : null);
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
      const ideias = [...new Set(ricos.map((x) => x.r.ideia))];
      const alvo = escolher2(ideias, rng), escolha = escolher2(ricos.filter((x) => x.r.ideia === alvo), rng);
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

  // bridge-0.4.0.js
  globalThis.QS = { version: "0.4.0", run(input, history = [], seed = null) {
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
    } else if (typeof void 0 === "function") {
      results = (void 0)(input, options);
    } else {
      for (let i = 0; i < 3; i++) {
        const op = { ...options, anteriores: [...options.anteriores, ...results.map((x2) => x2.texto)], historico: [...history, ...results] };
        if (seed !== null) op.seed = seed + i >>> 0;
        const x = gerar2(input, op);
        results.push(x);
      }
    }
    if (results.length !== 3 || new Set(results.map((x) => x.texto)).size !== 3) throw Error("N\xE3o foi poss\xEDvel gerar tr\xEAs op\xE7\xF5es distintas. Tente novamente.");
    if (!results.every((x) => validar(x.texto, input).ok)) throw Error("Falha na verifica\xE7\xE3o dos dados obrigat\xF3rios.");
    return JSON.stringify(results);
  } };
})();
