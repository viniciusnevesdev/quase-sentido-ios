import {removeExplanation,creativeVariants} from './humor.mjs';
import {gerar as baseGenerate,gerarVariacoes as baseBatch,validar} from '../0.6.0/motor.mjs';
export {validar,pontuacaoValida,EntradaInvalida,MECANISMOS} from '../0.6.0/motor.mjs';
export const VERSION='0.6.2';
const rating={Boa:1,'Razoável':0,Ruim:-1};
function keys(x){
 const norm=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
 return [...new Set([
  ...(x.percursos??[]).map(p=>'path:'+p.nos.map(norm).join('>')),
  ...(x.percursos??[]).filter(p=>p.nos.length>1).map(p=>'edge:'+p.nos.slice(0,2).map(norm).join('>')),
  ...(x.cruzamentos??[]).map(c=>'bridge:'+c.id),
  ...(x.regras??[]).filter(s=>typeof s==='string'&&(/^(rede:|ponte:|digressao:|humor:)/u.test(s))).map(s=>'rule:'+s)
 ])];
}
export function preferenceModel(records=[]){
 const map=new Map();
 for(const r of records.slice(-500)){
  if(!r.metadata||r.reasons?.includes('Informação incorreta'))continue;
  const numeric=Number.isInteger(r.score)&&r.score>=0&&r.score<=10;
  if(!numeric&&!Object.hasOwn(rating,r.verdict))continue;
  const vote=numeric?(r.score-5)/5:rating[r.verdict];
  // Do not mistake a complaint about length, literal insertion, or repetition
  // for a dislike of the underlying semantic subject.
  if(vote<0&&r.reasons?.length&&!r.reasons.some(x=>['Sem graça','Associação ruim','Artificial','Genérico','Pouco criativo'].includes(x)))continue;
  if(!vote)continue;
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
 const seed=opts.seed===undefined?undefined:(opts.seed+2654435761)>>>0;
 let n=seed??Math.floor(Math.random()*4294967296);
 const rng=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
 let second=[];
 if(model.size){try{second=baseBatch(input,{...opts,seed});}catch{}}
 const history=new Set([...(opts.anteriores??[]),...(opts.historico??[]).map(x=>x.texto)]);
 const recent=new Set((opts.historico??[]).slice(-24).map(x=>x.ideiaCriativa).filter(Boolean));
 const used=new Set(),out=[];
 for(const [i,a] of first.entries()){
  const bases=[a,...second.filter(x=>Boolean(x.percursos?.length)===Boolean(a.percursos?.length))];
  const cleaned=bases.map(x=>removeExplanation(x,input));
  const variants=cleaned.flatMap(x=>creativeVariants(x,input,rng));
  const score=x=>preferenceScore(x,model)-(history.has(x.texto)?5:0)
     -(recent.has(x.ideiaCriativa)?2:0)+(x.rematesRemovidos ? 0.1 : 0)
     +(i===0&&input.nexo==='quase_sem_nexo'&&x.operadorCriativo==='nonsense'?1.25:0)
     +(i===1&&input.nexo==='medio'&&x.operadorCriativo==='ironia' ? 0.7 : 0)
     +(i===2&&input.nexo==='medio'&&x.operadorCriativo==='sarcasmo' ? 0.7 : 0);
  const candidates=[...cleaned,...variants,a].filter(x=>!used.has(x.texto)&&!first.some(y=>y!==a&&y.texto===x.texto)&&validar(x.texto,input).ok);
  const best=candidates.sort((a,b)=>score(b)-score(a))[0]??a;
  // Preserve distinct outputs, even when a rewrite converges with another row.
  used.add(best.texto);out.push({...decorate(best),preferencia:preferenceScore(best,model)});
 }
 return out;
}
