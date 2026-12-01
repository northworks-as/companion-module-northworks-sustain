/**
 * Write catalog.json from the typed definition tables.
 * Run: yarn generate:catalog
 */
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { catalogJson } from '../src/catalog/build.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'catalog.json')
writeFileSync(out, catalogJson())
console.log(`Wrote ${out}`)
