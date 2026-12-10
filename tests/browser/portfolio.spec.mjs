import { expect, test } from '@playwright/test'

test('all responsive image candidates resolve to WebP files', async ({ page, request }) => {
  await page.goto('/')
  const images = page.locator('img[data-nuxt-img]')
  await expect(images.first()).toBeVisible()
  const candidates = await images.evaluateAll(images => images.map(img => img.srcset))
  expect(candidates.length).toBeGreaterThanOrEqual(9)
  for (const srcset of candidates) {
    expect(srcset).toBeTruthy()
    for (const candidate of srcset.split(',')) {
      const [url] = candidate.trim().split(/\s+/)
      const response = await request.get(url)
      expect(response.status(), url).toBe(200)
      expect((await response.body()).toString('ascii', 8, 12), url).toBe('WEBP')
    }
  }
})

test('tabs rearrange cards, keyboard moves them, theme survives reload', async ({ page }) => {
  await page.goto('/')
  const card = page.locator('.dg-item').first()
  await expect(card).toHaveAttribute('tabindex', '0')
  const column = () => card.evaluate(el => el.style.getPropertyValue('--x2'))
  const initial = await column()
  await page.locator('label[for="work"]').click()
  await expect.poll(column).not.toBe(initial)
  await page.locator('label[for="all"]').click()
  await expect.poll(column).toBe(initial)
  await card.press('Space')
  await card.press('ArrowRight')
  await card.press('Space')
  await expect(page.getByRole('status')).toContainText('Dropped.')
  await expect.poll(column).not.toBe(initial)
  await page.locator('label[for="dark-theme"]').click()
  await page.reload()
  await expect(page.locator('#dark-theme')).toBeChecked()
  await expect(page.locator('html')).toHaveClass(/dark/)
})

test('touch swipe over a card scrolls the page', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  await page.goto('http://127.0.0.1:4192/')
  const card = page.locator('.dg-item').first()
  await expect(card).toBeVisible()
  await expect(card).not.toHaveAttribute('tabindex', '0')
  const box = await card.boundingBox()
  const x = Math.round(box.x + box.width / 2)
  const y = Math.round(box.y + box.height / 2)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  for (let dy = 12; dy <= 120; dy += 12) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - dy }] })
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0)
  await page.context().close()
})

test('crawler files and preview metadata share the canonical origin', async ({ page, request }) => {
  await page.goto('/')
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
  if (process.env.SITE_URL) expect(canonical).toBe(new URL('/', process.env.SITE_URL).href)
  expect(await page.locator('meta[property="og:url"]').getAttribute('content')).toBe(canonical)
  expect(await page.locator('meta[property="og:image"]').getAttribute('content')).toBe(new URL('portfolio-preview.jpg', canonical).href)
  expect(JSON.parse(await page.locator('script[type="application/ld+json"]').textContent()).url).toBe(canonical)
  expect(await (await request.get('/robots.txt')).text()).toContain('Sitemap: ' + new URL('sitemap.xml', canonical).href)
  expect(await (await request.get('/sitemap.xml')).text()).toContain('<loc>' + canonical + '</loc>')
})

test('tech carousel keeps even spacing at the loop boundary', async ({ page }) => {
  for (const width of [390, 1440, 2560]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    const marquee = page.locator('.slider-container .marquee')
    await expect(marquee).toBeAttached()
    const samples = await marquee.evaluate(el => {
      const [first, second] = el.children
      const animations = [first, second].map(group => group.getAnimations()[0])
      const duration = animations[0].effect.getTiming().duration
      return [0, 0.5, 0.99999, 1].map(fraction => {
        for (const animation of animations) {
          animation.pause()
          animation.currentTime = duration * fraction
        }
        const rect = node => node.getBoundingClientRect()
        const a = rect(first.firstElementChild)
        const b = rect(first.children[1])
        const last = rect(first.lastElementChild)
        const next = rect(second.firstElementChild)
        const viewport = rect(el)
        return {
          seamError: Math.abs((next.left - last.right) - (b.left - a.right)),
          leftBlank: a.left - viewport.left,
          rightBlank: viewport.right - rect(second.lastElementChild).right,
          spacing: b.left - a.right,
        }
      })
    })
    for (const sample of samples) {
      expect(sample.seamError).toBeLessThan(1)
      expect(sample.leftBlank).toBeLessThanOrEqual(sample.spacing + 1)
      expect(sample.rightBlank).toBeLessThanOrEqual(sample.spacing + 1)
    }
  }
})

test('share preview works without JavaScript', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, userAgent: 'TelegramBot' })
  await page.goto(baseURL)
  const image = await page.locator('meta[property="og:image"]').getAttribute('content')
  expect(await page.locator('meta[name="twitter:image"]').getAttribute('content')).toBe(image)
  const response = await page.request.get(new URL(new URL(image).pathname, baseURL).href)
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('image/jpeg')
  expect((await response.body()).subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]))
  await page.context().close()
})

test('prerendered HTML contains the full grid without JavaScript', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false })
  await page.goto(baseURL)
  await expect(page.locator('h1')).toHaveText('Umarjon Alimdjanov')
  await expect(page.locator('.dg-item')).toHaveCount(17)
  await expect(page.locator('a[href="https://github.com/Lux1177/crm-system-nuxt"]')).toHaveCount(1)
  await expect(page.locator('img[data-nuxt-img]').first()).toHaveAttribute('srcset', /\/_ipx\/w_\d+\//)
  await page.context().close()
})

test('dark theme hydrates without mismatches or toggle flicker', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ colorScheme: 'dark' })
  const errors = []
  page.on('console', msg => { if (msg.type() === 'error' || /hydrat/i.test(msg.text())) errors.push(msg.text()) })
  page.on('pageerror', err => errors.push(err.message))
  await page.goto(baseURL)
  await expect(page.locator('html')).toHaveClass(/dark/)
  await expect(page.locator('.dg-item').first()).toHaveAttribute('tabindex', '0') // hydrated
  await expect(page.locator('#dark-theme')).toBeChecked()
  expect(await page.locator('.tpill-indicator').evaluate(el => getComputedStyle(el).transform)).not.toBe('none')
  expect(errors).toEqual([])
  await page.context().close()
})

test('dark theme toggle is correct before the app bundle loads', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ colorScheme: 'dark' })
  await page.route('**/_nuxt/**/*.js', route => route.abort()) // inline theme script still runs, Vue never hydrates
  await page.goto(baseURL)
  await expect(page.locator('html')).toHaveClass(/dark/)
  expect(await page.locator('.tpill-indicator').evaluate(el => getComputedStyle(el).transform)).not.toBe('none')
  await page.context().close()
})
