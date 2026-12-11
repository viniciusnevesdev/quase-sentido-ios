import assert from 'node:assert/strict';
import {preferenceModel,preferenceScore,gerarVariacoes,validar} from '../Engines/0.6.2/motor.mjs';
import {removeExplanation} from '../Engines/0.6.2/humor.mjs';
const m={percursos:[{nos:['amendoado','curva','onda']}],regras:['rede:amendoado:1']};
const score=n=>preferenceScore(m,preferenceModel([{score:n,metadata:m}]));
assert(score(0)<score(2)&&score(2)<score(5)&&score(5)<score(8)&&score(8)<score(10));
assert.equal(score(5),0);assert.equal(score(99),0);
assert.equal(preferenceScore(m,preferenceModel([{score:0,reasons:['Informação incorreta'],metadata:m}])),0);
assert(preferenceScore(m,preferenceModel([{verdict:'Boa',metadata:m}]))>0);
assert(score(10)===preferenceScore(m,preferenceModel([{score:10,verdict:'Ruim',metadata:m}])));
const base={modo:'profissional',formato:'amendoado',obrigatorios:['ferro baixo'],mencoes:['@atelie'],estilo:3,extensao:'media',nexo:'quase_sem_nexo'};
const x={texto:'amendoado e ferro baixo. Olha onde eu fui parar.\n\n@atelie'};
assert.equal(removeExplanation(x,base).texto,'amendoado e ferro baixo.\n\n@atelie');
const protectedInput={...base,textoBase:'Olha onde eu fui parar.'};
assert.equal(removeExplanation(x,protectedInput).texto,x.texto);
let h=[],nonsense=0,irony=0,sarcasm=0,valid=0;
for(const nexo of ['com_nexo','medio','quase_sem_nexo'])for(let seed=1;seed<=10;seed++){
 const d={...base,nexo};const r=gerarVariacoes(d,{seed,historico:h,avaliacoes:[{score:9,metadata:m}]});
 assert.equal(new Set(r.map(x=>x.texto)).size,3);assert(r.every(x=>validar(x.texto,d).ok));
 nonsense+=r.filter(x=>x.operadorCriativo==='nonsense').length;irony+=r.filter(x=>x.operadorCriativo==='ironia').length;sarcasm+=r.filter(x=>x.operadorCriativo==="sarcasmo").length;valid+=3;h.push(...r);
}
assert(nonsense>0&&irony>0&&sarcasm>0);
console.log(JSON.stringify({valid,nonsense,irony,sarcasm,exampleNonsense:h.find(x=>x.operadorCriativo==='nonsense')?.texto,exampleIrony:h.find(x=>x.operadorCriativo==='ironia')?.texto},null,2));
