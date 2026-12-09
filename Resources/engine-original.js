(() => {
  // Engines/original/motor.mjs
  var pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
  var styles = {
    news: { name: "Jornal\xEDstico", emoji: "\u{1F6A8} ", open: ["Foi confirmado que, em rela\xE7\xE3o a", "A m\xEDdia confirma que, sobre", "Segundo novas informa\xE7\xF5es sobre", "De acordo com a cobertura sobre"], close: ["Parab\xE9ns pelo marco!", "A informa\xE7\xE3o segue repercutindo.", "Mais um momento para a hist\xF3ria!", "O caso j\xE1 \xE9 considerado in\xE9dito."] },
    gossip: { name: "Fofoca", emoji: "\u{1F440} ", open: ["Gente, sobre", "Acaba de sair que, sobre", "Os f\xE3s perceberam que, no caso de", "As redes comentam que, sobre"], close: ["E n\xE3o se fala em outra coisa!", "Quem acompanhou sabe!", "O momento \xE9 delas!", "E o p\xFAblico est\xE1 como?"] },
    institution: { name: "Institucional", emoji: "\u{1F4E2} ", open: ["Comunicamos que, em rela\xE7\xE3o a", "Informamos que, no \xE2mbito de", "No que diz respeito a", "Registramos que, sobre"], close: ["Seguimos avan\xE7ando nesse sentido.", "Agradecemos a todos os envolvidos.", "Parabenizamos pela realiza\xE7\xE3o.", "Reiteramos nosso compromisso."] },
    academic: { name: "Acad\xEAmico", emoji: "\u{1F4DA} ", open: ["Segundo a an\xE1lise referente a", "No contexto dos estudos sobre", "De acordo com a investiga\xE7\xE3o acerca de", "A partir da discuss\xE3o sobre"], close: ["O fen\xF4meno exige novas considera\xE7\xF5es.", "Conclui-se, portanto, pela continuidade da an\xE1lise.", "O resultado refor\xE7a a relev\xE2ncia do processo.", "A quest\xE3o permanece em desenvolvimento."] },
    casual: { name: "Informal", emoji: "\u{1F4AC} ", open: ["Ent\xE3o, sobre", "Com rela\xE7\xE3o a", "Eu fiquei sabendo que, sobre", "Quanto a"], close: ["\xC9 sobre isso.", "Enfim, acontece.", "Quem entendeu, entendeu.", "E foi assim mesmo."] }
  };
  var first = [
    ["o acontecimento representa um marco que s\xF3 se tornou poss\xEDvel a partir da pr\xF3pria realiza\xE7\xE3o.", "o resultado inaugura uma etapa que at\xE9 ent\xE3o ainda n\xE3o havia sido inaugurada.", "h\xE1 um reconhecimento in\xE9dito de algo que passou a ser reconhecido dessa forma.", "o momento consolida uma mudan\xE7a que j\xE1 vinha se consolidando desde o in\xEDcio.", "foi alcan\xE7ado um resultado cuja principal caracter\xEDstica \xE9 ter sido alcan\xE7ado."],
    ["o primeiro feito foi realizado antes de se tornar o primeiro desde que come\xE7ou.", "o acontecimento passou a ser o primeiro de todos os que ainda n\xE3o tinham acontecido dessa maneira.", "a conquista foi confirmada como in\xE9dita desde a primeira vez em que j\xE1 havia sido considerada.", "o momento se tornou o primeiro a acontecer depois de quando ainda estava come\xE7ando.", "foi registrado o resultado que antes n\xE3o tinha sido o primeiro de todos."],
    ["foi uma vez que s\xE3o fizeram o primeiro de quando come\xE7ou.", "se tornou o primeiro de todos a ter o que antes ainda era daquele.", "foram a primeira vez que se teve o que s\xE3o desde quando aconteceu.", "j\xE1 foi o que fizeram a ser o primeiro quando de um acontecimento.", "\xE9 confirmado que foi o primeiro a ser foram desde que teve."],
    ["foi s\xE3o quando fizeram de todos o primeiro que era de ter.", "se foram uma vez do que come\xE7ou a ser quando de todos.", "\xE9 o que fizeram foram antes de que s\xE3o aquele primeiro.", "teve de ser foram quando come\xE7ou aquilo que de todos era.", "j\xE1 s\xE3o foi o primeiro de quando tiveram que \xE9 daquele."],
    ["foi quando s\xE3o do primeiro tiveram de que todos come\xE7ou.", "s\xE3o fizeram uma vez de todos quando \xE9 o que antes foram.", "primeiro daquele s\xE3o foi de quando teve que come\xE7aram.", "foram de ter s\xE3o quando todos primeiro j\xE1 \xE9 de que.", "\xE9 quando foram do que s\xE3o tiveram primeiro antes de todos."]
  ];
  var second = [
    ["O reconhecimento decorre do fato de que o ocorrido j\xE1 pode ser reconhecido como um acontecimento.", "A import\xE2ncia do resultado est\xE1 na forma como ele se estabelece enquanto resultado.", "Trata-se de uma etapa significativa na continuidade do processo que possibilitou sua pr\xF3pria exist\xEAncia.", "A repercuss\xE3o refor\xE7a a relev\xE2ncia que o acontecimento adquiriu ao repercutir."],
    ["O marco coloca o ocorrido entre os primeiros a inaugurar uma posi\xE7\xE3o que j\xE1 vinha sendo inaugurada.", "Com isso, o resultado se torna o \xFAnico de todos a ocupar o lugar que antes ainda n\xE3o era daquele.", "A repercuss\xE3o come\xE7ou desde a primeira vez em que o momento ainda estava por acontecer novamente.", "O feito representa a primeira ocasi\xE3o em que se teve o primeiro daquela forma desde o in\xEDcio."],
    ["Se tornou o primeiro de todos a ter o primeiro como naquele quando de um acontecimento.", "Agora s\xE3o os \xFAnicos de quando tiveram o que antes n\xE3o era do que come\xE7ou.", "O momento foi de ter sido pela primeira que ainda n\xE3o eram quando aconteceu.", "Com isso, o que fizeram se tornou de todos aquele que s\xE3o foram."],
    ["Foram de todos a ter quando o primeiro que come\xE7ou de ser.", "Com isso s\xE3o aquele de que tiveram antes foi o que.", "O primeiro de quando j\xE1 fizeram s\xE3o do que antes de todos.", "Agora \xE9 foram quando de ter a primeira que come\xE7ou."],
    ["Todos de quando primeiro foram que teve s\xE3o de antes.", "O que s\xE3o do primeiro j\xE1 foram quando come\xE7ou de ter.", "Agora foram que s\xE3o quando de todos o primeiro era.", "De ter quando foi aquele que s\xE3o primeiro antes."]
  ];
  var extras = [
    ["Esse desdobramento evidencia o car\xE1ter determinante dos fatores que determinaram seu desenvolvimento.", "A partir disso, abre-se uma nova possibilidade para as pr\xF3ximas etapas do que est\xE1 por vir.", "O contexto permanece relevante para a compreens\xE3o da relev\xE2ncia do pr\xF3prio contexto."],
    ["A partir de agora, fica estabelecido que a pr\xF3xima vez ser\xE1 a primeira desde a \xFAltima que se tornou a primeira.", "A informa\xE7\xE3o consolida o feito como algo que n\xE3o havia sido confirmado antes da confirma\xE7\xE3o anterior.", "O momento j\xE1 faz parte do que ainda vai come\xE7ar a acontecer desde ent\xE3o."],
    ["E foi a partir disso que o primeiro j\xE1 tinha de quando ainda se tornou.", "A partir de agora foi o que s\xE3o fizeram antes de ser daquela vez.", "A repercuss\xE3o come\xE7ou quando teve de ser foram aquilo que ainda era."],
    ["E de quando foram s\xE3o teve aquilo antes do que come\xE7ou.", "A partir do que j\xE1 foi s\xE3o antes de ter quando.", "O que come\xE7ou de todos foi quando tiveram s\xE3o aquilo."],
    ["E quando s\xE3o de ter foi do que primeiro todos.", "Antes de quando que s\xE3o foram \xE9 aquilo de ter.", "O que teve s\xE3o antes foi de quando primeiro todos."]
  ];
  var endings = [[], [], ["Parab\xE9ns pelo que foi realizado de quando!", "O momento j\xE1 \xE9 de todos!", "Mais uma vez, pela primeira!"], ["Parab\xE9ns de ter sido quando!", "Mais um primeiro de todos!", "Que momento de quando foi!"], ["Parab\xE9ns de quando s\xE3o!", "O primeiro que foram!", "E teve de ser!"]];
  function generateText({ theme, style, level, length, emoji }, r = Math.random) {
    let s = styles[style] || styles.news, i = Math.max(0, Math.min(4, Number(level) - 1 || 0)), subject = String(theme || "o acontecimento").trim().replace(/\s+/g, " ") || "o acontecimento";
    let opener = pick(s.open, r);
    let separator = i < 2 ? ", " : i === 2 ? pick([", ", " que ", " \u2014 "], r) : pick([" s\xE3o ", " que ", " "], r);
    let a = (emoji ? s.emoji : "") + opener + " " + subject + separator + pick(first[i], r);
    let pieces = [a];
    if (length !== "short") pieces.push(pick(second[i], r));
    if (length === "long") {
      pieces.push(pick(extras[i], r));
      let remaining = second[i].filter((x) => !pieces.includes(x));
      pieces.push(pick(remaining, r));
    }
    if (length !== "short" || r() < 0.55) pieces.push(pick(i >= 2 && r() < 0.65 ? endings[i] : s.close, r) + (emoji ? pick([" \u{1F44F}", " \u2728", ""], r) : ""));
    return pieces.join("\n\n");
  }

  // bridge-original.js
  globalThis.QS = { version: "original", run(input, history = [], seed = null) {
    const options = { anteriores: history.map((x) => x.texto), historico: history };
    if (seed !== null) options.seed = seed;
    let results = [];
    if (true) {
      let r = Math.random;
      if (seed !== null) {
        let n = seed >>> 0;
        r = () => {
          n = Math.imul(n, 1664525) + 1013904223 >>> 0;
          return n / 4294967296;
        };
      }
      for (let i = 0; i < 150 && results.length < 3; i++) {
        let texto = generateText(input, r);
        if (!results.some((x) => x.texto === texto)) results.push({ texto, versao: "original" });
      }
    } else if (typeof void 0 === "function") {
      results = (void 0)(input, options);
    } else {
      for (let i = 0; i < 3; i++) {
        const op = { ...options, anteriores: [...options.anteriores, ...results.map((x2) => x2.texto)], historico: [...history, ...results] };
        if (seed !== null) op.seed = seed + i >>> 0;
        const x = (void 0)(input, op);
        results.push(x);
      }
    }
    if (results.length !== 3 || new Set(results.map((x) => x.texto)).size !== 3) throw Error("N\xE3o foi poss\xEDvel gerar tr\xEAs op\xE7\xF5es distintas. Tente novamente.");
    if (false) throw Error("Falha na verifica\xE7\xE3o dos dados obrigat\xF3rios.");
    return JSON.stringify(results);
  } };
})();
