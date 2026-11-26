import assert from 'node:assert/strict'
import { test } from 'node:test'
import fs from 'node:fs'
import ts from 'typescript'
import vm from 'node:vm'

function load(path, deps, env = {}) {
  const exports = {}
  const source = ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  vm.runInNewContext(source, { exports, require: name => {
    if (!(name in deps)) throw new Error(`Unexpected dependency ${name}`)
    return deps[name]
  }, process: { env }, URL, console })
  return exports
}
class NextResponse extends Response {
  static json(body, options) { return new Response(JSON.stringify(body), options) }
}
const next = { NextResponse }
const cors = load('src/lib/cors.ts', { 'next/server': next }, { NODE_ENV: 'production' })

test('CORS rejects lookalike domains, localhost in production and forged referers', () => {
  for (const origin of ['https://cortex-display.vercel.app.evil.example', 'https://evil.example', 'http://localhost:3000', 'https://localhost.evil.example']) {
    assert.equal(cors.isAllowedOrigin(origin), false)
    const request = new Request('https://cortex-display.vercel.app/api/tasks', { headers: { origin, referer: 'https://cortex-display.vercel.app/' } })
    assert.equal(cors.handleCors(request).status, 403)
    assert.equal(cors.optionsResponse(request).status, 403)
    assert.equal(cors.corsHeaders(origin)['Access-Control-Allow-Origin'], undefined)
  }
  assert.equal(cors.isAllowedOrigin('https://prefrontal-swart.vercel.app'), true)
  assert.equal(cors.isAllowedOrigin(null), true)
})

test('development origins require a parsed loopback hostname', () => {
  const devCors = load('src/lib/cors.ts', { 'next/server': next }, { NODE_ENV: 'development' })
  assert.equal(devCors.isAllowedOrigin('http://localhost:3000'), true)
  assert.equal(devCors.isAllowedOrigin('http://127.0.0.1:3000'), true)
  assert.equal(devCors.isAllowedOrigin('https://evil.example/localhost'), false)
})

for (const [path, method] of [['src/app/api/tasks/route.ts', 'PATCH'], ['src/app/api/capacity/route.ts', 'POST']]) {
  test(`${method} requires an API key even with localhost headers`, async () => {
    let databaseCalls = 0
    const route = load(path, {
      '@supabase/supabase-js': { createClient: () => ({ from: () => { databaseCalls++; throw new Error('Unexpected database access') } }) },
      'next/server': next,
      '@/lib/config': { USER_ID: 'owner', isValidApiKey: key => key === 'test-only-key' },
      '@/lib/cors': { ...cors, handleCors: () => null },
    })
    for (const headers of [{}, { origin: 'http://localhost:3000', referer: 'http://localhost:3000/' }, { 'x-api-key': 'wrong' }]) {
      const response = await route[method](new Request('https://cortex-display.vercel.app/api/test', { method, headers, body: '{}' }))
      assert.equal(response.status, 401)
    }
    assert.equal(databaseCalls, 0)
  })
}
