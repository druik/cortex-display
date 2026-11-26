import assert from 'node:assert/strict'
import { test } from 'node:test'
import fs from 'node:fs'
import ts from 'typescript'
import vm from 'node:vm'
const exportsObject = {}
const source = ts.transpileModule(fs.readFileSync('src/lib/display.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
vm.runInNewContext(source, { exports: exportsObject, Object })
const { visibleTasks, isCapacityState } = exportsObject
const tasks = [
  { id: 'first', is_anchor: false },
  { id: 'anchor', is_anchor: true },
  { id: 'second', is_anchor: false },
  { id: 'third', is_anchor: false },
  { id: 'fourth', is_anchor: false },
]
for (const [capacity, count] of [['rest', 0], ['low', 1], ['moderate', 2], ['high', 3]]) {
  test(`${capacity} shows its limit plus anchors, preserving approval order`, () => {
    const visible = Array.from(visibleTasks(tasks, capacity))
    assert.equal(visible[0].id, 'anchor')
    assert.equal(visible.length, count + 1)
    assert.deepEqual(visible.slice(1).map(task => task.id), ['first', 'second', 'third'].slice(0, count))
    assert.equal(tasks[0].id, 'first')
  })
}
test('all approved anchors remain visible at rest', () => {
  assert.equal(visibleTasks([...tasks, { id: 'second-anchor', is_anchor: true }], 'rest').length, 2)
})
test('invalid capacity values are not accepted from storage', () => {
  for (const value of [null, undefined, '', 'unknown', 'constructor', 'toString', 1, {}]) assert.equal(isCapacityState(value), false)
  for (const value of ['rest', 'low', 'moderate', 'high']) assert.equal(isCapacityState(value), true)
})
