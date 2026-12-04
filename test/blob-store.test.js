/* MIT License, Copyright (c) 2023, Richard Rodger and other contributors. */
'use strict'

const LOCAL = 'true' !== process.env.SENECA_TEST_LIVE_BLOB_STORE

const Fs = require('fs')

const Assert = require('node:assert/strict')
const NodeTest = require('node:test')

const Seneca = require('seneca')
const Shared = require('@seneca/store-test')

const { before, test } = NodeTest

const local_blob_shared = require('./local_blob_shared')

const deep = Seneca.util.deep

const Plugin = require('..')

const test_opts = {
  name: 'blob-store',
}

before(async function () {
  test_opts.options = {
    blob: {
      mode: 'local',
      endpoint: 'http://127.0.0.1:10000/devstoreaccount1',
    },
    ...local_blob_shared,
  }

  // test_opts.seneca = Seneca({ require })
  test_opts.seneca = Seneca({ legacy: false })
    .test()
    .use('@seneca/entity', { mem_store: false })
})

test('happy', async function () {
  let s0 = Seneca({ legacy: false })
    .test()
    .use('@seneca/entity', { mem_store: false })
    .use(Plugin, {
      blob: {
        mode: 'local',
      },
      ...local_blob_shared,
    })

  await s0.ready()
  console.log(s0.version)
})

test('jsonl-blob', async function () {
  let options = Seneca.util.deep(test_opts.options, {
    ent: {
      '-/optent/color': { jsonl: 'parts' },
      '-/directive/color': { jsonl: 'parts' },
    },
  })

  let s0 = Seneca({ legacy: false })
    .test()
    .use('@seneca/entity', { mem_store: false })
    .use(Plugin, options)

  let color0 = await s0.entity('optent/color').save$({
    parts: [{ val: 50 }, { val: 100 }, { val: 150 }],
  })

  Assert.deepEqual(color0.parts, [{ val: 50 }, { val: 100 }, { val: 150 }])

  let color0r = await s0.entity('optent/color').load$(color0.id)
  Assert.equal(color0r.id, color0.id)
  Assert.deepEqual(color0r.parts, [{ val: 50 }, { val: 100 }, { val: 150 }])

  let color1 = await s0.entity('directive/color').save$({
    directive$: { jsonl$: 'parts' },
    parts: [{ val: 50 }, { val: 100 }, { val: 150 }],
  })

  Assert.deepEqual(color1.parts, [{ val: 50 }, { val: 100 }, { val: 150 }])

  let color1r = await s0.entity('directive/color').load$({
    id: color1.id,
    jsonl$: 'parts',
  })
  Assert.equal(color1r.id, color1.id)
  Assert.deepEqual(color1r.parts, [{ val: 50 }, { val: 100 }, { val: 150 }])
})

test('jsonl-blob-customid', async function () {
  const s0 = makeSeneca(
    deep(test_opts.options, {
      folder: '',
      ent: {
        '-/optent/color': { jsonl: 'parts' },
      },
    })
  )

  let color2 = await s0.entity('optent/color').save$({
    id$: 'color2',
    parts: [{ val: 40 }, { val: 80 }, { val: 120 }],
  })
  Assert.equal(color2.id, 'color2')
  let color2r = await s0.entity('optent/color').load$(color2.id)
  Assert.equal(color2r.id, color2.id)
  Assert.deepEqual(color2r.parts, [{ val: 40 }, { val: 80 }, { val: 120 }])
})

test('jsonl-local-basic', async function () {
  let options = Seneca.util.deep(test_opts.options, {
    ent: {
      '-/optent/color': { jsonl: 'parts' },
      '-/directive/color': { jsonl: 'parts' },
    },
    local: {
      active: true,
      folder: __dirname + '/blobfiles/data',
      suffixMode: 'genid',
    },
  })

  let s0 = Seneca({ legacy: false })
    .test()
    .use('@seneca/entity', { mem_store: false })
    .use(Plugin, options)

  let color0 = await s0.entity('optent/color').save$({
    parts: [{ val: 50 }, { val: 100 }, { val: 150 }],
  })

  Assert.deepEqual(color0.parts, [{ val: 50 }, { val: 100 }, { val: 150 }])

  let color0r = await s0.entity('optent/color').load$(color0.id)
  Assert.equal(color0r.id, color0.id)
  Assert.deepEqual(color0r.parts, [{ val: 50 }, { val: 100 }, { val: 150 }])

  let color1 = await s0.entity('directive/color').save$({
    directive$: { jsonl$: 'parts' },
    parts: [{ val: 50 }, { val: 100 }, { val: 150 }],
  })

  Assert.deepEqual(color1.parts, [{ val: 50 }, { val: 100 }, { val: 150 }])

  let color1r = await s0.entity('directive/color').load$({
    id: color1.id,
    jsonl$: 'parts',
  })
  Assert.equal(color1r.id, color1.id)
  Assert.deepEqual(color1r.parts, [{ val: 50 }, { val: 100 }, { val: 150 }])
})

test('bin-blob-basic', async function () {
  let options = Seneca.util.deep(test_opts.options, {
    ent: {
      '-/optent/planet': { bin: 'map' },
      '-/directive/planet': { bin: 'map' },
      '-/directive/content': { bin: 'content' },
    },
  })

  let s0 = Seneca({ legacy: false })
    .test()
    .use('@seneca/entity', { mem_store: false })
    .use(Plugin, options)

  let planet0 = await s0.entity('optent/planet').save$({
    map: Buffer.from([1, 2, 3]),
  })

  Assert.deepEqual(planet0.map, Buffer.from([1, 2, 3]))

  let planet0r = await s0.entity('optent/planet').load$(planet0.id)
  Assert.equal(planet0r.id, planet0.id)
  Assert.deepEqual(planet0r.map, Buffer.from([1, 2, 3]))

  let planet1 = await s0.entity('directive/planet').save$({
    directive$: { bin$: 'map' },
    map: Buffer.from([1, 2, 3]),
  })

  Assert.deepEqual(planet1.map, Buffer.from([1, 2, 3]))

  let planet1r = await s0.entity('directive/planet').load$({
    id: planet1.id,
    bin$: 'map',
  })
  Assert.equal(planet1r.id, planet1.id)
  Assert.deepEqual(planet1r.map, Buffer.from([1, 2, 3]))

  const content = 'actual content'
  let foo0 = await s0
    .entity('directive/content')
    .save$({ bin$: 'content', content: () => content })
  foo0 = await s0.entity('directive/content').load$(foo0.id)

  Assert.equal(foo0.content.toString('utf-8'), content)
})

test('bin-local-basic', async function () {
  let options = Seneca.util.deep(test_opts.options, {
    ent: {
      '-/optent/planet': { bin: 'map' },
      '-/directive/planet': { bin: 'map' },
    },
    local: {
      active: true,
      folder: __dirname + '/blobfiles/data',
      suffixMode: 'genid',
    },
  })

  let s0 = Seneca({ legacy: false })
    .test()
    .use('@seneca/entity', { mem_store: false })
    .use(Plugin, options)

  let planet0 = await s0.entity('optent/planet').save$({
    map: Buffer.from([1, 2, 3]),
  })

  Assert.deepEqual(planet0.map, Buffer.from([1, 2, 3]))

  let planet0r = await s0.entity('optent/planet').load$(planet0.id)
  Assert.equal(planet0r.id, planet0.id)
  Assert.deepEqual(planet0r.map, Buffer.from([1, 2, 3]))

  let planet1 = await s0.entity('directive/planet').save$({
    directive$: { bin$: 'map' },
    map: Buffer.from([1, 2, 3]),
  })

  Assert.deepEqual(planet1.map, Buffer.from([1, 2, 3]))

  let planet1r = await s0.entity('directive/planet').load$({
    id: planet1.id,
    bin$: 'map',
  })
  Assert.equal(planet1r.id, planet1.id)
  Assert.deepEqual(planet1r.map, Buffer.from([1, 2, 3]))
})

test('bin-local-customid', async function () {
  let s0 = makeSeneca(
    deep(test_opts.options, {
      folder: '',
      ent: {
        '-/optent/planet': { bin: 'map' },
      },
      local: {
        active: true,
        folder: __dirname + '/blobfiles/data',
        suffixMode: 'genid',
      },
    })
  )

  let planet0 = await s0.entity('optent/planet').save$({
    id$: 'planet0',
    map: Buffer.from([1, 2, 3]),
  })

  Assert.equal(planet0.id, 'planet0')

  let planet0r = await s0.entity('optent/planet').load$(planet0.id)
  Assert.equal(planet0r.id, planet0.id)
  Assert.deepEqual(planet0r.map, Buffer.from([1, 2, 3]))
})

// Regression test for get:url not corrupting other tagged instances.
test('get-url-does-not-corrupt-other-tagged-instance', async function () {
  const blob = {
    mode: 'local',
    endpoint: 'http://127.0.0.1:10000/devstoreaccount1',
  }

  const s0 = Seneca({ legacy: false })
    .test()
    .use('@seneca/entity', { mem_store: false })
    .use(
      { name: 'blob-store$regress_a', define: Plugin },
      {
        prefix: '',
        suffix: '',
        folder: '',
        map: { '-/regress/a': '*' },
        ent: { '-/regress/a': { bin: 'content' } },
        shared: { Container: 'test-container-regress-a' },
        blob,
      }
    )
    .use(
      { name: 'blob-store$regress_b', define: Plugin },
      {
        prefix: '',
        suffix: '',
        folder: '',
        map: { '-/regress/b': '*' },
        ent: { '-/regress/b': { bin: 'content' } },
        shared: { Container: 'test-container-regress-b' },
        blob,
      }
    )

  await s0.ready()

  // Idempotent: remove any existing test files from both containers.
  await s0.entity('regress/a').remove$('regress-test.bin')
  await s0.entity('regress/b').remove$('regress-test.bin')

  const urlRes = await s0.post(
    'cloud:azure,service:store,get:url,kind:upload',
    {
      container: 'test-container-regress-a',
      filepath: 'unrelated.bin',
      expire: 600,
    }
  )
  Assert.ok(urlRes.url != null)

  // Save an entity that belongs to instance B. Before the fix, this could
  // land in container A instead of container B.
  const saved = await s0
    .entity('regress/b')
    .data$({ content: Buffer.from('instance-b-content') })
    .save$({ id$: 'regress-test.bin' })

  Assert.equal(saved.entity$, '-/regress/b')

  const loadedB = await s0.entity('regress/b').load$('regress-test.bin')
  Assert.ok(loadedB != null)
  Assert.equal(loadedB.content.toString('utf-8'), 'instance-b-content')

  // Prove it did not (also) land in container A under instance A's own canon.
  const loadedA = await s0.entity('regress/a').load$('regress-test.bin')
  Assert.ok(loadedA == null)
})

// The tests at the top level come first and the shared groups after
// them, as lab ran the tests of a script before its describe blocks.
Shared.test.init(NodeTest, test_opts)
Shared.test.keyvalue(NodeTest, test_opts)

const local_opts = {
  name: 'blob-store',
  options: {
    local: {
      active: true,
      folder: __dirname + '/blobfiles/data',
      suffixMode: 'genid',
    },
    ...local_blob_shared,
  },
}

before(async function () {
  local_opts.seneca = Seneca({ legacy: false })
    .test()
    .use('@seneca/entity', { mem_store: false })
})

Shared.test.init(NodeTest, local_opts)
Shared.test.keyvalue(NodeTest, local_opts)

function makeSeneca(blobopts) {
  return Seneca({ legacy: false })
    .test()
    .use('@seneca/entity', { mem_store: false })
    .use(Plugin, blobopts)
}
