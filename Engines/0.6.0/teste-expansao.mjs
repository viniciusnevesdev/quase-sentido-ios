import assert from 'node:assert/strict';
import {gerarVariacoes,validar} from './motor.mjs';
import {graphStats} from './rede.mjs';
import {gerarVariacoes as baseline} from '../../Engines/0.5.5/motor.mjs';
const input={modo:'profissional',textoBase:'A de hoje foi uma unha preta no formato amendoado',formato:'amendoado',obrigatorios:['ferro baixo'],mencoes:['@atelie'],estilo:3,nexo:'medio',extensao:'media'};
function measure(fn) {
 const h=[],all=[];
 for(let seed=1;seed<=20;seed++){const r=fn(input,{seed,historico:h});h.push(...r);all.push(...r)}
 assert.equal(all.length,60);
 assert(all.every(x=>validar(x.texto,input).ok));
 return {total:all.length,distinct:new Set(all.map(x=>x.texto)).size,quoted:all.filter(x=>x.texto.includes('“ferro baixo”')).length,almonds:all.filter(x=>/amêndoas?/iu.test(x.texto)).length,salt:all.filter(x=>/\bsal(?:zinho)?\b/iu.test(x.texto)).length,potato:all.filter(x=>/batat/iu.test(x.texto)).length,paths:new Set(all.flatMap(x=>(x.percursos??[]).map(p=>p.nos.join(' > ')))).size,examples:all.slice(0,3).map(x=>x.texto)};
}
const old=measure(baseline),next=measure(gerarVariacoes);
assert(next.paths>old.paths);
assert.equal(next.quoted,0);
assert(next.almonds<old.almonds);
let passed=0,errors=[];
const fixtures=[
 {modo:'profissional',procedimento:'Alongamento',formato:'amendoado',obrigatorios:['preto'],produtos:['Gel Uze'],mencoes:['@atelie']},
 {modo:'profissional',textoBase:'Hoje foi uma unha vermelha no formato quadrado.',obrigatorios:['brilho'],mencoes:['@atelie']},
 {modo:'profissional',formato:'bailarina',obrigatorios:['efeito magnético','acabamento fosco']},
 {modo:'profissional',formato:'oval',obrigatorios:['termo experimental desconhecido']},
 {modo:'pessoal',palavras:['chuva','aniversário'],obrigatorios:['fotografia']},
 {modo:'mensagem',textoBase:'Hoje estou pensando em você.',obrigatorios:['amizade']},
 {modo:'profissional',formato:'stiletto',obrigatorios:['gel','azul']},
 {modo:'pessoal',palavras:['Zabuflex'],associacoes:[{termo:'Zabuflex',associacoes:['céu','estrelas']}]},
];
for(const d of fixtures)for(const estilo of [1,3,5])for(const extensao of ['curta','media','longa'])for(const nexo of ['com_nexo','medio','quase_sem_nexo']){
 const input={...d,estilo,extensao,nexo};
 try{
 const r=gerarVariacoes(input,{seed:12345});assert.equal(new Set(r.map(x=>x.texto)).size,3);assert(r.every(x=>validar(x.texto,input).ok));passed+=3;
 }catch(e){errors.push({input,error:e.message})}
}
console.log(JSON.stringify({graph:graphStats(),baseline:old,experimental:next,regression:{passed,expected:fixtures.length*27*3,errors}},null,2));
if(errors.length)process.exitCode=1;
