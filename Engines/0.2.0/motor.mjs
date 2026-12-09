/* Quase Sentido: motor experimental 0.2.0. Sem dependências, rede ou IA remota. */
export const VERSION = '0.2.0';
export class EntradaInvalida extends Error { constructor(campo, mensagem) { super(mensagem); this.name='EntradaInvalida'; this.campo=campo; } }
const fail=(c,m)=>{throw new EntradaInvalida(c,m)};
// Lista conservadora: nunca deduzir que qualquer hífen entre letras é ortográfico.
const compostos=new Set(['livre-se','proponha-se','lembre-se','prepare-se','divirta-se','sinta-se','cuide-se','bem-estar','autoestima','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','fim-de-semana','guarda-chuva','arco-íris','micro-ondas','anti-inflamatório','recém-feito','recém-feita','diga-me','conte-me','ajude-me','faz-se','trata-se','dá-se','pode-se','deve-se','considera-se','dia-a-dia','cor-de-rosa','azul-claro','verde-escuro','rosa-claro','rosa-choque'].filter(x=>!['fim-de-semana','dia-a-dia','autoestima'].includes(x)));
export function pontuacaoValida(s){
  if(typeof s!=='string'||/[\p{Pd}\u2212\u00ad\u2043\ufe63\uff0d]/u.test(s.replaceAll('-',''))) return false;
  let remainder=s.replace(/[\p{L}\p{M}]+(?:-[\p{L}\p{M}]+)+/gu, m=>compostos.has(m.toLocaleLowerCase('pt-BR'))?'':m);
  return !remainder.includes('-');
}
function field(v,c){if(v===undefined||v===null)return '';if(typeof v!=='string')fail(c,'Informe texto.');const s=v.trim();if(s.length>1500||/[\p{Cc}\p{Cf}]/u.test(s.replace(/\n|\t/g,'')))fail(c,'Texto longo demais ou com caracteres de controle.');if(!pontuacaoValida(s))fail(c,'Há um traço proibido ou um hífen ainda não reconhecido. Revise o campo sem alterar fatos.');return s;}
function array(v,c,max=50){if(v==null)return [];if(!Array.isArray(v)||v.length>max)fail(c,`Informe uma lista com até ${max} itens.`);return [...new Set(v.map(x=>field(x,c)).filter(Boolean))];}
function normalize(input){if(!input||typeof input!=='object'||Array.isArray(input))fail('entrada','Entrada inválida.');let {modo='pessoal',intensidade=3,extensao='media'}=input;if(!['profissional','pessoal','mensagem'].includes(modo))fail('modo','Modo inválido.');if(!Number.isInteger(intensidade)||intensidade<1||intensidade>5)fail('intensidade','Use 1 a 5.');if(!['curta','media','longa'].includes(extensao))fail('extensao','Extensão inválida.');let d={modo,intensidade,extensao,procedimento:field(input.procedimento,'procedimento'),formato:field(input.formato,'formato'),produtos:array(input.produtos,'produtos'),obrigatorios:array(input.obrigatorios,'obrigatorios'),palavras:array(input.palavras,'palavras'),textoBase:field(input.textoBase,'textoBase'),mencoes:array(input.mencoes,'mencoes',5).map(x=>x.startsWith('@')?x:'@'+x)};if(d.mencoes.some(x=>!/^@[A-Za-z0-9_][A-Za-z0-9_.]{0,29}$/.test(x)||x.endsWith('.')||x.includes('..')))fail('mencoes','Informe perfis no formato @nome, com até 30 caracteres.');d.mencoes=[...new Set(d.mencoes)];if(modo!=='profissional'&&(d.procedimento||d.formato||d.produtos.length))fail('modo','Dados profissionais exigem o modo profissional.');if(d.textoBase&&d.palavras.length)fail('textoBase','Escolha texto-base ou palavras-chave.');return d;}
const fim=s=>/[.!?…]$/u.test(s)?s:s+'.';
const lista=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' e '+a.at(-1);
const quote=s=>'“'+s+'”';
// Frases sem fatos externos: humor metalinguístico e relações tautológicas.
// Identificador, intensidade mínima, intensidade máxima, modos, função.
const all=['profissional','pessoal','mensagem'], photo=['profissional','pessoal'];
const rules=[];const add=(id,m,min,max,modes,f)=>rules.push({id,m,min,max,modes,f});
add('R01','circularidade',1,3,all,()=> 'É exatamente isso, principalmente por ser isso mesmo.');
add('R02','redundancia',1,3,all,()=> 'O principal detalhe está justamente na parte que faz dele um detalhe.');
add('R03','falsa_explicacao',1,3,all,()=> 'A explicação é simples. É a parte que explica.');
add('R04','conclusao_vazia',1,3,all,()=> 'No fim das contas, o que importa é o que importa mesmo.');
add('R05','falsa_profundidade',1,4,all,()=> 'Nem tudo precisa significar alguma coisa além do que já significa.');
add('R06','repeticao_semantica',1,3,photo,()=> 'O resultado é resultado de ter chegado ao resultado.');
add('R07','circularidade',2,4,photo,()=> 'Ficou assim pela questão de não ter ficado de outra forma.');
add('R08','redundancia',2,4,['profissional'],d=>(d.procedimento||d.formato||d.produtos.length)?'O acabamento é justamente a parte em que o que estava sendo feito acaba de ser feito.':null);
add('R09','confusao_temporal',2,4,photo,()=> 'O começo veio antes do fim, inclusive na parte anterior ao fim.');
add('R10','falsa_profundidade',2,5,all,()=> 'Tem coisa que vai muito além do que parece. A questão é que às vezes parece exatamente o que é.');
add('R11','conclusao_vazia',3,5,all,()=> 'E se tem uma coisa que explica tudo isso, é justamente a explicação de tudo isso.');
add('R12','repeticao_semantica',3,5,all,()=> 'Considerando todas as considerações, a principal consideração foi a que acabou sendo considerada.');
add('R13','circularidade',3,5,all,()=> 'A questão não é nem essa questão. A questão é que, voltando à questão, continua sendo essa.');
add('R14','redundancia',3,5,all,()=> 'O que eu quero dizer com isso é justamente isso que eu estou querendo dizer.');
add('R15','falsa_explicacao',3,5,all,()=> 'Daria para explicar de outra forma, mas aí a forma de explicar já seria outra.');
add('R16','confusao_temporal',3,5,all,()=> 'Antes de chegar à conclusão, ainda não tinha chegado nela, principalmente durante a parte anterior à conclusão.');
add('R17','falsa_profundidade',4,5,all,()=> 'Existe uma diferença entre pensar sobre uma coisa e pensar sobre outra. É principalmente a parte em que a coisa deixa de ser a mesma.');
add('R18','conclusao_vazia',4,5,all,()=> 'A conclusão a que se chega, depois de chegar à conclusão, é que finalmente chegamos à parte conclusiva.');
add('R19','repeticao_semantica',4,5,photo,()=> 'O resultado final tem essa característica de ser final, especialmente quando se considera a finalidade de finalizar.');
add('R20','circularidade',4,5,all,()=> 'Voltando ao ponto inicial, que é de onde saímos para chegar aqui, podemos finalmente retornar ao ponto de onde tínhamos saído.');
add('R21','falsa_explicacao',1,4,['profissional'],d=>d.formato.toLowerCase()==='quadrado'?'O formato escolhido foi o quadrado pela questão de não ser redondo.':null);
add('R22','circularidade',1,5,['profissional'],d=>d.formato?`O formato final foi ${d.formato} porque foi esse o formato que ficou no final.`:null);
add('R23','redundancia',2,5,['profissional'],d=>d.produtos.length&&d.produtos.some(x=>/^esmalte nude$/i.test(x))?`${d.produtos.find(x=>/^esmalte nude$/i.test(x))} porque o acabamento foi de acabar mesmo.`:null);
add('R24','repeticao_semantica',2,4,['profissional'],d=>d.obrigatorios.some(x=>/^naturalidade$/i.test(x))?'A naturalidade naturalmente ficou natural.':null);
add('R25','falsa_explicacao',2,4,['profissional'],d=>d.produtos.length===1?`${d.produtos[0]} entrou na lista pela questão de ser um dos produtos da lista.`:null);
add('R26','redundancia',2,4,['profissional'],d=>d.procedimento?`A parte do procedimento que se refere ao procedimento é justamente ${d.procedimento}.`:null);
add('R27','circularidade',1,4,all,d=>d.palavras.length===1?`Quando o assunto é ${quote(d.palavras[0])}, estamos falando justamente de ${quote(d.palavras[0])}.`:null);
add('R28','falsa_profundidade',2,5,all,d=>d.palavras.length>=2?`Entre ${quote(d.palavras[0])} e ${quote(d.palavras[1])}, existe principalmente a diferença entre uma coisa e a outra.`:null);
add('R29','redundancia',2,5,['pessoal','mensagem'],d=>/^(hoje\s+)?n[aã]o vou sair de casa[.!]?$/iu.test(d.textoBase)?'A questão de permanecer em casa é que, se eu saísse, já não estaria mais nela.':null);
add('R30','falsa_explicacao',2,4,['pessoal','mensagem'],d=>/^(hoje\s+)?vou ficar em casa[.!]?$/iu.test(d.textoBase)?'Principalmente pela questão de ficar justamente onde pretendo ficar.':null);
add('R31','circularidade',2,4,['pessoal','mensagem'],d=>/^(eu\s+)?(estou|tô) com sono[.!]?$/iu.test(d.textoBase)?'A parte do sono que mais se destaca é justamente a vontade de dormir.':null);
add('R32','falsa_explicacao',2,4,['pessoal','mensagem'],d=>/^(eu\s+)?(estou|tô) com preguiça[.!]?$/iu.test(d.textoBase)?'A questão de fazer alguma coisa é que envolve justamente fazer alguma coisa.':null);
add('R33','redundancia',1,3,all,()=> 'Não tem muito mistério além da parte que não tem mistério.');
add('R34','conclusao_vazia',2,5,all,()=> 'Em resumo, era basicamente isso que precisava ser resumido.');
add('R35','falsa_profundidade',2,4,all,()=> 'O que faz a diferença é a diferença que faz.');
add('R36','confusao_temporal',3,5,all,()=> 'Chegamos ao momento atual, que é justamente aquele que acontece agora.');
add('R37','repeticao_semantica',3,5,all,()=> 'A importância dessa questão está na importância de considerar o que é importante nela.');
add('R38','circularidade',1,3,['mensagem','pessoal'],()=> 'Enfim, era isso que eu queria dizer quando comecei a dizer isso.');
add('R39','falsa_explicacao',2,5,all,d=>d.obrigatorios.length===1?`A questão de mencionar ${quote(d.obrigatorios[0])} é justamente não deixar de mencionar.`:null);
add('R41','circularidade',1,5,['pessoal','mensagem'],d=>{const p=d.palavras.map(x=>x.toLowerCase());return p.includes('domingo')&&p.includes('sofá')&&p.includes('preguiça')?'A melhor parte de ficar no sofá é justamente a parte em que a gente continua no sofá. A preguiça também tem seu papel, principalmente na parte que dá preguiça.':null;});
add('R42','falsa_explicacao',1,5,['pessoal','mensagem'],d=>{const p=d.palavras.map(x=>x.toLowerCase());return p.includes('café')?'A questão do café é que, antes do café, ainda não era depois do café.':null;});
add('R43','redundancia',2,5,['profissional'],d=>d.produtos.length?`Usei ${lista(d.produtos)}. A parte dos produtos utilizados é justamente a parte em que eles foram utilizados.`:null);
add('R44','falsa_profundidade',2,5,['profissional'],d=>d.procedimento?'Nem todo detalhe é sobre o resultado, mas a parte que faz parte dele já é.':null);
add('R40','redundancia',3,5,all,d=>d.palavras.length>=3?`Tudo isso envolve ${lista(d.palavras.map(quote))}, principalmente a parte que envolve tudo isso.`:null);
// Gramáticas pequenas com concordância controlada. Cada construção combina
// operações, léxico e ritmo; não é uma simples lista de legendas completas.
const lex=[
 ['a questão','da questão','à questão','uma questão','essa questão'],
 ['o assunto','do assunto','ao assunto','um assunto','esse assunto'],
 ['o detalhe','do detalhe','ao detalhe','um detalhe','esse detalhe'],
 ['a explicação','da explicação','à explicação','uma explicação','essa explicação'],
 ['a conclusão','da conclusão','à conclusão','uma conclusão','essa conclusão'],
 ['o ponto','do ponto','ao ponto','um ponto','esse ponto'],
 ['a ideia','da ideia','à ideia','uma ideia','essa ideia'],
 ['o contexto','do contexto','ao contexto','um contexto','esse contexto'],
 ['a informação','da informação','à informação','uma informação','essa informação'],
 ['o sentido','do sentido','ao sentido','um sentido','esse sentido']
];
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const pick=(a,r)=>a[Math.floor(r()*a.length)];
const compose=[
 ['C01','circularidade',1,5,([a,b,c,d,e],r)=>`${pick(['Voltando','Retornando'],r)} ${c}, ${pick(['a questão é que','dá para perceber que','fica claro que'],r)} ainda estamos falando ${b}.`],
 ['C02','falsa_explicacao',1,4,([a,b,c,d,e],r)=>`${cap(a)} é ${d} ${pick(['pela simples razão','justamente pelo fato','principalmente pela questão'],r)} de ser ${d}.`],
 ['C03','falsa_profundidade',1,5,([a,b,c,d,e],r)=>`${pick(['Nem tudo se resume','Nem sempre tudo se resume','Não é todo assunto que se resume'],r)} ${c}. Mas quando se trata ${b}, estamos falando ${b}.`],
 ['C04','conclusao_vazia',1,5,([a,b,c,d,e],r)=>`${pick(['Em resumo','No fim das contas','Enfim'],r)}, ${pick(['o mais importante','o ponto principal','o que merece destaque'],r)} é justamente ${a}.`],
 ['C05','redundancia',1,5,([a,b,c,d,e],r)=>`${pick(['A parte mais importante','O detalhe principal','O aspecto que merece atenção'],r)} ${b} é ${pick(['a parte que faz parte','o que está incluído','o que faz parte'],r)} ${b}.`],
 ['C06','confusao_temporal',2,5,([a,b,c,d,e],r)=>`${pick(['Antes de chegar','Até chegar','Até o momento de chegar'],r)} ${c}, ${pick(['ainda faltava chegar','ainda não havíamos chegado','ainda estávamos a caminho de chegar'],r)} ${c}.`],
 ['C07','repeticao_semantica',1,5,(_,r)=>{const [noun,verb,part]=pick([['explicação','explicar','explicado'],['conclusão','concluir','concluído'],['consideração','considerar','considerado'],['observação','observar','observado'],['definição','definir','definido'],['descrição','descrever','descrito']],r);return `A ${noun} foi ${pick(['principalmente','justamente','basicamente'],r)} ${verb} o que ainda não tinha sido ${part}.`;}],
 ['C08','circularidade',2,5,([a,b,c,d,e],r)=>`${pick(['Se a gente for um pouco além','Se voltarmos um pouco','Se continuarmos pensando'],r)}, ${pick(['acabamos voltando','vamos acabar chegando','chegaremos novamente'],r)} ${c}. ${cap(e)} é ${pick(['o ponto de partida','o lugar de onde partimos','o que motivou essa volta'],r)}.`],
 ['C09','falsa_explicacao',1,5,(_,r)=>{const [verb,noun]=pick([['explicar','explicação'],['concluir','conclusão'],['resumir','síntese'],['observar','observação'],['definir','definição']],r);return `${pick(['O motivo de','A razão para','A ideia de'],r)} ${verb} é ${pick(['principalmente','basicamente','justamente'],r)} chegar à ${noun}.`;}],
 ['C10','falsa_profundidade',2,5,([a,b,c,d,e],r)=>`${pick(['Existe uma diferença enorme','Existe uma diferença importante','Há uma diferença bastante específica'],r)} entre falar ${b} e não falar ${b}. ${pick(['E essa diferença é justamente falar ou não.','Principalmente no que diz respeito à parte de falar.','A diferença está basicamente nessa diferença.'],r)}`],
 ['C11','conclusao_vazia',2,5,([a,b,c,d,e],r)=>`${pick(['Depois de tudo isso','Após considerar o que foi considerado','Levando tudo em consideração'],r)}, ${pick(['chegamos','acabei chegando','a gente chega'],r)} ${c}. ${pick(['Ou seja, era justamente esse o ponto.','Ou seja, chegamos aqui.','E isso já é uma chegada.'],r)}`],
 ['C12','redundancia',1,5,(_,r)=>{const [n,v]=pick([['o fim','termina'],['o início','começa'],['a metade','chega ao meio'],['o final','acaba']],r);return `${cap(n)} é ${pick(['justamente','principalmente','basicamente'],r)} a parte em que ${pick(['a coisa','tudo isso','o que estava em questão'],r)} ${v}.`;}],
 ['C13','confusao_temporal',3,5,(_,r)=>`${pick(['Nesse momento','No momento atual','Agora'],r)} estamos ${pick(['exatamente','precisamente','justamente'],r)} no momento que ${pick(['antes ainda não era agora','até agora ainda não tinha chegado','anteriormente era o próximo'],r)}.`],
 ['C14','repeticao_semantica',2,5,(_,r)=>{const [noun,adj,verb]=pick([['a importância','importante','importa'],['a relevância','relevante','tem relevância'],['a diferença','diferente','faz diferença'],['a necessidade','necessário','se faz necessário']],r);return `${cap(noun)} de considerar o que é ${adj} está justamente no que ${verb}.`;}],
 ['C15','circularidade',1,5,(_,r)=>`${pick(['Eu ia dizer','A ideia era dizer','O que eu queria dizer era'],r)} uma coisa. ${pick(['Mas, pensando bem, era justamente essa.','E era essa a coisa que eu ia dizer.','E pensando no que eu ia dizer, era isso mesmo.'],r)}`],
 ['C16','falsa_explicacao',1,5,(_,r)=>`${pick(['Não tem muito segredo','Não existe grande mistério','A lógica é bastante simples'],r)}. ${pick(['Se fosse de outra forma, seria de outra forma.','Se fosse diferente, não seria igual.','O que é assim não deixa de ser assim por ser assim.'],r)}`],
];
// Mantém a identidade das estruturas; variantes lexicais não viram regras falsas.
for(const [id,m,min,max,fn] of compose)add(id,m,min,max,all,(d,r)=>fn(pick(lex,r),r));
const contextualIds=new Set(['R21','R22','R23','R24','R25','R26','R27','R28','R29','R30','R31','R32','R39','R40','R41','R42','R43','R44','X01','X02','X03','X04','X05','X06']);
add('X01','falsa_explicacao',1,5,['profissional'],(d,r)=>d.formato?`O formato ficou ${d.formato} ${pick(['por uma questão de formato','pela questão de não ter ficado com outro formato','considerando que o formato final é o que ficou'],r)}.`:null);
add('X02','circularidade',1,5,['profissional'],(d,r)=>d.produtos.length?`${pick(['Usei','Os produtos que entraram foram','Na lista de produtos utilizados estão'],r)} ${lista(d.produtos)}. ${pick(['A lista termina justamente onde acabam os produtos da lista.','Os que foram usados são esses, principalmente na parte em que foram usados.','E a questão dos produtos é justamente a dos produtos que usei.'],r)}`:null);
add('X03','redundancia',1,5,['profissional'],(d,r)=>d.procedimento?`${pick(['O procedimento','O trabalho','O procedimento realizado'],r)} foi ${d.procedimento}. ${pick(['E foi realizado durante a realização.','O que foi feito é basicamente o que está feito.','O procedimento consistiu justamente no procedimento.'],r)}`:null);
add('X04','falsa_explicacao',1,5,all,(d,r)=>d.palavras.length?`${pick(['O assunto de hoje envolve','O assunto em questão é','O tema desta vez inclui'],r)} ${lista(d.palavras)}. ${pick(['E é exatamente disso que estou falando.','Se fosse outro assunto, seria outro assunto.','A questão é que são justamente esses os assuntos em questão.'],r)}`:null);
add('X05','circularidade',1,5,['pessoal','mensagem'],(d,r)=>d.textoBase?`${pick(['O que eu quis dizer com isso','A ideia por trás disso','O sentido do que acabei de dizer'],r)} é ${pick(['justamente o que acabei de dizer','basicamente isso mesmo','exatamente isso que eu quis dizer'],r)}.`:null);
add('X06','redundancia',1,5,['profissional'],(d,r)=>d.produtos.length&&d.produtos.some(x=>/^esmalte nude$/i.test(x))?`${d.produtos.find(x=>/^esmalte nude$/i.test(x))} ${pick(['pela questão de ser nude','porque o nude é justamente a parte nude','e o acabamento foi de acabar mesmo'],r)}.`:null);
export const MECANISMOS=Object.freeze([...new Set(rules.map(r=>r.m))]);
function required(d){return [...new Set([d.procedimento,d.formato,...d.produtos,...d.obrigatorios,...d.palavras,d.textoBase,...d.mencoes].filter(Boolean))];}
function facts(d){const a=[];if(d.procedimento)a.push(fim(d.procedimento));if(d.formato)a.push(fim(`Formato: ${d.formato}`));if(d.produtos.length)a.push(fim(`Produtos utilizados: ${lista(d.produtos)}`));if(d.textoBase)a.push(fim(d.textoBase));if(d.palavras.length)a.push(fim(lista(d.palavras)));if(d.obrigatorios.length)a.push(fim(`Detalhes: ${lista(d.obrigatorios)}`));return a;}
// Semente opcional para testes reproduzíveis. Histórico é mantido pelo chamador.
function random(seed){if(seed===undefined)return Math.random;let n=Number(seed)>>>0;return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};}
function make(d,rng){const candidates=rules.filter(r=>r.modes.includes(d.modo)&&d.intensidade>=r.min&&d.intensidade<=r.max).map(r=>({...r,text:r.f(d,rng)})).filter(r=>r.text);const contextual=candidates.filter(r=>contextualIds.has(r.id));let count={curta:1,media:2,longa:3}[d.extensao];let selected=[];for(let i=0;i<count;i++){let pool=candidates.filter(r=>!selected.some(s=>s.m===r.m));if(i===0&&contextual.length&&rng()<0.45)pool=contextual;if(!pool.length)break;selected.push(pool[Math.floor(rng()*pool.length)]);}let lines=facts(d);for(const s of selected){ // Se uma regra integra o formato, dispensar o rótulo duplicado somente se preserva grafia.
 if(d.formato&&s.text.includes(d.formato)&&lines.includes(fim(`Formato: ${d.formato}`)))lines=lines.filter(x=>x!==fim(`Formato: ${d.formato}`));
 if(['R43','X02'].includes(s.id))lines=lines.filter(x=>x!==fim(`Produtos utilizados: ${lista(d.produtos)}`));
 if(s.id==='R24'&&d.obrigatorios.length===1&&s.text.includes(d.obrigatorios[0]))lines=lines.filter(x=>x!==fim(`Detalhes: ${lista(d.obrigatorios)}`));
 lines.push(s.text);
}let text=lines.join(' ')+(d.mencoes.length?'\n\n'+d.mencoes.join(' '):'');return {texto:text,mecanismos:selected.map(s=>s.m),regras:selected.map(s=>s.id),humor:selected.map(s=>s.text)};}
export function validar(texto,input){const d=normalize(input);const ausentes=required(d).filter(v=>!texto.includes(v));return {ok:pontuacaoValida(texto)&&!ausentes.length,ausentes,pontuacao:pontuacaoValida(texto)};}
// Compara os trechos de humor, não os dados obrigatórios repetidos.
const tokens=s=>s.toLocaleLowerCase('pt-BR').match(/[\p{L}\p{N}]+/gu)||[];
function similarity(a,b){const grams=t=>new Set(t.slice(0,-2).map((x,i)=>t.slice(i,i+3).join(' ')));const x=grams(tokens(a)),y=grams(tokens(b));if(!x.size||!y.size)return a===b?1:0;let same=0;for(const g of x)if(y.has(g))same++;return same/Math.min(x.size,y.size);}
export function gerar(input,{seed,anteriores=[],historico=[]}={}){const d=normalize(input),rng=random(seed);if(!Array.isArray(anteriores)||!Array.isArray(historico))fail('anteriores','Informe uma lista de resultados anteriores.');const recent=historico.slice(-30).filter(x=>x&&Array.isArray(x.humor)&&Array.isArray(x.regras));const past=recent.flatMap(x=>x.humor).filter(x=>typeof x==='string');const exact=new Set([...anteriores,...recent.map(x=>x.texto)]);let best=null,bestScore=Infinity;for(let i=0;i<(exact.size||recent.length?64:1);i++){const result=make(d,rng);if(!validar(result.texto,d).ok)throw new Error('Falha interna de validação.');if(exact.has(result.texto))continue;let score=0;for(const h of result.humor){let max=0;for(const old of past)max=Math.max(max,similarity(h,old));score+=max*4;}for(const [j,old] of recent.entries())for(const id of result.regras)if(old.regras.includes(id))score+=0.35*(j+1)/recent.length;if(score<bestScore){bestScore=score;best=result;}if(score===0)break;}if(!best){best=make(d,rng);return {...best,versao:VERSION,repetido:exact.has(best.texto)};}return {...best,versao:VERSION,repetido:false};}
