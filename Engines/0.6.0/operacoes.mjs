// Predicados completos para evitar adivinhar a classe ou a flexão de texto livre.
// A transformação afeta o relato (nome, ordem, contagem), nunca o trabalho ou a intenção.
const aspas=s=>'“'+s+'”';
function predicados(d,f){
  const primeiro=d.produtos[0], palavra=d.palavras[0];
  switch(f.id){
    case 'produtos': return [
      ['contar '+(d.produtos.length===1?'o produto':'os produtos'),'a contagem','o que eu usei','contando'],
      ['escrever '+aspas(primeiro),'o espaço na legenda','o que foi usado','escrevendo'],
      ['reler a lista','o número de leituras','a lista','relendo']];
    case 'formato':return [
      ['escrever '+aspas(d.formato),'a legenda','o formato','escrevendo'],
      ['explicar o formato','o tamanho da explicação','o formato informado','explicando'],
      ['repetir o nome do formato','a quantidade de vezes que eu disse '+aspas(d.formato),'o formato','repetindo']];
    case 'procedimento':return [
      ['resumir '+aspas(d.procedimento),'o tamanho do resumo','o que eu fiz','resumindo'],
      ['contar o procedimento de trás pra frente','a ordem da história','o procedimento','contando']];
    case 'palavras':return [
      ['soletrar '+aspas(palavra),'o tempo de leitura','o assunto','soletrando'],
      ['abreviar a conversa','o tamanho da conversa','o assunto','abreviando'],
      ['trocar '+aspas(palavra)+' de lugar','a ordem das palavras','o sentido que eu quis dar','trocando']];
    case 'base': return [
      ['reler a frase','o número de leituras','o que eu quis dizer','relendo'],
      ['explicar a frase','o espaço da explicação','a frase que eu escrevi','explicando']];
    case 'termos':return [['repetir '+aspas(d.obrigatorios[0]),'a quantidade de menções ao trecho','o que estava escrito','repetindo']];
    default: return [['explicar '+f.sujeito,'o tamanho da explicação','o assunto','explicando'],
      ['encurtar '+f.sujeito,'o tamanho do texto','o que eu quis dizer','encurtando']];
  }
}
const planos=[
  ['medida','falsa_profundidade',(a,b,c)=>['Se eu resolver '+a+', o que muda?', 'Muda '+b+'. Pra mudar '+c+' eu teria que fazer bem mais do que isso.','Já deu trabalho só de explicar a diferença.']],
  ['prova','circularidade',(a,b,c,g)=>['Como é que se faz pra '+a+'?', 'Começa '+g+'. Se isso der certo, já comecei.','Se continuar dando certo, já continuei.']],
  ['esforco','redundancia',(a,b,c)=>['Quanto trabalho dá '+a+'?', 'O dobro, se eu fizer duas vezes e resolver contar as duas.','Uma economia boa seria parar na primeira.']],
  ['ordem','confusao_temporal',(a,b,c,g)=>['Era pra '+a+' antes ou depois?', 'Enquanto eu estava '+g+', já era tarde pra fazer antes.','Depois ainda dava tempo de explicar que era tarde.']],
  ['adiamento','confusao_temporal',(a,b,c)=>['E se eu deixar pra '+a+' depois?', 'Já posso adiantar uma coisa. Vai ficar pra depois.','A única coisa adiantada é o aviso.']],
  ['economia','conclusao_vazia',(a,b,c)=>['Eu podia '+a+' em menos palavras?', 'Podia. O espaço que eu ia economizar ficou todo nessa pergunta.','Ainda bem que eu não prometi economia.']],
  ['unidade','repeticao_semantica',(a,b,c)=>['Pra que '+a+' outra vez?', 'Pra poder dizer “outra vez” com toda a precisão que a segunda vez permite.','Na primeira faltava justamente a outra.']],
  ['escopo','falsa_explicacao',(a,b,c)=>['Tem diferença entre '+a+' e dizer que vou fazer isso?', 'Tem. Até aqui eu só gastei a parte de dizer.','A diferença está bem aqui na frase.']],
  ['troca','falsa_explicacao',(a,b,c)=>['O que mudaria se eu resolvesse '+a+'?', 'Mudaria '+b+'. '+inicial(c)+' fica fora dessa conta.','A conta era só das palavras.']],
  ['limite','falsa_profundidade',(a,b,c)=>['Dá pra '+a+' até onde?', 'Até o ponto em que eu paro. Posso até passar do ponto, mas aí parei mais adiante.','Visto daqui, o limite andou junto.']]
];
const inicial=s=>s[0].toUpperCase()+s.slice(1);
// Duas realizações da mesma relação podem mudar a sintaxe sem virar outra ideia.
function alternativa(id,[ato,medida,alvo,gerundio]){
  switch(id){
    case 'medida': return ['condicional','Se eu resolver '+ato+', muda '+medida+'. '+inicial(alvo)+' não entra nessa conta.'];
    case 'prova': return ['instrucao','Pra '+ato+', eu começaria '+gerundio+'. É cedo pra saber se terminei, mas que comecei, comecei.'];
    case 'esforco': return ['correcao','Ia '+ato+' duas vezes pra ter menos trabalho. Pensando na parte do duas vezes, vou rever essa economia.'];
    case 'ordem': return ['temporal','Antes de '+ato+', ainda dava pra dizer “depois eu faço”. Durante já fica meio tarde pra esse depois.'];
    case 'adiamento': return ['antecipacao','Resolvi deixar pra depois essa história de '+ato+'. A parte de resolver eu já adiantei.'];
    case 'economia': return ['contrafactual','Se eu gastasse menos palavras pra dizer que ia '+ato+', sobrava o espaço que eu acabei de ocupar.'];
    case 'unidade': return ['contagem','Uma vez era só '+ato+'. Duas já dá pra chamar de repetição sem exagerar na conta.'];
    case 'escopo': return ['distincao','Uma coisa é '+ato+'. Outra é anunciar que vou fazer isso. No anúncio eu já avancei bastante.'];
    case 'troca': return ['balanco','Só de '+ato+' já muda '+medida+'. Pra mudar '+alvo+', essa manobra toda é bem pouca coisa.'];
    case 'limite': return ['definicao','Meu limite pra '+ato+' é a hora em que eu paro. Bastante preciso, depois que eu paro.'];
  }
}
export function comporOperacoes(d,f){
  return predicados(d,f).flatMap(args=>planos.map(([ideia,mecanismo,realizar])=>{
    const [pergunta,resposta,volta]=realizar(...args);
    return {ideia,mecanismo,pergunta,resposta,volta,alternativa:alternativa(ideia,args)};
  }));
}
