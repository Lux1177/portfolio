import { expect, test } from '@playwright/test'

async function sample(browser, baseURL, background) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
    isMobile: true, hasTouch: true, reducedMotion: 'no-preference',
  })
  try {
    const page = await context.newPage()
    const cdp = await context.newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 100, downloadThroughput: 200000, uploadThroughput: 100000,
    })
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await cdp.send('Performance.enable')
    let bytes = 0
    cdp.on('Network.loadingFinished', event => { bytes += event.encodedDataLength })
    await page.addInitScript(mode => {
      if (mode === 'static') {
        const getContext = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return type === 'webgl2' ? null : getContext.call(this, type, ...args)
        }
      }
      window.lastLCP = 0
      new PerformanceObserver(list => {
        window.lastLCP = list.getEntries().at(-1).startTime
      }).observe({ type: 'largest-contentful-paint', buffered: true })
    }, background)
    const taskTime = async () => (await cdp.send('Performance.getMetrics')).metrics
      .find(metric => metric.name === 'TaskDuration').value
    const start = await taskTime()
    await page.goto(baseURL, { waitUntil: 'commit' })
    await page.waitForFunction(() => performance.now() >= 6000)
    const taskMs = Math.round(((await taskTime()) - start) * 1000)
    await expect(page.locator('.bg')).toHaveAttribute('data-gl', background === 'static' ? 'fallback' : 'live')
    const lcpMs = Math.round(await page.evaluate(() => window.lastLCP))
    expect(lcpMs).toBeGreaterThan(0)
    return { background, lcpMs, transferKB: Math.round(bytes / 1000), taskMs }
  } finally {
    await context.close()
  }
}

test('compare mobile cold loads with animated and static backgrounds', async ({ browser, baseURL }) => {
  test.setTimeout(120000)
  const results = []
  for (let pair = 0; pair < 3; pair++) {
    const order = pair % 2 ? ['static', 'webgl'] : ['webgl', 'static']
    for (const mode of order) results.push(await sample(browser, baseURL, mode))
  }
  console.table(results)
  for (const mode of ['webgl', 'static']) {
    const runs = results.filter(row => row.background === mode)
    const median = key => runs.map(row => row[key]).sort((a, b) => a - b)[1]
    console.log(mode, { lcpMs: median('lcpMs'), transferKB: median('transferKB'), taskMs: median('taskMs') })
  }
})
