import {operacoesContextuais} from './operacoes-contextuais.mjs';
// Quase Sentido: camada contextual experimental 0.4.0.
// Não depende de IA nem de APIs. Entrada já preparada pelo motor hospedeiro.
// As piadas não devem pressupor ação, marca, produto, intenção ou ocasião não informados.
const norm=s=>String(s??'').normalize('NFC').trim().toLocaleLowerCase('pt-BR');
const unir=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' e '+a.at(-1);
const fim=s=>/[.!?…]$/u.test(s)?s:s+'.';
const R='redundancia',F='falsa_explicacao',C='circularidade',T='confusao_temporal',V='conclusao_vazia',P='falsa_profundidade',S='repeticao_semantica';
const registro=(ideia,mecanismo,formas,voltas,fechos)=>({ideia,mecanismo,formas,voltas,fechos});
const formas={
 quadrado:{contraste:'redondo',aspecto:'quatro lados',limite:'os cantos'},
 redondo:{contraste:'quadrado',aspecto:'o contorno arredondado',limite:'o contorno'},
 oval:{contraste:'quadrado',aspecto:'o contorno oval',limite:'o contorno'},
 amendoado:{contraste:'quadrado',aspecto:'o contorno amendoado',limite:'o contorno'},
 bailarina:{contraste:'redondo',aspecto:'o formato bailarina',limite:'o contorno'},
 stiletto:{contraste:'quadrado',aspecto:'a ponta',limite:'a ponta'}
};
// Cada relação tem assinatura estável por raciocínio, independentemente da realização.
function geometria(v){
 const g=formas[norm(v)];
 const out=[
 registro('identidade_final',R,[`O formato final ficou ${v}, inclusive na parte em que o formato ficou definido.`,`O formato foi ${v}. Depois de definido o formato, ficou definido também qual era o formato.`],['Afinal, o que define o formato é justamente o formato.'],['No fim, o formato ficou sendo o formato final.']),
 registro('alternativa_contrafactual',F,[`O formato ficou ${v}. Se tivesse ficado de outro formato, já seria outro formato.`,`O formato final foi ${v}, com a particularidade de que outro formato seria um formato diferente.`],['A diferença entre os dois seria principalmente a diferença.'],['E aí a conclusão dependeria do formato que tivesse ficado.']),
 registro('processo_resultado',T,[`O formato ficou ${v}. A parte de chegar ao formato termina na hora em que se chega ao formato.`,`O formato final foi ${v}. Antes de chegar ao resultado final, ainda se estava antes do resultado final.`],['Depois desse ponto, a chegada já fica no passado.'],['O final, no caso, ficou para o final.']),
 registro('criterio_circular',C,[`O formato foi ${v}. É justamente por esse formato que dá para saber qual foi o formato.`,`O formato ficou ${v}. A resposta para a questão do formato acabou sendo o próprio formato.`],['Quando a questão retorna, a resposta continua no mesmo lugar.'],['A conclusão acaba voltando ao ponto de partida.'])
 ];
 if(g)out.push(
 registro('exclusao_geometrica',F,[`O formato ficou ${v}. A diferença para o ${g.contraste} é principalmente a de ser outro formato.`,`Formato ${v}. Se fosse ${g.contraste}, seria um excelente exemplo de outro formato.`],['A distinção faz uma diferença bastante diferente.'],['O resultado ficou de um lado dessa diferença.']),
 registro('parte_todo_geometria',P,[`Existe muita coisa por trás de um formato ${v}. Principalmente ${g.aspecto}.`,`O formato ${v} tem uma relação muito próxima com ${g.aspecto}, principalmente na parte em que um depende do outro.`],['Sem essa parte, a análise já teria que considerar outra parte.'],['No fim, o conjunto continua sendo o conjunto.']),
 registro('limite_geometrico',V,[`O formato ${v} vai até onde termina o formato. Fora desse limite, a análise já é sobre o que fica de fora.`,`O formato ${v} tem limites. O que fica fora deles já não fica dentro.`],['O limite tem essa função muito específica de limitar.'],['Até aqui, pelo menos, chegamos ao limite.'])
 );
 return out;
}
function procedimento(v){
 const x=fim(v);
 return [
 registro('acabamento_fim',S,[`${x} O acabamento foi de acabar mesmo.`,`${x} O acabamento é aquela parte que acaba o que ainda estava sendo acabado.`],['Porque se ainda falta acabar, ainda não acabou.'],['Acabado o que faltava, acaba inclusive o que faltava acabar.']),
 registro('etapas_fim',T,[`${x} O procedimento chega ao fim depois da parte que ainda não era o fim.`,`${x} Antes da última etapa, ainda existe a etapa de chegar à última etapa.`],['Daí em diante, a etapa anterior já ficou para trás.'],['E essa é a última parte da questão da última parte.']),
 registro('detalhe_diferenca',P,[`${x} São pequenos detalhes que fazem toda a diferença entre ter e não ter esses pequenos detalhes.`,`${x} A diferença que um detalhe faz é especialmente visível quando a comparação é com a falta dele.`],['Um detalhe a mais é, nesse sentido, um detalhe a mais.'],['E a diferença acaba ficando nos detalhes.']),
 registro('resultado_identidade',C,[`${x} O resultado ficou assim porque foi assim que ficou.`,`${x} Existem resultados que vão além do resultado. Esse, por exemplo, ficou exatamente nele.`],['Se fosse outro resultado, a conclusão já seria sobre outro.'],['No fim das contas, voltamos ao resultado.']),
 registro('esforco_processo',R,[`${x} O processo dá trabalho justamente na parte em que o trabalho precisa ser feito.`,`${x} Uma parte importante de realizar o procedimento é a parte em que ele é realizado.`],['É nessa parte que fazer deixa de ser apenas uma possibilidade.'],['O feito fica feito e o resto já é outra questão.']),
 registro('conclusao_importancia',V,[`${x} E o mais importante de tudo isso é justamente a importância que tudo isso tem.`,`${x} No fim, a conclusão é que o resultado final é a parte final do resultado.`],['A conclusão só fica mais longa se a gente continuar concluindo.'],['O que encerra a questão é justamente o encerramento.'])
 ];
}
function produtos(a){
 const lista=unir(a), inicio='Usei '+lista+'.', pl=a.length>1;
 const out=[
 registro('uso_selecao',F,[`${inicio} O critério para entrar na lista do que usei foi ter sido usado.`,`${inicio} A relação entre os produtos utilizados e o que utilizei é principalmente a utilização.`],['O que não foi usado ficaria em outra categoria.'],['Uma categoria que, no caso, não é esta.']),
 registro('quantidade_constante',R,[`${inicio} Se eu contar ${pl?'os produtos':'o produto'} duas vezes, vou ter duas contagens e a mesma quantidade.`,`${inicio} Uma segunda contagem não aumenta o que foi utilizado. Aumenta o trabalho de contar.`],['Já a terceira contagem seria uma terceira contagem.'],['A quantidade continua onde estava.']),
 registro('ordem_uso',T,[`${inicio} A parte de utilizar vem antes da parte de ter utilizado.`,`${inicio} Depois de usar, já dá para considerar o uso como algo que aconteceu antes.`],['Antes disso, ainda seria cedo para dizer depois.'],['O depois, no caso, já veio depois.']),
 registro('ausencia_uso',V,[`${inicio} Se algum outro produto tivesse sido usado, já estaríamos considerando algum outro produto.`,`${inicio} O que ficou de fora dessa relação ficou de fora da relação.`],['Acrescentar outra possibilidade não acrescenta outro fato.'],['E o que foi usado continua sendo o que foi usado.'])
 ];
 if(a.some(p=>norm(p)==='esmalte nude'))out.push(registro('cor_identidade',S,[`${inicio} A particularidade do nude é justamente a tonalidade nude.`,`${inicio} O esmalte nude tem essa característica muito específica de ser nude.`],['Se fosse outra tonalidade, já não estaríamos falando da mesma tonalidade.'],['A questão da cor acaba sendo uma questão de cor.']));
 return out;
}
// Situações reconhecidas por palavras exatas, não por inferência de acontecimentos.
const cenas=[
 {chaves:['domingo','sábado','fim de semana'],grupo:'tempo_livre',rels:[
 registro('dia_calendario',T,['A vantagem do fim de semana é que ele chega na semana em que a semana chega ao fim.','O domingo tem um lugar muito específico na semana, principalmente no dia que é domingo.'],['Antes dele ainda não era esse dia.'],['Depois, já é depois desse dia.']),
 registro('tempo_descanso',C,['O descanso é um intervalo entre fazer alguma coisa e voltar a fazer alguma coisa. O intervalo é justamente a parte entre as duas.','O tempo livre é uma ótima oportunidade para deixar o tempo livre de ocupar o tempo livre.'],['Ocupado o tempo, sobra menos tempo desocupado.'],['E a questão volta ao tempo que estava livre.'])]},
 {chaves:['sofá','preguiça','descanso'],grupo:'repouso',rels:[
 registro('economia_movimento',F,['O sofá permite uma economia considerável de movimento, sobretudo na parte em que não é preciso se movimentar.','A vantagem de descansar sem levantar é que a parte de levantar pode ficar para quando for necessário levantar.'],['A questão de levantar ainda pode ficar onde estava.'],['Quanto menos movimento, menor a movimentação.']),
 registro('medida_repouso',P,['Medir o descanso dá um certo trabalho, o que atrapalha um pouco a ideia de medir o descanso.','Existe uma diferença importante entre descansar e trabalhar para conseguir descansar. O trabalho é a parte que não é descanso.'],['O esforço de medir já entraria em outra conta.'],['E a conta pode ficar para depois.']),
 registro('posicao_constante',C,['A ideia de permanecer no sofá é excelente para quem pretende continuar no lugar em que pretende permanecer.','Para continuar sentado, a primeira providência é evitar a parte em que se deixa de estar sentado.'],['Uma mudança de posição mudaria principalmente a posição.'],['O ponto de chegada pode ser o próprio ponto de partida.'])]},
 {chaves:['café'],grupo:'cafe',rels:[
 registro('antes_depois_cafe',T,['O melhor momento para considerar o depois do café é quando o café já deixou de ser uma coisa para depois.','Antes do café ainda não dá para falar do depois como uma coisa que já aconteceu.'],['A ordem faz diferença principalmente na ordem.'],['O café fica entre o antes e o depois.']),
 registro('unidade_cafe',R,['Um café tem uma particularidade importante na contagem de cafés. É um café a mais do que nenhum café.','A diferença entre um café e dois cafés é, em termos de café, um café.'],['Mais um mudaria principalmente a quantidade.'],['Por enquanto a matemática fica no café.']),
 registro('essencia_cafe',S,['O café tem essa particularidade bastante específica de ser café.','Existe uma questão fundamental no café: a parte que faz dele café.'],['Se essa parte fosse outra, já seria outra questão.'],['A conclusão retorna ao café.'])]},
 {chaves:['chuva','guarda-chuva'],grupo:'chuva',rels:[
 registro('molhado_seco',F,['A diferença entre a chuva e a falta de chuva fica especialmente perceptível na parte em que chove.','Um guarda-chuva tem uma relação muito direta com a chuva, especialmente na hora em que existe chuva para ele guardar do lado de fora.'],['Sem chuva, essa relação fica para outra ocasião.'],['A questão toda depende da questão da chuva.']),
 registro('tempo_chuva',T,['Quando a chuva termina, o período de chuva passa a ser o período em que estava chovendo.','Antes de chover, o depois da chuva ainda está antes de chover.'],['Depois disso, o antes já ficou para trás.'],['É uma questão de tempo, inclusive meteorológico.'])]},
 {chaves:['maré','praia','mar'],grupo:'mar',rels:[
 registro('limite_agua',P,['O mar tem uma profundidade muito maior quando a comparação é com a parte que não é profunda.','A maré tem essa relação com a altura que depende bastante de até onde ela chega.'],['O limite muda quando muda o limite.'],['A profundidade da questão acaba sendo bastante literal.'])]},
 {chaves:['amizade','amigo','amigos','amiga','amigas'],grupo:'amizade',rels:[
 registro('reciprocidade_amizade',C,['Amizade é uma relação em que o outro lado também é um lado da relação.','A amizade tem duas pontas, principalmente quando se considera que cada pessoa está em uma ponta diferente.'],['O encontro das duas pontas é justamente o encontro.'],['No fim, é uma questão de estar dos dois lados.']),
 registro('companhia',P,['A diferença que uma companhia faz é muito diferente quando a comparação é com a falta de companhia.','Ter companhia é uma forma bastante eficaz de não estar sem companhia.'],['Na ausência dela, o resultado seria outro.'],['E a diferença é justamente essa diferença.'])]},
 {chaves:['saudade'],grupo:'saudade',rels:[
 registro('ausencia',P,['A saudade é curiosa porque a parte que mais faz falta é justamente a parte que está faltando.','O que falta na saudade tem uma presença muito grande, principalmente pela ausência.'],['Se não faltasse, a explicação da falta mudaria.'],['E voltamos justamente ao que faz falta.'])]},
 {chaves:['foto','selfie','fotografia'],grupo:'foto',rels:[
 registro('momento_foto',T,['Uma foto é uma maneira de guardar o momento em que o momento estava acontecendo.','Depois da foto, o momento fotografado já é o momento de antes da foto.'],['O instante continua sendo aquele instante.'],['Mesmo depois, o antes fica registrado.']),
 registro('quadro_foto',P,['A foto tem uma relação muito importante com o que aparece nela, principalmente na parte que aparece.','O que ficou fora do enquadramento ficou fora justamente da parte enquadrada.'],['Para mostrar o que ficou fora seria preciso outro enquadramento.'],['O limite da questão está no limite da imagem.'])]}
];
function pessoais(a){
 const ks=new Set(a.map(norm));
 const grupos=cenas.filter(c=>c.chaves.some(k=>ks.has(k)));
 return grupos.flatMap(c=>c.rels).filter(r=>{
 // Evitar extrapolar palavras ausentes, inclusive domingo a partir de sábado ou maré a partir de praia.
 const need={'dia_calendario':'domingo','limite_agua':'maré','molhado_seco':'chuva'};
 return !need[r.ideia]||ks.has(need[r.ideia]);
 });
}
function base(s){
 const k=norm(s).replace(/[.!…]+$/u,'');
 if(/^(?:hoje )?(?:eu )?não vou sair de casa$/u.test(k))return [
 registro('dentro_fora',F,['Por uma questão de continuar em casa, sair de casa não seria a alternativa mais adequada.','Sair de casa implicaria diretamente no fato de eu não estar mais em casa.'],['Para permanecer aqui, é importante não deixar de estar aqui.'],['E a ideia continua sendo permanecer.']),
 registro('deslocamento',P,['A distância entre mim e a possibilidade de sair pode continuar exatamente como está, sem deslocamento.','Uma vantagem de não sair é que o caminho de volta fica bastante reduzido.'],['Principalmente se não houver caminho de ida.'],['O ponto final coincide com o ponto de partida.']),
 registro('decisao_constante',C,['A decisão de ficar em casa levou em consideração principalmente a possibilidade de ficar em casa.','Quanto à possibilidade de sair, ela permanece uma possibilidade justamente porque não se tornou uma saída.'],['Se a decisão mudasse, mudaria a decisão.'],['Por enquanto, ela continua onde estava.'])];
 if(/^(?:eu )?(?:estou|tô) com sono$/u.test(k))return [
 registro('sono_esforco',F,['A parte de explicar o sono não pode dar tanto trabalho a ponto de tirar o sono.','Dormir seria uma solução bastante específica para a questão de continuar com sono.'],['Se eu continuar pensando muito nisso, o pensamento pode ocupar o lugar do descanso.'],['A conclusão pode descansar também.'])];
 if(/^(?:eu )?não quero ir à festa(?: amanhã)?$/u.test(k))return [
 registro('vontade_decisao',F,['Mesmo que exista a possibilidade de ir, a parte de querer ir não está acompanhando essa possibilidade.','Para ir por vontade própria, faltaria justamente a parte da vontade.'],['E sem essa parte já não seria a mesma vontade.'],['Por enquanto a decisão continua sendo essa.'])];
 return [];
}
const continuacoes={
 [R]:[C,V],[F]:[C,V],[C]:[R,V],[T]:[C,V],[V]:[C,R],[P]:[R,V],[S]:[R,V]
};
export function planosContextuais(d,f){
 let regs=[],prefix='',cobre=false;
 switch(f.id){
 case 'formato':regs=geometria(d.formato);cobre=true;break;
 case 'procedimento':regs=procedimento(d.procedimento);cobre=true;break;
 case 'produtos':regs=produtos(d.produtos);cobre=true;break;
 case 'palavras':regs=pessoais(d.palavras);cobre=true;break;
 case 'base':regs=base(d.textoBase);prefix=fim(d.textoBase)+' ';cobre=true;break;
 default:return [];
 }
 // Subtipos novos usam as famílias aprovadas para manter o contrato de API.
 const novas=[];
 if(f.id==='formato'){
   const v=d.formato;
   novas.push(
    registro('ressalva_obvia',R,[`O formato ficou ${v}, ressalvada a possibilidade de que outro formato não seria esse.`,`Formato ${v}. Com a ressalva de que, se fosse outro, já não seria esse.`],['A ressalva só faz diferença se houver alguma diferença.'],['De resto, continua sendo esse.']),
    registro('autocorrecao_inutil',S,[`O formato ficou ${v}. Ou melhor, ficou no formato ${v}.`,`O formato é ${v}, ou, sendo mais preciso, é esse mesmo formato.`],['A correção não chegou a alterar o que estava correto.'],['E seguimos com a mesma informação.']),
    registro('precisao_exagerada',P,[`O formato final foi ${v}. Em termos de precisão, o formato coincide com o próprio formato.`,`Formato ${v}, com uma margem de diferença bastante pequena em relação a ele mesmo.`],['A margem só aumentaria se a comparação fosse com outra coisa.'],['A comparação termina onde começou.']),
    registro('comparacao_vazia',C,[`O formato ${v} ficou diferente de como ficaria se tivesse ficado diferente.`,`Formato ${v}. Comparando com a hipótese de outro formato, temos um formato e a hipótese de outro.`],['E são duas coisas diferentes por serem duas coisas diferentes.'],['Ficamos com a primeira.'])
   );
 }
 if(f.id==='procedimento'){
   const v=fim(d.procedimento);
   novas.push(
    registro('suspense_anticlimatico',T,[`${v} Depois de todo o processo, aconteceu a parte que acontece quando o processo termina.`,`${v} E no fim, depois de tudo aquilo que veio antes, chegamos ao fim.`],['Foi exatamente a hora em que o antes passou a ser antes.'],['Depois do fim já seria uma continuação.']),
    registro('argumentacao_inutil',F,[`${v} A principal razão para considerar que um procedimento foi feito é a realização dele.`,`${v} Considerando todos os aspectos do procedimento, o aspecto mais decisivo é ter sido realizado.`],['Sem essa parte, a conclusão seria sobre uma possibilidade.'],['A questão do fazer acaba sendo a questão do feito.']),
    registro('condicao_obvia',V,[`${v} Se ainda faltasse terminar, ainda não estaria terminado.`,`${v} Se faltasse fazer alguma coisa para finalizar, essa coisa faria parte do que faltava fazer.`],['A diferença está precisamente na parte que falta.'],['E o que falta fica para antes da conclusão.'])
   );
 }
 if(f.id==='base' && /^(?:hoje )?(?:eu )?não vou sair de casa[.!…]*$/u.test(norm(d.textoBase))){
   novas.push(registro('perda_raciocinio',C,['Eu ia pensar no que faria depois de sair, mas lembrei que o depois de sair não está nos planos de não sair.','Eu estava considerando a volta. Aí lembrei que, para voltar, teria que ter ido.'],['A possibilidade de ida acaba ficando na possibilidade.'],['E o plano continua sendo ficar.']));
 }
 regs.push(...novas);
 const autorais=regs.flatMap(r=>r.formas.map((texto,i)=>({
   ideia:r.ideia,mecanismo:r.mecanismo,forma:'contexto_'+(i===0?'afirmacao':'contraste'),
   texto:(f.id==='palavras' && !d.palavras.every(p=>texto.includes(p))?'Sobre '+unir(d.palavras)+'. ':'')+prefix+texto,volta:r.voltas[0],fecho:r.fechos[0],mecanismosExtras:continuacoes[r.mecanismo],
   incorpora:cobre?f.id:null,contextoReal:true,dominio:f.id
 })));
 return [...autorais,...operacoesContextuais(d,f).map(r=>({...r,incorpora:null,mecanismosExtras:continuacoes[r.mecanismo]}))];
}
export function contextualizarPlano(r,grau,extensao,rng){
 const questoes={formato:'O que define o formato?',procedimento:'Quando se chega ao resultado?',produtos:'O que entra na conta dos produtos?',palavras:'E qual é a questão aqui?',base:'E pensando melhor?'};
 const sujeito={formato:'o formato',procedimento:'o procedimento',produtos:'os produtos',palavras:'a situação',base:'a situação'}[r.dominio]||'a situação';
 // Frames include a question, a conditional, a temporal frame, a contrast,
 // an aside, a conclusion and a self-correction, rather than merely renaming labels.
 const estruturas=[
  ['afirmacao',r.texto],
  ['pergunta_resposta',questoes[r.dominio]+' '+r.texto],
  ['condicional','Se a questão é '+sujeito+', vale considerar o seguinte. '+r.texto],
  ['temporal','Antes de chegar a qualquer conclusão, tem essa parte. '+r.texto],
  ['contraste','Uma coisa é considerar '+sujeito+'. Outra coisa é considerar o que isso significa. '+r.texto],
  ['ressalva',r.texto+' Só tem uma ressalva. '+r.volta],
  ['conclusao','No fim das contas, a conclusão é esta. '+r.texto],
  ['autocorrecao','Eu ia chegar a outra conclusão. Ou melhor, a esta. '+r.texto]
 ];
 // Preserve arbitrary text-base position and do not attach invented intentions to it.
 const disponiveis=r.dominio==='base'?estruturas.filter(x=>['afirmacao','ressalva','conclusao'].includes(x[0])):estruturas;
 const [forma,principal]=r.composicional?[r.forma,r.texto]:disponiveis[Math.floor(rng()*disponiveis.length)];
 const blocos=[principal],mecanismos=[r.mecanismo],regras=[forma];
 // Uma retomada e um fecho coerentes, sem repetir o mesmo bloco.
 if(grau>=4)blocos[0]+=' '+(grau===5?'Pensando melhor, a diferença continua sendo a diferença.':'A questão parece simples até a gente considerar a própria questão.');
 if(extensao==='curta' && grau>=4 && forma!=='ressalva')blocos[0]+=' '+r.volta;
 if(extensao==='media' && grau===5)blocos[0]+=' '+r.fecho;
 if(extensao!=='curta'){
   blocos.push(forma==='ressalva'?'Ainda assim, a questão continua sendo a mesma.':r.volta);
   mecanismos.push(r.mecanismosExtras[0]);regras.push('retomada_contextual');
 }
 if(extensao==='longa'){
   blocos.push(r.fecho);
   mecanismos.push(r.mecanismosExtras[1]);regras.push('fecho_contextual');
 }
 return {blocos,mecanismos,regras,forma};
}
