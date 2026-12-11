import {preparar,verificar,campo,EntradaInvalida,contas,incluiLiteral,literais,pontuacaoValida} from './entrada.mjs';
import {validarAssociacoes} from './associacoes.mjs';
import {graph,aliases} from '../0.6.0/rede.mjs';
import {lexicalRelations,lexicalTextRoots} from '../0.6.0/raciocinio-060.mjs';
export {pontuacaoValida,EntradaInvalida};
export const VERSION='0.6.3';
export const MECANISMOS=['circularidade','contraste','duplo_sentido','personificacao','ironia','sarcasmo','ruptura','falsa_conclusao'];
const norm=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const words=s=>s.trim().split(/\s+/u).filter(Boolean).length;
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const stop=s=>/[.!?…]$/u.test(s)?s:s+'.';
const pick=(a,r)=>a[Math.floor(r()*a.length)];
const shuffle=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const safeAtom=s=>typeof s==='string'&&s.length<=55&&/^[\p{L}\p{M}]+(?:[ -][\p{L}\p{M}]+){0,5}$/u.test(s)&&pontuacaoValida(s)&&!/\b(?:suicid\w*|estupro\w*|porn\w*|assassin\w*|nazis\w*|terroris\w*|drog\w*|cocain\w*)\b/iu.test(norm(s));
const metare=/\b(?:comecei (?:falando|com|por)|eu ia falar|fui parar|olha onde|a legenda (?:começou|cresce)|explicaç[aã]o|o assunto era|a ideia era|a conversa (?:já|começou)|já cheguei|a cabeça foi parar|o pensamento já)\b/iu;
function context(input){
 const d=preparar(input);
 const nexo=input.nexo??(d.intensidade<=2?'com_nexo':d.intensidade<=3?'medio':'quase_sem_nexo');
 if(!['com_nexo','medio','quase_sem_nexo'].includes(nexo))throw new EntradaInvalida('nexo','Escolha um nível de nexo.');
 const estilo=input.estilo??3;
 if(!Number.isInteger(estilo)||estilo<1||estilo>5)throw new EntradaInvalida('estilo','Escolha um dos cinco níveis.');
 const atributos={};
 for(const k of ['cor','efeito','acabamento']){
   if(typeof input[k]==='string'&&input[k].trim()){
     const v=campo(input[k],k);
     if(!d.obrigatorios.includes(v))d.obrigatorios.push(v);
     atributos[k]=v;
   }
 }
 return {...d,nexo,estilo,atributos,associacoes:validarAssociacoes(input.associacoes??[])};
}
// Separate facts supplied by the user from authored prose. The only affirmative
// descriptions of the work are constructed directly from protected fields.
function factualUnits(d,r){
 const units=[], add=t=>{if(t&&!units.some(x=>incluiLiteral(x,t)))units.push(stop(t));};
 if(d.textoBase)add(d.textoBase);
 const missing=v=>v&&!units.some(x=>incluiLiteral(x,v));
 const p=missing(d.procedimento)?d.procedimento:'';
 const f=missing(d.formato)?d.formato:'';
 const attrs=Object.entries(d.atributos).filter(([,v])=>missing(v));
 const parts=[];
 if(f)parts.push('no formato '+f);
 for(const [k,v] of attrs){
   if(k==='cor')parts.push('com o tom '+v);
   else parts.push('com '+k+' '+v);
 }
 const join=items=>items.length<=1?items.join(''):items.slice(0,-1).join(', ')+' e '+items.at(-1);
 if(p){
   if(parts.length)add(pick(['Hoje, '+p,'O trabalho de hoje: '+p,p],r)+' '+join(shuffle(parts,r)));
   else add(pick(['Hoje, '+p,p],r));
 }else if(parts.length){
   add(pick(['O resultado ficou ','O trabalho de hoje ficou ','Desta vez, o resultado ficou '],r)+join(shuffle(parts,r)));
 }
 const products=d.produtos.filter(missing);
 if(products.length)add(pick(['Usei ','Para este trabalho, usei ','Os produtos utilizados foram '],r)+join(shuffle(products,r)));
 const others=[...new Set([...d.palavras,...d.obrigatorios])].filter(x=>!units.some(u=>incluiLiteral(u,x)));
 return {units,others};
}
function residual(text,d){
 let x=text;
 for(const v of [...new Set(literais(d))].sort((a,b)=>b.length-a.length)){
   const escaped=v.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&');
   x=x.replace(new RegExp('(?<![\\p{L}\\p{M}\\p{N}_])'+escaped+'(?![\\p{L}\\p{M}\\p{N}_])','gu'),' ');
 }
 return x;
}
export function validar(text,input){return validarPrepared(text,context(input));}
function validarPrepared(text,d){
 const base=verificar(text,d);
 const rest=residual(typeof text==='string'?text:'',d);
 // Detect conflicting affirmative technical claims; hypotheses and references to
 // geometric concepts are not descriptions of this service.
 const claims=[];
 if(d.modo==='profissional'){
   const shapes='quadrad[oa]s?|amendoad[oa]s?|ovais?|redond[oa]s?|bailarina|stiletto';
   const colors='pret[oa]s?|vermelh[oa]s?|azul|rosa|verde|branc[oa]s?|nude|amarel[oa]s?|rox[oa]s?|laranja|marrom|cinza';
   const shapeRe=new RegExp('\\b(?:formato|unhas?)\\s*[:=]?\\s*(?:(?:final|ficou|ficaram|foi|é|são|está|estão|em|no|o|a)\\s+){0,5}('+shapes+')\\b','giu');
   const colorRe=new RegExp('\\b(?:cor|tom|unhas?|esmalte|acabamento)\\s*[:=]?\\s*(?:(?:ficou|ficaram|foi|é|são|está|em|o|a)\\s+){0,5}('+colors+')\\b','giu');
   for(const sentence of rest.split(/(?<=[.!?])\s+|\n/u)){
     if(/^(?:se |imagina|imagine|suponha|e se |seria |como se )/iu.test(sentence.trim()))continue;
     const actual=sentence.match(/\b(?:usei|utilizei|apliquei|foi usado|foi utilizado|produtos? utilizados?(?: foram)?|fiz|realizei)\s*:?\s*(.*)$/iu);
     const unknown=actual?.[1]?.replace(/\b(?:e|ou|com|mais|o|a|os|as)\b/giu,'').replace(/[^\p{L}\p{N}]/gu,'');
     if(shapeRe.test(sentence)||colorRe.test(sentence)||unknown)claims.push(sentence.trim());
     shapeRe.lastIndex=0;colorRe.lastIndex=0;
   }
 }
 const explica=metare.test(rest);
 return {...base,alegacoesNaoFornecidas:claims,explica,ok:base.ok&&!claims.length&&!explica};
}
const domain={
 quadrado:[
 ['circularidade','O redondo ficou responsável por não ser quadrado.'],
 ['contraste','A reta tem um compromisso com a direção até chegar ao canto.'],
 ['ironia','Quatro cantos. A curva pode tirar folga.'],
 ['sarcasmo','Imagina o esforço de convencer uma reta a continuar reta.'],
 ['personificacao','Se um canto pudesse falar, provavelmente pediria espaço.']
 ],
 amendoado:[
 ['contraste','A curva não precisa de uma esquina para mudar de direção.'],
 ['personificacao','A curva pode continuar curvando sem pedir licença ao ângulo.'],
 ['ironia','Ainda bem que a geometria não exige receita culinária.'],
 ['sarcasmo','Imagina se cada curva viesse com uma tabela de calorias.'],
 ['circularidade','O contorno termina precisamente onde deixa de continuar.']
 ],
 oval:[
 ['contraste','A volta inteira consegue voltar ao lugar de onde saiu.'],
 ['personificacao','Um canto tentando participar dessa curva teria certa dificuldade.'],
 ['ironia','Uma curva, felizmente, não precisa passar por uma esquina.']
 ],
 preto:[
 ['contraste','A luz e a sombra têm opiniões diferentes sobre aparecer.'],
 ['duplo_sentido','No escuro, até a discrição precisa de iluminação.'],
 ['ironia','Para o contraste funcionar, uma coisa precisa ter a delicadeza de não ser a outra.']
 ],
 vermelho:[
 ['contraste','O semáforo que resolva a parte de mandar parar.'],
 ['personificacao','Se a intensidade tivesse interruptor, o semáforo teria um problema.']
 ],
 nude:[
 ['contraste','A discrição tem que aparecer o suficiente para ser percebida.'],
 ['circularidade','O mínimo continua tendo a responsabilidade de não virar ausência.']
 ],
 brilho:[
 ['duplo_sentido','Refletir sem pensar é uma competência da luz.'],
 ['ironia','A luz não precisa de um diploma em reflexão.']
 ],
 naturalidade:[
 ['contraste','A naturalidade pode exigir todo um esforço para parecer que não exigiu esforço.'],
 ['circularidade','Na naturalidade, o esforço para parecer sem esforço tem lá suas contradições.']
 ],
 'ferro baixo':[
 ['duplo_sentido','Entre ferro baixo e metalurgia, a unidade de medida não precisa escolher uma profissão.'],
 ['contraste','Se ferro baixo fosse uma questão de geometria, o problema não seria resolvido com um compasso.'],
 ['ironia','Ainda bem que ferro baixo não precisa ser escolhido na mesma paleta que uma cor.']
 ],
 biblioteca:[
 ['contraste','Uma estante consegue guardar um universo sem pedir um endereço maior.'],
 ['personificacao','Se a lombada de um livro reclamasse, provavelmente seria da posição.']
 ],
 fotografia:[
 ['duplo_sentido','A luz tem bastante responsabilidade numa imagem que não diz uma palavra.'],
 ['contraste','A distância entre olhar e enxergar não precisa de régua.']
 ]
};
const absurdObjects=['o calendário','uma vírgula','a segunda gaveta','o horizonte','a dobradiça','uma terça-feira','a sombra','o rodapé','uma vogal','o espelho','a margem','o compasso','o relógio','a borracha','a janela','o envelope','o travesseiro','o elevador'];
const absurdVerbs=['compareceu no plural','ficou pendente de horizontalidade','devolveu o conceito de horário','mudou de posição gramatical','esqueceu a própria unidade de medida','solicitou uma segunda dimensão','ficou responsável por ontem','entrou em órbita administrativa','perdeu a validade na terceira sílaba','foi indevidamente convertido em advérbio','chegou antes de existir','ficou do lado de dentro de amanhã'];
const absurdConditions=['antes da primeira metade','quando fevereiro estiver na vertical','sem prejuízo da vogal seguinte','na ausência de um hemisfério','até a próxima mudança de plural','em caso de indisponibilidade do horizonte'];
const broad=[
 ['circularidade','O que ainda não terminou continua justamente na parte que não terminou.'],
 ['contraste','O contrário de uma coisa tem a vantagem de não precisar ser a própria coisa.'],
 ['personificacao','Se o tempo tivesse bolsos, talvez coubesse mais uma tarde.'],
 ['ironia','Seria uma pena se o óbvio exigisse tradução simultânea.'],
 ['sarcasmo','Imagina precisar de uma régua para medir a distância entre duas ideias.'],
 ['circularidade','O início tem a vantagem de chegar antes da parte que vem depois.']
];
function anchors(d){
 const roots=[d.formato,d.procedimento,...Object.values(d.atributos),...d.obrigatorios,...d.palavras,...lexicalTextRoots(d.textoBase,d.textoBase)].filter(Boolean);
 for(const [a,b] of Object.entries(aliases))if(a.length>3&&new RegExp('(?:^|[^\\p{L}])'+a.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')+'(?:$|[^\\p{L}])','u').test(norm(d.textoBase)))roots.push(a);
 return [...new Set(roots)].map(v=>({v,n:aliases[norm(v)]??norm(v)}));
}
const displayNodes=new Map();
for(const [from,edges] of graph)for(const e of edges){
 for(const sentence of e.frases??[]){
   const tokens=sentence.match(/[\p{L}\p{M}]+/gu)??[];
   for(const id of [from,e.to]){
     const target=id.replaceAll('_',' '),size=target.split(' ').length;
     for(let i=0;i+size<=tokens.length;i++){
       const term=tokens.slice(i,i+size).join(' ').toLocaleLowerCase('pt-BR');
       if(norm(term)===target&&!displayNodes.has(id))displayNodes.set(id,term);
     }
   }
 }
}
const displayNode=n=>displayNodes.get(n)??n.replaceAll('_',' ');
function candidates(d,r,semantic={}){
 const root=anchors(d),out=[];
 const add=(kind,text,id,path=[],origin='curado')=>{
   if(!text||metare.test(text)||!pontuacaoValida(text)||contas(text).length)return;
   out.push({kind,text:stop(text),id,path,origin,family:norm(text).split(/\s+/u).slice(0,3).join(' ')});
 };
 for(const {v,n} of root){
   for(const [kind,text] of domain[n]??[])add(kind,text,n+':'+kind+':'+text,[n]);
   const custom=d.associacoes.find(x=>norm(x.termo)===norm(v)||norm(x.termo)===n);
   const edges=[...(graph.get(n)??[]).map(e=>({word:displayNode(e.to),id:e.to,rel:e.type,phrases:e.frases})),...lexicalRelations(v,d.textoBase).slice(0,8).map(e=>({word:e.word,id:norm(e.word),rel:e.rel})),...(custom?.associacoes??[]).map(word=>({word,id:norm(word),rel:'personalizada'}))];
   for(const e of shuffle(edges,r).slice(0,14)){
     if(!safeAtom(e.word))continue;
     const a=v,b=e.word;
     if(!safeAtom(a))continue;
     if(e.phrases){
       for(const passage of e.phrases){
         const segments=passage.split(/(?<=[.!?])\s+/u).filter(t=>!metare.test(t)&&!/\b(?:a legenda|esta legenda|essa legenda|a conversa|essa conversa|o assunto|esse assunto|esta frase|fui parar|eu tava|gosto bastante|faz tempo que|eu queria|eu tinha|já começamos)\b/iu.test(t)&&!/^(?:usei|fiz|eu |meu |minha )/iu.test(t));
         const text=segments.join(' ').trim();
         if(text&&words(text)>=6&&words(text)<=35&&norm(text).includes(norm(b)))add('contraste',text,n+':curada:'+e.id+':'+text,[n,e.id],'rede-curada');
       }
     }
     // Associations are hypothetical language play, not technical facts.
     const patterns=[
       ['contraste','Entre '+a+' e '+b+', pelo menos a diferença não precisa de uma diferença adicional.'],
       ['personificacao','Imagina '+b+' tentando resolver a parte que cabe a '+a+'.'],
       ['ironia','Ainda bem que '+a+' não precisa prestar vestibular em '+b+'.'],
       ['sarcasmo','Seria uma especialização e tanto transformar '+a+' em matéria obrigatória de '+b+'.'],
       ['contraste','Se houvesse uma escala entre '+a+' e '+b+', a unidade de medida seria um problema à parte.'],
       ['circularidade','Entre '+a+' e '+b+', o espaço intermediário pode continuar intermediário.'],
       ['personificacao','Se '+b+' pudesse pedir demissão, será que '+a+' ficaria com o expediente inteiro?'],
       ['ironia','Que facilidade seria resolver '+a+' com uma unidade de '+b+'.'],
       ['duplo_sentido','Uma coisa é a medida de '+a+'. Outra é a medida em que '+b+' cabe nessa medida.'],
       ['contraste','Se a distância entre '+a+' e '+b+' fosse física, pelo menos dava para medir.'],
       ['sarcasmo','Só faltaria uma instrução de montagem para encaixar '+a+' em '+b+'.'],
       ['circularidade','O lado de '+a+' que não corresponde a '+b+' continua sendo o lado que não corresponde.']
     ];
     if(['aparencia','geometria','cor','contraste'].includes(e.rel))patterns.push(
       ['contraste','Uma semelhança entre '+a+' e '+b+' não precisa ser idêntica à outra semelhança.'],
       ['ironia','Imagina exigir que '+a+' apresentasse um comprovante de semelhança com '+b+'.']
     );
     const [kind,text]=pick(patterns,r);
     add(kind,text,n+':'+e.rel+':'+e.id+':'+kind,[n,e.id],e.rel);
     if(d.nexo!=='com_nexo'&&d.estilo>=3){
       const second=pick(graph.get(e.id)??[],r);
       if(second&&safeAtom(displayNode(second.to))){
         const c=displayNode(second.to);
         add('falsa_conclusao',pick(['Se existisse uma relação entre '+b+' e '+c+', o problema seria localizar o lado anterior de amanhã.','Se a distância entre '+b+' e '+c+' fosse medida em horas, o resultado talvez chegasse antes de sair.','Imagina uma vírgula separando '+b+' de '+c+' por ordem cronológica.'],r),n+':'+e.id+':'+second.to,[n,e.id,second.to],'rede');
       }
     }
   }
 }
 if(d.nexo==='quase_sem_nexo'){
   for(let i=0;i<32;i++){
     const o=pick(absurdObjects,r),v=pick(absurdVerbs,r),c=pick(absurdConditions,r);
     add(i%2?'ruptura':'falsa_conclusao',(i%2?cap(o):'Portanto, '+o)+' '+v+(i%3===0?', '+c:'')+'.','absurdo:'+o+':'+v+':'+(i%3===0?c:''),[],'absurdo');
   }
 }
 for(const [kind,text] of broad)add(kind,text,'geral:'+kind+':'+text,[],'geral');
 return out.map(x=>({...x,semantic:x.path.length>1?Number(semantic[norm(x.path[1]).replaceAll("_"," ")])||0:0}));
}
const issueFeatures={
 'Explica a piada':['explica'],
 'Nexo inadequado':['densidade'],
 'Repetitivo':['ideia','fecho','familia'],
 'Termo mal integrado':['integracao'],
 'Excessivamente longo':['densidadeTexto'],
 'Artificial':['mecanismo','integracao'],
 'Genérico':['mecanismo','ideia'],
 'Pouco criativo':['mecanismo','ideia'],
 'Sem graça':['mecanismo','ideia'],
 'Associação ruim':['path'],
 'Informação incorreta':['factual']
};
function features(x){
 const kind=x.operadorCriativo??x.mecanismos?.[0]??'outro';
 const text=x.texto??'';
 const path=(x.percursos??[]).map(p=>(p.nos??[]).map(norm).join('>')).filter(Boolean);
 return {mecanismo:[kind],ideia:[x.ideiaCriativa??x.ideia??''],path,fecho:[ending(text)],familia:x.familias??[],explica:[String(metare.test(text))],densidade:[x.nexo??'',(x.nexo??'')+':'+Math.min(4,path.length)],densidadeTexto:[x.extensao??'',(x.extensao??'')+':'+Math.floor(words(text)/10)],integracao:[x.integracao??'literal'],factual:['protected']};
}
export function preferenceModel(records=[]){
 const map=new Map();
 for(const r of records.slice(-500)){
   if(!r.metadata)continue;
   const reasons=Array.isArray(r.reasons)?[...r.reasons]:[];
   const numeric=Number.isInteger(r.score)&&r.score>=0&&r.score<=10;
   const vote=numeric?(r.score-5)/5:({Boa:1,'Razoável':0,Ruim:-1}[r.verdict]??0);
   const f=features(r.metadata);
   // A factual error never acts as a preference for topics. Each issue has its
   // own dimension; length/nexus use contextual ranking only, not fact removal.
   if(typeof r.correction==='string'&&r.correction.trim()&&r.correction!==r.metadata.texto&&metare.test(r.metadata.texto??'')&&!metare.test(r.correction))reasons.push('Explica a piada');
   const dims=reasons.length?[...new Set(reasons.flatMap(x=>issueFeatures[x]??[]))]:['mecanismo','ideia','path'];
   for(const dim of dims){
     const weight=reasons.includes('Informação incorreta')&&dim!=='factual'?0:reasons.length?Math.min(-0.25,vote):vote;
     if(!weight||dim==='factual')continue;
     for(const val of f[dim]??[])if(val){
       const k=dim+':'+val,old=map.get(k)??{sum:0,n:0};old.sum+=weight;old.n++;map.set(k,old);
     }
   }
 }
 return map;
}
export function preferenceScore(row,model){
 let score=0;
 for(const [dim,vals] of Object.entries(features(row)))for(const v of vals){
   const q=model.get(dim+':'+v);if(q)score+=q.sum/(q.n+3);
 }
 return Math.max(-2,Math.min(2,score));
}
function combine(d,parts,r){
 const f=factualUnits(d,r),u=[...f.units],remaining=[...f.others];
 const add=t=>u.push(t),bare=[];
 // Context terms already used by a joke do not need a second insertion.
 for(const term of shuffle(remaining,r)){
   if(parts.some(p=>incluiLiteral(p.text,term))||u.some(s=>incluiLiteral(s,term)))continue;
   // Keep submitted sentences intact; integrate bare terms into hypothetical
   // clauses, never into claims about the person's actual life.
   if(/[.!?…]$/u.test(term)||/^(?:não |nunca |jamais )/iu.test(term)||/^(?:eu |hoje |ontem |quando |se |meu |minha |quero |estou |tenho )/iu.test(term)&&/\b(?:fiz|foi|é|tem|está|estou|tenho|gosto|encontrei|quero|vou|chegou|vai|fez|disse|preciso)\b/iu.test(term))add(stop(term));
   else {
     const related=d.associacoes.find(x=>norm(x.termo)===norm(term))?.associacoes.filter(safeAtom)??[];
     const known=domain[aliases[norm(term)]??norm(term)]?.filter(x=>incluiLiteral(x[1],term))??[];
     if(known.length)add(pick(known,r)[1]);
     else if(related.length)add('Imagina '+term+' disputando espaço com '+pick(related,r)+'.');
     else bare.push(term);
   }
 }
 if(bare.length){
   const phrase=bare.length===1?bare[0]:bare.slice(0,-1).join(', ')+' e '+bare.at(-1);
   // One integrated passage, not a repeated formula for each required word.
   if(bare.length>1)add(pick([
     'Entre '+phrase+', o resto pode continuar sendo resto.',
     'Imagina '+phrase+' na mesma página de um calendário.',
     'Se a distância entre '+phrase+' pudesse ser medida, dispensaríamos a parte de adivinhar.'
   ],r));
   else add(pick([
     'Se '+phrase+' tivesse prazo, o calendário teria outra função.',
     'Imagina '+phrase+' tentando caber numa unidade de tempo.',
     'Entre '+phrase+' e o resto, sobra pelo menos o resto.',
     'Se '+phrase+' dependesse de um ponto de vista, o ponto teria trabalho.'
   ],r));
 }

 const humor=parts.map(p=>p.text);
 // Alternate fact order and placement without breaking the original text.
 if(humor.length && u.length>1&&d.nexo!=='com_nexo'&&r()<.45){const at=Math.floor(r()*u.length);u.splice(at,0,humor.shift());}
 u.push(...humor.filter(Boolean));
 const body=u.filter(Boolean).join(' ');
 const missing=d.mencoes.filter(m=>!contas(body).includes(m));
 return body+(missing.length?'\n\n'+missing.join(' '):'');
}
const ending=s=>norm(s.replace(/\n\n(?:@[\w.]+\s*)+$/u,'').trim().split(/(?<=[.!?…])\s+/u).at(-1));
export function gerarVariacoes(input,opts={}){
 const d=context(input),seed=opts.seed??Math.floor(Math.random()*4294967296);
 if(!Number.isSafeInteger(seed))throw new EntradaInvalida('seed','Semente inválida.');
 let n=seed>>>0;const r=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
 const history=Array.isArray(opts.historico)?opts.historico:[],past=new Set([...(opts.anteriores??[]),...history.map(x=>x.texto)]);
 const recent=history.slice(-48),model=preferenceModel(Array.isArray(opts.avaliacoes)?opts.avaliacoes:[]);
 const semantic=Object.fromEntries(Object.entries(input.rankingSemantico??{}).filter(([,v])=>typeof v==="number"&&Number.isFinite(v)).map(([k,v])=>[norm(k).replaceAll("_"," "),v]));
 const pool=candidates(d,r,semantic),out=[];
 const floor=words(combine(d,[],()=>0.5));
 const ranges={curta:[floor+3,floor+25, floor+14],media:[floor+26,floor+49,floor+36],longa:[floor+50,floor+88,floor+64]};
 const [min,max,target]=ranges[d.extensao];
 for(let i=0;i<3;i++){
   let best=null,top=-Infinity;
   for(let j=0;j<220;j++){
     const selected=[],seen=new Set();
     const mode=d.nexo==='quase_sem_nexo'?'absurdo':null;
     let eligible=pool.filter(p=>!mode||p.origin==='absurdo'||p.path.length);
     if(d.nexo==='com_nexo')eligible=pool.filter(p=>p.path.length<=2&&p.origin!=='absurdo');
     if(!eligible.length)eligible=pool;
     const preferred=eligible.filter(p=>d.nexo==='quase_sem_nexo'?(p.origin==='absurdo'):d.estilo<=2?(p.path.length<=1&&['circularidade','contraste','duplo_sentido'].includes(p.kind)):p.path.length>1);
     const start=pick(preferred.length&&r()<(.4+d.estilo*.08)?preferred:eligible,r);
     if(!start)continue;selected.push(start);seen.add(start.id);
     let texto=combine(d,selected,r);
     for(let k=0;k<10&&words(texto)<target;k++){
       const more=eligible.filter(p=>!seen.has(p.id)&&!selected.some(q=>q.text===p.text||q.family===p.family)&&(d.nexo!=='com_nexo'||p.path.length===0||!selected[0].path.length||p.path[0]===selected[0].path[0]));
       if(!more.length)break;
       const connected=more.filter(p=>p.path.some(n=>selected.some(q=>q.path.includes(n))));
       const p=pick(connected.length&&d.nexo!=='quase_sem_nexo'&&r()<.85?connected:more,r);seen.add(p.id);selected.push(p);
       const next=combine(d,selected,r);
       if(words(next)>max){selected.pop();break;}texto=next;
     }
     if(!validarPrepared(texto,d).ok||past.has(texto)||out.some(x=>x.texto===texto))continue;
     const id=selected.map(p=>p.id).join('|'),main=selected[0];
     const row={texto,versao:VERSION,nexo:d.nexo,estilo:d.estilo,extensao:d.extensao,operadorCriativo:main.kind,ideiaCriativa:id,mecanismos:[...new Set(selected.map(p=>p.kind))],percursos:selected.filter(p=>p.path.length>1).map(p=>({termo:p.path[0],nos:p.path})),regras:selected.map(p=>'humor:'+p.id),familias:selected.map(p=>p.family),integracao:'literal-protegida',repetido:false,palavras:words(texto),limiteEntrada:floor,semanticaAplicada:Object.keys(input.rankingSemantico??{}).length>0};
     let s=-Math.abs(words(texto)-target)*.18+preferenceScore(row,model)+r()*1.5;
     if(words(texto)<min||words(texto)>max)continue;
     s+=selected.reduce((a,p)=>a+(p.origin==='personalizada'?2:p.origin==='rede-curada'?1.7:p.origin==='curado'?1.5:p.path.length?0.1:0)+Math.max(-.4,Math.min(.4,p.semantic*.4)),0);
     s-=recent.filter(x=>x.ideiaCriativa===id||ending(x.texto??'')===ending(texto)).length*4;
     s-=out.filter(x=>x.operadorCriativo===main.kind).length*1.5;
     if(d.estilo<=2)s+=selected.filter(p=>p.path.length<=1&&p.origin!=='absurdo').length*.6;
     else s+=selected.filter(p=>p.path.length>1).length*(d.estilo-2)*.3;
     if(d.nexo!=='quase_sem_nexo')s-=Math.max(0,new Set(selected.flatMap(p=>p.path.slice(0,1))).size-1)*1.4;
     s-=out.filter(x=>ending(x.texto)===ending(texto)).length*8;
     s-=selected.reduce((a,p)=>a+recent.slice(-12).filter(x=>x.familias?.includes(p.family)).length*.35,0);
     if(d.nexo==='quase_sem_nexo'&&selected.some(p=>p.origin==='absurdo'))s+=4;
     if(d.nexo==='medio'&&selected.some(p=>['ironia','sarcasmo'].includes(p.kind)))s+=1;
     if(s>top){top=s;best=row;}
   }
   if(!best)throw new EntradaInvalida('resultado','Não foi possível compor três opções inéditas com os dados preservados. Revise os campos ou tente novamente.');
   best.extensaoAjustada=false;
   out.push(best);past.add(best.texto);
 }
 return out;
}
export function gerar(input,opts={}){return gerarVariacoes(input,opts)[0];}
export function semanticCandidates(input){
 const d=context(input),r=()=>.5;
 return [...new Set(candidates(d,r).flatMap(x=>x.path.slice(1)).map(displayNode))].filter(safeAtom).slice(0,24);
}
