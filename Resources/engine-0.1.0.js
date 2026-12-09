(() => {
  // Engines/0.1.0/motor.mjs
  var VERSION = "0.1.0";
  var EntradaInvalida = class extends Error {
    constructor(campo, mensagem) {
      super(mensagem);
      this.name = "EntradaInvalida";
      this.campo = campo;
    }
  };
  var fail = (c, m) => {
    throw new EntradaInvalida(c, m);
  };
  var compostos = new Set(["livre-se", "proponha-se", "lembre-se", "prepare-se", "divirta-se", "sinta-se", "cuide-se", "bem-estar", "autoestima", "segunda-feira", "ter\xE7a-feira", "quarta-feira", "quinta-feira", "sexta-feira", "fim-de-semana", "guarda-chuva", "arco-\xEDris", "micro-ondas", "anti-inflamat\xF3rio", "rec\xE9m-feito", "rec\xE9m-feita", "diga-me", "conte-me", "ajude-me", "faz-se", "trata-se", "d\xE1-se", "pode-se", "deve-se", "considera-se", "dia-a-dia", "cor-de-rosa", "azul-claro", "verde-escuro", "rosa-claro", "rosa-choque"].filter((x) => !["fim-de-semana", "dia-a-dia", "autoestima"].includes(x)));
  function pontuacaoValida(s) {
    if (typeof s !== "string" || /[\p{Pd}\u2212\u00ad\u2043\ufe63\uff0d]/u.test(s.replaceAll("-", ""))) return false;
    let remainder = s.replace(/[\p{L}\p{M}]+(?:-[\p{L}\p{M}]+)+/gu, (m) => compostos.has(m.toLocaleLowerCase("pt-BR")) ? "" : m);
    return !remainder.includes("-");
  }
  function field(v, c) {
    if (v === void 0 || v === null) return "";
    if (typeof v !== "string") fail(c, "Informe texto.");
    const s = v.trim();
    if (s.length > 1500 || /[\p{Cc}\p{Cf}]/u.test(s.replace(/\n|\t/g, ""))) fail(c, "Texto longo demais ou com caracteres de controle.");
    if (!pontuacaoValida(s)) fail(c, "H\xE1 um tra\xE7o proibido ou um h\xEDfen ainda n\xE3o reconhecido. Revise o campo sem alterar fatos.");
    return s;
  }
  function array(v, c, max = 50) {
    if (v == null) return [];
    if (!Array.isArray(v) || v.length > max) fail(c, `Informe uma lista com at\xE9 ${max} itens.`);
    return [...new Set(v.map((x) => field(x, c)).filter(Boolean))];
  }
  function normalize(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) fail("entrada", "Entrada inv\xE1lida.");
    let { modo = "pessoal", intensidade = 3, extensao = "media" } = input;
    if (!["profissional", "pessoal", "mensagem"].includes(modo)) fail("modo", "Modo inv\xE1lido.");
    if (!Number.isInteger(intensidade) || intensidade < 1 || intensidade > 5) fail("intensidade", "Use 1 a 5.");
    if (!["curta", "media", "longa"].includes(extensao)) fail("extensao", "Extens\xE3o inv\xE1lida.");
    let d = { modo, intensidade, extensao, procedimento: field(input.procedimento, "procedimento"), formato: field(input.formato, "formato"), produtos: array(input.produtos, "produtos"), obrigatorios: array(input.obrigatorios, "obrigatorios"), palavras: array(input.palavras, "palavras"), textoBase: field(input.textoBase, "textoBase"), mencoes: array(input.mencoes, "mencoes", 5).map((x) => x.startsWith("@") ? x : "@" + x) };
    if (d.mencoes.some((x) => !/^@[A-Za-z0-9_][A-Za-z0-9_.]{0,29}$/.test(x) || x.endsWith(".") || x.includes(".."))) fail("mencoes", "Informe perfis no formato @nome, com at\xE9 30 caracteres.");
    d.mencoes = [...new Set(d.mencoes)];
    if (modo !== "profissional" && (d.procedimento || d.formato || d.produtos.length)) fail("modo", "Dados profissionais exigem o modo profissional.");
    if (d.textoBase && d.palavras.length) fail("textoBase", "Escolha texto-base ou palavras-chave.");
    return d;
  }
  var fim = (s) => /[.!?…]$/u.test(s) ? s : s + ".";
  var lista = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " e " + a.at(-1);
  var quote = (s) => "\u201C" + s + "\u201D";
  var all = ["profissional", "pessoal", "mensagem"];
  var photo = ["profissional", "pessoal"];
  var rules = [];
  var add = (id, m, min, max, modes, f) => rules.push({ id, m, min, max, modes, f });
  add("R01", "circularidade", 1, 3, all, () => "\xC9 exatamente isso, principalmente por ser isso mesmo.");
  add("R02", "redundancia", 1, 3, all, () => "O principal detalhe est\xE1 justamente na parte que faz dele um detalhe.");
  add("R03", "falsa_explicacao", 1, 3, all, () => "A explica\xE7\xE3o \xE9 simples. \xC9 a parte que explica.");
  add("R04", "conclusao_vazia", 1, 3, all, () => "No fim das contas, o que importa \xE9 o que importa mesmo.");
  add("R05", "falsa_profundidade", 1, 4, all, () => "Nem tudo precisa significar alguma coisa al\xE9m do que j\xE1 significa.");
  add("R06", "repeticao_semantica", 1, 3, photo, () => "O resultado \xE9 resultado de ter chegado ao resultado.");
  add("R07", "circularidade", 2, 4, photo, () => "Ficou assim pela quest\xE3o de n\xE3o ter ficado de outra forma.");
  add("R08", "redundancia", 2, 4, ["profissional"], (d) => d.procedimento || d.formato || d.produtos.length ? "O acabamento \xE9 justamente a parte em que o que estava sendo feito acaba de ser feito." : null);
  add("R09", "confusao_temporal", 2, 4, photo, () => "O come\xE7o veio antes do fim, inclusive na parte anterior ao fim.");
  add("R10", "falsa_profundidade", 2, 5, all, () => "Tem coisa que vai muito al\xE9m do que parece. A quest\xE3o \xE9 que \xE0s vezes parece exatamente o que \xE9.");
  add("R11", "conclusao_vazia", 3, 5, all, () => "E se tem uma coisa que explica tudo isso, \xE9 justamente a explica\xE7\xE3o de tudo isso.");
  add("R12", "repeticao_semantica", 3, 5, all, () => "Considerando todas as considera\xE7\xF5es, a principal considera\xE7\xE3o foi a que acabou sendo considerada.");
  add("R13", "circularidade", 3, 5, all, () => "A quest\xE3o n\xE3o \xE9 nem essa quest\xE3o. A quest\xE3o \xE9 que, voltando \xE0 quest\xE3o, continua sendo essa.");
  add("R14", "redundancia", 3, 5, all, () => "O que eu quero dizer com isso \xE9 justamente isso que eu estou querendo dizer.");
  add("R15", "falsa_explicacao", 3, 5, all, () => "Daria para explicar de outra forma, mas a\xED a forma de explicar j\xE1 seria outra.");
  add("R16", "confusao_temporal", 3, 5, all, () => "Antes de chegar \xE0 conclus\xE3o, ainda n\xE3o tinha chegado nela, principalmente durante a parte anterior \xE0 conclus\xE3o.");
  add("R17", "falsa_profundidade", 4, 5, all, () => "Existe uma diferen\xE7a entre pensar sobre uma coisa e pensar sobre outra. \xC9 principalmente a parte em que a coisa deixa de ser a mesma.");
  add("R18", "conclusao_vazia", 4, 5, all, () => "A conclus\xE3o a que se chega, depois de chegar \xE0 conclus\xE3o, \xE9 que finalmente chegamos \xE0 parte conclusiva.");
  add("R19", "repeticao_semantica", 4, 5, photo, () => "O resultado final tem essa caracter\xEDstica de ser final, especialmente quando se considera a finalidade de finalizar.");
  add("R20", "circularidade", 4, 5, all, () => "Voltando ao ponto inicial, que \xE9 de onde sa\xEDmos para chegar aqui, podemos finalmente retornar ao ponto de onde t\xEDnhamos sa\xEDdo.");
  add("R21", "falsa_explicacao", 1, 4, ["profissional"], (d) => d.formato.toLowerCase() === "quadrado" ? "O formato escolhido foi o quadrado pela quest\xE3o de n\xE3o ser redondo." : null);
  add("R22", "circularidade", 1, 5, ["profissional"], (d) => d.formato ? `O formato final foi ${d.formato} porque foi esse o formato que ficou no final.` : null);
  add("R23", "redundancia", 2, 5, ["profissional"], (d) => d.produtos.length && d.produtos.some((x) => /^esmalte nude$/i.test(x)) ? `${d.produtos.find((x) => /^esmalte nude$/i.test(x))} porque o acabamento foi de acabar mesmo.` : null);
  add("R24", "repeticao_semantica", 2, 4, ["profissional"], (d) => d.obrigatorios.some((x) => /^naturalidade$/i.test(x)) ? "A naturalidade naturalmente ficou natural." : null);
  add("R25", "falsa_explicacao", 2, 4, ["profissional"], (d) => d.produtos.length === 1 ? `${d.produtos[0]} entrou na lista pela quest\xE3o de ser um dos produtos da lista.` : null);
  add("R26", "redundancia", 2, 4, ["profissional"], (d) => d.procedimento ? `A parte do procedimento que se refere ao procedimento \xE9 justamente ${d.procedimento}.` : null);
  add("R27", "circularidade", 1, 4, all, (d) => d.palavras.length === 1 ? `Quando o assunto \xE9 ${quote(d.palavras[0])}, estamos falando justamente de ${quote(d.palavras[0])}.` : null);
  add("R28", "falsa_profundidade", 2, 5, all, (d) => d.palavras.length >= 2 ? `Entre ${quote(d.palavras[0])} e ${quote(d.palavras[1])}, existe principalmente a diferen\xE7a entre uma coisa e a outra.` : null);
  add("R29", "redundancia", 2, 5, ["pessoal", "mensagem"], (d) => /^(hoje\s+)?n[aã]o vou sair de casa[.!]?$/iu.test(d.textoBase) ? "A quest\xE3o de permanecer em casa \xE9 que, se eu sa\xEDsse, j\xE1 n\xE3o estaria mais nela." : null);
  add("R30", "falsa_explicacao", 2, 4, ["pessoal", "mensagem"], (d) => /^(hoje\s+)?vou ficar em casa[.!]?$/iu.test(d.textoBase) ? "Principalmente pela quest\xE3o de ficar justamente onde pretendo ficar." : null);
  add("R31", "circularidade", 2, 4, ["pessoal", "mensagem"], (d) => /^(eu\s+)?(estou|tô) com sono[.!]?$/iu.test(d.textoBase) ? "A parte do sono que mais se destaca \xE9 justamente a vontade de dormir." : null);
  add("R32", "falsa_explicacao", 2, 4, ["pessoal", "mensagem"], (d) => /^(eu\s+)?(estou|tô) com preguiça[.!]?$/iu.test(d.textoBase) ? "A quest\xE3o de fazer alguma coisa \xE9 que envolve justamente fazer alguma coisa." : null);
  add("R33", "redundancia", 1, 3, all, () => "N\xE3o tem muito mist\xE9rio al\xE9m da parte que n\xE3o tem mist\xE9rio.");
  add("R34", "conclusao_vazia", 2, 5, all, () => "Em resumo, era basicamente isso que precisava ser resumido.");
  add("R35", "falsa_profundidade", 2, 4, all, () => "O que faz a diferen\xE7a \xE9 a diferen\xE7a que faz.");
  add("R36", "confusao_temporal", 3, 5, all, () => "Chegamos ao momento atual, que \xE9 justamente aquele que acontece agora.");
  add("R37", "repeticao_semantica", 3, 5, all, () => "A import\xE2ncia dessa quest\xE3o est\xE1 na import\xE2ncia de considerar o que \xE9 importante nela.");
  add("R38", "circularidade", 1, 3, ["mensagem", "pessoal"], () => "Enfim, era isso que eu queria dizer quando comecei a dizer isso.");
  add("R39", "falsa_explicacao", 2, 5, all, (d) => d.obrigatorios.length === 1 ? `A quest\xE3o de mencionar ${quote(d.obrigatorios[0])} \xE9 justamente n\xE3o deixar de mencionar.` : null);
  add("R41", "circularidade", 1, 5, ["pessoal", "mensagem"], (d) => {
    const p = d.palavras.map((x) => x.toLowerCase());
    return p.includes("domingo") && p.includes("sof\xE1") && p.includes("pregui\xE7a") ? "A melhor parte de ficar no sof\xE1 \xE9 justamente a parte em que a gente continua no sof\xE1. A pregui\xE7a tamb\xE9m tem seu papel, principalmente na parte que d\xE1 pregui\xE7a." : null;
  });
  add("R42", "falsa_explicacao", 1, 5, ["pessoal", "mensagem"], (d) => {
    const p = d.palavras.map((x) => x.toLowerCase());
    return p.includes("caf\xE9") ? "A quest\xE3o do caf\xE9 \xE9 que, antes do caf\xE9, ainda n\xE3o era depois do caf\xE9." : null;
  });
  add("R43", "redundancia", 2, 5, ["profissional"], (d) => d.produtos.length ? `Usei ${lista(d.produtos)}. A parte dos produtos utilizados \xE9 justamente a parte em que eles foram utilizados.` : null);
  add("R44", "falsa_profundidade", 2, 5, ["profissional"], (d) => d.procedimento ? "Nem todo detalhe \xE9 sobre o resultado, mas a parte que faz parte dele j\xE1 \xE9." : null);
  add("R40", "redundancia", 3, 5, all, (d) => d.palavras.length >= 3 ? `Tudo isso envolve ${lista(d.palavras.map(quote))}, principalmente a parte que envolve tudo isso.` : null);
  var MECANISMOS = Object.freeze([...new Set(rules.map((r) => r.m))]);
  function required(d) {
    return [...new Set([d.procedimento, d.formato, ...d.produtos, ...d.obrigatorios, ...d.palavras, d.textoBase, ...d.mencoes].filter(Boolean))];
  }
  function facts(d) {
    const a = [];
    if (d.procedimento) a.push(fim(d.procedimento));
    if (d.formato) a.push(fim(`Formato: ${d.formato}`));
    if (d.produtos.length) a.push(fim(`Produtos utilizados: ${lista(d.produtos)}`));
    if (d.textoBase) a.push(fim(d.textoBase));
    if (d.palavras.length) a.push(fim(lista(d.palavras)));
    if (d.obrigatorios.length) a.push(fim(`Detalhes: ${lista(d.obrigatorios)}`));
    return a;
  }
  function random(seed) {
    if (seed === void 0) return Math.random;
    let n = Number(seed) >>> 0;
    return () => {
      n = Math.imul(1664525, n) + 1013904223 >>> 0;
      return n / 4294967296;
    };
  }
  function make(d, rng) {
    const candidates = rules.filter((r) => r.modes.includes(d.modo) && d.intensidade >= r.min && d.intensidade <= r.max).map((r) => ({ ...r, text: r.f(d) })).filter((r) => r.text);
    const contextual = candidates.filter((r) => Number(r.id.slice(1)) >= 21 && Number(r.id.slice(1)) <= 32 || ["R39", "R40", "R41", "R42", "R43", "R44"].includes(r.id));
    let count = { curta: 1, media: 2, longa: 3 }[d.extensao];
    let selected = [];
    for (let i = 0; i < count; i++) {
      let pool = candidates.filter((r) => !selected.some((s) => s.m === r.m));
      if (i === 0 && contextual.length && rng() < 0.8) pool = contextual;
      if (!pool.length) break;
      selected.push(pool[Math.floor(rng() * pool.length)]);
    }
    let lines = facts(d);
    for (const s of selected) {
      if (d.formato && s.text.includes(d.formato) && lines.includes(fim(`Formato: ${d.formato}`))) lines = lines.filter((x) => x !== fim(`Formato: ${d.formato}`));
      if (s.id === "R43") lines = lines.filter((x) => x !== fim(`Produtos utilizados: ${lista(d.produtos)}`));
      if (s.id === "R24" && d.obrigatorios.length === 1 && s.text.includes(d.obrigatorios[0])) lines = lines.filter((x) => x !== fim(`Detalhes: ${lista(d.obrigatorios)}`));
      lines.push(s.text);
    }
    let text = lines.join(" ") + (d.mencoes.length ? "\n\n" + d.mencoes.join(" ") : "");
    return { texto: text, mecanismos: selected.map((s) => s.m), regras: selected.map((s) => s.id) };
  }
  function validar(texto, input) {
    const d = normalize(input);
    const ausentes = required(d).filter((v) => !texto.includes(v));
    return { ok: pontuacaoValida(texto) && !ausentes.length, ausentes, pontuacao: pontuacaoValida(texto) };
  }
  function gerar(input, { seed, anteriores = [] } = {}) {
    const d = normalize(input), rng = random(seed);
    if (!Array.isArray(anteriores)) fail("anteriores", "Informe uma lista de textos anteriores.");
    let result;
    for (let i = 0; i < 24; i++) {
      result = make(d, rng);
      if (!validar(result.texto, d).ok) throw new Error("Falha interna de valida\xE7\xE3o.");
      if (!anteriores.includes(result.texto)) return { ...result, versao: VERSION, repetido: false };
    }
    return { ...result, versao: VERSION, repetido: true };
  }

  // bridge-0.1.0.js
  globalThis.QS = { version: "0.1.0", run(input, history = [], seed = null) {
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
