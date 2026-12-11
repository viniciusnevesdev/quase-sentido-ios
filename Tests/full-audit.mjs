import assert from 'node:assert/strict';
import {gerarVariacoes,validar,preferenceModel,preferenceScore,semanticCandidates} from '../Engines/0.6.3/motor.mjs';
import {validarAssociacoes} from '../Engines/0.6.3/associacoes.mjs';
import {pontuacaoValida,listaEntrada} from '../Engines/0.6.3/entrada.mjs';
assert(pontuacaoValida('Marca-X, azul-claro, bem-estar'));
assert(!pontuacaoValida('Gel — B'));
assert(!pontuacaoValida('Gel - B'));
assert.deepEqual(listaEntrada(['Marca-X'],'catálogo',500),['Marca-X']);
assert.equal(validarAssociacoes([{termo:'azul-claro',associacoes:['guarda-chuva']}]).length,1);
const base={modo:'profissional',formato:'amendoado',cor:'preto',obrigatorios:['ferro baixo','preto'],produtos:['Marca-X'],mencoes:['@atelie'],nexo:'medio',estilo:3,extensao:'media'};
assert(!validar('Formato amendoado, preto, Marca-X, ferro baixo. Usei Gel B e o formato ficou quadrado.\n\n@atelie',base).ok);
assert(!validar('Formato amendoado, preto, Marca-X, ferro baixo. Eu comecei falando sobre isso e já cheguei à questão de outra coisa.\n\n@atelie',base).ok);
const preserved={...base,textoBase:'Eu comecei falando sobre a unha.'};
assert(gerarVariacoes(preserved,{seed:1}).every(x=>x.texto.includes(preserved.textoBase)));
const old={texto:'Eu comecei falando sobre isso.',nexo:'medio',extensao:'longa',ideiaCriativa:'test',operadorCriativo:'ironia',percursos:[{nos:['a','b']}]};
for(const reason of ['Explica a piada','Nexo inadequado','Repetitivo','Termo mal integrado','Excessivamente longo','Sem graça','Associação ruim']){
 assert(preferenceScore(old,preferenceModel([{metadata:old,score:0,reasons:[reason]}]))<0,reason);
}
assert(preferenceScore(old,preferenceModel([{metadata:old,score:0,reasons:['Informação incorreta']}]))===0);
const cases=[
 {modo:'profissional',textoBase:'A de hoje foi uma unha preta no formato amendoado',formato:'amendoado',obrigatorios:['ferro baixo'],mencoes:['@atelie']},
 {modo:'profissional',procedimento:'Manutenção',formato:'quadrado',produtos:['Gel A','Top coat B'],obrigatorios:['vermelho','glitter']},
 {modo:'pessoal',textoBase:'Hoje encontrei minha amiga na biblioteca',obrigatorios:['café']},
 {modo:'mensagem',palavras:['aniversário','amizade'],obrigatorios:['minha amiga Ana']},
 {modo:'profissional',formato:'amendoado',obrigatorios:['Zabuflex']},
 {modo:'profissional',formato:'oval',obrigatorios:['sem brilho','preto']},
 {modo:'pessoal',palavras:['fotografia','cinema'],obrigatorios:['uma coisa diferente']},
 {modo:'profissional',formato:'quadrado',obrigatorios:['não gosto de café']},
 {modo:'profissional',produtos:['Marca-X'],formato:'quadrado',mencoes:['@a','@b','@c','@d','@e'],obrigatorios:['nude']},
 {modo:'mensagem',textoBase:'Obrigado por tudo!'},
 {modo:'pessoal'},
 {modo:'profissional',formato:'quadrado',associacoes:[{termo:'quadrado',associacoes:['azulejo','guarda-chuva']}]}
];
let tested=0,fail=[],meta=0,repeated=0,inversions=[],lengthViolations=0,absurdShort=0;
for(let j=0;j<cases.length;j++)for(const nexo of ['com_nexo','medio','quase_sem_nexo']){
 let stats=[];
 for(const extensao of ['curta','media','longa']){
   const d={...cases[j],nexo,extensao,estilo:3};let h=[],lengths=[];
   for(let seed=1;seed<=4;seed++){
     try{
       const r=gerarVariacoes(d,{seed,historico:h,anteriores:h.map(x=>x.texto)});
       assert.equal(r.length,3);assert.equal(new Set(r.map(x=>x.texto)).size,3);
       for(const x of r){
         const v=validar(x.texto,d);assert(v.ok,JSON.stringify(v));tested++;
         if(v.explica)meta++;
         if(h.some(y=>y.texto===x.texto))repeated++;
         if(x.extensaoAjustada)lengthViolations++;
         if(nexo==='quase_sem_nexo'&&extensao==='curta'&&x.regras.some(y=>y.startsWith('humor:absurdo:')))absurdShort++;
         lengths.push(x.palavras);
       }
       h.push(...r);
     }catch(e){fail.push({j,nexo,extensao,seed,message:e.message})}
   }
   stats.push(lengths);
 }
 if(stats.every(a=>a.length)&&!(Math.max(...stats[0])<Math.min(...stats[1])&&Math.max(...stats[1])<Math.min(...stats[2])))inversions.push({j,nexo,stats:stats.map(a=>[Math.min(...a),Math.max(...a)])});
}
const report={tested,failCount:fail.length,fail:fail.slice(0,12),meta,repeated,lengthViolations,inversions,absurdShort,semanticCandidates:semanticCandidates(base).length};
console.log(JSON.stringify(report,null,2));
assert.equal(fail.length,0);assert.equal(meta,0);assert.equal(repeated,0);assert.equal(lengthViolations,0);assert.equal(inversions.length,0);assert(absurdShort>0);
