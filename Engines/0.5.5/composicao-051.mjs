// Composição por papéis factuais, relações e posições retóricas. Nenhum nome de marca
// ou intenção é inferido. As afirmações de uso vêm exclusivamente dos campos selecionados.
import {unir,fim} from './contextos.mjs';
import {contas,incluiLiteral} from './entrada.mjs';
const pick=(a,r)=>a[Math.floor(r()*a.length)];
const norm=s=>s.normalize('NFC').toLocaleLowerCase('pt-BR').trim();
const deaccent=s=>norm(s).normalize('NFD').replace(/\p{M}/gu,'');
const min=s=>s? s[0].toLocaleLowerCase('pt-BR')+s.slice(1):s;
const semPonto=s=>s.replace(/[.]$/u,'');
const shapes=['quadrado','oval','redondo','amendoado','bailarina','stiletto'];
const simples=s=>!!s&&!/[.!?;\n\r]/u.test(s)&&s.length<=160;
const nameSafe=s=>simples(s)&&! /^(?:não|sem|talvez|se)\b/iu.test(s);
const junta=(...p)=>p.flat().filter(Boolean).join(' ');
function encerrar(texto,d){
 const presentes=new Set(contas(texto));
 const faltam=d.mencoes.filter(m=>!presentes.has(m));
 return texto+(faltam.length?'\n\n'+faltam.join(' '):'');
}
function componentes(d,r){
 const p=unir(d.produtos);
 const forma=d.formato&&pick([
  'O formato ficou '+d.formato+'.',
  'O formato escolhido foi '+d.formato+'.',
  'Desta vez, o formato é '+d.formato+'.',
  'Quanto ao formato, ficou '+d.formato+'.'
 ],r);
 const proc=d.procedimento&&pick([
  'O procedimento foi '+d.procedimento+'.',
  'Neste trabalho, fiz '+d.procedimento+'.',
  'De procedimento, foi '+d.procedimento+'.',
  'Aqui foi '+d.procedimento+'.'
 ],r);
 const produtos=p&&pick([
  'Usei '+p+'.',
  'Pra este trabalho, usei '+p+'.',
  'Neste caso, os produtos que usei foram '+p+'.',
  'O que usei aqui: '+p+'.',
  'De produtos, usei '+p+'.',
  'Pra fazer esse trabalho, utilizei '+p+'.'
 ],r);
 return {forma,proc,produtos,p};
}
// Carefully paired facts/ideas. The speaker does not claim a particular person selected
// the shape or that a product has properties merely because its name contains a word.
export function planosCompostos(d){
 const f=d.formato,p=unir(d.produtos),proc=d.procedimento;
 const validF=nameSafe(f), validP=d.produtos.length&&d.produtos.every(nameSafe);
 const sf=deaccent(f),nude=d.produtos.some(x=>['nude','esmalte nude','esmalte em gel nude'].includes(deaccent(x)));
 const a=[];
 const add=(id,m,tema,curta,media,longa,ordem,abertura)=>a.push({id,ideia:'composicao:'+id,m,tema,curta,media,longa,ordem,abertura,forte:true,composto:true});
 // A supplied combined shape/effect can support a direct contrast without
 // inventing colours or claims about the client. The exact text is preserved.
 const esfumado=[...d.palavras,...d.obrigatorios].find(v=>/^(?:unha )?quadrada com esfumado$/iu.test(v));
 if(esfumado){
  const v=esfumado;
  add('esfumado_limites','contraste','quadrado','É curioso essa questão dos limites. Uma unha '+(v.startsWith('unha ')?v.slice(5):v)+' pode ter cantos definidos e deixar a cor sem saber direito onde uma acaba e a outra começa.','A geometria resolveu a parte dos cantos. A cor pode cuidar da parte dela.','Cada uma com os seus limites, quando for o caso de ter limite. ',[],'humor');
  add('esfumado_cantos','personificacao','quadrado','O quadrado é bem decidido quanto aos cantos. Aqui ficou '+v+'. A transição da cor não precisa ser tão decidida quanto a geometria.','De certa forma, cada coisa ficou responsável por uma parte.','E a cor não precisa fazer um curso de geometria por causa disso.',[],'forma');
  add('esfumado_fecho','ressalva','quadrado','O interessante de fazer uma coisa com cantos é que os cantos podem continuar bem definidos sem exigir a mesma coisa da cor.','O esfumado não precisa ter a mesma opinião do quadrado.','Por isso achei interessante essa combinação: '+v+'.',[],'humor');
 }
 if(validF){
  add('autoria_formato','falsa_explicacao',sf,
   'O formato escolhido foi '+f+'. Agora, quem teve a ideia de escolher esse formato é uma questão que não interfere muito no fato de ele ter sido escolhido.',
   'O formato não precisa saber de quem foi a ideia pra continuar sendo '+f+'.',
   'É uma diferença entre a origem da escolha e a forma que a escolha acabou tendo.',
   ['forma'],'escolha');
  add('pergunta_formato','circularidade',sf,
   'Por que o formato foi '+f+'? A explicação mais objetiva é que, se fosse outro, a resposta pra essa pergunta já seria outra.',
   'E aí a explicação seria muito boa, só que seria a explicação de outro formato.',
   'O formato continua sendo o assunto principal dessa questão de formato.',
   ['forma'],'pergunta');
  if(shapes.includes(sf)){
   const artigo=sf==='bailarina'?'a':'o';
   add('forma_conclusao','ressalva',sf,
    'A questão do formato é que dá pra discutir a escolha por bastante tempo e, no final da discussão, o formato continua '+f+'.',
    'A discussão pode até mudar de direção sem que a unha precise mudar de forma.',
    'O que muda no raciocínio não necessariamente muda no contorno.',
    ['forma'],'humor');
  }
 }
 if(validP){
  add('produto_criterio','falsa_explicacao','produtos',
   'Pra falar dos produtos, existe um critério bastante rigoroso: eu usei '+p+'. A lista pode parar por aí sem precisar virar uma lista de possibilidades.',
   'A lista do que eu usei não precisa conter todos os produtos que eu poderia ter usado.',
   'A existência dos outros produtos pode continuar perfeitamente independente desta lista.',
   ['produtos'],'humor');
  add('produto_escolha','paradoxo','produtos',
   'Usei '+p+'. Existe uma diferença entre poder usar e usar, e o mais importante dessa diferença é a parte em que uma das duas coisas realmente aconteceu.',
   'A possibilidade, por enquanto, pode continuar sendo só possibilidade.',
   'Não é necessário utilizar tudo que existe só pra provar que existe.',
   ['produtos'],'produto');
 }
 if(validF&&validP){
  add('escolha_sem_autoria','falsa_explicacao',sf,
   'Usei '+p+' e o formato escolhido foi '+f+'. Quem sugeriu o formato já é outra questão. O formato não precisa saber de quem foi a ideia pra ter sido escolhido.',
   'É uma diferença entre a escolha e a autoria da escolha, que não são exatamente o mesmo formato de informação.',
   'O formato em si continua resolvido, independentemente da discussão sobre a origem da ideia.',
   ['produtos','forma'],'produto');
  add('forma_produto','comparacao',sf,
   'O formato ficou '+f+', e usei '+p+'. Uma coisa é o formato do resultado e outra coisa é o que eu usei pra fazer o resultado ter o formato que teve.',
   'A cor, quando informada, também não precisa responder pela geometria da unha.',
   'Cada informação pode cuidar da parte da questão que diz respeito a ela.',
   ['forma','produtos'],'forma');
  add('duas_perguntas','ressalva',sf,
   'Se a pergunta for qual foi o formato, a resposta é '+f+'. Se for o que eu usei, a resposta é '+p+'. Se for a mesma pergunta duas vezes, já temos uma questão sobre as perguntas.',
   'É importante distinguir a pergunta sobre a forma da pergunta sobre o que foi utilizado.',
   'Não que as duas informações precisem ficar separadas, mas elas também não precisam virar uma informação só.',
   ['forma','produtos'],'pergunta');
  if(sf==='quadrado'&&nude){
   add('cor_e_cantos','personificacao','nude',
    'Usei '+p+' no formato '+f+'. A cor pode tranquilamente ficar responsável pela discrição sem precisar desenvolver nenhuma competência na área dos cantos.',
    'Até porque a questão dos cantos já está contemplada pela geometria.',
    'A cor e o formato não precisam disputar o mesmo cargo.',
    ['produtos','forma'],'produto');
   add('cantos_e_cor','jogo_palavras','quadrado',
    'O formato ficou '+f+' e usei '+p+'. É interessante como o quadrado pode ter canto sem que a cor precise ficar num canto.',
    'A palavra canto, dependendo da questão, tem responsabilidades um pouco diferentes.',
    'Nesse caso, a geometria não precisa organizar onde a cor vai se sentar.',
    ['forma','produtos'],'forma');
   add('nude_em_quadrado','paradoxo','nude',
    'A discrição é uma função que o nude pode exercer muito bem sem interferir no formato. Usei '+p+' e o formato ficou '+f+', até porque uma cor discreta não precisa fazer os cantos desaparecerem.',
    'Se a discrição chegasse ao ponto de esconder o formato, já seria uma outra questão de visibilidade.',
    'O formato pode continuar visível mesmo quando a cor chama pouca atenção.',
    ['produtos','forma'],'humor');
  }
 }
 if(nameSafe(proc)&&validP){
  add('procedimento_produto','falsa_explicacao','produtos',
   'Pra fazer '+proc+', usei '+p+'. O que eu usei faz parte do que eu fiz, embora saber o que eu usei não seja exatamente a mesma coisa que saber tudo que eu fiz.',
   'São duas informações bastante próximas sem precisar ser a mesma informação.',
   'Uma diz respeito ao procedimento e a outra aos produtos que participaram dele.',
   ['proc','produtos'],'procedimento');
 }
 if(nameSafe(proc)&&validF){
  add('procedimento_formato','comparacao',sf,
   'Fiz '+proc+' e o formato ficou '+f+'. É curioso como a informação de qual procedimento eu fiz não precisa ter a mesma forma da informação sobre o formato.',
   'O formato é uma informação do resultado, não uma obrigação geométrica da explicação.',
   'O assunto pode dar voltas sem que o formato tenha que dar volta junto.',
   ['proc','forma'],'procedimento');
 }
 return a;
}
const deriva=[
 'Só que antes de chegar nessa questão já tinha uma questão que, antes da anterior, ainda não era a questão que vinha depois.',
 'E considerando a parte considerada, a consideração anterior ainda não tinha chegado na parte em que seria considerada.',
 'A conclusão disso tudo é justamente a parte que, até chegar à conclusão, ainda não era a parte conclusiva.',
 'Existe uma relação entre essa relação e aquela parte que, em relação à primeira, ainda estava em relação à segunda.',
 'O que eu queria dizer era justamente a questão que, quando fui dizer, já estava na parte de dizer aquilo que eu ia dizer.'
];
const anti=[
 'E é basicamente nessa parte que a questão fica na parte em que ficou.',
 'Até porque o principal dessa questão é justamente a importância de qual parte era a principal.',
 'Então chegamos àquilo que, dentro dessa questão, era o que estávamos chegando.',
 'A parte que ficou pra depois ficou justamente na parte que ainda estava por vir.'
];
export function humorComposto(p,d,r){
 // The base sentence is already factually grounded. Different levels vary the
 // closure, not the spelling or contents of the original facts.
 let blocos=[p.curta],estrutura;
 if(d.nexo==='com_nexo'){
  estrutura='convergente';
  if(d.extensao!=='curta')blocos.push(p.media);
  if(d.extensao==='longa')blocos.push(p.longa);
 }else if(d.nexo==='medio'){
  estrutura='digressao_com_retorno';
  if(d.extensao==='curta')blocos=[p.curta,p.media];
  else blocos.push(p.media,pick(deriva,r),p.longa);
  if(d.extensao==='longa')blocos.push('O que não muda necessariamente a questão de onde tudo isso começou.');
 }else{
  estrutura='deriva_semantica';
  // Preserve supplied facts, but don't spend half a short caption on a coherent
  // punchline; take just the factual opening, then drift deliberately.
  const primeiro=p.curta.match(/^[^.?!]+[.?!]/u)?.[0];
  if(primeiro&&p.ordem.every(k=>k==='forma'?incluiLiteral(primeiro,d.formato):k==='produtos'?d.produtos.every(v=>incluiLiteral(primeiro,v)):incluiLiteral(primeiro,d.procedimento)))blocos=[primeiro];
  blocos.push(pick(deriva,r));
  if(d.extensao!=='curta')blocos.push(pick(deriva,r));
  if(d.extensao==='longa')blocos.push(pick(deriva,r),pick(anti,r));
  if(d.extensao!=='longa')blocos.push(pick(anti,r));
 }
 blocos=[...new Set(blocos)];
 return {humor:blocos,estrutura,mecanismos:[p.m],regras:blocos.map((_,i)=>estrutura+':'+i)};
}
// A single composition pass: rhetorical opening, ordering of remaining roles,
// insertion of optional facts, and checks of all original literals by caller.
export function compor(d,h,p,r){
 const c=componentes(d,r),blocos=[...h.humor];
 const disponiveis=['proc','forma','produtos'].filter(k=>c[k]);
 let body,abertura,integracao=0,ordem=[];
 if(p.composto){
  const usados=new Set(p.ordem);
  const faltam=disponiveis.filter(k=>!usados.has(k));
  const first=blocos.shift();
  const meio=faltam.map(k=>c[k]);
  body=junta(first,meio,blocos);
  ordem=[...p.ordem,...faltam];abertura=p.abertura;integracao=p.ordem.length;
 }else{
  const tema=p.tema,shape=deaccent(d.formato);
  const h0=blocos.shift(),rest=blocos;
  const elegiveis=['humor','intercalado',...disponiveis];
  // No bare "Formato X. Usei Y." prefix. An opening is independently chosen.
  if(c.forma&&shapes.includes(shape)&&tema===shape&&nameSafe(d.formato))elegiveis.push('forma_fundida','forma_fundida');
  if(c.produtos&&d.produtos.every(nameSafe))elegiveis.push('produto_fundido');
  if(c.proc&&nameSafe(d.procedimento))elegiveis.push('procedimento_fundido');
  const via=pick(elegiveis,r);
  const embaralhar=xs=>{const a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  const outros=k=>embaralhar(disponiveis.filter(x=>x!==k));
  if(via==='forma_fundida'){
   const pat=new RegExp('^(?:O|A|No|Na) '+shape+'(?=[, ]|$)','iu');
   let frase;
   if(pat.test(h0)&&/^(No|Na) /iu.test(h0))frase='Neste formato '+d.formato+h0.replace(pat,'');
   else if(pat.test(h0))frase='O formato '+d.formato+h0.replace(pat,'');
   else frase='O formato ficou '+d.formato+', e '+min(h0);
   // If the generated text begins "O quadrado..." the combined noun phrase
   // remains the specific declared format of this work.
   const tail=outros('forma');body=junta(frase,tail.map(k=>c[k]),rest);
   abertura='forma_fundida';ordem=['forma',...tail];integracao=1;
  }else if(via==='produto_fundido'){
   const tail=outros('produtos');body=junta('Usei '+c.p+', e '+min(h0),tail.map(k=>c[k]),rest);
   abertura='produto_fundido';ordem=['produtos',...tail];integracao=1;
  }else if(via==='procedimento_fundido'){
   const tail=outros('proc');body=junta('Fiz '+d.procedimento+', e '+min(h0),tail.map(k=>c[k]),rest);
   abertura='procedimento_fundido';ordem=['proc',...tail];integracao=1;
  }else if(disponiveis.includes(via)){
   const tail=outros(via);
   body=junta(c[via],h0,tail.map(k=>c[k]),rest);
   abertura=via==='proc'?'procedimento':via==='produtos'?'produto':'forma';ordem=[via,...tail];
  }else{
   ordem=embaralhar(disponiveis);
   if(via==='intercalado'&&ordem.length){
    body=junta(c[ordem[0]],h0,ordem.slice(1).map(k=>c[k]),rest);
    abertura=ordem[0]==='proc'?'procedimento':ordem[0]==='produtos'?'produto':'forma';
   }else{
    body=junta(h0,ordem.map(k=>c[k]),rest);abertura='humor';
   }
  }
 }
 if(d.textoBase)body=junta(fim(d.textoBase),body);
 const texto=encerrar(body,d);
 return {texto,abertura:d.textoBase?'texto_base':abertura,integracao,ordemFatos:ordem.join('>'),composicao:(d.textoBase?'base:':'')+abertura+':'+ordem.join('>')};
}
