import {gerar as baseGenerate,gerarVariacoes as baseBatch,validar} from '../0.6.0/motor.mjs';
export {validar,pontuacaoValida,EntradaInvalida,MECANISMOS} from '../0.6.0/motor.mjs';
export const VERSION='0.6.1';
const rating={Boa:1,'Razoável':0,Ruim:-1};
function keys(x){
 const norm=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
 return [...new Set([
  ...(x.percursos??[]).map(p=>'path:'+p.nos.map(norm).join('>')),
  ...(x.percursos??[]).filter(p=>p.nos.length>1).map(p=>'edge:'+p.nos.slice(0,2).map(norm).join('>')),
  ...(x.cruzamentos??[]).map(c=>'bridge:'+c.id),
  ...(x.regras??[]).filter(s=>typeof s==='string'&&(/^(rede:|ponte:|digressao:)/u.test(s))).map(s=>'rule:'+s)
 ])];
}
export function preferenceModel(records=[]){
 const map=new Map();
 for(const r of records.slice(-500)){
  if(!Object.hasOwn(rating,r.verdict)||!r.metadata||r.reasons?.includes('Informação incorreta'))continue;
  // Do not mistake a complaint about length, literal insertion, or repetition
  // for a dislike of the underlying semantic subject.
  if(r.verdict==='Ruim'&&r.reasons?.length&&!r.reasons.some(x=>['Sem graça','Associação ruim','Artificial','Genérico'].includes(x)))continue;
  const vote=rating[r.verdict];if(!vote)continue;
  for(const k of keys(r.metadata)){
   const old=map.get(k)??{sum:0,n:0};old.sum+=vote;old.n++;map.set(k,old);
  }
 }
 return map;
}
export function preferenceScore(row,model){
 let score=0;
 for(const k of keys(row)){
  const v=model.get(k);if(v)score+=v.sum/(v.n+2)*(k.startsWith('edge:')?.7:1);
 }
 return Math.max(-2,Math.min(2,score));
}
const decorate=x=>({...x,versao:VERSION,motorBase:'0.6.0'});
export function gerar(input,opts={}){
 return gerarVariacoes(input,opts)[0];
}
export function gerarVariacoes(input,opts={}){
 const first=baseBatch(input,opts),model=preferenceModel(Array.isArray(opts.avaliacoes)?opts.avaliacoes:[]);
 if(!model.size)return first.map(decorate);
 const seed=opts.seed===undefined?undefined:(opts.seed+2654435761)>>>0;
 let second;
 try{second=baseBatch(input,{...opts,seed});}catch{return first.map(decorate)}
 const history=new Set([...(opts.anteriores??[]),...(opts.historico??[]).map(x=>x.texto)]);
 const used=new Set(),out=[];
 for(const a of first){
  const score=x=>preferenceScore(x,model)-(history.has(x.texto)?5:0);
  const candidates=[a,...second.filter(x=>Boolean(x.percursos?.length)===Boolean(a.percursos?.length))].filter(x=>!used.has(x.texto)&&!first.some(y=>y!==a&&y.texto===x.texto)&&validar(x.texto,input).ok);
  const best=candidates.sort((a,b)=>score(b)-score(a))[0]??a;
  used.add(best.texto);out.push({...decorate(best),preferencia:preferenceScore(best,model)});
 }
 return out;
}
