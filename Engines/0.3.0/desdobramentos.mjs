// Uma premissa restringe as continuações admissíveis. O mesmo foco atravessa os blocos.
const rotas={
  unidade:['a contagem','contar','uma vez a mais','uma coisa a mais'],
  medida:['a medida','medir','um número maior','uma coisa maior'],
  escala:['a medida','medir','um número maior','uma coisa maior'],
  ordem:['a ordem','ordenar','um lugar na frase','um lugar no tempo'],
  adiamento:['o prazo','adiar','deixar pra depois','chegar ao depois'],
  troca:['a troca','trocar','mudar o nome','mudar a coisa'],
  nome:['o nome','nomear','dar um nome','dar outro sentido'],
  escopo:['a diferença','distinguir','dizer que fiz','fazer o que eu disse'],
  economia:['a economia','encurtar','encurtar a frase','encurtar o assunto'],
  recorte:['o resumo','resumir','o que coube aqui','tudo o que caberia'],
  prova:['a prova','conferir','reler o que eu disse','descobrir outra coisa'],
  volta:['a volta','voltar','voltar ao começo','inventar outro começo'],
  fim:['o fim','terminar','parar de escrever','escrever que eu parei'],
  limite:['o limite','delimitar','passar do ponto','mudar o ponto de lugar'],
  exclusao:['a escolha','escolher','poder escolher outro','ter escolhido outro'],
  esforco:['o esforço','calcular','trabalho em dobro','resultado em dobro'],
  distancia:['a distância','medir','ir mais longe na frase','sair do assunto'],
  orientacao:['a direção','voltar','saber de onde vim','saber aonde eu ia'],
  eco:['a repetição','repetir','dizer de novo','dizer algo novo'],
  ausencia:['a falta','conferir','sentir falta','achar o que faltou'],
  resposta:['a pergunta','responder','lembrar da pergunta','lembrar da resposta'],
  hipotese:['a hipótese','imaginar','pensar que pode acontecer','dizer que aconteceu']
};
export function continuar(r,f,escolher,rng,ocupados) {
  const [n,v,a,b]=rotas[r.ideia]??rotas.prova;
  const opcoes=[
    ['falsa_explicacao','distincao','Ainda tem uma diferença entre '+a+' e '+b+'. Fui explicar '+f.sujeito+' e ganhei outra coisa pra explicar.'],
    ['circularidade','retorno','Pra entender '+n+', voltei ao que eu tinha dito sobre '+f.sujeito+'. Era de lá que eu estava tentando sair.'],
    ['confusao_temporal','tempo','Na hora de '+v+' eu ainda não tinha chegado nesta parte. Agora já posso dizer isso no passado.'],
    ['redundancia','contagem','Falei '+f.de+' e ainda expliquei '+n+'. Se eu juntar as explicações, o que eu tenho com certeza é mais explicação.'],
    ['falsa_profundidade','limite','Pensando mais fundo, '+a+' já é bastante coisa. Pra virar '+b+', ainda falta justamente essa diferença.']
  ].filter(([m])=>!ocupados.includes(m));
  return escolher(opcoes,rng);
}
