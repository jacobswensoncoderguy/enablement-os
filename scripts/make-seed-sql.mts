// Writes supabase/seed.sql from src/seed.ts so the database starts with the same sample data.
import { writeFileSync } from 'node:fs'
import { SEED } from '../src/seed.ts'

const q = (v: unknown): string => {
  if (v === null || v === undefined) return 'null'
  if (typeof v === 'number') return String(v)
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  if (Array.isArray(v)) return v.every(x => typeof x === 'number') ? `'{${v.join(',')}}'` : `array[${v.map(q).join(',')}]::text[]`
  if (typeof v === 'object') return `${q(JSON.stringify(v))}::jsonb`
  return `'${String(v).replace(/'/g, "''")}'`
}
const rows = (table: string, list: object[]) => {
  const cols = Object.keys(list[0])
  return `insert into public.${table} (${cols.join(', ')}) values\n` +
    list.map(r => `  (${cols.map(c => q((r as Record<string, unknown>)[c])).join(', ')})`).join(',\n') + '\non conflict do nothing;\n'
}
writeFileSync(new URL('../supabase/seed.sql', import.meta.url),
  '-- Sample data only: fictional people and items.\n' +
  rows('people', SEED.people) + rows('seasons', SEED.seasons) + rows('items', SEED.items) + rows('assignments', SEED.assignments) + rows('asks', SEED.asks))
console.log('wrote supabase/seed.sql')
