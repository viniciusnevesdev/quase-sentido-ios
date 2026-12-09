"""Import OMW 1.4 Portuguese + PWN 3.0 semantic pointers, reproducibly.
Usage: python3 importar.py omw-1.4.zip wordnet.zip
Only lemmas, POS and pointers. No definitions, no English translations.
Derived dataset remains CC BY-SA 3.0; upstream licenses accompany it.
"""
import sys, zipfile, json, pathlib, hashlib, collections, unicodedata, re
out=pathlib.Path(__file__).resolve().parent
omw,wn=map(pathlib.Path,sys.argv[1:])
a,b=zipfile.ZipFile(omw),zipfile.ZipFile(wn)
def key(s):
 return ''.join(c for c in unicodedata.normalize('NFD',s.lower()) if unicodedata.category(c)!='Mn')
groups=collections.defaultdict(set)
for line in a.read('omw-1.4/por/wn-data-por.tab').decode().splitlines():
 if line.startswith('#'):continue
 cols=line.split('\t')
 if len(cols)<3 or cols[1]!='lemma':continue
 id,_,word=cols[:3]
 word=word.replace('_',' ').strip()
 if len(word)<=80 and re.fullmatch(r'[\wÀ-ÿ -]+',word,re.UNICODE):groups[id].add(word)
ids=sorted(groups); ix={id:i for i,id in enumerate(ids)}
rels={'@':'hiperonimo','~':'hiponimo','#m':'membro_de','#s':'substancia_de','#p':'parte_de','%m':'tem_membro','%s':'tem_substancia','%p':'tem_parte','&':'similar','=':'atributo','^':'relacionado','*':'implica','>':'causa'}
adj=collections.defaultdict(set)
for pos,filename in [('n','noun'),('v','verb'),('a','adj'),('r','adv')]:
 for line in b.read('wordnet/data.'+filename).decode('utf-8').splitlines():
  if not line or not line[0].isdigit():continue
  parts=line.split('|',1)[0].split()
  src=parts[0]+'-'+pos
  if src not in ix:continue
  count=int(parts[3],16); j=4+2*count; n=int(parts[j]);j+=1
  for k in range(n):
   sym,off,p,target=parts[j+4*k:j+4*k+4]; dest=off+'-'+('a' if p=='s' else p)
   if sym in rels and dest in ix and target=='0000':adj[src].add((sym,ix[dest]))
rows=[[id[-1],sorted(groups[id],key=lambda w:(len(w),w)),sorted(adj[id])] for id in ids]
lookup=collections.defaultdict(list)
for i,(_,words,_) in enumerate(rows):
 for word in words:
  k=key(word)
  if i not in lookup[k]:lookup[k].append(i)
stats={'synsets':len(rows),'lemmas':len(lookup),'memberships':sum(len(x[1]) for x in rows),'semanticPointers':sum(len(x[2]) for x in rows),'sourceSHA256':{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in (omw,wn)}}
for archive,name,target in [(a,'omw-1.4/por/LICENSE','LICENSE-OpenWN-PT.txt'),(a,'omw-1.4/por/README','README-OpenWN-PT.txt'),(a,'omw-1.4/por/citation.bib','citation-OpenWN-PT.bib'),(b,'wordnet/LICENSE','LICENSE-Princeton-WordNet.txt'),(b,'wordnet/citation.bib','citation-Princeton-WordNet.bib')]:
 (out/target).write_bytes(archive.read(name))
data={'rows':rows,'index':dict(sorted(lookup.items())),'relations':rels,'stats':stats}
(out/'dados.mjs').write_text('/* Derived from OpenWN-PT / OMW 1.4 and Princeton WordNet 3.0; see accompanying licenses. CC BY-SA 3.0 for derived lexical data. */\nexport default '+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
(out/'estatisticas.json').write_text(json.dumps(stats,indent=2)+'\n')
print(json.dumps(stats))
