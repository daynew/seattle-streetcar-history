import { PNG } from 'pngjs'
function changed(before, after) {
  const a = PNG.sync.read(before).data
  const b = PNG.sync.read(after).data
  let count = 0
  for (let i = 0; i < a.length; i += 4) {
    if (
      Math.abs(a[i] - b[i]) > 48 ||
      Math.abs(a[i + 1] - b[i + 1]) > 48 ||
      Math.abs(a[i + 2] - b[i + 2]) > 48
    )
      count++
  }
  console.log('Visible pixels changed', count)
  return count
}
import { stops, lines } from './docs/data.js'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'

const expectedPins = Object.fromEntries(
  JSON.parse(await readFile('docs/network.geojson', 'utf8')).features
    .filter((feature) => feature.geometry.type === 'Point')
    .map(({ properties, geometry }) => [properties.id, geometry.coordinates]),
)
const stage = process.argv[2] || 'final'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})
const errors = []
await mkdir('.shots', { recursive: true })
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 600 })
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('response', (response) => {
      if (response.status() >= 400) errors.push(response.url())
    })
    await page.clock.install({ time: new Date('2026-01-01T09:00:00Z') })
    await page.goto(process.env.URL || 'http://localhost:5173/', { waitUntil: 'networkidle' })
    const snap = (name) => page.screenshot({ path: '.shots/' + name + '-' + width + '.png' })
    const offline = page.url().startsWith('file:')
    if (!offline) {
      assert.equal(await page.title(), 'Seattle Streetcar History')
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      assert(
        await page
          .locator('main img')
          .evaluateAll(
            (images) =>
              images.length > 0 &&
              images.every((image) => image.complete && image.naturalWidth > 0),
          ),
      )
      await page.screenshot({ path: '.shots/landing-' + width + '.png', fullPage: true })
      const project = page
        .getByRole('listitem')
        .getByRole('link', { name: 'Seattle Streetcar Map' })
      const mapUrl = new URL('map.html', page.url()).href
      await project.click()
      await page.waitForLoadState('networkidle')
      assert.equal(page.url(), mapUrl)
    }
    assert.equal(await page.title(), 'Seattle Streetcar Map')
    assert.equal(await page.locator('h1').innerText(), 'Seattle Streetcar Map')
    assert.equal(await page.locator('header a').count(), offline ? 0 : 1)
    await snap(stage)
    console.log(width, await page.title())
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    if (stage === 'final' || stage === 'inspect') {
      const click = (selector) => page.locator(selector).click({ timeout: 3000 })
      const slider = page.getByRole('slider', { name: 'Time of day' })
      const time = () => page.locator('.time').innerText()
      const frame = () => page.locator('#map').screenshot()
      const pause = () => page.getByRole('button', { name: 'Pause', exact: true }).click()
      const play = () => page.getByRole('button', { name: 'Play', exact: true }).click()
      const seek = async (value) => {
        await slider.fill(String(value))
        await page.mouse.move(0, 0)
      }
      await pause()
      assert.equal(await page.locator('#duration').innerText(), '60 min / day')
      assert.equal(await page.locator('#length').inputValue(), '60')
      await seek(500)
      const colors = await page.locator('#traffic [data-line]').evaluateAll((groups) =>
        groups.map((group) => {
          const id = group.dataset.line
          const track = document.querySelector('#tracks [data-line="' + id + '"]')
          const cars = [...group.querySelectorAll('.car')].filter(
            (car) => car.getClientRects().length,
          )
          return [
            id,
            getComputedStyle(track).stroke,
            cars.map((car) => getComputedStyle(car.querySelector('rect')).fill),
          ]
        }),
      )
      assert.equal(colors.length, 17)
      for (const [id, track, cars] of colors) {
        assert(cars.length > 0, 'Expected a car on ' + id + ' at 8:20 AM')
        for (const body of cars) assert.equal(body, track, 'Car color on line ' + id)
      }
      assert.equal(await page.locator('#traffic circle').count(), 0)
      assert.doesNotMatch(await page.locator('.legend').innerText(), /Passenger/)
      await seek(480)
      assert.match(await time(), /8:00\s*AM/)
      assert.equal(await page.locator('.credit a').innerText(), '© OpenStreetMap contributors')
      if (width === 1440) {
        await click('#lines [data-line="B"]')
        await click('.route [data-stop="market"]')
        await page.mouse.move(0, 0)
        await snap('ballard')
        const mapPixels = async () => {
          const area = await page.locator('#world image').first().boundingBox()
          const shot = PNG.sync.read(await frame())
          return (lon, lat) => {
            const x = Math.round(area.x + ((28000 + (lon + 122.34) * 75000) * area.width) / 51000)
            const y = Math.round(area.y + ((23500 + (47.61 - lat) * 111200) * area.height) / 48500)
            const pixel = (y * shot.width + x) * 4
            return '#' + shot.data.subarray(pixel, pixel + 3).toString('hex')
          }
        }
        const ballard = await mapPixels()
        const color = ballard(-122.386, 47.664)
        console.log('Salmon Bay at 47.664, -122.386:', color, color === '#cde6f2' ? 'PASS' : 'FAIL')
        assert.equal(color, '#cde6f2', 'Salmon Bay must render as water')
        await click('#back')
        await page.mouse.move(0, 0)
        const overview = await mapPixels()
        assert.equal(overview(-122.228, 47.57), '#f9f9f5', 'Mercer Island must stay dry')
        assert.equal(overview(-122.246, 47.57), '#cde6f2', 'Lake Washington must stay filled')
      }
      const rush = await frame()
      const testAlignment = async () => {
        const errors = await page.evaluate((markers) => {
          const image = document.querySelector('#world image')
          const area = image.getBoundingClientRect()
          return [
            Math.abs(area.width / area.height - 51000 / 48500),
            ...Object.entries(markers).map(([key, [lon, lat]]) => {
              const rect = document
                .querySelector('#stations [data-stop="' + key + '"] circle')
                .getBoundingClientRect()
              const dx = (lon + 122.34) * 75000 + 28000
              const dy = (47.61 - lat) * 111200 + 23500
              return Math.hypot(
                rect.x + rect.width / 2 - area.x - (dx / 51000) * area.width,
                rect.y + rect.height / 2 - area.y - (dy / 48500) * area.height,
              )
            }),
          ]
        }, {
          ...expectedPins,
          sq: [-122.3342296, 47.6017368],
          frm: [-122.3497629, 47.6495738],
          junction: [-122.386774, 47.5611106],
          faunt: [-122.3911944, 47.5175403],
          firstPike: [-122.3400015, 47.6088449],
          pike: [-122.3378196, 47.6097652],
        })
        assert(Math.max(...errors) < 0.1, 'Geographic markers must register with the OSM extract')
      }
      await testAlignment()
      await snap('rush')
      const reference = await readFile('reference/rush-' + width + '.png')
      if (stage === 'final')
        assert(
          changed(reference, rush) < width / 2,
          'Review the 8 AM capture against the approved image',
        )
      await seek(481)
      const after = await frame()
      assert(changed(rush, after) > width, 'One simulated minute must change visible traffic')
      await snap('traffic')
      await seek(180)
      assert.match(await time(), /3:00\s*AM/)
      await snap('night')
      assert.equal(
        await page.locator('#duration').evaluate((el) => getComputedStyle(el).color),
        'rgb(240, 246, 255)',
      )
      const brightness = async () => {
        const { data } = PNG.sync.read(await frame())
        let total = 0
        for (let i = 0; i < data.length; i += 4) total += data[i + 1]
        return Math.round(total / (data.length / 4))
      }
      const night = await brightness()
      if (width < 600) await page.locator('#toggle').tap()
      await play()
      await click('#confidence')
      assert.equal(await page.locator('#run').getAttribute('aria-label'), 'Play')
      await page.mouse.move(0, 0)
      const ratingColors = await page
        .locator('.rating span:first-child')
        .evaluateAll((tags) => tags.map((tag) => getComputedStyle(tag).backgroundColor))
      assert.equal(new Set(ratingColors).size, 2)
      await snap('confidence-night')
      await click('article button[data-section="service"]')
      await snap('records-night')
      await click('#return-summary')
      assert.equal(await page.locator('#article-title').innerText(), 'Data confidence')
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Pause', exact: true }).waitFor()
      await pause()
      if (width < 600) await click('#toggle')
      const cycle = [night]
      for (const [at, name] of [
        [330, 'early'],
        [375, 'dawn'],
        [420, 'sunrise'],
        [720, 'noon'],
        [1125, 'dusk'],
        [1439, 'midnight'],
      ]) {
        await seek(at)
        cycle.push(await brightness())
        await snap(name)
      }
      console.log('Daylight samples', cycle)
      assert(night < 90 && cycle[4] > 190)
      assert(cycle.slice(1, 5).every((v, i) => v > cycle[i] + 8))
      assert(Math.abs(cycle[2] - cycle[5]) < 6)
      assert(Math.abs(cycle[6] - night) < 4)
      await seek(375)
      assert.equal(await brightness(), cycle[2])
      await seek(480)
      await snap('back')
      assert(changed(rush, await frame()) < 15, 'Seeking back must reproduce morning traffic')
      await click('#layers')
      assert.doesNotMatch(await page.locator('#options').innerText(), /Passenger/)
      await click('[value="cars"]')
      await click('#layers')
      await page.mouse.move(0, 0)
      assert(changed(rush, await frame()) > 40)
      await click('#layers')
      await click('[value="cars"]')
      await click('[value="pop"]')
      await click('#layers')
      await snap('pop')
      await click('#layers')
      await click('[value="pop"]')
      await click('#layers')
      await page.mouse.move(0, 0)
      assert(changed(rush, await frame()) < 15)
      if (width < 600) await page.locator('#toggle').tap()
      await click('#confidence')
      assert.equal(await page.locator('#article-title').innerText(), 'Data confidence')
      const summary = await page.locator('article').innerText()
      for (const label of ['540', '33.0M', '315,312', 'Medium', 'Low', '69 inferred stops'])
        assert(summary.includes(label))
      assert(await page.locator('article').evaluate((el) => el.scrollWidth <= el.clientWidth))
      await snap('confidence')
      await click('article button[data-section="service"]')
      assert.equal(await page.locator('#article-title').innerText(), 'History & sources')
      assert((await page.locator('#service').boundingBox()).y < height * 0.45)
      const records = await page.locator('article').innerText()
      for (const label of ['33,015,082', '4,146,850', '4:30 AM', 'Burien', '631 sample trips'])
        assert(records.includes(label))
      await snap('records')
      const [trips] = await Promise.all([page.waitForEvent('download'), click('#trips-download')])
      const timetable = await readFile(await trips.path())
      assert(timetable.equals(await readFile('docs/timetable.csv')))
      assert.equal(timetable.toString().trim().split('\n').length, 632)
      await click('#dismiss')
      assert.equal(await page.locator('#run').getAttribute('aria-label'), 'Play')
      await click('#lines [data-line="U"]')
      assert.match(await page.locator('#detail').innerText(), /36,300/)
      await snap('line')
      await click('button[data-section="simulation"]')
      assert((await page.locator('#simulation').boundingBox()).y < height * 0.45)
      await snap('service-model')
      await click('#dismiss')
      await click('button[data-section="model"]')
      assert((await page.locator('#model').boundingBox()).y < height * 0.45)
      await click('#dismiss')
      await click('.route [data-stop="martin"]')
      assert.match(await page.locator('#detail').innerText(), /Documented location/)
      await snap('stop')
      await testAlignment()
      assert.equal(
        await page.locator('#detail a').first().getAttribute('href'),
        'https://www.openstreetmap.org/node/53130094',
      )
      await click('#about')
      assert.match(await page.locator('article').innerText(), /133 million/)
      await snap('sources')
      const [csv] = await Promise.all([page.waitForEvent('download'), click('#download')])
      assert((await readFile(await csv.path())).equals(await readFile('docs/research.csv')))
      const [geo] = await Promise.all([page.waitForEvent('download'), click('#geo-download')])
      const { features } = JSON.parse(await readFile(await geo.path(), 'utf8'))
      const routes = features.filter((f) => f.geometry.type === 'LineString')
      const locations = features.filter((f) => f.geometry.type === 'Point')
      assert.equal(routes.length, 17)
      assert.equal(locations.length, 89)
      assert.equal(await page.locator('#stations .pin').count(), 89)
      const byId = new Map(locations.map((f) => [f.properties.id, f]))
      assert.equal(byId.size, Object.keys(stops).length)
      assert.deepEqual(byId.get('firstPike').properties.lines, ['Q', 'A', 'W'])
      assert.deepEqual(byId.get('pike').properties.lines, ['B'])
      for (const [key, stop] of Object.entries(stops)) {
        const pin = byId.get(key)
        assert.equal(pin.properties.osmNode, stop.node)
        assert.equal(pin.properties.location, stop.address)
        assert.deepEqual(pin.properties.lines, lines.filter((l) => l.path.includes(key)).map((l) => l.id))
        assert(pin.properties.lines.length > 0, key + ' has no line')
      }
      for (const route of routes) {
        const line = lines.find((l) => l.id === route.properties.id)
        assert.deepEqual(route.properties.stops, line.path)
        let next = 0
        for (const key of route.properties.stops) {
          const [x, y] = byId.get(key).geometry.coordinates
          const index = route.geometry.coordinates.findIndex(
            ([lon, lat], i) => i >= next && lon === x && lat === y,
          )
          assert(index >= 0, line.id + ' misses ' + key + ' in route order')
          next = index + 1
        }
      }
      const alki = routes.find((f) => f.properties.id === 'A')
      assert(
        alki.geometry.coordinates.some(
          ([x, y]) => Math.abs(x + 122.38533) < 0.0001 && Math.abs(y - 47.59506) < 0.0001,
        ),
        'Alki should round Duwamish Head',
      )
      await click('#dismiss')
      await click('#back')
      if (width < 600) await click('#toggle')
      await click('#in')
      await page.waitForTimeout(600)
      await testAlignment()
      await snap('zoom')
      await click('#reset')
      await page.mouse.move(0, 0)
      await snap('reset')
      assert(changed(rush, await frame()) < 15, 'Reset must restore the network')
      await page.clock.pauseAt(new Date('2026-01-01T09:01:00Z'))
      await seek(480)
      await play()
      await page.clock.fastForward(60000)
      await page.clock.runFor(20)
      assert.match(await time(), /8:24\s*AM/)
      await pause()
      await click('#duration')
      const length = page.locator('#length')
      await length.press('ArrowRight')
      assert.equal(await page.locator('#duration').innerText(), 'Real Time')
      assert.equal(await page.locator('#pace output').innerText(), '24 hours')
      await snap('realtime')
      await click('#duration')
      await seek(1439)
      await play()
      await page.clock.fastForward(60000)
      await page.clock.runFor(20)
      assert.match(await time(), /12:00\s*AM/)
      await page.clock.fastForward(86400000)
      await page.clock.runFor(20)
      assert.match(await time(), /12:00\s*AM/)
      await page.clock.fastForward(3600000)
      await page.clock.runFor(20)
      assert.match(await time(), /1:00\s*AM/)
      await pause()
      await click('#duration')
      await length.press('ArrowLeft')
      assert.equal(await page.locator('#duration').innerText(), '60 min / day')
      await snap('speed')
      await click('#duration')
      await seek(480)
      await play()
      await page.clock.fastForward(30500)
      await page.clock.runFor(20)
      assert.match(await time(), /8:12\s*AM/)
      await pause()
      await click('#duration')
      await click('#pace button[value="61"]')
      assert.equal(await length.inputValue(), '61')
      await click('#pace button[value="1"]')
      assert.equal(await page.locator('#duration').innerText(), '1 min / day')
      await click('#duration')
      await seek(1434)
      await play()
      await page.clock.fastForward(500)
      await page.clock.runFor(20)
      assert.match(await time(), /12:06\s*AM/)
      await page.clock.fastForward(60000)
      await page.clock.runFor(20)
      assert.match(await time(), /12:06\s*AM/)
    }
    if (!offline) {
      await page.getByRole('link', { name: 'Seattle streetcar history' }).click()
      assert.equal(await page.title(), 'Seattle Streetcar History')
    }
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
