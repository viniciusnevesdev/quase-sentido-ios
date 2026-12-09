import {lexicalOptions,unknownOptions,pickBridge} from './raciocinio-060.mjs';
import {graph,aliases as expandedAliases} from './rede.mjs';
import {digredir,raciocinioPseudo,raizesDigressao} from './digressao-054.mjs';
// Semantic units: literal + associated thought + optional continuation/ending.
// No catch-all sentence is added after the joke. Unknown words are not defined by guesswork.
import {incluiLiteral,verificar,contas,EntradaInvalida} from './entrada.mjs';
import {unir,fim} from './contextos.mjs';
const pick=(a,r)=>a[Math.floor(r()*a.length)];
const key=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR').trim();
const q=s=>'“'+s+'”';
const shuffle=(xs,r)=>{const a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const bank=[
 ['natural',/^(?:natural|naturais|aspecto (?:mais )?natural|unhas? natur(?:al|ais)|naturalidade)$/i,(v,r)=>{
 const assunto=key(v)==='natural'?'um aspecto '+v:key(v)==='naturalidade'?v:key(v)==='naturais'?'coisas '+v:v;
 const alimento=pick(['um suco de laranja','uma salada de frutas','um tomate com um salzinho','uma manga bem madura','um abacaxi geladinho'],r);
 const prato=pick(['frutas e legumes','um monte de coisa que tem na feira','uma salada bem feita','coisas que a natureza entrega sem precisar de embalagem'],r);
 return [
 ['Essa ideia de '+assunto+' já me faz pensar em frutas, legumes, um suco de laranja. Tudo que é natural tem lá seu valor.','Agora, se eu sou tão natural assim, já é outra conversa.','VIVA AO NATURAL!'],
 ['O interessante de '+assunto+' é que parece uma coisa que aconteceu naturalmente, mesmo quando dá trabalho pra chegar nela.','Se fosse só esperar a natureza agir, ia ser uma beleza.','Mas acho melhor não esperar.'],
 ['Pensando em '+assunto+', eu já comecei a pensar nas coisas boas que a gente encontra na feira.','Uma boa salada, um suquinho. Olha que nem era esse o assunto.','Enfim, viva o natural!'],
 ['Eu gosto dessa ideia de '+assunto+', principalmente porque um suco de laranja também pode ser natural e nem precisou fazer as unhas pra isso.','A ideia de naturalidade vai longe quando a gente tá com fome.','Aliás, deu até vontade de um suco.'],
 ['Eu ia falar de '+assunto+', mas agora tô pensando em '+alimento+'.','A associação veio tão naturalmente que eu nem vou discutir.','Viva o natural!'],
 ['Tem uma coisa boa em '+assunto+'. Dá até pra começar uma conversa sobre '+prato+'.','Não que tenha sido esse o objetivo do atendimento.','Mas tudo que é natural tem seu valor.'],
 ['Pra quem gosta de '+prato+', essa história de '+assunto+' pode acabar tomando outro rumo.','E olha que eu não tava nem falando de comida.','Enfim, agora bateu uma vontade de ir à feira.'],
 ['A ideia de '+assunto+' parece simples. A natureza, por outro lado, resolveu criar '+alimento+' sem ninguém precisar fazer uma legenda pra explicar.','E eu aqui tentando explicar a naturalidade.','Uma coisa de cada vez.']]
 }],
 ['magnetismo',/^(?:(?:esmalte|efeito) )?magn[eé]tic[oa]$|^magnetismo$/i,v=>[
  ['Se '+v+' também servisse pra segurar um recado na geladeira, já teríamos mais uma utilidade pra esse efeito.','Mas aí ia faltar mão na hora de abrir a geladeira.','Melhor deixar a lista de compras onde está.'],
  ['Quando se fala em '+v+', eu já penso em ímã de geladeira.','A atração aqui é visual, a da geladeira é outra história.','Cada uma com seus interesses.'],
  ['O interessante de '+v+' é poder falar de atração e estar falando de ímã mesmo.','Ainda bem que dá pra explicar essa parte falando de geladeira.','A geladeira já tem bastante coisa pra segurar.']]],
 ['transparencia',/^(?:transpar[eê]ncia|transparent[ea]|transl[uú]cid[oa])$/i,v=>[
  ['Quero falar com toda sinceridade, mas com '+v+' nessa história acho que a concorrência ficou meio desleal.','Pelo menos a parte de esclarecer já tá bem encaminhada.','E eu nem precisei fazer muito discurso.'],
  ['Tem '+v+' nessa história e eu ainda tô aqui tentando esclarecer as coisas.','Acho que já dá pra ver bastante coisa sem a minha ajuda.','Vou poupar vocês do resto da explicação.'],
  ['Eu podia tentar ser mais transparente, mas a ideia de '+v+' já resolve boa parte desse problema.','Ainda bem, porque explicar transparência demais é capaz de deixar a coisa menos clara.','Deixa assim que tá bom.']]],
 ['brilho',/^(?:brilho|extra brilho|brilhos[oa]|glitter)$/i,v=>[
  ['Eu ia fazer uma reflexão a respeito de '+v+', mas a luz parece que chegou primeiro.','E nem precisou pensar tanto quanto eu.','A parte da reflexão ficou bem distribuída.'],
  ['Dá pra ver '+v+' e isso já resolve uma parte bastante importante da história.','Imagina ter que ficar explicando um brilho que ninguém tá vendo.','Ia dar um trabalho danado.'],
  ['A questão de '+v+' merece certa atenção.','Mas atenção demais também não, que daqui a pouco é a luz que vai chamar a gente de exagerado.','Cada um brilha do seu jeito.']]],
 ['amendoa',/^(?:amendoado|amendoada)$/i,v=>[
  ['O formato '+v+' me fez pensar em amêndoa. Já comecei a pensar nas laminadas, com um salzinho.','Eu sei que o assunto é outro.','Mas convenhamos, é uma delícia.'],
  ['Tem uma coisa no formato '+v+' que me dá vontade de falar de amêndoas.','Só não sei se é a geometria ou a proximidade da hora do almoço.','A hora do almoço tem certa influência nessas coisas.'],
  ['Eu acho interessante essa ideia de formato '+v+', porque o nome já abre espaço pra uma conversa completamente diferente.','De repente estamos falando de comida.','E olha que nem é hora de comer.']]],
 ['esfumado',/^(?:esfumado|degrad[eê]|ombr[eé]|(?:unha )?quadrada com esfumado)$/i,v=>[
  ['Com '+v+', pelo menos a cor não precisa marcar hora pra trocar de turno.','Uma cor vai entrando e a outra vai saindo sem tanta burocracia.','Ainda bem que não tem ponto pra bater.'],
  ['O interessante de '+v+' é que a gente pode falar de limites sem ter que fazer uma linha pra explicar onde um acaba e o outro começa.','Ia ser bem contraditório desenhar a linha só pra mostrar que ela não tá lá.','Melhor deixar as cores se entenderem.'],
  ['Uma transição de cor já tem bastante coisa pra resolver. É o caso de '+v+'.','Não precisa ainda participar de uma discussão pra decidir onde a primeira cor parou.','A cor não precisa de reunião.']]],
 ['amiga',/^(?:amiga|grande amiga)$/i,v=>[
  ['Falar de '+v+' como se fosse uma questão de medida me parece um pouco complicado.','Ainda bem que amizade não exige fita métrica.','Ia ser uma situação bem esquisita.'],
  ['Se a ideia é falar de '+v+', eu podia tentar resumir a amizade.','Mas amizade boa costuma dar mais assunto do que resumo.','E eu ainda não comecei direito.'],
  ['A expressão '+v+' já dá uma ideia da importância da amizade.','A questão da altura eu prefiro deixar pra outra conversa.','Nem trouxe a fita métrica.']]],
 ['formatura',/^formatura$/i,v=>[
  ['Uma '+v+' é um jeito bonito de comemorar que uma etapa acabou.','Principalmente quando a etapa já tava dando trabalho pra acabar.','A parte de comemorar podia ter começado antes.'],
  ['Tem uma diferença entre o fim de uma etapa e a '+v+'.','Na segunda, pelo menos o fim tem uma festa.','Acho justo.'],
  ['Se a '+v+' celebra a conclusão, acho ótimo que ninguém precise fazer mais uma prova só pra provar que concluiu.','Já tá bom de prova.','Agora a prova é que acabou.']]],
 ['distancia',/^(?:essa |esta )?cliente que veio de longe$/i,v=>[
  ['A distância merece uma consideração especial. '+fim(v)+' A parte interessante de vir de longe é conseguir chegar.','Porque continuar longe não ia resolver muito.','Ainda bem que a geografia tem esse lado prático.'],
  ['A história de '+v+' me faz pensar na diferença entre longe e perto.','Se fosse perto, eu já teria que contar a história de outro jeito.','Mas não vou mexer na geografia agora.'],
  ['Eu podia tentar calcular a importância da distância no caso de '+v+'.','Só que distância já dá trabalho suficiente pra quem percorre, sem eu inventar mais conta.','Vamos poupar a matemática.']]],
 ['constancia',/^(?:essa |esta )?cliente que sempre escolhe a mesma cor$/i,v=>[
  ['Eu admiro a constância. '+fim(v)+' Uma escolha pode ser nova e continuar sendo da mesma cor.','A cor não tem obrigação de mudar só porque passou mais um dia.','E tá tudo certo.'],
  ['A história de '+v+' tem uma coisa interessante: escolher continua sendo escolher.','Mesmo quando o resultado da escolha já é conhecido.','Não precisa trocar de cor só pra provar que escolheu.'],
  ['Existe uma certa vantagem na história de '+v+'.','A novidade não precisa ser uma cor diferente pra ser uma nova ocasião.','A cor que continue trabalhando em paz.']]],
 ['minimalismo',/^minimalismo$/i,v=>[
  ['Eu podia detalhar bastante essa história de '+v+', mas não sei se o excesso de detalhes ia colaborar com a proposta.','De repente a legenda é que precisava de uma reforma.','Melhor deixar um pouco de espaço.'],
  ['A ideia de '+v+' tem uma coisa boa. O espaço vazio não precisa ficar se justificando por não ter nada dentro.','Quem dera fosse tão fácil fazer uma legenda sem nada.','Mas aí não teria legenda.'],
  ['Pra falar de '+v+', eu tinha pensado em escrever muito menos.','Só que a parte de explicar por que escrevi menos já aumentou um pouco o texto.','Vou parar antes que aumente mais.']]],
 ['acabamento',/^acabamento$/i,v=>[
  ['O '+v+' tem um nome bastante apropriado. Depois que a unha acaba, eu ainda tenho que achar um jeito de acabar essa legenda.','Uma parte do trabalho tá bem mais adiantada que a outra.','Agora sim.'],
  ['Eu pensei bastante nessa questão do '+v+'. Acabar as coisas é uma habilidade muito útil, principalmente quando a gente começa.','Eu só precisava aplicar isso também no texto.','Pronto.'],
  ['O '+v+' merece uma atenção especial. É a parte que vem depois de boa parte do trabalho e antes de eu ficar falando sobre ele.','A essa altura já era pra eu ter acabado também.','Fim.']]],
 ['nude',/^nude$/i,v=>[
  ['O '+v+' tem essa facilidade de aparecer sem fazer muita questão de anunciar a chegada.','Se fosse uma pessoa entrando numa sala, acho que nem precisava interromper a conversa.','E ainda assim a gente ia reparar.'],
  ['A cor '+v+' me faz pensar em discrição. É uma coisa engraçada querer mostrar uma cor e valorizar justamente a capacidade de não chamar tanta atenção.','Tem que aparecer um pouquinho, senão como é que a gente vê?','O necessário tá ótimo.'],
  ['Tem uma diferença entre uma cor discreta e uma cor que decidiu não comparecer. Com '+v+' dá pra brincar com essa diferença.','Não precisava se esconder de todo mundo.','Ainda bem.']]],
 ['comprimento',/^(?:curtinha|curtinho|curta|curto)$/i,v=>[
  ['Essa ideia de '+v+' me faz pensar no tamanho das coisas, inclusive no tamanho que essa legenda poderia ter.','Só que eu já comecei a explicar demais pra uma coisa tão curta.','Vou aproveitar que ainda dá tempo de parar.'],
  ['Tem uma diferença entre '+(/a$/iu.test(v)?'uma unha ':'um comprimento ')+v+' e o tempo que a gente gasta pra falar do resultado.','Uma coisa pode ser curta sem exigir que a outra seja.','Mas vou tentar colaborar.'],
  [(/a$/iu.test(v)?'Uma unha ':'Um comprimento ')+v+' não obriga ninguém a fazer um discurso igualmente curto.','Embora seja uma boa oportunidade de exercitar essa habilidade.','Pronto.']]],
 ['descanso',/^(?:domingo|sofá|preguiça)$/i,v=>[
  ['Eu podia pensar em várias atividades pra combinar com '+v+', mas algumas delas exigiriam levantar.','Aí já começou a ficar meio complicado.','Deixa pra depois.'],
  ['A ideia de '+v+' merece um momento de reflexão.','Preferencialmente um momento em que ninguém precise sair do lugar.','Dá pra pensar sentado.'],
  ['Tem gente que organiza cada minuto de descanso. Com '+v+', eu já fico pensando se organizar demais não conta como trabalho.','Seria uma pena.','Melhor não fazer a conta.']]]
];
const roles={
 cor:v=>[
  ['A cor ficou '+v+'. O bom de ter uma foto é que eu não preciso passar o resto do dia tentando explicar uma cor.','Ela pode ser vista sem a minha explicação.','E eu posso fazer outra coisa.'],
  ['Eu podia gastar um tempão tentando explicar a cor '+v+', mas quem vai olhar a foto já vai estar olhando a cor.','Acho que a foto chegou primeiro nessa parte.','Deixa ela trabalhar.'],
  ['Tem coisa que não exige tanta conversa. A cor '+v+' é uma delas quando a foto tá bem ali pra mostrar.','Eu é que fui inventar de explicar.','Já falei mais do que precisava.']],
 efeito:v=>[
  ['Pra ver o efeito '+v+', é bem mais fácil olhar a foto do que esperar a minha explicação terminar.','Até porque eu ainda nem sei quando vou parar de explicar.','Vou aproveitar que ainda dá.'],
  ['O efeito desse trabalho é '+v+'. Eu podia fazer um discurso, mas a imagem tem a vantagem de não precisar falar pra mostrar.','Acho que nessa parte a foto leva vantagem.','E sem dizer uma palavra.'],
  ['A parte visual do efeito '+v+' pode ficar por conta da foto.','Se eu tentar resolver tudo por escrito, vou acabar escrevendo mais do que precisava.','E a foto já estava pronta.']],
 acabamento:v=>[
  ['O acabamento ficou '+v+'. Engraçado como depois de acabar a unha ainda falta acabar a legenda.','Uma coisa de cada vez, senão não acaba nunca.','Agora sim.'],
  ['Com acabamento '+v+', já tem uma parte que terminou.','A parte de falar sobre ela é que ainda não aprendeu a terminar.','Vou resolver isso agora.'],
  ['Depois do acabamento '+v+', o que falta acabar é a minha explicação.','Eu podia começar outra frase, mas aí já seria outra parte pra acabar.','Melhor parar por aqui.']]
};
function unit(v,d,r,idx){
 const hit=bank.find(([id,re])=>re.test(v)&&(d.modo==='profissional'||!['amendoa','esfumado','magnetismo','brilho','transparencia','natural','minimalismo','acabamento','nude','comprimento'].includes(id)));
 const role=Object.keys(roles).find(k=>d.atributos?.[k]===v);
 const statement=/[.!?…]$/u.test(v)||/^(?:eu |não |nunca |jamais |se |hoje |essa cliente |esta cliente |a cliente )/iu.test(v);
 let options,kind;
 const concept=expandedAliases[key(v)];
 if(concept&&graph.has(concept)){
  kind='rede:'+concept;
  options=graph.get(concept).flatMap(e=>e.frases.map(t=>[
   (incluiLiteral(t,v)||incluiLiteral(d.textoBase,v))?t:(t.toLocaleLowerCase('pt-BR').startsWith(v.toLocaleLowerCase('pt-BR'))?'Pensando bem, '+v+t.slice(v.length):'Falando em '+v+', '+t[0].toLocaleLowerCase('pt-BR')+t.slice(1)),
   '', ''
  ]));
 } else if(hit){kind=hit[0];options=hit[2](v,r)}
 else if(role){kind='papel_'+role;options=roles[role](v)}
 else {
  const lexical=lexicalOptions(v,d);
  if(lexical.length){kind='lexical';options=lexical}
  else {kind=statement?'declaracao':'contexto_sem_definicao';options=unknownOptions(v,d)}
 }
 if(d.estilo===1&&d.nexo!=='quase_sem_nexo'){
  const raiz=raizesDigressao(d).find(x=>x.v===v&&!x.custom);
  if(raiz&&!graph.has(concept)&&kind!=='lexical'){
   const abertura=pick(['A questão de '+v+' é bastante interessante.','Eu tava pensando nessa história de '+v+'.','Tem uma coisa curiosa nessa ideia de '+v+'.'],r);
   options=Array.from({length:4},()=>[abertura+' '+raciocinioPseudo(raiz,r),pick(['Se a questão fosse outra, provavelmente a explicação também seria outra.','O que importa é que a explicação não precisa ser maior que o assunto.','E olha que ainda dava pra explicar mais.'],r),pick(['Mas acho que já deu pra entender.','Enfim, era isso.','Não vou complicar o que já tá pronto.'],r)]);
   kind='pseudologica';
  }
 }
 const n=Math.floor(r()*options.length),[a,b,c]=options[n];
 let blocks=[a];
 if(d.nexo==='quase_sem_nexo'&&!kind.startsWith('rede:')&&kind!=='lexical'&&kind!=='contexto_sem_definicao'&&kind!=='declaracao'){
  // Explicitly framed, no false definition or diagnosis. Distinct from ordinary humour.
  blocks=[pick(['Na questão de '+v+', foram quando as respectivas já tinham sido daquelas.','O que se refere a '+v+' foi entre as primeiras que, anteriormente ao qual, já eram.','Em relação a '+v+', tem uma parte que, quando foram das anteriores, se fez.'],r)];
  if(d.extensao!=='curta')blocks.push(pick(['É importante considerar o que se tornou dos primeiros entre os que anteriormente.','E é nesse momento que os respectivos do qual anteriormente foram.','Antes da ocasião em que a parte das quais foi, houve entre aquelas.'],r));
  if(d.extensao==='longa')blocks.push('O que também faz parte das que foram quando ainda se tornaram.');

 }else{
  if(d.extensao!=='curta'||d.nexo==='medio'||a.split(/\s+/u).length<16)blocks.push(b);
  if(d.nexo==='medio'&&d.extensao!=='curta'&&!kind.startsWith('rede:')&&kind!=='lexical'&&kind!=='contexto_sem_definicao'&&kind!=='declaracao')blocks.splice(1,0,pick(['Mas aí eu já tava pensando na parte que vinha depois daquilo que eu ainda ia explicar.','E isso já dá margem pra uma conversa que nem era a conversa que eu tinha começado.','Só que a parte de pensar sobre isso já era outra parte da história.'],r));
  if(d.extensao==='longa')blocks.push(c);
 }
 return {literal:v,kind,id:kind+':'+n,blocks:blocks.filter(Boolean)};
}
const end=s=>s.replace(/\n\n(?:@[\w.]+\s*)+$/u,'').trim().split(/(?<=[.!?…])\s+/u).at(-1)?.toLocaleLowerCase('pt-BR')??'';
export function temAncoras(d){return Boolean(d.palavras.length||d.obrigatorios.length||/^(?:natural|naturais|aspecto (?:mais )?natural|unha natural|naturalidade)$/i.test(d.formato))}
export function gerarAncorado(d,r,opcoes,versao){
 const passados=opcoes.historico??[],vistos=new Set([...(opcoes.anteriores??[]),...passados.map(x=>x.texto)]);
 const lote=opcoes.resultadosLote??[];
 const formaNatural=/^(?:natural|naturais|aspecto (?:mais )?natural|unha natural|naturalidade)$/i.test(d.formato);
 const raiz=opcoes.raizDigressao;
 const termos=[...new Set([...d.palavras,...d.obrigatorios,...(formaNatural?[d.formato]:[]),...(raiz?.v?[raiz.v]:[])])];
 let best,nota=-Infinity;
 // Build semantic units first. A unit contains its own premise and continuation.
 for(let i=0;i<40;i++){
  const grupos=[],ids=[],tipos=[],humor=[],percursos=[],associacoesUsadas=[],cruzamentos=[];let grupoDigressao=null;
  const fatos=[d.procedimento&&!incluiLiteral(d.textoBase,d.procedimento)?'Fiz '+d.procedimento+'.':'',d.formato&&!incluiLiteral(d.textoBase,d.formato)&&!formaNatural&&!(raiz?.role==='formato'&&raiz.v===d.formato)?'O formato ficou '+d.formato+'.':'',d.produtos.some(p=>!incluiLiteral(d.textoBase,p))?'Usei '+unir(d.produtos.filter(p=>!incluiLiteral(d.textoBase,p)))+'.':''].filter(Boolean);
  if(d.textoBase)grupos.push([fim(d.textoBase)]);
  // A bridge is a planned relationship between two supplied concepts.
  // Rotate it against the history and keep protected literals in source/facts.
  const bridge=opcoes.raizDigressao||opcoes.semCruzamento?null:pickBridge(d,r,passados,lote);
  if(bridge){
   grupos.push(bridge.blocks);ids.push('ponte:'+bridge.id);tipos.push('cruzamento');
   humor.push(...bridge.blocks);cruzamentos.push({id:bridge.id,pair:bridge.pair,via:bridge.via,kind:bridge.kind,paths:bridge.paths??[]});
  }
  const disponiveis=raizesDigressao(d).filter(x=>graph.has(x.n)&&!termos.includes(x.v));
  const focoBase=!raiz&&!bridge&&disponiveis.length?pick(disponiveis,r).v:null;
  const conjunto=shuffle([...termos,...(focoBase?[focoBase]:[])],r);
  for(const v of conjunto){
   const querDigressao=raiz?.v===v;
   if(!querDigressao&&v!==focoBase&&grupos.flat().some(s=>incluiLiteral(s,v)))continue;
   if(!querDigressao&&v!==focoBase&&fatos.some(s=>incluiLiteral(s,v))&&!bank.some(([,re])=>re.test(v)))continue;
   const u=(querDigressao?digredir(raiz,d,r):null)??unit(v,d,r,i);
   if(![...grupos.flat(),...fatos,...u.blocks].some(t=>incluiLiteral(t,v)))u.blocks.unshift('A questão de '+v+' também entra nessa conversa.');
   if(u.percurso){
    percursos.push({termo:v,nos:u.percurso,remate:u.remate,blocosPseudo:u.blocosPseudo,rupturas:u.rupturas});
    associacoesUsadas.push(...u.associacoesUsadas);
    grupoDigressao=u.blocks;
   }
   grupos.push(u.blocks);ids.push(u.id);tipos.push(u.kind);humor.push(...u.blocks);
  }
  if(raiz?.generica){
   const u=digredir(raiz,d,r);
   if(u?.percurso){
    grupos.push(u.blocks);ids.push(u.id);tipos.push(u.kind);humor.push(...u.blocks);
    percursos.push({termo:'',nos:u.percurso,remate:u.remate,blocosPseudo:u.blocosPseudo,rupturas:u.rupturas,generica:true});grupoDigressao=u.blocks;
   }
  }
  if(!humor.length){
   // Literal already present in protected base or facts. Connect a genuine
   // observation to the supplied data without re-asserting it.
   const frase=pick(['Uma coisa é fazer o trabalho, outra é achar que eu consigo explicar tudo sem começar a explicar demais.','Eu podia tentar resumir essa história, mas já comecei a acrescentar coisas só pra falar que ia resumir.','Dava pra deixar por aqui. O problema é que eu fui pensar no que mais dava pra dizer.'],r);
   const b=[frase];if(d.extensao!=='curta')b.push(d.modo==='mensagem'?'Pelo menos a parte principal do recado já tá aqui.':'A foto não precisa fazer essa parte da explicação.');if(d.extensao==='longa')b.push('Pelo menos alguém aqui sabe a hora de terminar.');grupos.push(b);humor.push(...b);ids.push('base');tipos.push('base');
  }
  // Vary factual placement at safe clause/unit boundaries. Do not split a literal.
  const pos=d.textoBase&&grupos[0]?.[0]===fim(d.textoBase)?1+Math.floor(r()*Math.max(1,grupos.length)):Math.floor(r()*(grupos.length+1));
  if(fatos.length){
   const f=shuffle(fatos,r);
   if(f.length>1&&r()<.55){grupos.splice(pos,0,[f.shift()]);grupos.splice(Math.floor(r()*(grupos.length+1)),0,f)}
   else grupos.splice(pos,0,f);
  }
  // Keep a cohesive unit intact; optionally interleave structured facts before its ending,
  // never insert a standalone catch-all or break protected input.
  const encerramento=d.nexo==='quase_sem_nexo'&&!grupoDigressao?pick(['Parabéns pela ocasião.','É uma honra prestigiar os respectivos.','Agradeço a todos os momentos envolvidos.','Muito importante esse momento.','Parabéns aos demais anteriormente.','Uma satisfação aos que foram.'],r):'';
  if(grupoDigressao&&percursos[0].remate!=='retorno'){grupos.splice(grupos.indexOf(grupoDigressao),1);grupos.push(grupoDigressao);}
  const corpo=[...grupos.flat(),encerramento].filter(Boolean).join(' ');
  const menc=d.mencoes.filter(m=>!contas(corpo).includes(m));
  const texto=corpo+(menc.length?'\n\n'+menc.join(' '):'');
  if(!verificar(texto,d).ok)continue;
  const ideia='ancoras:'+ids.join('|');
  const comp=tipos.join('>')+':'+pos;
  const c={texto,humor,ideia,percursos,cruzamentos,associacoesUsadas,estiloReal:percursos.length?(d.estilo??5):1,termosSemAssociacao:termos.filter(v=>!graph.has(expandedAliases[key(v)])&&!lexicalOptions(v,d).length&&!bank.some(([id,re])=>re.test(v)&&(d.modo==='profissional'||!['amendoa','esfumado','magnetismo','brilho','transparencia','natural','minimalismo','acabamento','nude','comprimento'].includes(id)))&&!percursos.some(p=>p.termo===v)&&!(d.associacoes??[]).some(x=>x.termo.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()===v.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase())&&!d.textoBase.includes(v)&&!fatos.some(f=>incluiLiteral(f,v))),estrutura:d.nexo==='com_nexo'?'convergente':d.nexo==='medio'?'digressao_com_retorno':'deriva_semantica',mecanismos:tipos.map(t=>t==='contexto_sem_definicao'?'falsa_explicacao':t==='digressao_progressiva'?'digressao_progressiva':t==='pseudologica'?'pseudologica':'associacao_semantica'),regras:ids,foco:tipos[0]??'base',abertura:grupos[0]?.[0]===fatos[0]?'fato':'ancora',composicao:comp,integracao:tipos.length,ordemFatos:'ancoras',contextual:true,nexo:d.nexo,origem:'ancoragem_previa',versao,ramo:d.modo==='profissional'?'profissional_060':'secundario_060',repetido:vistos.has(texto)};
  let s=r()*4-(c.repetido?10000:0)+(associacoesUsadas.length?2:0);
  for(const a of lote){
   if(end(a.texto)===end(texto))s-=100;
   if(a.ideia===ideia)s-=20;
   for(const v of termos){
    const faixa=t=>Math.min(2,Math.floor(3*t.indexOf(v)/Math.max(1,t.length)));
    if(faixa(a.texto)===faixa(texto))s-=3/Math.max(1,termos.length);
   }
  }
  for(const [j,a] of passados.slice(-18).reverse().entries()){
   const w=1/(1+j*.3);
   if(a.ideia===ideia)s-=5*w;
   if(end(a.texto)===end(texto))s-=4*w;
  }
  const signature=p=>p.nos.map(key);
  for(const [j,a] of [...passados.slice(-40),...lote].reverse().entries()){
   const w=1/(1+j*.10);
   for(const path of percursos)for(const prev of a.percursos??[]){
    const x=signature(path),y=signature(prev);
    if(x.join('>')===y.join('>'))s-=45*w;
    if(x[1]&&x[1]===y[1])s-=24*w;
    const common=x.slice(1).filter(n=>y.slice(1).includes(n)).length;
    s-=common*8*w;
   }
  }
  for(const [j,a] of [...passados.slice(-32),...lote].reverse().entries()){
   const w=1/(1+j*.14);
   for(const c of cruzamentos)for(const prev of a.cruzamentos??[])s-=(c.id===prev.id?24:c.pair===prev.pair?4:0)*w;
  }
  if(s>nota){nota=s;best=c;}
 }
 if(!best)throw new EntradaInvalida('resultado','Não foi possível compor os termos sem alterar os dados.');
 return best;
}
