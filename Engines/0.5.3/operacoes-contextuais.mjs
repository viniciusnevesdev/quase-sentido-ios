// Cada unidade explicita ação, consequência, negação e limite. Não relata fatos novos.
// Relações distintas operam sobre essas proposições, sem inventar informações do usuário.
const R='redundancia',F='falsa_explicacao',C='circularidade',T='confusao_temporal',V='conclusao_vazia',P='falsa_profundidade',S='repeticao_semantica';
const n=s=>String(s??'').normalize('NFC').toLocaleLowerCase('pt-BR').trim();
const unidade=(id,acao,consequencia,oposto,medida,antes,gerundio)=>({id,acao,consequencia,oposto,medida,antes,gerundio});
const lex={
 formato:[
 unidade('contorno','definir o contorno','o contorno ficar definido','deixar o contorno indefinido','a definição do contorno','o contorno estar definido','definindo o contorno'),
 unidade('geometria','mudar de formato','ter outro formato','manter o mesmo formato','a diferença de formato','o formato mudar','mudando de formato')],
 procedimento:[
 unidade('finalizacao','terminar o procedimento','o procedimento ficar terminado','deixar o procedimento por terminar','a parte que falta terminar','o procedimento terminar','terminando o procedimento'),
 unidade('execucao','realizar o procedimento','o procedimento estar realizado','deixar o procedimento por realizar','o que falta realizar','o procedimento estar realizado','realizando o procedimento'),
 unidade('detalhes','acrescentar um detalhe','ter um detalhe a mais','não acrescentar esse detalhe','a quantidade de detalhes','o detalhe ser acrescentado','acrescentando um detalhe')],
 produtos:[
 unidade('uso','utilizar um produto','ter utilizado esse produto','não utilizar esse produto','a quantidade de produtos utilizados','o produto ser utilizado','utilizando um produto'),
 unidade('contagem','contar os produtos','chegar à quantidade de produtos','deixar a quantidade sem contar','a quantidade de contagens','a contagem terminar','contando os produtos')],
 sofa:[
 unidade('repouso','descansar','estar descansando','fazer alguma coisa que não seja descansar','o tempo de descanso','o descanso começar','descansando'),
 unidade('posicao','continuar sentado','permanecer sentado','deixar de estar sentado','a quantidade de movimentos','a pessoa se levantar','continuando sentado')],
 cafe:[
 unidade('bebida','tomar café','ter tomado café','deixar o café sem tomar','a quantidade de café','o café ser tomado','tomando café'),
 unidade('espera','esperar pelo café','passar um tempo esperando pelo café','não esperar pelo café','o tempo de espera','a espera terminar','esperando pelo café')],
 chuva:[
 unidade('abrigo','ficar ao abrigo da chuva','estar protegido da chuva','ficar exposto à chuva','o tempo ao abrigo','a chuva passar','ficando ao abrigo da chuva')],
 domingo:[
 unidade('calendario','chegar ao domingo','estar no domingo','estar em outro dia','o tempo até domingo','o domingo chegar','chegando ao domingo')],
 amizade:[
 unidade('companhia','fazer companhia','estar fazendo companhia','deixar a outra pessoa sem essa companhia','o tempo de companhia','a companhia começar','fazendo companhia')],
 sono:[
 unidade('dormir','começar a dormir','já não estar começando a dormir','continuar acordado','o tempo de sono','o sono começar','começando a dormir'),
 unidade('acordar','acordar','deixar de estar dormindo','continuar dormindo','o tempo acordado','a pessoa acordar','acordando')],
 casa:[
 unidade('ficar','permanecer em casa','continuar em casa','sair de casa','o tempo em casa','a pessoa sair de casa','permanecendo em casa'),
 unidade('voltar','voltar para casa','chegar novamente em casa','não ter saído de casa','a distância da volta','a pessoa voltar','voltando para casa')],
 festa:[
 unidade('vontade','querer ir à festa','ter vontade de ir','não querer ir','a diferença de vontade','a vontade mudar','querendo ir à festa')]
};
const ops=[
 ['identidade',S,'afirmacao',x=>`A particularidade de ${x.acao} é justamente ${x.consequencia}.`,x=>`E a parte contrária seria ${x.oposto}.`],
 ['tempo',T,'temporal',x=>`Antes de ${x.antes}, ainda é cedo para tratar isso como algo que já aconteceu.`,x=>`Depois desse momento, o antes já ficou para trás.`],
 ['distincao',F,'contraste',x=>`Uma coisa é ${x.acao}. Outra coisa é ${x.oposto}. A diferença entre as duas está justamente nessa diferença.`,x=>`Não são a mesma coisa, principalmente por serem coisas diferentes.`],
 ['consequencia',C,'condicional',x=>`Se a ideia é ${x.acao}, um bom resultado seria ${x.consequencia}. Até porque, se fosse outra ideia, seria outra ideia.`,x=>`O resultado volta justamente ao que se pretendia como resultado.`],
 ['medida',P,'pergunta_resposta',x=>`Qual é a medida mais adequada? Depende da medida em questão: ${x.medida}. Para medir isso, seria preciso considerar justamente o que se quer medir.`,x=>`A conta continua dependendo daquilo que entra na conta.`],
 ['processo',R,'ressalva',x=>`Para ${x.acao}, existe uma parte fundamental, que é a parte de estar ${x.gerundio}.`,x=>`Antes dessa parte, ainda não se chegou a essa parte.`],
 ['final',V,'conclusao',x=>`No fim das contas, ${x.acao} e ${x.oposto} são possibilidades diferentes. E essa é justamente a conclusão da diferença.`,x=>`Se fosse a mesma coisa, a conclusão seria outra.`]
];
// Segunda realização de cada operação altera o movimento do raciocínio, não apenas o vocabulário.
const alternativas=[
 x=>`Existe uma relação bastante direta entre ${x.acao} e ${x.consequencia}. É praticamente a relação de uma coisa com ela mesma.`,
 x=>`Quando se chega ao momento de ${x.acao}, a parte que veio antes já passou da condição de ainda não ter vindo.`,
 x=>`Se alguém resolver ${x.oposto}, a conclusão já não será sobre ${x.acao}. Teria que ser outra conclusão.`,
 x=>`O objetivo de ${x.acao} pode muito bem ser ${x.consequencia}. Se esse objetivo for atingido, já se atingiu o objetivo.`,
 x=>`Considerando ${x.medida}, existe uma diferença importante entre medir e não medir. Sem a primeira parte, a medida fica por medir.`,
 x=>`A diferença entre ${x.acao} e começar a fazer isso é que, na segunda opção, a parte do começo já começou.`,
 x=>`A conclusão sobre ${x.acao} depende muito de qual conclusão se tira de ${x.acao}. No fim, a conclusão é essa.`
];
export function operacoesContextuais(d,f){
 let keys=[];
 if(['formato','procedimento','produtos'].includes(f.id))keys=[f.id];
 if(f.id==='palavras'){
  const a=new Set(d.palavras.map(n));
  if(a.has('sofá')||a.has('preguiça')||a.has('descanso'))keys.push('sofa');
  if(a.has('café'))keys.push('cafe');
  if(a.has('chuva')||a.has('guarda-chuva'))keys.push('chuva');
  if(a.has('domingo'))keys.push('domingo');
  if(a.has('amizade')||a.has('amigo')||a.has('amigos'))keys.push('amizade');
 }
 if(f.id==='base'){
  const k=n(d.textoBase).replace(/[.!…]+$/u,'');
  if(/^(?:hoje )?(?:eu )?não vou sair de casa$/u.test(k))keys=['casa'];
  if(/^(?:eu )?(?:estou|tô) com sono$/u.test(k))keys=['sono'];
  if(/^(?:eu )?não quero ir à festa(?: amanhã)?$/u.test(k))keys=['festa'];
 }
 return keys.flatMap(k=>lex[k].flatMap(x=>ops.flatMap(([id,m,forma,principal,volta],i)=>[principal(x),alternativas[i](x)].map((texto,j)=>({
   ideia:'op_'+x.id+'_'+id,mecanismo:m,forma:j?'afirmacao':forma,texto,volta:volta(x),
   fecho:'E é exatamente essa a diferença que faz diferença.',contextoReal:true,composicional:true,dominio:f.id
 })))));
}
