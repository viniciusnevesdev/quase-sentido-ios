import {preparar,verificar,EntradaInvalida,contas,incluiLiteral} from './entrada.mjs';
import {continuar} from './desdobramentos.mjs';
import {enunciados} from './enunciados.mjs';
import {comporOperacoes} from './operacoes.mjs';
import {contextos,unir,fim} from './contextos.mjs';
import {relacoes,realizar} from './gramatica.mjs';
export {validar,pontuacaoValida,EntradaInvalida} from './entrada.mjs';
export {MECANISMOS} from './gramatica.mjs';
import {planosContextuais,contextualizarPlano} from './contextual.mjs';
import {gerar as gerarLegado} from './motor-legado.mjs';
export const VERSION='0.4.0';
function sorteio(seed) {
  if(seed===undefined) return Math.random;
  if(!Number.isSafeInteger(seed))throw new EntradaInvalida('seed','Informe uma semente inteira.');
  let n=seed>>>0;
  return ()=>{n=(n+0x6D2B79F5)>>>0;let x=Math.imul(n^(n>>>15),1|n);x^=x+Math.imul(x^(x>>>7),61|x);return ((x^(x>>>14))>>>0)/4294967296;};
}
const escolher=(a,r)=>a[Math.floor(r()*a.length)];
function linhas(d, focos, f, rng, incorporado, humor) {
  // Fatos são inseridos por identidade de campo, nunca por substring de uma piada.
  const partes=new Map(focos.map(x=>[x.id,x.linha]));
  if(incorporado)partes.delete(incorporado);
  if(d.produtos.length && d.procedimento && partes.has('produtos') && partes.has('procedimento') && rng()<0.75){
    const frase='Para o procedimento “'+d.procedimento+'”, usei '+unir(d.produtos)+'.';
    partes.delete('produtos');partes.delete('procedimento');
    partes.set(['produtos','procedimento'].includes(f.id)?f.id:'trabalho',frase);
  }
  partes.delete('termos');
  const base=partes.get('base'), foco=partes.get(f.id);
  partes.delete('base');partes.delete(f.id);
  const fatos=[f.id==='base'?'':base,...partes.values(),foco].filter(Boolean).join(' ');
  const cobertos=fatos+' '+humor.join(' ');
  const faltam=d.obrigatorios.filter(t=>!incluiLiteral(cobertos,t));
  if(!faltam.length)return fatos;
  const frases=faltam.filter(t=>/[.!?…]$/u.test(t)||t.split(/\s+/u).length>=4);
  const termos=faltam.filter(t=>!frases.includes(t)).map(t=>'“'+t+'”');
  const curtos=faltam.filter(t=>!frases.includes(t));
  const conhecidos=[],livres=[];
  for(const t of curtos){
    const k=t.toLocaleLowerCase('pt-BR');
    if(d.modo==='profissional' && k==='acabamento')conhecidos.push('O '+t+' tem muito a ver com a parte de acabar.');
    else if(d.modo==='profissional' && k==='naturalidade')conhecidos.push('A questão da '+t+' é justamente a parte natural da questão.');
    else livres.push(t);
  }
  const entrada=[...conhecidos,livres.length?'Detalhes: '+unir(livres)+'.':''].filter(Boolean).join(' ');
  return [fatos,...frases.map(fim),entrada].filter(Boolean).join(' ');
}
// Cada continuação retoma a operação anterior; não sorteia uma segunda legenda independente.
const pontes={
  falsa_explicacao:['Se eu mudar o motivo agora, a explicação precisa começar de novo.','Eu podia explicar o porquê desse porquê. Aí eram dois.'],
  circularidade:['Eu ia seguir daqui, mas daqui eu já tinha saído.','No caminho de volta deu pra reconhecer a ida.'],
  confusao_temporal:['Quando eu comecei a dizer isso, essa última parte ainda era futuro.','Antes de eu escrever “antes”, a ordem parecia mais fácil.'],
  conclusao_vazia:['Eu tinha mais uma conclusão. Ficou pra depois do fim.','Se eu acrescentar só mais uma coisa, preciso achar outro fim.'],
  falsa_profundidade:['Fui um pouco mais fundo. Lá embaixo eu continuava pensando a mesma coisa.','Por esse ângulo até parece outra ideia. De frente é a mesma.'],
  repeticao_semantica:['Eu ia escolher outra palavra, mas aí a palavra repetida ficava sem repetição.','Li de novo pra ver se repetia. Repetiu na leitura.'],
  redundancia:['Dava pra economizar essa frase inteira. Principalmente se eu não tivesse escrito.','A segunda explicação tem a vantagem de vir com a primeira já explicada.']
};
const mecanismoPonte={falsa_explicacao:'redundancia',circularidade:'confusao_temporal',confusao_temporal:'circularidade',conclusao_vazia:'confusao_temporal',falsa_profundidade:'circularidade',repeticao_semantica:'redundancia',redundancia:'repeticao_semantica'};
const mecanismoFecho={falsa_explicacao:'circularidade',circularidade:'conclusao_vazia',confusao_temporal:'conclusao_vazia',conclusao_vazia:'circularidade',falsa_profundidade:'redundancia',repeticao_semantica:'circularidade',redundancia:'conclusao_vazia'};
const remates={
  falsa_explicacao:['Deixei o segundo motivo pra quando o primeiro precisar de companhia.','Por enquanto a explicação se explica sozinha.'],
  circularidade:['Cheguei. Pelo ponto de partida, cheguei.','Se eu voltar mais uma vez, já sei de onde vou sair.'],
  confusao_temporal:['Agora já deu tempo de virar antes.','Essa parte ficou pro fim porque na hora do começo ela ainda não estava escrita.'],
  conclusao_vazia:['Vou parar por aqui enquanto aqui ainda é o fim.','A última palavra sobre isso vai ser esta.'],
  falsa_profundidade:['Pra ir além disso eu precisava passar daqui.','Olhando bem de perto, a distância diminui bastante.'],
  repeticao_semantica:['Em outras palavras eu até diria, mas aí seriam outras palavras.','A última vez que eu disse isso foi uma frase atrás.'],
  redundancia:['Deixei as duas versões. Assim dá pra ver que eram duas.','Encurtei o resto até ele virar justamente o resto que faltou.']
};
function montarContexto(d,focos,f,r,rng){
  const {blocos,mecanismos,regras,forma}=contextualizarPlano(r,d.intensidade,d.extensao,rng);
    const corpo=[linhas(d,focos,f,rng,r.incorpora,blocos),...blocos].filter(Boolean).join(' ');
    const existentes=new Set(contas(corpo)), mencoes=d.mencoes.filter(x=>!existentes.has(x));
    const texto=corpo+(mencoes.length?'\n\n'+mencoes.join(' '):'');
    return {texto,humor:blocos,mecanismos,regras,ideia:r.ideia,estrutura:forma,foco:f.id,contextual:true,origem:'contexto_real',versao:VERSION};
}
function montar(d,focos,planos,rng,alvoForcado=null){
  const ricos=focos.filter(f=>planos.get(f).contextual.length);
  const dirigidos=alvoForcado?ricos.flatMap(f=>planos.get(f).contextual.filter(r=>r.ideia===alvoForcado).map(r=>({f,r}))):[];
  const escolhido=dirigidos.length?escolher(dirigidos,rng):null;
  const f=escolhido?.f??escolher(ricos.length && rng()<0.50?ricos:focos,rng), banco=planos.get(f);
  if(escolhido || (banco.contextual.length && rng()<0.55)){
    const r=escolhido?.r??escolher(banco.contextual,rng);
    return montarContexto(d,focos,f,r,rng);
  }
  const via=rng();
  const tipo=via<0.24 && banco.direto.length?'direto':via<0.45 && f.cenas.length?'cena':via<0.88?'predicado':'discurso';
  const r=escolher(banco[tipo],rng);
  const {principal,forma}=r.incorpora
    ? {principal:r.texto+(d.intensidade>=4?' '+r.volta:'')+(d.intensidade===5?' E pensar que eu ia deixar só a primeira parte.':''),forma:r.forma}
    : realizar(f,r,d.intensidade,rng);
  const blocos=[principal], mecanismos=[r.mecanismo], regras=[forma];
  if(d.extensao!=='curta' && rng()<0.68){
    const [m,forma,p]=continuar(r,f,escolher,rng,[r.mecanismo]);
    blocos.push(p); mecanismos.push(m); regras.push(forma);
  }else if(d.extensao!=='curta'){
    const p=escolher(pontes[r.mecanismo],rng);
    blocos.push(p); mecanismos.push(mecanismoPonte[r.mecanismo]); regras.push('retomada'+pontes[r.mecanismo].indexOf(p));
  }
  if(d.extensao==='longa' && (mecanismos.includes(mecanismoFecho[r.mecanismo]) || rng()<0.34)){
    const [m,forma,p]=continuar(r,f,escolher,rng,mecanismos);
    blocos.push(p); mecanismos.push(m); regras.push(forma);
  }else if(d.extensao==='longa'){
    const p=escolher(remates[r.mecanismo],rng);
    blocos.push(p); mecanismos.push(mecanismoFecho[r.mecanismo]); regras.push('fecho'+remates[r.mecanismo].indexOf(p));
  }
  const corpo=[linhas(d,focos,f,rng,r.incorpora,blocos),...blocos].filter(Boolean).join(' ');
  const existentes=new Set(contas(corpo));
  const mencoes=d.mencoes.filter(x=>!existentes.has(x));
  const texto=corpo+(mencoes.length?'\n\n'+mencoes.join(' '):'');
  return {texto,humor:blocos,mecanismos,regras,ideia:r.ideia,estrutura:forma,foco:f.id,contextual:tipo!=='discurso',origem:tipo,versao:VERSION};
}
function gerarContextual(input,{seed,anteriores=[],historico=[]}={}){
  const d=preparar(input), rng=sorteio(seed), focos=contextos(d);
  if(!Array.isArray(historico)||!Array.isArray(anteriores))throw new EntradaInvalida('historico','Informe listas de histórico.');
  const passados=historico.slice(-256).filter(x=>x && typeof x.texto==='string');
  const vistos=new Set([...anteriores,...passados.map(x=>x.texto)]);
  const planos=new Map(focos.map(f=>[f,{contextual:planosContextuais(d,f),direto:enunciados(d,f),cena:f.cenas,predicado:comporOperacoes(d,f),discurso:relacoes(f)}]));
  const ricos=[...planos.values()].flatMap(b=>b.contextual);
  const ideias=[...new Set([...planos.values()].flatMap(b=>Object.values(b).flatMap(a=>a.map(r=>r.ideia))))];
  const alvo=passados.length?null:escolher(ideias,rng);
  const palavras=s=>new Set((s||'').toLocaleLowerCase('pt-BR').match(/[\p{L}\p{N}]+/gu)||[]);
  const ultimos=passados.slice(-16).reverse().map(p=>({p,palavras:palavras(p.humor?.[0])}));
  let melhor, maior=-Infinity;
  for(let i=0;i<32 || (i<128 && melhor && vistos.has(melhor.texto));i++){
    const c=montar(d,focos,planos,rng,i<4?alvo:null);
    // Preferência pelo contexto e pela economia. Repetição de ideia pesa mesmo com outras palavras.
    let nota=(c.contextual?0.7:0)+(['cena','direto'].includes(c.origem)?0.25:0)+(c.foco==='termos' && focos.length>1?-2:0)+Math.min(8,-Math.log(-Math.log(Math.max(1e-12,rng())))*1.4);
    if(c.ideia===alvo)nota+=20;
    if(c.origem==='contexto_real')nota+=1.6;
    // Além do ID da relação, penalizar sobreposição do primeiro bloco.
    const atual=ultimos.length?palavras(c.humor[0]):null;
    for(const [j,item] of ultimos.entries()){
      const anterior=item.palavras;
      let comuns=0;for(const w of atual)if(anterior.has(w))comuns++;
      const sim=comuns/Math.max(1,atual.size+anterior.size-comuns);
      if(sim>0.65)nota-=8*sim/(1+j*0.3);
    }
    if(c.estrutura==='dialogo'||c.estrutura==='deliberacao')nota-=0.3;
    if(vistos.has(c.texto))nota-=1000;
    for(const [j,p] of passados.slice(-16).reverse().entries()){
      const peso=1/(1+j*0.3);
      if(p.ideia===c.ideia)nota-=10*peso;
      if(p.estrutura===c.estrutura)nota-=1.4*peso;
      if(p.humor?.[0]===c.humor[0])nota-=7*peso;
    }
    if(nota>maior){maior=nota;melhor=c;}
  }
  if(!verificar(melhor.texto,d).ok)throw new EntradaInvalida('resultado','Não foi possível combinar os campos sem alterar os dados.');
  return {...melhor,repetido:vistos.has(melhor.texto)};
}

// Hybrid selection preserves an independent legacy repertoire rather than letting
// fixed contextual plans dominate all candidates. The original facts and validation
// contract remain the final gate in both branches.
export function gerar(input,opcoes={}){
  const {seed,anteriores=[],historico=[]}=opcoes;
  const d=preparar(input), rng=sorteio(seed);
  if(!Array.isArray(historico)||!Array.isArray(anteriores))throw new EntradaInvalida('historico','Informe listas de histórico.');
  const focos=contextos(d);
  const ricos=focos.flatMap(f=>planosContextuais(d,f).map(r=>({f,r})));
  const temContexto=ricos.length>0;
  const antigo=()=>({...gerarLegado(input,opcoes),versao:VERSION,ramo:'legado'});
  if(!temContexto)return antigo();
  if(!historico.length&&!anteriores.length){
    // Independent paths: avoid competing all new candidates against the same old ones.
    // Smaller repertories receive less weight, larger ones permit contextual exploration.
    const peso=Math.min(0.55,Math.max(0.25,ricos.length/160));
    if(rng()>=peso)return antigo();
    const ideias=[...new Set(ricos.map(x=>x.r.ideia))];
    const alvo=escolher(ideias,rng), escolha=escolher(ricos.filter(x=>x.r.ideia===alvo),rng);
    const novo=montarContexto(d,focos,escolha.f,escolha.r,rng);
    if(!verificar(novo.texto,d).ok)return antigo();
    return {...novo,repetido:false,ramo:'contextual'};
  }
  const novo={...gerarContextual(input,opcoes),ramo:'contextual'};
  if(novo.repetido){const outro=antigo();if(!outro.repetido)return outro;}
  return novo;
}
