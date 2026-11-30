#!/usr/bin/env node
import { readFileSync, readdirSync, existsSync } from 'fs'
import { join } from 'path'

const appsDir = new URL('../apps', import.meta.url).pathname
const apps = readdirSync(appsDir)
let errors = 0

for (const app of apps) {
  const manifestPath = join(appsDir, app, '.output', 'chrome-mv3', 'manifest.json')
  if (!existsSync(manifestPath)) {
    console.log(`⚠️  ${app}: no built manifest found (run build first)`)
    continue
  }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  if (manifest.manifest_version !== 3) { console.error(`❌ ${app}: manifest_version must be 3`); errors++ }
  if (!manifest.name) { console.error(`❌ ${app}: missing name`); errors++ }
  if (!manifest.version) { console.error(`❌ ${app}: missing version`); errors++ }
  if (!manifest.description) { console.error(`❌ ${app}: missing description`); errors++ }
  console.log(`✅ ${app}: manifest OK (${manifest.name} v${manifest.version})`)
}

if (errors > 0) { console.error(`\n${errors} manifest error(s) found`); process.exit(1) }
else console.log('\nAll manifests valid.')
