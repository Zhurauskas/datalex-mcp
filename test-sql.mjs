import {PGlite} from '@electric-sql/pglite'
import {entries} from './src/catalog.mjs'
const db = new PGlite()
console.log((await db.query('show server_version')).rows)
for (const {slug,sql} of entries.filter(e=>e.sql)) {
  try {
    await db.exec('BEGIN')
    const result=(await db.exec(sql)).at(-1)
    if(!result.rows.length)throw Error('Empty example')
    console.log(slug,JSON.stringify(result.rows[0]))
  }catch(e){console.error(slug,e.message);process.exitCode=1}
  finally{await db.exec('ROLLBACK')}
}
await db.close()
