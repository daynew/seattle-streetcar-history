import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(process.env.URL || 'http://localhost:5173/map.html')
  assert.equal(await page.title(), 'Seattle Streetcar Map')
  assert.equal(await page.locator('#duration').innerText(), '60 min / day')
  const times = []
  for (let i = 0; i <= 12; i++) {
    const sample = await page.evaluate(() => [
      performance.now(),
      document.getElementById('minute').valueAsNumber,
      document.querySelector('.time').innerText.replace('\n', ' '),
    ])
    times.push(sample)
    console.log(...sample)
    if (i === 0 || i === 6) await page.screenshot({ path: '.shots/replay-' + i + '.png' })
    if (i !== 12) await page.waitForTimeout(5000)
  }
  for (const [t, m] of times) {
    const predicted = times[0][1] + (t - times[0][0]) * 0.0004
    const delta = Math.abs(((m - predicted + 2160) % 1440) - 720)
    assert(delta < 0.2, 'Time drift exceeds 250 ms plus one slider step')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
