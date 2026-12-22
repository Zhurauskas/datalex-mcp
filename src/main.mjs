import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { createMcpExpressApp } from '@modelcontextprotocol/sdk/server/express.js'
import { z } from 'zod'
import entries from '../dist/dictionary.json' with {type:'json'}

const info={name:'datalex',version:'1.0.0'}
const normalize = s => s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const types=['term','function','workflow']
const categories = [...new Set(entries.map(e=>e.categoryId))].map(id=>{
  const group=entries.filter(e=>e.categoryId===id)
  return {id,name:group[0].category,total:group.length,...Object.fromEntries(types.map(type=>[type+'s',group.filter(e=>e.type===type).length]))}
})
const byName = new Map(), neighbors = new Map(entries.map(e=>[e.slug,new Set(e.related)]))
for (const e of entries){
  for(const name of [e.slug,e.title,...e.aliases]){
    const key=normalize(name)
    if(byName.has(key)&&byName.get(key)!==e)throw Error('Ambiguous alias '+key)
    byName.set(key,e)
  }
  for(const dest of e.related)neighbors.get(dest).add(e.slug)
}
function resolve(slug){
  const entry=byName.get(normalize(slug))
  if(!entry)throw Error('Unknown entry "'+slug+'". Use search_terms to find its slug.')
  return entry
}
function compact({slug,title,type,category,definition}){
  return {slug,title,type,category,definition}
}
const common=new Set('a an how can i to do is in and or on the this for of with my what at by are from'.split(' '))
function tokens(text){
  return [...new Set(normalize(text).split(' ').filter(k=>k&&!common.has(k)).map(k=>k.length>4?k.replace(/ies$/,'y').replace(/(?<!s)s$/,''):k))]
}
const index=entries.map(e=>{
  const weights=new Map()
  for (const [field,w] of [[e.title,12],[e.aliases.join(' '),9],[e.definition,5],[e.category,3],[e.implementation,2],[e.documentedUse||'',2],[e.source.title,1],[e.illustration||e.steps?.join(' ')||e.sql,1]])
    for (const word of tokens(field)) if(!weights.has(word)) weights.set(word,w)
  return {e,weights}
})
const frequencies=new Map()
for(const item of index)for(const token of item.weights.keys()) frequencies.set(token,(frequencies.get(token)||0)+1)
function search({query='',category,type,limit=10,offset=0}={}){
  const group=category&&categories.find(c=>normalize(c.id)===normalize(category)||normalize(c.name)===normalize(category))
  if(category&&!group)throw Error('Unknown category. Use list_categories for valid IDs.')
  const phrase=normalize(query), exact=byName.get(phrase), words=tokens(query)
  const ranked=[]
  for(const {e,weights} of index){
    if((group&&e.categoryId!==group.id)||(type&&e.type!==type)) continue
    let score=0, matched=0
    for(const word of words){
      const w=weights.get(word)
      if(w){matched++;score+=w*Math.log(1+entries.length/frequencies.get(word))}
      else if(word.length>=3&&[...weights].some(t=>t[1]>=9&&t[0].startsWith(word))){score+=3;matched++}
    }
    if(phrase&&normalize(e.title).includes(phrase))score+=35
    if(e===exact)score+=10000
    if(!score&&query.trim()) continue
    ranked.push({e,score:score*(1+matched/Math.max(1,words.length))})
  }
  ranked.sort((a,b)=>b.score-a.score||a.e.title.localeCompare(b.e.title))
  return {total:ranked.length,offset,nextOffset:offset+limit<ranked.length?offset+limit:null,results:ranked.slice(offset,offset+limit).map(r=>compact(r.e))}
}
function related({slug}){
  const e=resolve(slug)
  return {entry:e.title,results:[...neighbors.get(e.slug)].map(s=>compact(resolve(s)))}
}
function path({from,to}){
  const start=resolve(from).slug,end=resolve(to).slug, queue=[[start]], seen=new Set([start])
  for(const chain of queue){
    if(chain.at(-1)===end)return {hops:chain.length-1,relation:'Undirected editorial cross-references, not prerequisite order.',entries:chain.map(s=>compact(resolve(s)))}
    for(const n of neighbors.get(chain.at(-1)))if(!seen.has(n)){seen.add(n);queue.push([...chain,n])}
  }
  throw Error('No connection found.')
}
const name=z.string().trim().min(1).max(120)
const filters={query:z.string().max(300).optional(),category:name.optional().describe('Category ID from list_categories'),limit:z.number().int().min(1).max(50).optional(),offset:z.number().int().nonnegative().max(100000).optional()}
const tools={
  list_categories:['List all subject areas with separate counts for terms, SQL functions and workflows.',{},()=>({total:entries.length,categories})],
  search_terms:['Search names, aliases, definitions, examples, documented uses and source titles. Use short keywords. Omit query to browse alphabetically, 10 at a time.',{...filters,type:z.enum(types).optional()},search],
  get_term:['Get a complete entry by slug, title or exact alias, including practical guidance, source and example SQL, illustration or workflow steps.',{slug:name},({slug})=>resolve(slug)],
  list_workflows:['Find practical step-by-step procedures. Use get_term on a result for the steps.',filters,args=>search({...args,type:'workflow'})],
  related_terms:['List all incoming and outgoing cross-references with definitions.',{slug:name},related],
  find_path:['Find the shortest chain of editorial links between two entries by slug or title. This is a reading path.',{from:name,to:name},path],
  list_saved_terms:['Read the optional list of local bookmarks configured in DATALEX_SAVED. No user account or tracking.',{},()=>{
    const names=(process.env.DATALEX_SAVED||'').split(',').map(s=>s.trim()).filter(Boolean)
    const results=[],unknown=[]
    for(const name of names){try{results.push(compact(resolve(name)))}catch{unknown.push(name)}}
    return {results,unknown}
  }]
}
const invoke=(key,args)=>{const [,schema,fn]=tools[key];return fn(z.object(schema).strict().parse(args))}
function createServer(){
  const server=new McpServer(info,{instructions:'Use search_terms, then get_term for full details and sources. Illustrations are examples, not reported benchmarks. The dictionary is read-only and does not execute SQL.'})
  for(const [key,[description,inputSchema]] of Object.entries(tools)){
    server.registerTool(key,{description,inputSchema,annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}},async(args)=>{
      try{
        const result=invoke(key,args)
        return {content:[{type:'text',text:JSON.stringify(result)}],structuredContent:result}
      }catch(err){return {isError:true,content:[{type:'text',text:err.message}]}}
    })
  }
  const resource=(uri,data)=>({contents:[{uri:uri.href,mimeType:'application/json',text:JSON.stringify(data)}]})
  server.registerResource('catalog','datalex://dictionary/catalog',{description:'Full dictionary with sources and examples',mimeType:'application/json'},async uri=>resource(uri,entries))
  server.registerResource('entry',new ResourceTemplate('datalex://dictionary/entry/{slug}',{list:undefined}),{mimeType:'application/json'},async (uri,{slug})=>resource(uri,resolve(slug)))
  return server
}
function http(port){
  const host='127.0.0.1'
  if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid port')
  const app=createMcpExpressApp({host})
  app.disable('x-powered-by')
  app.use((req,res,next)=>{
    const origin=req.get('origin')
    if(origin&&![`http://localhost:${port}`,`http://127.0.0.1:${port}`].includes(origin))return res.sendStatus(403)
    next()
  })
  const routes=['/mcp','/mcp/database-dictionary']
  app.post(routes,async(req,res)=>{
    const server=createServer()
    const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true})
    res.on('close',()=>server.close().catch(()=>{}))
    try{await server.connect(transport);await transport.handleRequest(req,res,req.body)}
    catch{if(!res.headersSent)res.status(500).json({jsonrpc:'2.0',id:null,error:{code:-32603,message:'Request failed'}})}
  })
  app.all(routes,(_,res)=>res.set('Allow','POST').sendStatus(405))
  app.get('/',(_,res)=>res.json({...info,mcp:'/mcp',dictionary:'/dictionary/databases',entries:entries.length}))
  app.get('/dictionary/databases',(req,res)=>{
    const {q,slug,categories:show,category,type,limit,offset,format}=req.query
    try{
      const data=show==='1'?invoke('list_categories',{}):slug?invoke('get_term',{slug}):
        [q,category,type,limit,offset].some(x=>x!==undefined)?
        invoke('search_terms',{query:q,category,type,limit:limit===undefined?undefined:Number(limit),offset:offset===undefined?undefined:Number(offset)}):entries
      if(format==='text')res.type('text').send(formatResult(data))
      else res.json(data)
    }catch(error){res.status(400).json({error:error.message})}
  })
  const listener=app.listen(port,host)
  listener.once('listening',()=>console.error('DataLex MCP listening at http://'+host+':'+port+'/mcp'))
  listener.on('error',err=>{console.error(err.message);process.exitCode=1})
}
function formatResult(data){
  if(data.categories)return data.categories.map(c=>c.id+'  '+c.name+'  ('+c.terms+' terms, '+c.functions+' functions, '+c.workflows+' workflows)').join('\n')
  const rows=Array.isArray(data)?data:data.results||data.entries
  if(rows)return rows.map(e=>e.slug+' ['+e.type+'] '+e.title+' — '+e.definition).join('\n')||'No entries found.'
  return [data.title+' · '+data.category,data.definition,data.implementation,data.documentedUse&&'Documented use — '+data.documentedUse,data.illustration&&'Illustration — '+data.illustration,data.sql&&'PostgreSQL\n'+data.sql,data.steps?.map((t,i)=>(i+1)+'. '+t).join('\n'),'Related — '+data.related.join(', '),data.source.title+'\n'+data.source.url].filter(Boolean).join('\n\n')
}
async function main([cmd='mcp',...rest]){
  if(cmd==='mcp')return createServer().connect(new StdioServerTransport())
  if(cmd==='http')return http(Number(rest[0]??7341))
  const key={categories:'list_categories',search:'search_terms',get:'get_term',related:'related_terms',path:'find_path',workflows:'list_workflows',saved:'list_saved_terms'}[cmd]
  if(!key||!Object.hasOwn(tools,key)){
    console.log('DataLex · node datalex.cjs mcp | http [port] | categories | search <words> | workflows [words] | get <slug> | related <slug> | path <from> <to> | saved\nFilters: --category ID --type term|function|workflow --limit 1-50 --offset N --json')
    if(!['help','--help','-h'].includes(cmd))process.exitCode=1
    return
  }
  const args={},words=[]
  let json=false
  while(rest.length){
    const value=rest.shift()
    if(value==='--json')json=true
    else if(value.startsWith('--')){
      if(!rest.length)throw Error('Missing value for '+value)
      const option=value.slice(2)
      if(!['type','limit','offset','category'].includes(option))throw Error('Unknown option '+value)
      args[option]=['limit','offset'].includes(option)?Number(rest.shift()):rest.shift()
    }else words.push(value)
  }
  if(cmd==='path'){if(words.length!==2)throw Error('Provide exactly two entry names or slugs');[args.from,args.to]=words}
  else if(['get','related'].includes(cmd))args.slug=words.join(' ')
  else if(words.length)args.query=words.join(' ')
  const data=invoke(key,args)
  console.log(json?JSON.stringify(data,null,2):formatResult(data))
}
main(process.argv.slice(2)).catch(err=>{console.error(err.message);process.exitCode=1})
