import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const records=JSON.parse(fs.readFileSync('Engines/origins.json','utf8'));
for(const row of records)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(row.file)).digest('hex'),row.sha256,row.file);
const versions=[...new Set(records.map(x=>x.engine))];
let count=0;
for(const v of versions){
 const context=vm.createContext({});vm.runInContext(fs.readFileSync('Resources/engine-'+v+'.js','utf8'),context);
 const m=await import('../Engines/'+v+'/motor.mjs');
 let n=0;
 for(const modo of ['profissional','pessoal','mensagem'])for(const extensao of ['curta','media','longa'])for(const intensidade of [1,3,5]) {
 const d=v==='original'?{theme:'Fotografia',style:'news',level:intensidade,length:{curta:'short',media:'medium',longa:'long'}[extensao],emoji:false}:{modo,extensao,intensidade,nexo:['com_nexo','medio','quase_sem_nexo'][(intensidade-1)/2],estilo:intensidade,obrigatorios:['naturalidade'],mencoes:['@atelie'],palavras:modo==='profissional'?[]:['fotografia'],...(modo==='profissional'?{procedimento:'Alongamento',formato:'quadrado',produtos:['Esmalte nude'],cor:'naturalidade'}:{})};
 const r=JSON.parse(context.QS.run(d,[],12345)); assert.equal(r.length,3);assert.equal(new Set(r.map(x=>x.texto)).size,3);
 if(v!=='original'){
  for(const x of r)assert(m.validar(x.texto,d).ok);
  if(m.gerarVariacoes)assert.deepEqual(r,JSON.parse(JSON.stringify(m.gerarVariacoes(d,{seed:12345,anteriores:[],historico:[]}))));
  else assert.deepEqual(r[0],JSON.parse(JSON.stringify(m.gerar(d,{seed:12345,anteriores:[],historico:[]}))));
 }
 n+=r.length;
 }
 if(v==='0.5.5'){
  const a=[{termo:'Magnético',associacoes:['Ímã de geladeira'],significado:'',orientacao:''}];
  assert.deepEqual(JSON.parse(context.QS.importAssociations(context.QS.exportAssociations(a))),a);
 }
 console.log(v+': '+n+' saídas verificadas');count+=n;
}
console.log('Total:',count);
