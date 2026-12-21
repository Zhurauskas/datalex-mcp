import fs from 'node:fs'
import assert from 'node:assert/strict'
const lines = name => fs.readFileSync('src/'+name+'.txt','utf8').trim().split(/\r?\n/).filter(Boolean)
const refs = new Map(), aliases = new Map()
const slugify = s => s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
for (const line of lines('refs')) {
  const [keys,title,url] = line.split('|')
  for (const key of keys.split(' ')) refs.set(key,{title,url:url.startsWith('https:')?url:'https://www.postgresql.org/docs/current/'+url+'.html'})
}
for (const line of lines('aliases')) {
  const [id,tags] = line.split('|')
  aliases.set(id,tags.split(';'))
}
const cases=new Map(lines('cases').map(t=>t.split('|')))
let category
const rows = new Map()
for(const line of lines('entries')){
  if(line.startsWith('#')) {category=line.slice(1); continue}
  const [raw,title,definition,implementation,example,links,...extra] = line.split('|')
  const id=raw.replace(/^[+!]/,'')
  const type=raw.startsWith('+')?'function':raw.startsWith('!')?'workflow':'term'
  assert(!rows.has(id) && category && title && definition && implementation && example && links && !extra.length,id)
  assert(refs.has(id),'missing reference '+id)
  const detail = type==='workflow'?{steps:example.split('~')}:example.startsWith('>')?
    {sql:example.slice(1).replaceAll('; ',';\n'),dialect:'PostgreSQL'}:{illustration:example}
  if(type==='workflow')assert(detail.steps.length>=3)
  if(type==='function')assert(detail.sql)
  rows.set(id,{slug:slugify(title),title,type,category,categoryId:slugify(category),aliases:aliases.get(id)||[],definition,implementation,documentedUse:cases.get(id),...detail,related:links.split(' '),source:refs.get(id)})
}
for(const tag of [...refs.keys(),...aliases.keys(),...cases.keys()])assert(rows.has(tag),tag)
export const entries=[...rows.values()]
for(const e of entries) e.related=e.related.map(id=>{assert(rows.has(id),id);return rows.get(id).slug})
assert.equal(new Set(entries.map(e=>e.slug)).size,entries.length)
assert(entries.filter(e=>e.type==='term').length>=100)
fs.writeFileSync('dist/dictionary.json', JSON.stringify(entries,null,2))
const bySlug=new Map(entries.map(e=>[e.slug,e]))
const md=['# DataLex · Database dictionary','The examples illustrate the methods. Follow each reference for the original documentation or published case. SQL targets PostgreSQL.']
for (const category of new Set(entries.map(e=>e.category))){
  md.push('## '+category)
  for(const e of entries.filter(v=>v.category===category)) {
    md.push('<a id="entry-'+e.slug+'"></a>\n### '+e.title+' · '+e.type,e.definition,e.implementation,
    ...(e.documentedUse?['**Documented use**  '+e.documentedUse]:[]),
    e.sql?'\x60\x60\x60sql\n'+e.sql+'\n\x60\x60\x60':e.steps?e.steps.map((s,i)=>(i+1)+'. '+s).join('\n'):'**Illustration**  '+e.illustration,
    'Related — '+e.related.map(t=>'['+bySlug.get(t).title+'](#entry-'+t+')').join(', '),
    '['+e.source.title+']('+e.source.url+')')
  }
}
fs.writeFileSync('dist/dictionary.md',md.join('\n\n')+'\n')
console.log(entries.length,'entries,',entries.filter(e=>e.sql).length,'SQL examples,',new Set(entries.map(e=>e.source.url)).size,'references')
