export class EntradaInvalida extends Error {
  constructor(campo, mensagem) { super(mensagem); this.name = 'EntradaInvalida'; this.campo = campo; }
}
function recusar(campo, motivo) { throw new EntradaInvalida(campo, motivo); }

// Léxico fechado herdado. Formas desconhecidas exigem revisão, nunca substituição.
const hifens = new Set(('livre-se proponha-se lembre-se prepare-se divirta-se sinta-se cuide-se bem-estar segunda-feira terça-feira quarta-feira quinta-feira sexta-feira guarda-chuva arco-íris micro-ondas anti-inflamatório recém-feito recém-feita diga-me conte-me ajude-me faz-se trata-se dá-se pode-se deve-se considera-se cor-de-rosa azul-claro verde-escuro rosa-claro rosa-choque').split(' '));
export function pontuacaoValida(texto) {
  if (typeof texto !== 'string') return false;
  const resto = texto.replace(/[\p{L}\p{M}\p{N}_]+(?:-[\p{L}\p{M}\p{N}_]+)+/gu,
    palavra => hifens.has(palavra.normalize('NFC').toLocaleLowerCase('pt-BR')) ? '' : palavra);
  return !/[\p{Dash}\p{Pd}\u00ad\u2043\u2500\u2501\u2e43\u2796]/u.test(resto);
}
export function campo(v, nome) {
  if (v == null) return '';
  if (typeof v !== 'string') recusar(nome, 'Informe texto em ' + nome + '.');
  const s = v.trim();
  if (s.length > 1500 || /[\p{Cc}\p{Cf}]/u.test(s.replace(/[\n\t]/g,''))) recusar(nome, 'Revise o tamanho e os caracteres de controle em ' + nome + '.');
  if (!pontuacaoValida(s)) recusar(nome, 'Traço ou hífen não reconhecido em ' + nome + '. Confira a grafia original.');
  return s;
}
export function listaEntrada(v, nome, max = 50) {
  if (v == null) return [];
  if (!Array.isArray(v) || v.length > max) recusar(nome, 'Informe até ' + max + ' itens em ' + nome + '.');
  return [...new Set(v.map(s => campo(s,nome)).filter(Boolean))];
}
export const perfil = /^@[A-Za-z0-9_](?:[A-Za-z0-9_.]{0,28}[A-Za-z0-9_])?$/;
export const literais = d => [d.procedimento,d.formato,...d.produtos,d.textoBase,...d.palavras,...d.obrigatorios,...d.mencoes].filter(Boolean);
export const contas = s => s.match(/(?<![\p{L}\p{N}_.@])@[\w]+(?:\.[\w]+)*/gu) ?? [];
const dobrar = s => s.normalize('NFC').toLocaleLowerCase('pt-BR');
const formas = ['quadrado','oval','redondo','amendoado','bailarina','stiletto'];
function conflitos(d) {
  const fatos = [...d.produtos,d.formato,d.procedimento].filter(Boolean).map(dobrar);
  const declaracoes=[['textoBase',[d.textoBase]],['obrigatorios',d.obrigatorios],['palavras',d.palavras],['procedimento',[d.procedimento]]];
  const polaridade=new Map();
  for (const [nome, lista] of declaracoes) {
    for(const s of lista.flatMap(x=>dobrar(x).split(/[.!?;\n]+/u))){
      const m=s.trim().match(/^(?:eu )?(não |nunca |jamais )?((?:quero|vou|pretendo|gosto|usei|escolhi|fiz) .+)$/u);
      if(!m)continue;
      const sinal=Boolean(m[1]);
      if(polaridade.has(m[2])&&polaridade.get(m[2])!==sinal)recusar(nome,'Há declarações com sentidos opostos. Confira a intenção.');
      polaridade.set(m[2],sinal);
    }
    for (const frase of lista.map(dobrar)) {
      for (const m of frase.matchAll(/(?:^|[^\p{L}])(?:sem|não (?:usei|utilizei|apliquei|fiz|escolhi)|não foi usado|não foi usado o|nunca usei)\s+(?:(?:o|a|os|as|nenhum|nenhuma)\s+)?([^.,!?;\n]+)/gu)) {
        const alvo = m[1].split(/\s+(?:mas|porque|neste|nesta|hoje|e com)\b/)[0].trim();
        if(/^(?:só|somente|apenas)\s/u.test(alvo))continue;
        const contem = (a,b) => (' '+a+' ').includes(' '+b+' ');
        if (fatos.some(f => !(nome==='procedimento'&&f===frase) && (contem(f,alvo) || contem(alvo,f)))) recusar(nome, 'Há uma negação que conflita com a seleção profissional. Confira os campos.');
      }
      const forma = frase.match(/(?:formato (?:final )?(?:foi |ficou |é )?(?:o )?)(quadrado|oval|redondo|amendoado|bailarina|stiletto)(?!\p{L})/u);
      const negada=forma && /(?:não (?:fiz|escolhi|usei)|sem) (?:o )?$/u.test(frase.slice(0,forma.index));
      if (forma && !negada && formas.includes(dobrar(d.formato)) && forma[1] !== dobrar(d.formato))
        recusar(nome, 'O formato citado diverge do formato selecionado. Confira os campos.');
    }
  }
}
export function preparar(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) recusar('entrada','Entrada inválida.');
  const {modo='pessoal', intensidade=3, extensao='media'} = input;
  if (!['profissional','pessoal','mensagem'].includes(modo)) recusar('modo','Modo desconhecido.');
  if (!Number.isInteger(intensidade) || intensidade<1 || intensidade>5) recusar('intensidade','Escolha de 1 a 5.');
  if (!['curta','media','longa'].includes(extensao)) recusar('extensao','Extensão desconhecida.');
  const d={modo,intensidade,extensao};
  for (const k of ['procedimento','formato','textoBase']) d[k]=campo(input[k],k);
  for (const k of ['produtos','obrigatorios','palavras']) d[k]=listaEntrada(input[k],k);
  d.mencoes=[...new Set(listaEntrada(input.mencoes,'mencoes',5).map(x=>x.startsWith('@')?x:'@'+x))];
  if (d.mencoes.some(x=>!perfil.test(x)||x.includes('..'))) recusar('mencoes','Confira o nome de cada perfil.');
  if (d.modo!=='profissional' && (d.formato||d.procedimento||d.produtos.length)) recusar('modo','Use o modo profissional para informar dados do trabalho.');
  if (d.textoBase && d.palavras.length) recusar('textoBase','Escolha entre palavras e texto-base.');
  if (new Set(literais(d).flatMap(contas)).size>5) recusar('mencoes','Há mais de cinco contas nos campos.');
  conflitos(d);
  return d;
}
export function incluiLiteral(texto,valor){
  const palavra=/[\p{L}\p{N}\p{M}_]/u;
  let inicio=0;
  while(inicio<=texto.length){
    const i=texto.indexOf(valor,inicio);
    if(i<0)return false;
    const fim=i+valor.length;
    if(!(palavra.test(valor[0])&&i>0&&palavra.test(texto[i-1])) &&
       !(palavra.test(valor.at(-1))&&fim<texto.length&&palavra.test(texto[fim])))return true;
    inicio=i+1;
  }
  return false;
}
export function verificar(texto,d) {
  const pontuacao=pontuacaoValida(texto);
  const s=typeof texto==='string'?texto:'';
  const presentes=new Set(contas(s)), esperadas=new Set(literais(d).flatMap(contas));
  const ausentes=literais(d).filter(v=>!incluiLiteral(s,v) || (d.mencoes.includes(v) && !presentes.has(v)));
  const extras=[...presentes].filter(x=>!esperadas.has(x));
  return {ok:!!s.trim() && pontuacao && !ausentes.length && !extras.length,ausentes,pontuacao,extras};
}
export const validar=(texto,input)=>verificar(texto,preparar(input));
