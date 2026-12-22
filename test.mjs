import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import data from './dist/dictionary.json' with {type:'json'}
const script=process.cwd()+'/dist/datalex.cjs'
const env={DATALEX_SAVED:'CDC,query-plan'}
const run=async(transport,full=false)=>{
 const c=new Client({name:'test-client',version:'1.0.0'})
 try {
  await c.connect(transport)
  const {tools}=await c.listTools()
  assert.equal(tools.length,7)
  const call=async(name,args={})=>{
    const response=await c.callTool({name,arguments:args})
    assert(!response.isError,response.content[0].text)
    assert.deepEqual(JSON.parse(response.content[0].text),response.structuredContent)
    return response.structuredContent
  }
  assert.equal((await call('list_categories')).total,data.length)
  assert.equal((await call('list_saved_terms')).results.length,2)
  assert.equal((await call('search_terms',{type:'term'})).total,142)
  assert.equal((await call('search_terms',{type:'function'})).total,16)
  assert.equal((await call('list_workflows')).total,15)
  assert.equal((await call('search_terms',{category:'search-retrieval'})).total,11)
  assert.equal((await call('search_terms',{category:'ml-prediction'})).total,5)
  assert.equal((await call('search_terms',{limit:5,offset:10})).nextOffset,15)
  assert.equal((await call('search_terms',{query:'cross referencing'})).results[0].slug,'crosswalk-table')
  assert.equal((await call('search_terms',{query:'CDC'})).results[0].slug,'change-data-capture')
  assert.equal((await call('search_terms',{query:'DBLog'})).results[0].slug,'incremental-replication')
  assert.equal((await call('search_terms',{query:'qzzxxqzz'})).total,0)
  assert((await call('get_term',{slug:'3NF'})).implementation)
  assert.equal((await call('get_term',{slug:'point-in-time-feature-join'})).type,'term')
  assert.equal((await call('get_term',{slug:'pilot-level-difficulty-forecasting'})).type,'workflow')
  assert.equal((await call('get_term',{slug:'screen-design-changes-with-simulations'})).type,'workflow')
  assert((await call('related_terms',{slug:'CDC'})).results.some(e=>e.slug==='write-ahead-log'))
  assert((await call('find_path',{from:'entity resolution',to:'btree'})).hops>0)
  for(const [name,args] of [['get_term',{slug:'unknown key'}],['search_terms',{limit:999}],['search_terms',{category:'bad id'}]]){
    assert((await c.callTool({name,arguments:args})).isError)
  }
  assert.equal((await c.listResources()).resources.length,1)
  assert.equal((await c.listResourceTemplates()).resourceTemplates.length,1)
  const get=async path=>JSON.parse((await c.readResource({uri:'datalex://dictionary/'+path})).contents[0].text)
  assert.deepEqual(await get('catalog'),data)
  assert.equal((await get('entry/sharding')).slug,'sharding')
  if(full)for(const e of data){
    assert.deepEqual(await call('get_term',{slug:e.slug}),e)
    assert.equal((await call('search_terms',{query:e.title})).results[0].slug,e.slug)
    const chain=await call('find_path',{from:e.slug,to:'normalization'})
    assert.equal(chain.entries.at(-1).slug,'normalization')
  }
  console.log(transport.constructor.name,'passed',tools.length,'tools, resources, errors',full?'and every entry':'')
 }finally{await c.close()}
}
await run(new StdioClientTransport({command:process.execPath,args:[script,'mcp'],env}),true)
if(process.argv.includes('--stdio'))process.exit(0)
const port=27341
const child=spawn(process.execPath,[script,'http',String(port)],{env})
try {
 const [message]=await once(child.stderr,'data')
 console.log(message.toString().slice(-300))
 assert.match(message.toString(),/listening/)
 const base='http://127.0.0.1:'+port
 for(const route of ['/mcp','/mcp/database-dictionary'])await run(new StreamableHTTPClientTransport(new URL(base+route)))
 const api=base+'/dictionary/databases'
 assert.equal((await (await fetch(api)).json()).length,data.length)
 assert.equal((await (await fetch(api+'?slug=CDC')).json()).title,'Change Data Capture')
 assert.equal((await (await fetch(api+'?q=sharding')).json()).results[0].slug,'sharding')
 assert.equal((await fetch(api+'?slug=bad')).status,400)
 assert.equal((await fetch(api,{headers:{origin:'https://example.com'}})).status,403)
 assert.equal((await fetch(base+'/mcp')).status,405)
 console.log('REST and origin checks passed')
}finally{child.kill()}
