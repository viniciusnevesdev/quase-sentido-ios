// Realizações curtas que carregam o próprio dado. A substituição exige o mesmo papel
// de origem; uma ocorrência casual de "gel" em outro campo não cobre o produto.
import {fim,unir} from './contextos.mjs';
const citar=s=>'“'+s+'”';
export function enunciados(d,f){
  const planos=[];
  function por(ideia,mecanismo,forma,texto,volta){
    planos.push({ideia,mecanismo,forma,texto,volta,incorpora:f.id});
  }
  if(f.id==='formato'){
    const v=d.formato, nome=citar(v);
    por('troca','falsa_explicacao','contrafactual','O formato escolhido foi '+nome+'. Se eu escrevesse outro nome aqui, mudava a legenda com uma rapidez que o formato não acompanha.','Conferi pela legenda e tive que voltar ao primeiro nome.');
    por('unidade','redundancia','contagem','O formato é '+nome+'. Se eu disser '+nome+' de novo, são dois nomes pro mesmo formato.','Contei os nomes porque formato só tinha um pra contar.');
    por('limite','falsa_profundidade','definicao','O formato ficou '+nome+', inclusive bem naquela parte em que dá pra ver o formato.','Fora dali já é pelo lado de fora.');
    if(v.toLowerCase()==='quadrado')por('exclusao','falsa_explicacao','correcao','O formato escolhido foi '+v+'. Redondo também explicaria um formato, só que eu teria que explicar outra unha.','Fiquei com a explicação que cabe nesta.');
  } else if(f.id==='produtos'){
    const nomes=unir(d.produtos);
    por('ordem','confusao_temporal','temporal','Usei '+nomes+'. A ordem aqui é a ordem em que eu escrevi. Da escrita eu tenho certeza.','Acabei de consultar a ordem lendo a própria frase.');
    por('unidade','redundancia','contagem','Usei '+nomes+'. Somando tudo de novo, o que aumenta é o tanto de vezes que eu somei.','A segunda soma deu uma soma a mais.');
    por('escopo','falsa_explicacao','distincao','Usei '+nomes+'. Dava pra enfeitar a lista, mas eu ia precisar de uma lista só pros enfeites da lista.','E essa aqui é só do que eu usei.');
    if(d.produtos.some(p=>p.toLowerCase()==='esmalte nude'))
      por('nome','repeticao_semantica','definicao','Usei '+nomes+'. Fui explicar o nude e cheguei numa cor que eu explicaria como nude.','Tinha até um nome pra ela. Era esse.');
  } else if(f.id==='procedimento'){
    const v=citar(d.procedimento);
    por('fim','repeticao_semantica','definicao','O procedimento foi '+v+'. O acabamento foi a parte de acabar o que, até ali, eu ainda estava acabando.','Terminada a explicação, dá pra considerar essa parte acabada também.');
    por('recorte','conclusao_vazia','balanco','O procedimento foi '+v+'. Resumi o trabalho em poucas palavras. O trabalho mesmo, só de resumir, não encurta.','Economizei foi legenda.');
  } else if(f.id==='palavras'){
    const itens=d.palavras.map(citar), a=itens[0],lista=unir(itens);
    por('distancia','circularidade','retorno','Parti de '+lista+' pra ver até onde ia o assunto. Fui longe o suficiente pra precisar voltar a '+a+'.','Perto do começo eu já sabia voltar.');
    por('economia','conclusao_vazia','contrafactual','Eu ia resumir '+lista+' em uma palavra. A parte que explica o resumo estragou a contagem.','Na conta nova já entrou esta frase.');
    if(itens.length>1){
      por('ordem','confusao_temporal','inversao','Pus '+a+' antes de '+unir(itens.slice(1))+'. Se eu ler de trás pra frente, a primeira coisa que muda é a primeira coisa.','Até o fim muda de ponta.');
      por('escopo','falsa_profundidade','distincao','O que '+lista+' têm em comum? Pelo menos esta frase. Fiz questão de pôr tudo junto pra sustentar a teoria.','Fora da frase eu já precisaria de outra teoria.');
    }
    if(itens.length===1 && d.palavras[0].toLowerCase()==='café')
      por('ordem','confusao_temporal','antecipacao','Pensei em '+d.palavras[0]+' antes de pensar no que dizer sobre café. A primeira parte já saiu.','A segunda foi eu contando da primeira.');
  } else if(f.id==='base'){
    const b=fim(d.textoBase), neg=/(?:^|[^\p{L}])não(?!\p{L})/iu.test(b);
    if(neg)por('escopo','falsa_explicacao','correcao',b+' O não está aí por um motivo. Sem ele eu teria que querer dizer outra coisa.','E eu já tive o trabalho de querer dizer esta.');
    por('prova','circularidade','retorno',b+' Se você reler, eu confirmo sem precisar dizer de novo. Só precisava ter avisado isso antes da releitura.','Mas pra avisar eu precisei voltar.');
    por('recorte','conclusao_vazia','balanco',b+' A versão curta acaba ali. Esta aqui é a versão que explica onde acabava a curta.','E acabou passando do lugar.');
  }
  return planos;
}
