// Test the GitHub project path and the standalone file using the same R3 interactions.
const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs')
const { pathToFileURL } = require('node:url'),
  path = require('node:path')
const fixture = require('./r3-reference.json')
const stepFiles = require('../assets/step-manifest.json')
const checked = new Set()
;(async () => {
  const { preview } = await import('../scripts/preview.mjs')
  const live = process.argv.includes('--live')
  if (live && !process.env.EFC_LIVE_URL) throw Error('Pass the approved deployment URL in EFC_LIVE_URL.')
  const local = live ? null : await preview()
  const url = live ? new URL(process.env.EFC_LIVE_URL).href : local.url
  const file = pathToFileURL(path.resolve('docs/index.html')).href
  const allowed = new Set([url, file])
  let b
  try {
    fs.mkdirSync('browser-checks', { recursive: true })
    b = await chromium.launch({
      channel: process.env.BROWSER_CHANNEL || 'chrome',
      headless: true,
      args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
    })
    const p = await b.newPage({ viewport: { width: 1420, height: 900 }, acceptDownloads: true }),
      err = [],
      seen = [],
      warnings = new Set()
    p.on('pageerror', (e) => err.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') err.push(m.text())
      if (m.type() === 'warning') warnings.add(m.text().slice(0, 200))
    })
    p.on('response', (r) => {
      if (r.status() >= 400) err.push([r.status(), r.url()])
    })
    p.on('requestfailed', (r) => err.push(r.failure()?.errorText))
    await p.route('**/*', (r) => {
      const u = r.request().url()
      if (!u.startsWith('data:') && !u.startsWith('blob:')) {
        seen.push(u)
        if (!allowed.has(u)) {
          err.push('Unexpected load ' + u)
          return r.abort()
        }
      }
      return r.continue()
    })

    const downloadStep = async (key) => {
      const { file: name } = stepFiles[key]
      await p.locator('#export').click()
      const wait = p.waitForEvent('download', { timeout: 25000 })
      await p.locator('#step').click()
      const download = await wait
      assert.match(download.suggestedFilename(), /\.step$/i)
      const target = path.join('browser-checks', name)
      await download.saveAs(target)
      assert(fs.readFileSync(target).equals(fs.readFileSync(path.join('assets', 'step', name))), key)
      checked.add(key)
    }
    const open = async () => {
      const res = await p.goto(url)
      assert.equal(res.status(), 200)
      assert.equal(p.url(), url)
      assert.equal(await p.title(), 'Electrochemical Flow Cell Explorer · R3')
      assert.equal(await p.locator('canvas').count(), 1)
      assert(await p.locator('#reference').isVisible())
      assert(await p.locator('#toast').isHidden())
      assert.equal(await p.locator('vite-error-overlay, nextjs-portal, a[href], script[src]').count(), 0)
      assert(!(await p.locator('body').evaluate((e) => e.scrollWidth > innerWidth + 1)))
      if (live)
        assert(
          (await res.body()).equals(fs.readFileSync('docs/index.html')),
          'The served file differs from the release',
        )
    }
    console.log('Browser', b.version(), url)
    const tick = () =>
        p.evaluate(
          () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))),
        ),
      snap = async (n) => {
        await tick()
        await p.screenshot({ path: 'browser-checks/' + n + '.png' })
      },
      click = (s) => p.locator('#' + s).click({ timeout: 5000 }),
      sel = (key, v) => p.selectOption('#' + key, '' + v, { timeout: 5000 }),
      val = async (key, v) =>
        p.locator('#' + key).evaluate((el, v) => {
          el.value = v
          el.dispatchEvent(new Event('input'))
          el.dispatchEvent(new Event('change'))
        }, v),
      content = (id) => p.locator('#' + id).textContent()
    {
      await open()
      await snap('home')
      await click('measure')
      await p.click('[data-view=top]')
      await tick()
      const fingerprint = () =>
        p
          .locator('canvas')
          .first()
          .evaluate((el) => el.toDataURL().slice(-4800))
      const drag = async (button) => {
        await p.mouse.move(520, 385)
        await p.mouse.down({ button })
        await p.mouse.move(605, 455, { steps: 4 })
        await p.mouse.up({ button })
        await tick()
      }
      let old = await fingerprint()
      await drag('left')
      assert.notEqual(await fingerprint(), old)
      old = await fingerprint()
      await drag('right')
      assert.notEqual(await fingerprint(), old)
      old = await fingerprint()
      await p.mouse.wheel(0, -310)
      await tick()
      assert.notEqual(await fingerprint(), old)
      await click('fit')
      await click('measure')
      const expand = async (k) => p.locator('#' + k).evaluate((el) => (el.open = true))
      const dl = async (id, name, dir = 'browser-checks/') => {
        await click('export')
        const wait = p.waitForEvent('download', { timeout: 25000 })
        await click(id)
        let x = await wait
        await x.saveAs(dir + name)
        console.log('downloaded', x.suggestedFilename())
      }
      await dl('png', 'view.png')
      const buf = fs.readFileSync('browser-checks/view.png')
      assert.equal(buf.subarray(1, 4).toString(), 'PNG')
      assert.equal(buf.readUInt32BE(16), 2400)
      const shot = () =>
        p
          .locator('canvas')
          .first()
          .evaluate((el) => el.toDataURL().length)
      assert.match(await content('metrics'), /0.3509433/)
      assert.equal(await p.locator('aside input[type=range]').count(), 0)
      const menuItems = () =>
        p
          .locator('#case0 optgroup option')
          .evaluateAll((items) => items.map((o) => [o.value, o.parentNode.label, o.textContent]))
      const referenceItems = await menuItems()
      assert.equal(referenceItems.length, 26)
      assert((await shot()) > 10000)
      await click('compare')
      for (const [i, [id, name, family]] of fixture.layouts.entries()) {
        assert(
          referenceItems.some(([k, g, t]) => Number(k) === i && g === family && t === id + ' · ' + name),
        )
        await sel('case0', i)
        await tick()
        const tags = await p.locator('.pane svg').allTextContents()
        assert.equal(tags.length, 2)
        assert(
          tags.every((t) => t.includes(id)),
          id,
        )
        assert.equal(await p.locator('.errors').count(), 0)
        assert.equal(await p.locator('aside input[type=range]').count(), 0)
        const metrics = await content('metrics')
        for (const [label, unit, tap, cur] of fixture.history)
          assert(metrics.includes(tap) && metrics.includes(cur), label)
        if (id === 'W10B') {
          await click('built')
          await snap('comparison')
          await click('core')
        }
      }
      await click('compare')
      console.log('All 26 reference configurations, A/B comparison and historical values passed.')
      await sel('case0', 7)
      assert.match(await content('metrics'), /301/)
      assert.match(await content('note'), /Proposed extension/)
      await sel('case0', 25)
      assert.match(await content('parentname'), /W20/)
      await sel('case0', -1)
      await downloadStep('TAP')
      await click('cur')
      await downloadStep('CUR')
      await sel('case0', 4)
      await click('compare')
      assert.match(await content('metrics'), /0.3608461.*0.3509433/)
      await p.click('[data-view=top]')
      await tick()
      await snap('refTop')
      await click('duplicate')
      assert.equal(await p.locator('#case0').inputValue(), '4')
      assert.deepEqual(await menuItems(), referenceItems)
      await expand('electrodes')
      await sel('tap', 'roof')
      await expand('height')
      await val('gap', 2)
      assert.match(await content('metrics'), /538/)
      await click('built')
      await click('ghost')
      await click('eye')
      await snap('swap1')
      await click('reference')
      assert.equal(await p.locator('.pane').count(), 2)
      assert.match(await content('metrics'), /0.3608461/)
      await snap('refRet')
      await click('explore')
      assert.equal(await p.locator('#gap').inputValue(), '2')
      assert.equal(await p.locator('#tap').inputValue(), 'roof')
      await snap('swap2')
      await click('clone')
      await click('core')
      await sel('case0', -1)
      await expand('chamber')
      await sel('shape', 'circle')
      await expand('chamber')
      await click('equal')
      await val('len', 14)
      assert.match(await content('validity'), /clearance/)
      assert(await p.locator('#glb').isDisabled())
      await snap('invalid')
      await val('len', 16)
      await click('compare')
      await snap('vcomp')
      await click('compare')
      await dl('json', 'saved.json')
      await p.locator('#loadFile').setInputFiles('browser-checks/saved.json')
      await tick()
      assert.match(await content('variant'), /V003/)
      await expand('chamber').catch(() => {})
      await sel('shape', 'rectangle')
      p.once('dialog', (d) => d.dismiss())
      await click('reset')
      assert.equal(await p.locator('#shape').inputValue(), 'rectangle')
      p.once('dialog', (d) => d.accept())
      await click('reset')
      assert.equal(await p.locator('#gap').inputValue(), '1')
      assert.equal(await p.locator('#case0').inputValue(), '-1')
      await expand('samples')
      for (const j of [1, 3, 4, 2]) {
        await sel('example', j)
        await downloadStep('X0' + j)
      }
      await click('built')
      await click('measure')
      await p.click('[data-view=top]')
      await snap('dim')
      await click('measure')
      await click('layers')
      await click('vglass')
      await click('vfluid')
      await click('vfluid')
      await click('layers')
      await expand('mechanical')
      await click('highlightKit')
      await click('exp')
      await p.click('[data-view=iso]')
      await snap('exploded')
      await click('cut')
      await sel('plane', 'z')
      await val('offset', 0.5)
      await click('flip')
      await click('closeCut')
      await click('proj')
      await click('refsec')
      await snap('refsec')
      await click('blank')
      await snap('cesec')
      await click('core')
      await p.click('[data-view=iso]')
      await click('proj')
      await expand('samples')
      await sel('example', 5)
      await tick()
      await snap('round')
      await dl('glb', 'sample.glb')
      assert.equal(
        fs.readFileSync('browser-checks/sample.glb').readUInt32LE(8),
        fs.statSync('browser-checks/sample.glb').size,
      )
      await expand('ports')
      await click('linked')
      await expand('outEnd')
      await sel('righttube', 'ellipse')
      await sel('rightpath', 'abrupt')
      await sel('fixed', 'straight')
      await val('rights', 4)
      await snap('mixed')
      await click('built')
      await snap('mixedbuilt')
      await expand('samples')
      await sel('example', 1)
      await expand('electrodes')
      await expand('advanced')
      await click('pair')
      await sel('re', 14)
      await sel('ce', 17)
      await snap('combo')
      await p.setViewportSize({ width: 390, height: 844 })
      await p.evaluate(() => scrollTo(0, 0))
      await snap('phone')
      assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth + 1))
      await click('reference')
      await snap('phonecompare')
      await click('compare')
      await snap('phonesingle')
      console.log('PASS')
    }
    {
      await p.setViewportSize({ width: 1420, height: 900 })
      await p.reload()

      await open()
      await snap('home3')
      await click('explore')
      await p.click('[data-view=top]')
      await click('measure')
      let rows = fixture.drawings.slice(0, 15)
      assert.equal(await p.locator('#drawing option').count(), 16)
      for (const [k, d] of rows.entries()) {
        await sel('drawing', d.id)
        await tick()
        assert.match(await content('validity'), /Historical CFD/)
        assert((await content('metrics')).includes(d.fullDP))
        assert.equal(await p.locator('#step').getAttribute('hidden'), null)
        if ([0, 5, 6, 11, 14].includes(k)) await snap('dxf' + k)
        await downloadStep(d.id)
      }
      assert.deepEqual([...checked].sort(), Object.keys(stepFiles).sort())
      console.log(checked.size, 'STEP downloads match source bytes.')
      await click('height > summary')
      await val('gap', 2)
      assert(!/0.555212/.test(await content('metrics')))
      assert.match(await content('validity'), /Not simulated/)
      assert(await p.locator('#step').evaluate((el) => el.hidden))
      p.once('dialog', (d) => d.accept())
      await click('reset')
      assert.match(await content('metrics'), /0.555212/)
      await click('compare')
      await sel('variantB', 7)
      await snap('dcmp')
      await click('reference')
      assert.match(await content('metrics'), /0.3509433/)
      await click('explore')
      assert.match(await content('metrics'), /1.0094692/)
      await click('compare')
      await sel('variant', 7)
      await click('built')
      await snap('dcirc')
      console.log('All drawing checks passed.')
    }

    const glb = fs.readFileSync('browser-checks/sample.glb')
    assert.equal(glb.readUInt32LE(4), 2)
    const scene = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString())
    assert(scene.meshes.length > 0 && scene.scenes.length > 0)
    assert.equal(JSON.parse(fs.readFileSync('browser-checks/saved.json', 'utf8')).schema, 'efc-3.0')
    await p.setViewportSize({ width: 1420, height: 900 })
    await p.context().setOffline(true)
    await p.goto(file)
    assert.equal(p.url(), file)
    assert.match(await content('metrics'), /0.3509433/)
    await sel('case0', 21)
    await click('built')
    await click('duplicate')
    assert.equal(await p.locator('#case0').inputValue(), '21')
    await snap('offline')
    assert.deepEqual(err, [])
    console.log(
      'Network blocked offline test passed. Requests:',
      [...new Set(seen)].map((x) => (x.startsWith('file:') ? 'standalone HTML' : x)),
      'Console errors:',
      err.length,
      'Warnings:',
      [...warnings].slice(0, 5),
    )
  } finally {
    if (b) await b.close()
    local?.server.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
