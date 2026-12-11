import {preparar,literais,incluiLiteral} from '../0.6.0/entrada.mjs';
import {validar} from '../0.6.0/motor.mjs';
// Whole sentences only: do not remove a user's original text or facts.
const redundant=/^(?:Olha onde eu fui parar|Ué, como foi que eu cheguei nesse assunto|Gente, eu tava falando de outra coisa|Já temos mais um assunto que não estava na legenda inicialmente|Já começamos a conversar sobre o tempo|Já começamos uma conversa sobre temperatura|A legenda começou pequena, mas aparentemente tinha outros planos|Já é uma pequena demonstração de como uma legenda cresce)[.!?]+$/iu;
export function removeExplanation(row,input){
 const protectedTerms=literais(preparar(input));
 const chunks=row.texto.match(/[^.!?\n]+[.!?]+|[^.!?\n]+$|\n+|[.!?]+/gu)??[row.texto];
 let removed=0;
 const text=chunks.filter(part=>{
   if(!redundant.test(part.trim())||protectedTerms.some(t=>t.includes(part.trim())||incluiLiteral(part,t)))return true;
   removed++;return false;
 }).join('').replace(/ {2,}/gu,' ').replace(/ +\n/gu,'\n').trim();
 if(!removed||!validar(text,input).ok)return row;
 return {...row,texto:text,rematesRemovidos:removed};
}
const pick=(xs,r)=>xs[Math.floor(r()*xs.length)];
const items=['uma vírgula','um parêntese','a terça-feira','um envelope','o rodapé','um triângulo','a margem','o calendário','uma dobradiça','a segunda gaveta','o ponto final','o corredor','uma prateleira','o interfone'];
const actions=['solicitou a própria transferência','ficou pendente de horizontalidade','compareceu apenas no plural','devolveu o conceito de horário','foi devidamente promovido a advérbio','ficou responsável pela parte anterior de amanhã','apresentou uma ressalva em formato de vogal','solicitou a revisão do mês seguinte ao anterior'];
const conditions=['desde que o domingo esteja na vertical','sem prejuízo da vírgula subsequente','conforme a largura administrativa de fevereiro','antes da segunda metade da primeira metade','em caso de indisponibilidade de uma vogal'];
const ironic=[
 'Ainda bem que não foi necessário abrir uma comissão para decidir o óbvio.',
 'Que alívio não precisar de uma autorização interministerial para uma questão tão administrativa quanto essa.',
 'Felizmente, não foi preciso submeter a decisão à aprovação de três departamentos.',
 'Uma complexidade extraordinária para algo que já estava resolvido antes de virar assunto.',
 'Impressionante a quantidade de burocracia que a própria linguagem consegue criar sem sequer ter uma repartição.'
];
const sarcastic=[
 'Faltou só homologar o ponto final em três vias autenticadas.',
 'Agora sim, o departamento de assuntos absolutamente dispensáveis pode encerrar o expediente.',
 'Uma pena que a burocracia não seja remunerada por quantidade de sílabas.',
 'Aguardemos o parecer oficial do departamento de conclusões óbvias.'
];
export function creativeVariants(row,input,r){
 const d=preparar(input);
 // Only append a fictional or hypothetical aside, never a new real claim.
 // Keep mentions at the end and don't enlarge already long or short captions.
 if(d.extensao==='curta'||row.texto.length>650)return [];
 const mentionTail=row.texto.match(/\n+\s*(?:@[\w.]+\s*)+$/u)?.[0]??'';
 const main=mentionTail?row.texto.slice(0,-mentionTail.length).trimEnd():row.texto;
 const result=[];
 if(input.nexo==='quase_sem_nexo'){
   const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
   const a=pick(items,r),b=pick(actions,r),c=pick(conditions,r);
   result.push({id:'nonsense:ruptura:'+a+':'+b,op:'nonsense',text:cap(a)+' '+b+', '+c+'.'});
   result.push({id:'nonsense:conclusao:'+b,op:'nonsense',text:'Portanto, '+pick(items,r)+' '+b+'.'});
 }
 if(input.nexo!=='com_nexo' && d.modo==='profissional'){
   const sentence=pick(ironic,r);
   result.push({id:'ironia:'+ironic.indexOf(sentence),op:'ironia',text:sentence});
   const sharp=pick(sarcastic,r);result.push({id:'sarcasmo:'+sarcastic.indexOf(sharp),op:'sarcasmo',text:sharp});
 }
 return result.map(p=>({...row,texto:main+' '+p.text+mentionTail,operadorCriativo:p.op,ideiaCriativa:p.id,regras:[...(row.regras??[]),'humor:'+p.id]})).filter(x=>validar(x.texto,input).ok);
}
