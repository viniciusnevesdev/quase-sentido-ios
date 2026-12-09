import {preparar,verificar,EntradaInvalida,contas,incluiLiteral} from './entrada.mjs';
import {unir,fim} from './contextos.mjs';
import {planos} from './profissional-050.mjs';
import {extras} from './repertorio-extra-050.mjs';
import {planosCompostos,humorComposto,compor} from './composicao-051.mjs';
import {raizesDigressao,raizDiscurso,validarAssociacoes} from './digressao-054.mjs';
import {temAncoras,gerarAncorado} from './ancoras-053.mjs';
import {gerar as anterior} from './motor-040.mjs';
export {validar,pontuacaoValida,EntradaInvalida} from './entrada.mjs';
export {MECANISMOS} from './gramatica.mjs';
export const VERSION='0.6.0';
export const NEXOS=['com_nexo','medio','quase_sem_nexo'];
const niveis={com_nexo:1,medio:3,quase_sem_nexo:5};
const k=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR').trim();
const pick=(xs,r)=>xs[Math.floor(r()*xs.length)];
function aleatorio(seed){
 if(seed===undefined)return Math.random;
 if(!Number.isSafeInteger(seed))throw new EntradaInvalida('seed','Informe uma semente inteira.');
 let n=seed>>>0;return ()=>{n=(n+0x6D2B79F5)>>>0;let x=Math.imul(n^(n>>>15),1|n);x^=x+Math.imul(x^(x>>>7),61|x);return ((x^(x>>>14))>>>0)/4294967296;};
}
function contexto(input){
 const nexo=input?.nexo;
 if(nexo!==undefined&&!NEXOS.includes(nexo))throw new EntradaInvalida('nexo','Escolha um dos três níveis de nexo.');
 const d=preparar(input);
 const estilo=input.estilo??null;
 if(estilo!==null&&(!Number.isInteger(estilo)||estilo<1||estilo>5))throw new EntradaInvalida('estilo','Escolha um dos níveis de estilo.');
 const atributos=Object.fromEntries(['cor','efeito','acabamento'].filter(k=>typeof input[k]==='string'&&d.obrigatorios.includes(input[k].trim())).map(k=>[k,input[k].trim()]));
 return {...d,atributos,estilo,associacoes:validarAssociacoes(input.associacoes??[]),nexo:nexo??(d.intensidade<=2?'com_nexo':d.intensidade<=3?'medio':'quase_sem_nexo'),intensidade:nexo===undefined?d.intensidade:niveis[nexo]};
}
// Raciocínios autônomos, com remate semântico. Não são cópias das favoritas.
const especiais={
 nude:[
 ['aparicao','paradoxo','O nude tem que aparecer o suficiente pra dar pra ver que ele não apareceu demais.','Se ninguém reparar, como é que alguém vai saber que a cor foi discreta?','A discrição também precisa de um mínimo de exposição.'],
 ['discreto','personificacao','O nude chama pouca atenção, mas o pouco de atenção que ele chama já é a atenção que ele precisava chamar.','O restante da atenção pode continuar cuidando dos próprios assuntos.','É uma divisão bastante discreta de responsabilidades.'],
 ['presenca2','ressalva','O nude é uma cor de presença discreta. Se a presença for discreta demais, fica só a parte da ausência.','E ausência é uma coisa que, visualmente, dá um pouco mais de trabalho pra localizar.','A cor ainda precisa estar ali.']],
 brilho:[
 ['refletir','jogo_palavras','O brilho não precisa refletir muito sobre a questão de chamar atenção. Refletir já é a questão.','É curioso como uma propriedade visual consegue resolver isso sem nenhum processo reflexivo além do reflexo.','O pensamento, nesse caso, pode ficar por conta de quem olha.'],
 ['destaque','personificacao','O brilho tem uma facilidade pra se destacar que talvez fosse inconveniente em outras profissões.','Mas nessa área de refletir luz, aparecer faz bastante parte da função.','Seria estranho exigir que o brilho fosse tímido justamente no horário de trabalho.'],
 ['ofuscar2','paradoxo','Existe uma linha entre brilhar e ofuscar. O problema é que a linha também pode brilhar.','Dependendo da luz, fica um pouco difícil identificar onde terminou uma coisa e começou a outra.','Até porque a luz participa das duas.']],
 naturalidade:[
 ['esforco','paradoxo','O interessante da naturalidade é que o esforço pode estar todo na parte que não parece ter dado esforço nenhum.','E se o esforço aparecesse, talvez precisasse de mais esforço pra ele não aparecer.','A aparência de facilidade não explica a facilidade do processo.'],
 ['espontaneo','ressalva','Parecer espontâneo não significa que a espontaneidade tenha tido a iniciativa de acontecer sozinha.','A aparência não necessariamente vem acompanhada de informações sobre o processo.','A naturalidade, pelo menos visualmente, não precisa apresentar currículo.'],
 ['trabalho','contraste','Naturalidade e facilidade não são a mesma coisa, embora visualmente uma possa se passar pela outra.','O olhar não tem acesso ao relatório de atividades da naturalidade.','É uma questão de aparência, não de expediente.']],
 minimalismo:[
 ['ausencia2','paradoxo','No minimalismo, o espaço vazio também faz parte do resultado, apesar de não ter vindo com nada dentro.','Se fosse preenchido só pra mostrar que foi considerado, já não estaria tão vazio.','Às vezes a contribuição do vazio é continuar vazio.'],
 ['menos2','circularidade','No minimalismo, o que sobra depois de tirar o excesso é justamente o que não precisou sair.','A questão é que colocar de volta o que saiu pra valorizar o que ficou pode comprometer a parte de ter tirado.','Então o menos continua tendo bastante responsabilidade.'],
 ['detalhar','jogo_palavras','É curioso detalhar uma proposta de minimalismo, considerando que detalhar demais pode contrariar um pouco a proposta.','O excesso, nesse caso, pode ficar na explicação e não necessariamente nos detalhes.','A quantidade de palavras e a quantidade de elementos não precisam combinar.']],
 quadrado:[
 ['canto2','personificacao','O quadrado é um formato bastante resolvido com os próprios cantos. O redondo, nesse aspecto, segue outra linha.','Não que seja uma questão de empenho, é mais uma questão de curva mesmo.','Cada forma tem suas competências geométricas.'],
 ['angulo','jogo_palavras','O quadrado tem vários ângulos pelos quais a gente pode analisar a questão. Literalmente.','E dependendo do ângulo, a gente pode acabar analisando justamente outro ângulo.','Continua sendo uma questão do quadrado.'],
 ['virada','contraste','O quadrado consegue mudar de direção sem precisar passar por toda aquela burocracia de fazer uma curva.','O canto é uma solução bastante direta pra uma mudança que não continua na mesma direção.','A reta segue reta até o momento em que deixa de seguir reto.']]
};
// Desvio e anti-remate são operadores de discurso, não afirmações novas sobre o trabalho.
const desvioMedio=[
 ['E existe uma diferença entre essa diferença e o motivo pelo qual ela existe.','O motivo, nesse caso, tem bastante relação com a própria diferença.'],
 ['O curioso é que, se a gente considerar a questão por outro lado, esse outro lado já faz parte da questão.','A questão não deixa de ser a mesma só porque a consideração mudou de lado.'],
 ['Tem uma parte dessa ideia que é importante principalmente por causa da outra parte.','Uma explica a outra sem necessariamente precisar de uma terceira.']
];
const desviosQuase=[
 ['Eu ia entrar na questão, mas a questão da entrada já é outra questão.','A parte que vinha depois ficou um pouco antes do que eu estava querendo dizer.','Então chegamos a uma parte que era justamente uma das partes.'],
 ['Se for considerar isso considerando o que já foi considerado, ainda falta considerar a parte que considera.','E essa parte, por uma questão de parte, não é necessariamente o todo do que eu ia dizer.','O principal disso tudo é que disso tudo existe um principal.'],
 ['Tem uma questão que vem antes da questão que eu ia levantar, só que eu já levantei a questão de qual vinha antes.','Se eu voltar pra primeira parte, a parte anterior à primeira ainda não teria começado.','E era mais ou menos a partir dessa questão que se tratava.'],
 ['A questão de chegar a uma conclusão depende de qual conclusão a gente considera que chegou.','Só que antes de chegar a essa parte, essa parte ainda era a parte que faltava chegar.','O importante é que a questão ficou na parte em que ficou.'],
 ['É uma questão de relação entre uma coisa e aquilo que, em relação à coisa, ainda não era a outra coisa.','A outra parte seria justamente a parte que eu estava considerando quando comecei a considerar.','E o que foi considerado fica por conta da consideração.']
];
const nomes={quadrado:'o quadrado',oval:'o oval',redondo:'o redondo',amendoado:'o amendoado',bailarina:'a bailarina',stiletto:'o stiletto',nude:'o nude',brilho:'o brilho',naturalidade:'a naturalidade',minimalismo:'o minimalismo',acabamento:'o acabamento',alongamento:'o alongamento',manutencao:'a manutenção',esmatacao:'a esmaltação',gel:'o gel',transparencia:'a transparência',unhas:'as unhas',produtos:'os produtos'};
function curtoQuase(p,r){
 const t=nomes[p.tema];
 const [art,...resto]=t.split(' '),n=resto.join(' ');
 const de=({o:'do',a:'da',os:'dos',as:'das'})[art]+' '+n;
 const aa=({o:'ao',a:'à',os:'aos',as:'às'})[art]+' '+n;
 return pick([
  'Sobre '+t+', tem uma questão que, antes de ser a questão, já estava na parte que vinha depois da questão.',
  'A questão '+de+' envolve justamente a parte que, quando foi envolvida, já era a questão que estava sendo envolvida.',
  'Sobre '+t+', antes de considerar a parte que considerei, ainda não tinha considerado que seria essa a consideração.',
  'A parte '+de+' que faz parte dessa parte é justamente a que, antes de fazer parte, não fazia parte.',
  'Em relação '+aa+', se a gente for chegar onde chegaria, ainda falta a parte de chegar até lá.',
  'Falando '+de+', o que ficou pra depois foi justamente o que, até o momento anterior, ainda não tinha ficado.',
  'Em se tratando '+de+', tem a questão de que a questão se trata do que trata quando se trata dessa questão.',
  'Sobre '+t+', a conclusão vem logo depois da parte que, por não ser conclusiva, ainda não chegou na conclusão.',
  'A questão '+de+' tem a ver com a questão da parte em que, de uma questão pra outra, a questão ainda é essa.',
  'E sobre '+t+', a importância dessa questão é que a parte importante ainda estava na questão da importância.',
  'Em relação '+aa+', tem uma coisa que vai além daquela coisa que, antes de ir além, ainda estava por ali.',
  'Falando '+de+', antes de chegar à segunda parte, a primeira já tinha sido a parte que veio antes.',
  'Sobre '+t+', o ponto de partida é mais ou menos a parte em que começa o começo da parte que vai começar.',
  'Em relação '+aa+', existe uma relação entre o que se relaciona e a parte que ainda estava por se relacionar.',
  'Falando sobre '+t+', eu ia chegar na parte em que a parte que vinha antes já não era a parte que estava por vir.',
  'E sobre '+t+', é exatamente aquela questão de quando a questão começa a ser a questão que começou.'
 ],r);
}
function ideias(d){
 const p=planos(d);
 const especiaisValidos=[...new Set(p.map(x=>x.tema))].flatMap(t=>[...(especiais[t]??[]),...(extras[t]??[])].map(([id,m,a,b,c])=>({id,tema:t,ideia:t+':'+id,m,nucleo:[a],volta:[b],fecho:[c],desvio:[b],forte:true})));
 return [...planosCompostos(d),...especiaisValidos,...p];
}
function humorDoPlano(p,d,r){
 const n=pick(p.nucleo,r),v=pick(p.volta,r),f=pick(p.fecho,r),x=pick(p.desvio,r);
 let blocos,estrutura;
 if(d.nexo==='com_nexo'){
   estrutura='convergente';
   blocos=d.extensao==='curta'?(r()<.38&&((n+' '+v).split(/\s+/u).length<=37)?[n,v]:[n]):d.extensao==='media'?[n,v,f]:[n,v,x===v?pick(desvioMedio,r)[0]:x,f];
 }else if(d.nexo==='medio'){
   estrutura='digressao_com_retorno';
   const [a,b]=pick(desvioMedio,r);
   blocos=d.extensao==='curta'?[n,pick([x,v,f,a],r).split(/(?<=[.!?])\s+/u)[0]]:d.extensao==='media'?[n,p.forte?a:x,v===x?b:v,f]:[n,x,a,b,f];
 }else{
   estrutura='deriva_semantica';
   const [a,b,c]=pick(desviosQuase,r);
   blocos=d.extensao==='curta'?[curtoQuase(p,r)]:d.extensao==='media'?[n,curtoQuase(p,r),c]:[n,x,a,b,c];
 }
 blocos=[...new Set(blocos)];return {humor:blocos,estrutura,mecanismos:[p.m],regras:blocos.map((_,i)=>estrutura+':'+i)};
}
// Compare the actual prose ending, excluding the mandatory mentions.
const fecho=s=>s.replace(/\n\n(?:@[\w.]+\s*)+$/u,'').trim().split(/(?<=[.!?…])\s+/u).at(-1)?.normalize('NFC').toLocaleLowerCase('pt-BR')??'';
function posicoes(texto,d){
 const corpo=texto.replace(/\n\n(?:@[\w.]+\s*)+$/u,'').trim();
 return [...new Set([d.formato,d.procedimento,...d.produtos,...d.palavras,...d.obrigatorios].filter(Boolean))].map(v=>[v,Math.min(2,Math.floor(3*Math.max(0,corpo.indexOf(v))/Math.max(1,corpo.length)))]);
}
const vocab=s=>new Set(k(s).match(/[\p{L}\p{N}]+/gu)||[]);
function similar(a,b){
 let n=0;for(const x of a)if(b.has(x))n++;
 return n/Math.max(1,a.size+b.size-n);
}
function escolher(d,opcoes){
 const {seed,anteriores=[],historico=[]}=opcoes;
 if(!Array.isArray(anteriores)||!Array.isArray(historico))throw new EntradaInvalida('historico','Informe listas de histórico.');
 const r=aleatorio(seed);
 if(!opcoes.semAncoras && opcoes.usarDigressao!==false){
  const encontradas=raizesDigressao(d);
  const raizes=encontradas.length?encontradas:d.estilo>1?[raizDiscurso(d)]:[];
  if(d.estilo!==1&&raizes.length&&(opcoes.usarDigressao===true||r()<.35)){
   const pool=[...raizes,...raizes.filter(x=>x.custom),...raizes.filter(x=>x.custom),...raizes.filter(x=>x.custom)];
   const recent=[...historico.slice(-24),...(opcoes.resultadosLote??[])].reverse();
   const score=x=>recent.reduce((sum,a,j)=>sum+(a.percursos??[]).filter(p=>k(p.termo??'')===k(x.v)).length/(1+j*.18),0);
   const ranked=pool.map(x=>({x,score:score(x)-(x.custom?.25:0)+r()*.9})).sort((a,b)=>a.score-b.score);
   const raizDigressao=ranked[0].x;
   const novo=gerarAncorado(d,r,{...opcoes,raizDigressao},VERSION);
   if(novo.percursos?.length)return novo;
  }
 }
 if(temAncoras(d)&&!opcoes.semAncoras){
  const novo=gerarAncorado(d,r,opcoes,VERSION);
  // Retain earlier genuinely grounded plans, never the deleted append-only fallback.
  // For a familiar single professional concept, this preserves the tested repertoire.
  const livres=[...new Set([...d.palavras,...d.obrigatorios])];
  const conhecidos=new Set(['brilho','naturalidade','minimalismo','acabamento','transparencia','nude','gel']);
  if(d.modo==='profissional'&&livres.length&&livres.every(v=>conhecidos.has(k(v)))){
   try{
    const antigo=escolher(d,{...opcoes,semAncoras:true,seed:Math.floor(r()*4294967296)});
    const finais=opcoes.resultadosLote??[];
    const novoRep=finais.some(x=>fecho(x.texto)===fecho(novo.texto));
    const antRep=finais.some(x=>fecho(x.texto)===fecho(antigo.texto));
    if(!antigo.repetido&&!antRep&&(novo.repetido||novoRep||r()<.55))return antigo;
   }catch(e){if(!(e instanceof EntradaInvalida))throw e;}
  }
  return novo;
 }
 if(d.modo!=='profissional'){
  const {nexo,...entrada}=d;
  // Modos secundários mantêm o motor anterior; usam os níveis equivalentes de intensidade.
  let escolhido=anterior(entrada,opcoes);
  if(d.estilo===1&&opcoes.resultadosLote?.length){
   const finais=new Set(opcoes.resultadosLote.map(x=>fecho(x.texto)));
   for(let j=0;j<10&&finais.has(fecho(escolhido.texto));j++){
    const candidato=anterior(entrada,{...opcoes,seed:Math.floor(r()*4294967296)});
    if(!opcoes.resultadosLote.some(x=>x.texto===candidato.texto))escolhido=candidato;
   }
  }
  return {...escolhido,versao:VERSION,nexo,ramo:'secundario_040'};
 }
 const planos=ideias(d),recentes=historico.slice(-32).reverse(),vistos=new Set([...anteriores,...historico.map(x=>x?.texto)]);
 let melhor=null,nota=-Infinity;
 const pesoIdeia=new Map(),pesoFoco=new Map(),pesoAbertura=new Map(),pesoComposicao=new Map(),lexicos=[],penalidades=new Map();
 for(const [j,a] of recentes.entries()){
   const w=1/(1+j*.28);
   pesoIdeia.set(a.ideia,(pesoIdeia.get(a.ideia)||0)+10*w);
   pesoFoco.set(a.foco,(pesoFoco.get(a.foco)||0)+1.5*w);
   pesoAbertura.set(a.abertura,(pesoAbertura.get(a.abertura)||0)+7*w);
   pesoComposicao.set(a.composicao,(pesoComposicao.get(a.composicao)||0)+4*w);
   if(a.humor?.[0])lexicos.push([vocab(a.humor[0]),w]);
 }
 function penalidade(txt){
  if(penalidades.has(txt))return penalidades.get(txt);
  const tokens=vocab(txt);let p=0;
  for(const [t,w] of lexicos)if(similar(t,tokens)>.72)p+=5*w;
  penalidades.set(txt,p);return p;
 }
 // Todos os planos recebem pelo menos duas realizações. História penaliza ideia, não só texto.
 for(let i=0;i<Math.max(48,planos.length*4);i++){
  const p=i<planos.length?planos[i]:pick(planos,r);
  const h=p.composto?humorComposto(p,d,r):humorDoPlano(p,d,r);
  const comp=compor(d,h,p,r),texto=comp.texto;
  if(!verificar(texto,d).ok)continue;
  const c={...comp,...h,ideia:p.ideia,foco:p.tema,nexo:d.nexo,contextual:true,origem:'relacao_profissional',versao:VERSION,ramo:'profissional_055',repetido:vistos.has(texto)};
  let s=(p.forte?1.8:0)+(p.composto?2.4:0)+(comp.integracao?0.8:0)+Math.min(7,-Math.log(-Math.log(Math.max(r(),1e-12)))*1.2);
  if(c.repetido)s-=10000;
  if(opcoes.aberturasLote?.includes(c.abertura))s-=20;
  const lote=opcoes.resultadosLote??[];
  const fimAtual=fecho(texto),pos=posicoes(texto,d);
  if(lote.some(a=>fecho(a.texto)===fimAtual))s-=200;
  for(const a of lote){
   const anterior=new Map(posicoes(a.texto,d));
   const iguais=pos.filter(([v,i])=>anterior.get(v)===i).length;
   if(pos.length)s-=7*iguais/pos.length;
  }
  s-=(pesoIdeia.get(c.ideia)||0)+(pesoFoco.get(c.foco)||0)+(pesoAbertura.get(c.abertura)||0)+(pesoComposicao.get(c.composicao)||0)+penalidade(h.humor[0]);
  if(s>nota){nota=s;melhor=c;}
 }
 if(!melhor)throw new EntradaInvalida('resultado','Não foi possível combinar os dados sem alteração.');
 return melhor;
}
export function gerar(input,opcoes={}){const d=contexto(input);const out=escolher(d,{...opcoes,...(d.estilo!==null?{usarDigressao:d.estilo>1}:{})});return {...out,estilo:d.estilo,estiloReal:out.estiloReal??(out.percursos?.length?5:1)};}
export function gerarVariacoes(input,opcoes={}){
 if(opcoes.historico!==undefined&&!Array.isArray(opcoes.historico)||opcoes.anteriores!==undefined&&!Array.isArray(opcoes.anteriores))throw new EntradaInvalida('historico','Informe listas de histórico.');
 const d=contexto(input),h=[...(opcoes.historico??[])],a=[...(opcoes.anteriores??[])],resultados=[];
 const r=aleatorio(opcoes.seed);
 const alvo=!d.estilo&&raizesDigressao(d).length?Math.floor(r()*3):-1;
 const count=d.estilo===null?1:[0,0,1,2,2,3][d.estilo];
 const offset=Math.floor(r()*3);
 const usar=i=>d.estilo!==null?((i+offset)%3)<count:i===alvo;
 for(let i=0;i<3;i++){
  let out=escolher(d,{...opcoes,seed:Math.floor(r()*4294967296),historico:h,anteriores:a,aberturasLote:resultados.map(x=>x.abertura),resultadosLote:resultados,usarDigressao:usar(i)});
  for(let j=0;j<10&&(a.includes(out.texto)||resultados.some(x=>x.texto===out.texto));j++){
   // First exhaust the planned style. Only then try an alternative way of
   // composing the same protected facts, without increasing digression budget.
   const candidate=escolher(d,{...opcoes,seed:Math.floor(r()*4294967296),historico:h,anteriores:a,aberturasLote:resultados.map(x=>x.abertura),resultadosLote:resultados,usarDigressao:usar(i),semCruzamento:j>=5&&j%2===1});
   if(!a.includes(candidate.texto)||resultados.some(x=>x.texto===out.texto)&&!resultados.some(x=>x.texto===candidate.texto))out=candidate;
  }
  if(resultados.some(x=>x.texto===out.texto))throw new EntradaInvalida('resultado','O repertório atual não conseguiu produzir três alternativas distintas.');
  out={...out,estilo:d.estilo,estiloReal:out.estiloReal??(out.percursos?.length?5:1)};resultados.push(out);h.push(out);a.push(out.texto);
 }
 return resultados;
}
