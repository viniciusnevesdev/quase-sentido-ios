import assert from 'node:assert/strict';
import {gerarVariacoes,validar} from './motor.mjs';
import {lexicalStats,lexicalRelations,bridgePlans} from './raciocinio-060.mjs';
assert(lexicalStats().lemmas>40000);
assert(lexicalStats().semanticPointers>60000);
const vocab=['biblioteca','chuveiro','borboleta','cachorro','chave','cadeira','avião','janela','sapato','telefone','relógio','montanha','rio','jardim','farol','garrafa','cadeado','bicicleta','computador','caderno','avião','piano','pintura','madeira','espelho','fotografia','pássaro','casa','travesseiro','navio'];
let checked=0,lexHits=0,paths=new Set(),cross=new Set(),unknowns=0;
for(const v of vocab){
 const relations=lexicalRelations(v);
 if(relations.length)lexHits++;
 const d={modo:'pessoal',obrigatorios:[v],extensao:'media',nexo:'medio',estilo:3};
 const r=gerarVariacoes(d,{seed:42});
 assert(r.every(x=>validar(x.texto,d).ok));
 assert.equal(new Set(r.map(x=>x.texto)).size,3);
 for(const p of r.flatMap(x=>x.percursos??[]))paths.add(p.nos.join('>'));
 checked+=3;
}
for(const v of ['Zabuflex','minha amiga Ana','hoje foi um dia complicado','uma coisa diferente','meu produto experimental','Papelux X','aleatoriamente','constructor']){
 const d={modo:'profissional',textoBase:'Hoje fiz uma unha vermelha.',obrigatorios:[v],extensao:'media',nexo:'medio',estilo:3};
 const r=gerarVariacoes(d,{seed:44});assert(r.every(x=>validar(x.texto,d).ok));
 assert(r.every(x=>!x.texto.includes('“'+v+'”')));
 unknowns+=3;
}
const mixed={modo:'profissional',textoBase:'Hoje foi uma unha preta no formato amendoado.',formato:'amendoado',obrigatorios:['ferro baixo'],mencoes:['@atelie'],extensao:'media',nexo:'medio',estilo:3};
let h=[];
for(let seed=1;seed<=30;seed++){
 const r=gerarVariacoes(mixed,{seed,historico:h});assert(r.every(x=>validar(x.texto,mixed).ok));h.push(...r);
 for(const c of r.flatMap(x=>x.cruzamentos??[]))cross.add(c.id);
}
assert(cross.size>=6,'Cruzar conceitos em raciocínios variados');
const base={modo:'pessoal',textoBase:'Hoje visitei uma biblioteca.',extensao:'media',nexo:'medio',estilo:5};
const free=gerarVariacoes(base,{seed:31});
assert(free.every(x=>validar(x.texto,base).ok));assert(free.some(x=>x.percursos?.some(p=>p.termo.toLowerCase()==='biblioteca')));
console.log(JSON.stringify({lexicalStats:lexicalStats(),vocabulary:lexHits,totalVocabulary:vocab.length,validLexicalCaptions:checked,unknownCaptions:unknowns,mixedCaptions:h.length,uniqueMixed:new Set(h.map(x=>x.texto)).size,distinctLexicalPaths:paths.size,distinctCrossIdeas:cross.size,freeTextExamples:free.map(x=>x.texto),mixedExamples:h.filter(x=>x.cruzamentos?.length).slice(0,3).map(x=>x.texto)},null,2));
