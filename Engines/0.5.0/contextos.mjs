export const unir = a => a.length < 2 ? a.join('') : a.slice(0,-1).join(', ')+' e '+a.at(-1);
export const fim = s => /[.!?…][”"')\]]?$/u.test(s) ? s : s+'.';
const aspas = s => '“'+s+'”';
const chave = s => s.normalize('NFC').toLocaleLowerCase('pt-BR');
const formas = new Set(['quadrado','oval','redondo','amendoado','bailarina','stiletto']);
// Cada foco tem papel factual, substantivo com flexão conhecida e operações possíveis.
// Um rótulo desconhecido nunca decide gênero, pessoa, intenção nem tempo verbal.
function foco(id, linha, nome, genero, plural, cenas=[]) {
  const artigo=(genero==='f'?'a':'o')+(plural?'s':'');
  const pron=(genero==='f'?'ela':'ele')+(plural?'s':'');
  return {id, linha, nome, sujeito:artigo+' '+nome, de:'d'+artigo+' '+nome, pron,
    ser:plural?'são':'é', aparecer:plural?'aparecem':'aparece', cenas};
}
// Uma cena licencia uma pergunta, uma resposta e uma consequência compatível.
// O mesmo identificador lógico se mantém quando muda o vocabulário ou o domínio.
const cena=(ideia,mecanismo,pergunta,resposta,volta)=>({ideia,mecanismo,pergunta,resposta,volta});
const F='falsa_explicacao', C='circularidade', T='confusao_temporal', P='falsa_profundidade', R='redundancia', V='conclusao_vazia', S='repeticao_semantica';
function cenasForma(v) {
  const s=[
    cena('alternativa',F,'E se eu tivesse escolhido outro formato?','Aí eu precisava mudar essa parte da legenda.','Justo a parte do formato.'),
    cena('prova',C,'Como é que eu sei qual foi o formato?','Fui conferir na parte em que eu digo qual foi.','Confere com o que eu escrevi.'),
    cena('limite',P,'Até onde vai o formato?','Até onde começa o que já fica de fora dele.','Por dentro desse limite cabe o formato inteiro.'),
    cena('ordem',T,'O formato vem antes ou depois da explicação?','Aqui eu já disse o formato e ainda estou na explicação.','Então pelo menos aqui veio antes.')
  ];
  if(chave(v)==='quadrado') s.push(cena('exclusao',F,'Por que quadrado?','É que redondo explicaria muito bem outro formato.','E a explicação era deste aqui.'));
  if(chave(v)==='oval') s.push(cena('escala',P,'Quanto de oval coube no formato?','Coube o suficiente pra eu chamar de oval.','Mais precisão que isso já é outra legenda.'));
  return s;
}
function cenasPalavra(p) {
  const k=chave(p);
  if(k==='café')return [
    cena('ordem',T,'Quando é que começa o depois do café?','Antes do café eu garanto que não.','Essa parte ainda é o antes.'),
    cena('exclusao',F,'Dá pra tirar o café do assunto?','Dá, mas aí eu teria que arrumar outro assunto pra pôr no lugar do café.','Por economia de assunto, fica o café.'),
    cena('unidade',R,'Quantos cafés cabem na palavra café?','Escrevi uma vez e já deu um café inteiro de conversa.','Pra falar de outro eu teria que continuar.')
  ];
  if(k==='sofá'||k==='preguiça')return [
    cena('esforco',F,'Pra que levantar essa questão?','Só de pensar no verbo levantar eu já prefiro deixar a questão onde está.','Aliás, ela estava tão bem ali.'),
    cena('medida',P,'Qual é a medida do descanso?','Eu ia calcular, mas aí entrava trabalho na conta.','A conta pode descansar também.')
  ];
  if(k==='domingo'||k==='sábado')return [cena('ordem',T,'Dá pra adiantar o fim de semana?','Até dá pra falar dele antes. Já o dia só chega no dia.','No calendário isso funciona toda vez.')];
  if(k==='astrolábio')return [cena('orientacao',C,'Será que dá pra orientar a conversa por um astrolábio?','Dá pelo menos pra apontar onde a conversa começou.','Olha o astrolábio ali de novo.')];
  if(k==='maré')return [cena('escala',P,'Até onde vai uma conversa sobre maré?','Se eu disser que depende da altura, a conversa já ganhou profundidade.','De conversa, pelo menos.')];
  if(k==='chuva'||k==='guarda-chuva')return [cena('hipotese',F,'E se chover nessa legenda?','Eu teria acertado em levantar a hipótese de chuva.','Enquanto isso só chove no exemplo.')];
  if(k==='saudade')return [cena('ausencia',P,'O que é que falta pra explicar a saudade?','Justamente a parte que faz falta.','Se não fizesse falta, eu precisava de outra explicação.')];
  return [];
}
function cenasBase(s) {
  const k=chave(s).replace(/[.!…]+$/u,'');
  if (/^(?:hoje )?(?:eu )?não (?:vou sair(?: de casa)?|quero (?:ir à festa(?: amanhã)?|sair))$/u.test(k))
    return [cena('escopo',F,'A parte do não ficou clara?','Se eu tirar o não, já estou dizendo outra coisa.','E aí já não é o que eu disse.'),
      cena('ordem',T,'Precisa confirmar outra vez?','Se eu confirmar de novo, o que muda é o número de confirmações.','A resposta continua na primeira frase.')];
  if (/^(?:eu )?(?:tô|estou) com sono$/u.test(k))return [cena('esforco',F,'Vale a pena explicar o sono?','Vale até a hora em que explicar começa a tirar o sono.','Aí eu teria que refazer a explicação.')];
  if (/\?$/.test(s))return [cena('resposta',V,'E a resposta?','Se eu já tivesse respondido, a pergunta teria companhia.','Por enquanto ela vai assim mesmo.')];
  if (/(?:^|[^\p{L}])(?:não|nunca|jamais|sem)(?!\p{L})/u.test(k))return [cena('escopo',F,'E se eu disser o contrário?','Aí é bem capaz de sair o contrário do que eu quis dizer.','Por via das dúvidas fica do jeito que eu disse.')];
  return [];
}
export function contextos(d) {
  const a=[];
  if(d.textoBase)a.push(foco('base',fim(d.textoBase),'frase','f',false,cenasBase(d.textoBase)));
  if(d.procedimento)a.push(foco('procedimento',fim('O procedimento foi '+d.procedimento),'procedimento','m',false,[
    cena('fim',S,'Quando é que dá pra dizer que acabou?','Na hora em que o que faltava fazer passa a ser o que foi feito.','O acabamento tem muito a ver com esse acabar.'),
    cena('troca',F,'E se eu der outro nome ao procedimento?','Muda com uma facilidade enorme o nome que eu dei.','Pra mudar o procedimento, já seria outro procedimento.'),
    cena('recorte',P,'Qual parte do trabalho está na legenda?','Em palavras, a parte que eu contei.','O resto não coube justamente porque eu não contei.')]));
  if(d.formato)a.push(foco('formato',fim(formas.has(chave(d.formato))?'O formato ficou '+d.formato:'O formato foi '+aspas(d.formato)),'formato','m',false,cenasForma(d.formato)));
  if(d.produtos.length){
    const n=d.produtos.length, plural=n>1;
    a.push(foco('produtos',fim('Usei '+unir(d.produtos)),plural?'produtos':'produto','m',plural,[
      cena('unidade',R,'Se eu contar de novo, muda a quantidade?', 'Só muda a quantidade de vezes que eu contei.','Na segunda contagem já são duas contagens.'),
      cena('escopo',F,'Cabe mais um nome nessa lista?','Caber no texto até cabe. Ter sido usado já é outro critério.','Fiquei com o segundo critério.'),
      cena('ordem',T,'Onde termina a lista do que usei?', 'Logo depois do último nome. Antes dele eu ainda estava listando.','Foi por isso que eu parei ali.')]));
  }
  if(d.palavras.length) {
    const palavras=d.palavras, junta=unir(palavras.map(aspas)), n=palavras.length;
    a.push(foco('palavras',fim(n===1?'O assunto é '+junta:'Entre '+junta+', já tenho por onde começar'),n===1?'assunto':'palavras',n===1?'m':'f',n>1,[
      ...palavras.flatMap(cenasPalavra),
      cena('troca',F,'E se eu trocasse '+aspas(palavras[0])+' por outra palavra?','Eu teria uma novidade enorme. Outra palavra.','A novidade toda estaria na troca.'),
      cena('recorte',V,'Quanto desse assunto cabe aqui?','Pelo menos a parte que já coube.','O espaço que sobrou eu gastei explicando isso.'),
      ...(n>1?[cena('ordem',T,'Qual dessas palavras vem primeiro?','Na ordem em que eu contei, foi '+aspas(palavras[0])+'.','Se eu contar do outro lado, já começa diferente.')]:[])
    ]));
  }
  if(d.obrigatorios.length)a.push(foco('termos','','trecho','m',false));
  if(!a.length){
    const msg=d.modo==='mensagem', pro=d.modo==='profissional';
    a.push(foco('vazio',msg?'Tenho uma coisa pra te dizer.':pro?'Sobre a legenda das unhas.':'Sobre essa foto.',
      msg?'recado':'legenda',msg?'m':'f',false,[
        cena('ausencia',P,msg?'Posso mandar só a parte importante?':'E se eu deixar a foto falar?',msg?'Posso. Só falta decidir qual parte eu mando.':'Nesse caso esta frase já está falando por cima.','Era pra ser bem mais simples.'),
        ...(msg?[
          cena('destino',F,'Pra quem era esse recado?', 'Se chegou até você, já temos uma pista razoável.','Se você reler, a pista chega de novo.'),
          cena('ordem',T,'Será que você leu isso antes de eu escrever?', 'Se conseguiu, me avisa antes que eu termine.','Agora já vai ter que ser depois.'),
          cena('resposta',V,'Precisa responder?', 'Se a resposta for só pra dizer que leu, você já fez a parte de ler.','Eu é que ainda estou na parte de escrever.'),
          cena('escala',R,'Cabe um recado curto aqui?', 'Cabia até eu ocupar o lugar dele perguntando se cabia.','Agora só cabe a explicação comprida.')
        ]:[]),
        cena('recorte',P,'E o espaço que sobrou?', 'Dava pra deixar em branco. Achei importante ocupar esse espaço pra avisar.','Agora sobrou menos.'),
        cena('unidade',S,'Vale uma segunda leitura?', 'Se você ler de novo, já garantiu pelo menos a parte da segunda leitura.','A primeira foi de ensaio pra segunda.'),
        cena('distancia',C,'Até onde eu queria chegar?','Até aqui já serve. Mais longe eu teria que continuar.','Continuei só pra ter certeza.')]));
  }
  return a;
}
