// As relações operam sobre o mesmo referente e têm uma retomada compatível.
// Papéis de discurso (pergunta, resposta, retorno) permanecem explícitos até a realização.
export const MECANISMOS=Object.freeze(['redundancia','falsa_explicacao','circularidade','confusao_temporal','conclusao_vazia','falsa_profundidade','repeticao_semantica']);
export function relacoes(f) {
  const {sujeito:s,de,aparecer}=f;
  const op=(ideia,mecanismo,pergunta,resposta,volta)=>({ideia,mecanismo,pergunta,resposta,volta});
  return [
    op('unidade','redundancia','Se eu falar '+de+' duas vezes, o que é que dobra?', 'Dobra a explicação. '+inicial(s)+' já estava'+(f.ser==='são'?'m':'')+' aqui da primeira vez.', 'A segunda vez conta só como segunda vez.'),
    op('recorte','conclusao_vazia','O que ficou de fora quando eu falei '+de+'?', 'A parte que eu deixei de fora.', 'Se eu contar essa parte agora, ela já entra.'),
    op('prova','circularidade','Onde foi que eu falei '+de+'?', 'Fui procurar e encontrei justo na parte em que eu estava falando disso.', 'A pista era eu ter falado.'),
    op('ordem','confusao_temporal','Quando foi que '+s+(f.ser==='são'?' entraram':' entrou')+' na conversa?', 'Logo depois da parte em que eu ainda ia falar disso.', 'Naquela hora ainda era depois.'),
    op('troca','falsa_explicacao','Dava pra falar de outra coisa no lugar '+de+'?', 'Dava. O que complicava era continuar no mesmo assunto.', 'Aí eu tinha que voltar.'),
    op('limite','falsa_profundidade','Até onde vai a explicação '+de+'?', 'Eu ia dizer que vai longe. Só que ela acaba exatamente onde eu paro de explicar.', 'Daqui pra frente seria continuação.'),
    op('eco','repeticao_semantica','Como resumir '+s+' sem perder o resumo?', 'Resumindo. O difícil é resumir a parte em que eu explico que resumi.', 'Essa parte cresceu no resumo.'),
    op('escala','falsa_profundidade','E o tamanho '+de+' nessa conversa?', 'Em palavras dá pra medir. O problema é que medir em palavras já acrescenta palavras.', 'Acrescentei mais umas só de fazer a conta.'),
    op('ausencia','falsa_explicacao','Como saber se '+s+' '+aparecer+' aqui?', 'Imagina se eu não tivesse falado nisso. Era isso que estaria faltando.', 'Falei pra não precisar imaginar.'),
    op('fim','conclusao_vazia','Quando é que eu termino de falar '+de+'?', 'Eu podia terminar agora. Podia até ter terminado antes de dizer agora.', 'Agora já passou aquele agora.'),
    op('volta','circularidade','Pra onde ia essa conversa sobre '+s+'?', 'Eu dei a volta toda e achei o começo. Acho que era pra cá.', 'Pelo menos o começo eu reconheci.'),
    op('economia','redundancia','Precisa mesmo explicar '+s+'?', 'Claro que dava pra poupar uma explicação. Só gastei uma pra explicar a economia.', 'No total ficou elas por elas.'),
    op('nome','repeticao_semantica','Qual é o nome dessa parte em que eu explico '+s+'?', 'Explicação. Fui pela explicação mais fácil de explicar.', 'O nome explica a escolha do nome.'),
    op('adiamento','confusao_temporal','Posso deixar '+s+' pra depois?', 'Podia antes de mencionar. Agora o depois vai ter que valer pra próxima vez.', 'Desta vez já foi.'),
    op('escopo','falsa_explicacao','E se eu tirar '+s+' do texto?', 'Aí vai faltar precisamente o que eu tirei.', 'Se eu puser de volta, resolvo o problema que acabei de criar.'),
    op('distancia','falsa_profundidade','Existe alguma coisa por trás '+de+'?', 'Aqui atrás só vem a próxima frase.', 'Que no caso é esta.'),
  ];
}
export const inicial=s=>s.charAt(0).toLocaleUpperCase('pt-BR')+s.slice(1);
export function realizar(f,r,grau,rng) {
  const n=rng(), q=r.pergunta, a=r.resposta;
  let forma='pergunta', principal=q+' '+a;
  if(r.alternativa && n<0.55) [forma,principal]=r.alternativa;
  else if(n>0.86 && grau>=2){
    forma='deliberacao'; principal='Fiquei pensando. '+q+' '+a;
  } else if(n>0.65 && grau>=3){
    forma='dialogo'; principal=q+' Eu diria o seguinte. '+a;
  }
  if(grau>=4)principal+=' '+r.volta;
  if(grau===5)principal+=' '+(rng()<0.5?'Agora reli a pergunta que eu tinha na cabeça e quase respondi de novo.':'Fui ver de onde veio essa certeza. Veio do que eu acabei de dizer.');
  return {principal,forma};
}
