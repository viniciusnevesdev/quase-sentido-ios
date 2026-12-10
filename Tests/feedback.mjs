import assert from 'node:assert/strict';
import {preferenceModel,preferenceScore,gerarVariacoes,validar} from '../Engines/0.6.1/motor.mjs';
const a={percursos:[{nos:['amendoado','curvas','onda']}],regras:['rede:amendoado:1']};
const b={percursos:[{nos:['amendoado','amendoa','sal']}],regras:['rede:amendoado:2']};
const m=preferenceModel([{verdict:'Boa',metadata:a},{verdict:'Ruim',reasons:['Associação ruim'],metadata:b}]);
assert(preferenceScore(a,m)>0);assert(preferenceScore(b,m)<0);
assert.equal(preferenceScore(b,preferenceModel([{verdict:'Ruim',reasons:['Informação incorreta'],metadata:b}])),0);
assert.equal(preferenceScore(b,preferenceModel([{verdict:'Ruim',reasons:['Repetitivo'],metadata:b}])),0);
const d={modo:'profissional',textoBase:'Hoje foi uma unha preta no formato amendoado.',formato:'amendoado',obrigatorios:['ferro baixo'],estilo:3,nexo:'medio',extensao:'media'};
let changed=0;
for(let seed=1;seed<=16;seed++){
 const first=gerarVariacoes(d,{seed}),records=first.map((x,i)=>({verdict:i===0?'Ruim':'Boa',reasons:i===0?['Associação ruim']:[],metadata:x}));
 const next=gerarVariacoes(d,{seed,avaliacoes:records});assert.equal(new Set(next.map(x=>x.texto)).size,3);assert(next.every(x=>validar(x.texto,d).ok&&x.versao==='0.6.1'));
 if(next.some((x,i)=>x.texto!==first[i].texto))changed++;
}
assert(changed>0);console.log('Feedback: 48 legendas validadas; lotes alterados por preferência:',changed);
