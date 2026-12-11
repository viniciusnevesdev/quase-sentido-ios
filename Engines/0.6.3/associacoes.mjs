import {campo,contas,EntradaInvalida} from './entrada.mjs';
export const chave=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR').trim().replace(/\s+/gu,' ');
const pick=(xs,r)=>xs[Math.floor(r()*xs.length)];
const unique=xs=>[...new Set(xs)];
const fail=m=>{throw new EntradaInvalida('associacoes',m)};
const atom=(v,n,limit)=>{
 const s=campo(v,n);
 if(s.length>limit||/[\r\n<>]/u.test(s)||contas(s).length)fail('Revise '+n+': use uma expressão curta, sem marcações ou linhas extras.');
 return s;
};
export function validarAssociacoes(a=[]){
 if(!Array.isArray(a)||a.length>200)fail('Use até 200 termos no catálogo de associações.');
 const seen=new Set();
 return a.map(o=>{
  if(!o||typeof o!=='object'||Array.isArray(o))fail('Registro de associação inválido.');
  const termo=atom(o.termo,'termo',120);
  if(!termo||/[.!?;:]$/u.test(termo)||seen.has(chave(termo)))fail('Termos vazios ou duplicados.');
  seen.add(chave(termo));
  if(!Array.isArray(o.associacoes)||o.associacoes.length<1||o.associacoes.length>12)fail('Informe de 1 a 12 associações por termo.');
  const associacoes=unique(o.associacoes.map(x=>atom(x,'associação',120)));
  if(associacoes.some(x=>!x||chave(x)===chave(termo)||/[.!?;:]$/u.test(x)))fail('Use associações distintas do termo e sem pontuação final.');
  const significado=typeof o.significado==='string'?o.significado.trim():'';
  const orientacao=typeof o.orientacao==='string'?o.orientacao.trim():'';
  if(significado.length>600||orientacao.length>600)fail('Notas limitadas a 600 caracteres.');
  return {termo,associacoes,significado,orientacao};
 });
}
export function importarAssociacoes(texto){
 let p;try{p=JSON.parse(texto)}catch{fail('JSON inválido. Copie um catálogo exportado pelo aplicativo.')}
 if(p?.schema!=='quase-sentido.associacoes.v1')fail('Formato de catálogo incompatível.');
 return validarAssociacoes(p.registros);
}
export const exportarAssociacoes=a=>JSON.stringify({schema:'quase-sentido.associacoes.v1',registros:validarAssociacoes(a)},null,2);
