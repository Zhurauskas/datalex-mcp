import './src/catalog.mjs'
import {build} from 'esbuild'
import fs from 'node:fs'
const result=await build({entryPoints:['src/main.mjs'],bundle:true,format:'cjs',metafile:true,minify:true,platform:'node',target:'node20',outfile:'dist/datalex.cjs',legalComments:'inline',banner:{js:'#!/usr/bin/env node'}})
const packages=new Set()
for (const name of Object.keys(result.metafile.inputs)){
  const match=name.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//)
  if(match)packages.add(match[1])
}
let notices=''
for(const path of [...packages].sort()){
  const info=JSON.parse(fs.readFileSync(path+'/package.json'))
  const files=fs.readdirSync(path).filter(f=>/^(license|licence|notice)(\.|$)/i.test(f))
  notices+='\n'+info.name+' '+info.version+' · '+info.license+'\n'
  for(const file of files)notices+=fs.readFileSync(path+'/'+file,'utf8')+'\n'
  if(!files.length)console.warn('No license file:',info.name)
}
fs.writeFileSync('dist/NOTICES.txt',notices)
fs.appendFileSync('dist/datalex.cjs','\n/* Third-party notices\n'+notices.replaceAll('*/','* /')+'*/\n')
fs.chmodSync('dist/datalex.cjs',0o755)
