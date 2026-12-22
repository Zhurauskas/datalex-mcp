import {PGlite} from '@electric-sql/pglite'
import assert from 'node:assert/strict'
import {entries} from './src/catalog.mjs'
const db = new PGlite()
console.log((await db.query('show server_version')).rows)
for (const {slug,sql} of entries.filter(e=>e.sql)) {
  try {
    await db.exec('BEGIN')
    const statements=await db.exec(sql)
    const result=statements.at(-1)
    if(!result.rows.length)throw Error('Empty example')
    if(slug==='optimistic-concurrency-control'){
      assert.deepEqual(statements.at(-2).rows,[{sku:'A',qty:6,rev:3}])
      assert.deepEqual(result.rows,[{sku:'A',qty:6,rev:3},{sku:'B',qty:4,rev:2}])
    }
    console.log(slug,JSON.stringify(result.rows[0]))
  }catch(e){console.error(slug,e.message);process.exitCode=1}
  finally{await db.exec('ROLLBACK')}
}
await db.close()
