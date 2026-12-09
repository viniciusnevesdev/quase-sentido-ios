import frequencies from './lexicon/frequencia-br.mjs';
// Planning layer: lexical evidence, typed semantic bridges and grammatical realization.
import lexical from './lexicon/dados.mjs';
import {graph,aliases} from './rede.mjs';
import {incluiLiteral,pontuacaoValida,contas} from './entrada.mjs';
import {fim} from './contextos.mjs';
export const key=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR').trim().replace(/\s+/gu,' ');
const pick=(a,r)=>a[Math.floor(r()*a.length)];
const clean=s=>typeof s==='string'&&s.length>1&&s.length<55&&/^[\p{L}\p{M}]+(?:[ -][\p{L}\p{M}]+){0,4}$/u.test(s)&&pontuacaoValida(s)&&!contas(s).length;
const stop=new Set('a o as os um uma uns umas eu tu ele ela isso isto aquilo nos voces que de do da das dos em no na por para com sem e ou se nao hoje muito mais menos coisa coisas parte tipo entidade ser objeto elemento substancia alguem algo qualquer mesmo outro outra'.split(' '));
const blocked=/\b(?:suicid\w*|estupro\w*|porn\w*|puta\w*|merda\w*|racis\w*|assassin\w*|genocid\w*|tortur\w*|pedofil\w*|nazis\w*|terroris\w*|prostitut\w*|drog\w*|cocain\w*|cancer\w*|doenc\w*)\b/iu;
const safe=w=>clean(w)&&!stop.has(key(w))&&!blocked.test(key(w))&&!/^[A-ZÀ-Ý]{2,}/u.test(w);
const memo=new Map();
const brRank=w=>{
 const ranks=w.toLocaleLowerCase('pt-BR').split(/\s+/u).map(part=>Object.hasOwn(frequencies,part)?frequencies[part]:90000);
 return Math.max(...ranks);
};
const common=w=>brRank(w)<=36000;
const preference=w=>Math.max(0,5-Math.log10(Math.max(1,brRank(w)))*1.10);
const relationKinds=new Set(['@','~','#m','#p','#s','%m','%p','%s','&','=','^']);
function tokenSet(x){return new Set(key(x).split(/[^\p{L}\p{N}]+/u).filter(x=>x.length>2&&!stop.has(x)))}
function relatedEvidence(ids,context,origin) {
 const words=tokenSet(context),out=[];
 for(const id of ids.slice(0,16)){
  const [pos,lemmas,edges]=lexical.rows[id];
  // Only relations to substantive or adjectival concepts; lexical ambiguity is
  // retained as a word association, never as a fact about the photographed work.
  if(!['n','a','s'].includes(pos))continue;
  const related=[...lemmas.map(w=>({word:w,rel:'sinonimo',id})),...edges.filter(([rel])=>relationKinds.has(rel)).flatMap(([rel,dest])=>{
   const [targetPos,forms]=lexical.rows[dest];
   if(!['n','a','s'].includes(targetPos))return [];
   return forms.filter(safe).slice(0,3).map(word=>({word,rel:lexical.relations[rel],id:dest}));
  })];
  const support=[...lemmas,...related.map(x=>x.word)].reduce((s,w)=>s+(words.has(key(w))&&key(w)!==origin?1:0),0);
  for(const x of related)if(safe(x.word)&&key(x.word)!==origin&&!key(x.word).includes(origin)&&!origin.includes(key(x.word))){
   const rank=support*3+(x.rel==='sinonimo'?1.2:x.rel==='hiperonimo'?1:0)+(graph.has(aliases[key(x.word)]??key(x.word))?2:0)+preference(x.word)*3-(common(x.word)?0:5);
   out.push({...x,rank,source:id});
  }
 }
 const ranked=out.sort((a,b)=>b.rank-a.rank||a.word.localeCompare(b.word,'pt-BR')).filter((x,i,a)=>a.findIndex(y=>key(y.word)===key(x.word))===i);
 const familiar=ranked.filter(x=>common(x.word));
 return (familiar.length>=3?familiar:ranked).slice(0,30);
}
export function lexicalRelations(v,context='') {
 const k=key(v);
 if(!safe(v)||k.length<3)return [];
 const cache=k+'\0'+key(context).slice(0,400);
 if(memo.has(cache))return memo.get(cache);
 const ids=Object.hasOwn(lexical.index,k)?lexical.index[k]:[];
 // Don't guess a meaning for a brand or an arbitrary fragment. Exact lexical matches only.
 const result=relatedEvidence(ids,context,k);
 if(memo.size>300)memo.clear();memo.set(cache,result);return result;
}
export const lexicalStats=()=>lexical.stats;
const possessive=/^(?:meu|minha|meus|minhas|seu|sua|seus|suas|nosso|nossa|nossos|nossas)\s+/iu;
const article=/^(?:o|a|os|as|um|uma|uns|umas)\s+/iu;
const clause=/^(?:eu|voce|você|nos|nós|ela|ele|hoje|amanha|amanhã|ontem|não|nunca|jamais|se|quando|fiz|usei|quero|estou|tenho|foi|era|esta|está)\b/iu;
const statement=v=>clause.test(v)||/[.!?…]$/u.test(v);
export function unknownOptions(v,d) {
 // Safe realization without pretending to understand an unknown referent.
 // Use syntax cues only. Never create medical, brand, client or procedural claims.
 const anchor=d.modo==='profissional'?'as unhas':d.modo==='mensagem'?'o recado':'a foto';
 if(statement(v))return [
  [fim(v),'E pensar que eu podia ter começado justamente por essa parte.',''],
  [fim(v),'Não vou explicar a frase até ela precisar de outra explicação.',''],
  [fim(v),'Uma frase inteira, com a vantagem de já ter sido dita.','']
 ];
 if(article.test(v)||possessive.test(v))return [
  ['Além de '+anchor+', também tem '+v+'.','Uma legenda pode ter mais de um assunto sem precisar escolher um vencedor.',''],
  ['Eu ia falar só de '+anchor+', mas também quis mencionar '+v+'.','A ideia de falar de uma coisa só durou pouco.',''],
  ['Não podia deixar de mencionar '+v+'.','O difícil é colocar um ponto final depois de decidir que faltava mais um assunto.','']
 ];
 // Unknown single terms can be people/brands/adjectives; do not assign gender or meaning.
 return [
  ['De '+anchor+' a '+v+', já temos mais assunto do que eu tinha planejado.','',''],
  ['Eu ia falar só de '+anchor+', mas também quis trazer '+v+' pra conversa.','A palavra só parece bastante otimista nessa situação.',''],
  ['Tem '+v+' nessa história também.','A legenda começou pequena, mas aparentemente tinha outros planos.',''],
  ['O assunto era '+anchor+'. Aí entrou '+v+' e a ideia de falar de uma coisa só já não era tão simples.','',''],
  ['Comecei por '+anchor+'. Também não queria deixar '+v+' de fora.','Já é uma pequena demonstração de como uma legenda cresce.','']
 ];
}
export function lexicalOptions(v,d) {
 const context=[d.textoBase,d.procedimento,d.formato,...d.palavras,...d.obrigatorios].join(' ');
 const candidates=lexicalRelations(v,context).slice(0,14);
 return candidates.flatMap(({word,rel})=>{
  const mention=incluiLiteral(d.textoBase,v)?'Pensando nisso':'Falando em '+v;
  // No equality/definition claims from ambiguous dictionary senses.
  if(rel==='sinonimo'||rel==='similar')return [
   [mention+', me ocorreu '+word+'. Às vezes uma palavra leva a outra sem ninguém ter pedido uma segunda palavra.','',''],
   ['Eu tinha uma palavra, '+v+', e agora também tenho '+word+'. Aparentemente o vocabulário não trabalha muito bem com a ideia de reduzir despesas.','','']
  ];
  if(rel==='parte_de'||rel==='tem_parte'||rel==='membro_de'||rel==='tem_membro')return [
   [mention+', comecei a pensar em '+word+'. Uma coisa é pensar no todo, outra é arrumar assunto até para as partes.','','']
  ];
  if(rel==='hiperonimo'||rel==='hiponimo')return [
   [mention+', já apareceu na minha cabeça '+word+'. É impressionante como a tentativa de especificar um assunto acaba aumentando a quantidade de assunto.','',''],
   ['Eu ia falar de '+v+' e fui parar em '+word+'. A classificação ficou maior que a explicação.','','']
  ];
  return [
   [mention+', me veio à cabeça '+word+'. Eu não tinha programado essa segunda parte do assunto, mas ela resolveu comparecer.','',''],
   ['Eu comecei com '+v+' e já tô pensando em '+word+'. A parte de começar o assunto foi bem mais fácil que a de continuar no assunto.','',''],
   ['De '+v+' a '+word+', bastou uma associação. E eu achando que ia conseguir escrever só uma frase.','','']
  ];
 });
}

export function lexicalTextRoots(text,context=''){
 const words=String(text??'').match(/[\p{L}\p{M}]+/gu)??[],seen=new Set(),out=[];
 const generic=new Set('unha unhas formato cor cores cliente trabalho hoje ontem agora ficou feita feito fiz fazer usei usado use usar resultado parte gosto bonito bonita coisa quero queria muito grande pequeno pequena palavra palavras legenda texto foto pessoal mensagem'.split(' '));
 for(let i=0;i<words.length;i++){
  const v=words[i],k=key(v);
  if(k.length<4||generic.has(k)||stop.has(k)||seen.has(k)||!safe(v))continue;
  if(i>0&&/^[A-ZÀ-Ý]/u.test(v))continue;
  const ids=Object.hasOwn(lexical.index,k)?lexical.index[k]:[];
  if(!ids.some(id=>lexical.rows[id][0]==='n')||ids.length>12)continue;
  const candidates=lexicalRelations(v,context);
  if(candidates.length){out.push(v);seen.add(k)}
  if(out.length===6)break;
 }
 return out;
}
export function lexicalEdges(v,context=''){
 return lexicalRelations(v.replaceAll('_',' '),context).slice(0,12).map(({word,rel,source,id})=>({
  to:aliases[key(word)]??key(word),label:word,type:'lexical:'+rel,
  lexical:true,evidence:{source,id,rel},
  frases:[
   'Pensando em '+v.replaceAll('_',' ')+', já me veio outra coisa à cabeça: '+word+'.',
   'De '+v.replaceAll('_',' ')+' a '+word+', já ganhamos mais um assunto para a conversa.',
   'A cabeça foi parar em '+word+'. Eu tinha começado a pensar em '+v.replaceAll('_',' ')+'.',
   'E pensar que de '+v.replaceAll('_',' ')+' já consegui chegar a '+word+'. Ninguém tinha pedido esse passeio pelo vocabulário.',
   'A próxima coisa que me ocorreu foi '+word+'. O pensamento já fez uma curva.',
   'A ideia de '+v.replaceAll('_',' ')+' acabou trazendo '+word+' junto. Um assunto que veio sem ter marcado horário.'
  ]
 }));
}

const colorNodes=new Set(['preto','vermelho','azul','rosa','verde','branco','nude','amarelo','roxo','laranja','marrom','cinza']);
const shapeNodes=new Set(['amendoado','quadrado','oval','redondo','bailarina','stiletto']);
const effectNodes=new Set(['brilho','magnetico','fosco','esfumado']);
function extract(d){
 const sources=[['formato',d.formato],...Object.entries(d.atributos??{}),['procedimento',d.procedimento],...d.obrigatorios.map(v=>['termo',v]),...d.palavras.map(v=>['termo',v])];
 const raw=d.textoBase.match(/[\p{L}\p{M}\p{N}]+(?:[ \t]+[\p{L}\p{M}\p{N}]+){0,3}/gu)??[];
 // Recognize contiguous phrases using windows; preserve original literal.
 const words=d.textoBase.match(/[\p{L}\p{M}\p{N}]+/gu)??[];
 for(let i=0;i<words.length;i++)for(let n=Math.min(3,words.length-i);n>=1;n--){
  const v=words.slice(i,i+n).join(' '),k=key(v);
  if(aliases[k]&&d.textoBase.includes(v)){sources.push(['base',v]);i+=n-1;break;}
 }
 const seen=new Set();
 return sources.filter(([,v])=>v).map(([role,v])=>({role,v,n:aliases[key(v)]??key(v)})).filter(x=>{
  if(seen.has(x.n)||!graph.has(x.n))return false;seen.add(x.n);return true
 }).slice(0,10);
}
const role=x=>colorNodes.has(x.n)?'cor':shapeNodes.has(x.n)?'formato':effectNodes.has(x.n)?'efeito':x.role;
const phrase=x=>x.v;
function reachable(n){
 const map=new Map();
 for(const a of graph.get(n)??[]){
  if(!map.has(a.to))map.set(a.to,[a]);
  for(const b of graph.get(a.to)??[])if(b.to!==n&&!map.has(b.to))map.set(b.to,[a,b]);
 }
 return map;
}
function display(n){return n.replaceAll('_',' ')}
const sharedTerms={geometria:'geometria',espelho:'espelho',luz:'luz',papel:'papel',fotografia:'fotografia',tempo:'tempo',temperatura:'temperatura',calendario:'calendário',matematica:'matemática',fisica:'física',campo:'campo',simetria:'simetria',contorno:'contorno',paleta:'paleta',semaforo:'semáforo',confeitaria:'confeitaria',manutencao:'manutenção',textura:'textura',desenho:'desenho',cafe:'café',roupa:'roupa',estrelas:'estrelas',flor:'flor',mapa:'mapa',tela:'tela'};
const include=(s,x,d)=>incluiLiteral(s,x.v)||incluiLiteral(d.textoBase,x.v);
function literalize(s,a,b,d){
 // If the original spelling is not present in the bridge, retain it through
 // the source facts/mandatory units rather than inventing a fact here.
 return s;
}
function pairTemplates(a,b,d) {
 const A=phrase(a),B=phrase(b),ra=role(a),rb=role(b);
 if(d.modo!=='profissional')return [];
 const intro=x=>role(x)==='cor'?'a cor '+x.v:role(x)==='formato'?'o formato '+x.v:role(x)==='efeito'?'o efeito '+x.v:x.v;
 if(ra==='cor'&&rb==='formato')return pairTemplates(b,a,d);
 if(ra==='formato'&&rb==='cor')return [
  {id:'divisao',text:'A parte de ser '+A+' não interfere na parte de ser '+B+'. Ainda bem, porque seria bastante inconveniente ter que pedir autorização a uma cor antes de escolher um formato.'},
  {id:'independencia',text:'Uma coisa é o formato '+A+'. Outra é a cor '+B+'. Duas escolhas independentes que não precisaram disputar a mesma vaga.'},
  {id:'categorias',text:'Se '+A+' fosse uma cor e '+B+' fosse um formato, eu teria uma organização de catálogo bastante diferente. Ainda bem que cada coisa ficou no seu setor.'},
  {id:'responsabilidades',text:'Entre '+A+' e '+B+', cada característica tem sua função. O formato não precisa decidir a cor, nem a cor precisa participar de uma discussão sobre cantos.'},
  {id:'reuniao',text:'Imagina se a escolha do formato '+A+' precisasse de uma reunião com a cor '+B+'. Ainda bem que nenhuma das duas trabalha em horário administrativo.'},
  {id:'matematica',text:'A parte geométrica de '+A+' e a parte cromática de '+B+' não precisam fazer a mesma faculdade. Acho bonito esse respeito entre áreas do conhecimento.'},
  {id:'curriculo',text:'O formato '+A+' não precisa apresentar currículo em teoria das cores. A cor '+B+' também não precisa saber geometria. Cada um com suas especialidades.'},
  {id:'classificacao',text:'Dá pra separar '+A+' de '+B+' na hora de organizar as informações. Separar uma coisa da outra é uma atividade que fica bem mais fácil quando elas já são coisas diferentes.'},
  {id:'obvio',text:'Se eu quisesse explicar '+A+' pela cor '+B+', eu ia ter que explicar por que a cor resolveria uma questão de formato. Acho que posso poupar todo mundo dessa explicação.'}
 ];
 if([a.n,b.n].includes('ferro baixo')&&[ra,rb].some(x=>['formato','cor','efeito'].includes(x))){
  const x=a.n==='ferro baixo'?b:a;
  return [
   {id:'manutencao',text:'Falando sobre '+intro(x)+' e sobre ferro baixo, acho curioso como a palavra manutenção pode participar de assuntos tão diferentes. Nem tudo que merece cuidado está na bancada.'},
   {id:'unidades',text:'Pensar em '+intro(x)+' e em ferro baixo envolve assuntos bem diferentes. Ainda bem que não é preciso escolher a unidade de medida do ferro na mesma paleta em que se escolhe uma cor.'},
   {id:'separacao',text:'Eu comecei falando sobre '+intro(x)+' e já cheguei à questão de ferro baixo. Uma coisa é olhar para as unhas, outra é lembrar que existe um resto de pessoa além das unhas.'},
   {id:'escopo',text:'Entre '+intro(x)+' e ferro baixo, existe uma questão de prioridades. Nem toda manutenção que merece atenção pode ser resolvida com um pincel.'},
   {id:'responsabilidades',text:'O assunto de '+intro(x)+' pode ficar com a parte estética. A questão de ferro baixo tem outra área responsável. Uma bancada não precisa acumular todas as profissões.'},
   {id:'catalogo',text:'Eu tenho assunto sobre '+intro(x)+' e sobre ferro baixo. Seria bastante interessante se a vida organizasse todas as suas questões em categorias igual a um catálogo.'}
  ].filter(x=>!x.text.includes('paleta')||role(a)==='cor'||role(b)==='cor');
 }
 if((ra==='cor'&&rb==='efeito')||(ra==='efeito'&&rb==='cor')){
  const [color,effect]=ra==='cor'?[a,b]:[b,a];
  return [
   {id:'visual',text:'A cor '+color.v+' e o efeito '+effect.v+' têm bastante assunto visual para resolver. E eu aqui tentando fazer a parte visual funcionar também por escrito.'},
   {id:'legenda',text:'A parte de '+color.v+' e a parte de '+effect.v+' podem ficar por conta da foto. A parte de explicar por que elas podem ficar por conta da foto, infelizmente, ficou comigo.'}
  ];
 }
 return [];
}
export function bridgePlans(d,r){
 const roots=extract(d),out=[];
 const known=new Set(roots.map(x=>key(x.v)));
 for(const v of [...d.palavras,...d.obrigatorios].slice(0,12)){
  if(!known.has(key(v))&&lexicalRelations(v,d.textoBase).length){
   roots.push({v,n:key(v),role:'termo'});known.add(key(v));
  }
 }
 for(let i=0;i<roots.length;i++)for(let j=i+1;j<roots.length;j++){
  const a=roots[i],b=roots[j],pair=[a.n,b.n].sort().join('+');
  for(const p of pairTemplates(a,b,d)){
   if(d.extensao==='curta'&&p.text.split(/\s+/u).length>36)continue;
   const endings=d.extensao==='longa'?[
    '', 'Uma coisa já tinha informação suficiente. Aí resolvi fazer a divisão das informações também.',
    'De toda forma, era perfeitamente possível mostrar as unhas sem inaugurar esse debate.',
    'Acho importante reconhecer a contribuição de cada assunto para o surgimento de outros assuntos.'
   ]:[''];
   for(const ending of endings)out.push({pair,roots:[a.v,b.v],kind:'contraste',via:p.id,id:pair+':'+p.id,blocks:[p.text,ending].filter(Boolean)});
  }
  if(d.estilo===1||d.extensao==='curta')continue;
  if(!graph.has(a.n)||!graph.has(b.n)){
   const ax=lexicalRelations(a.v,d.textoBase),bx=lexicalRelations(b.v,d.textoBase);
   for(const x of ax.filter(x=>bx.some(y=>key(y.word)===key(x.word))).slice(0,4)){
    const w=x.word;
    out.push({pair,roots:[a.v,b.v],kind:'convergencia_lexical',via:key(w),id:pair+':lex:'+key(w),blocks:[
     'Eu comecei com '+a.v+' e '+b.v+'. Em algum lugar entre os dois pensamentos apareceu '+w+'.',
     'A ideia era diminuir a quantidade de assunto. A associação resolveu aumentar.'
    ],paths:[[a.n,key(w)],[b.n,key(w)]]});
   }
  }
  const pa=reachable(a.n),pb=reachable(b.n);
  for(const [n,pathA] of pa){
   const pathB=pb.get(n);if(!pathB||!sharedTerms[n])continue;
   const pA=pathA.map(e=>pick(e.frases,r)).join(' '),pB=pathB.map(e=>pick(e.frases,r)).join(' '),label=sharedTerms[n];
   // The two independently attested routes converge; no fabricated equivalence.
   const connector=pick([
    'O curioso é que os dois pensamentos podem acabar chegando a '+label+'.',
    'E olha que os dois assuntos ainda têm um caminho que passa por '+label+'.',
    'Fui pensar nas duas coisas e já encontrei mais um assunto: '+label+'.'
   ],r);
   out.push({pair,roots:[a.v,b.v],kind:'convergencia',via:n,id:pair+':'+n,blocks:[pA,pB,connector],paths:[[a.n,...pathA.map(e=>e.to)],[b.n,...pathB.map(e=>e.to)]]});
  }
 }
 return out;
}
export function pickBridge(d,r,history=[],lote=[]){
 const plans=bridgePlans(d,r);if(!plans.length)return null;
 const past=[...history.slice(-64),...lote].reverse();
 const ranked=plans.map(p=>({p,score:r()*3+ (p.kind==='convergencia'&&d.estilo>=4?1.2:0)-past.reduce((s,x,i)=>s+(x.cruzamentos??[]).reduce((a,b)=>a+(b.id===p.id?15:b.pair===p.pair?2:0),0)/(1+i*.12),0)})).sort((a,b)=>b.score-a.score);
 return ranked[0].p;
}
