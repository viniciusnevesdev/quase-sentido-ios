import {build} from 'esbuild';
import fs from 'node:fs/promises';
const versions=['original','0.1.0','0.2.0','0.3.0','0.3.1','0.4.0','0.5.0','0.5.1','0.5.3','0.5.5','0.6.0','0.6.1','0.6.2','0.6.3'];
for(const v of versions.filter(v=>!process.argv[2]||v===process.argv[2])){
 const legacy=v==='original';
 const extra=v==="0.6.3"?"import * as assoc from './Engines/0.6.3/associacoes.mjs'; import {listaEntrada} from './Engines/0.6.3/entrada.mjs';":v==='0.5.5'?"import * as assoc from './Engines/0.5.5/digressao-054.mjs'; import {listaEntrada} from './Engines/0.5.5/entrada.mjs';":"";
 const src="import * as engine from './Engines/"+v+"/motor.mjs';"+extra+
 `globalThis.QS={version:${JSON.stringify(v)},run(input,history=[],seed=null,feedback=[],allTexts=[]){
  const options={anteriores:[...new Set([...history.map(x=>x.texto),...allTexts])],historico:history};
  if(seed!==null)options.seed=seed;
  if(${['0.6.1','0.6.2','0.6.3'].includes(v)})options.avaliacoes=feedback;
  let results=[];
  if(${legacy}){
    let r=Math.random;if(seed!==null){let n=seed>>>0;r=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
    for(let i=0;i<150&&results.length<3;i++){let texto=engine.generateText(input,r);
      if(!results.some(x=>x.texto===texto))results.push({texto,versao:'original'});}
  }else if(typeof engine.gerarVariacoes==='function'){
    results=engine.gerarVariacoes(input,options);
  }else{
    for(let i=0;i<3;i++){const op={...options,anteriores:[...options.anteriores,...results.map(x=>x.texto)],historico:[...history,...results]};if(seed!==null)op.seed=(seed+i)>>>0;
      const x=engine.gerar(input,op); results.push(x);}
  }
  if(results.length!==3||new Set(results.map(x=>x.texto)).size!==3)throw Error('Não foi possível gerar três opções distintas. Tente novamente.');
  if(!${legacy}&&!results.every(x=>engine.validar(x.texto,input).ok))throw Error('Falha na verificação dos dados obrigatórios.');
  return JSON.stringify(results);
 }${['0.5.5','0.6.3'].includes(v)?",validateAssociations(a){return JSON.stringify(assoc.validarAssociacoes(a));},importAssociations(s){return JSON.stringify(assoc.importarAssociacoes(s));},exportAssociations(a){return assoc.exportarAssociacoes(a);},validateCatalog(a){return JSON.stringify(listaEntrada(a,'catálogo',500));}":""}${v==='0.6.3'?",semanticCandidates(input){return JSON.stringify(engine.semanticCandidates(input));}":""}};
 `;
 await build({stdin:{contents:src,resolveDir:process.cwd(),sourcefile:'bridge-'+v+'.js'},bundle:true,format:'iife',target:'safari17',platform:'neutral',outfile:'Resources/engine-'+v+'.js',legalComments:'inline',logLevel:'warning'});
}
