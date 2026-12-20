import { streets } from './streets.js'
import { locations } from './geo.js'
import { network, project } from './network.js'
import { cite, history, confidence } from './sources.js'
import { schedule } from './service.js'
import { select, zoom, zoomIdentity, line as polyline } from './d3.js'
import { stops, lines, areas, population, evidence } from './data.js'

const $ = (id) => document.getElementById(id)
const icon = (name) => '<svg><use href="#' + name + '"/></svg>'
const badge = (line) =>
  '<span class="badge" style="--color:' + line.color + '">' + line.id + '</span>'
const fmt = (value) => value.toLocaleString('en-US')
const onStop = (key) => lines.filter((line) => line.path.includes(key))
const mobile = matchMedia('(max-width:760px)')
const map = select('#map')
const world = select('#world')
const labels = select('#labels')

const group = (id) => select('#' + id)
const segments = network(lines)
for (const line of lines) {
  $('lines').insertAdjacentHTML(
    'beforeend',
    '<button class="row" data-line="' +
      line.id +
      '">' +
      badge(line) +
      line.name +
      icon('chev') +
      '</button>',
  )
}
const shared = []
for (const { points, services } of segments.values()) {
  const d = polyline()(points)
  for (const line of services) {
    const rail = group('tracks')
      .append('path')
      .attr('class', 'rail')
      .attr('d', d)
      .attr('fill', 'none')
      .attr('stroke', line.color)
      .attr('stroke-width', 5)
      .attr('stroke-linejoin', 'round')
      .attr('data-line', line.id)
    if (services.length > 1) shared.push({ rail, services, line })
  }
}
function stripes(visible) {
  for (const { rail, services, line } of shared) {
    const active = services.filter((s) => visible.includes(s))
    rail
      .attr('stroke-dasharray', active.length > 1 ? '10 ' + (active.length - 1) * 10 : null)
      .attr('stroke-dashoffset', -10 * active.indexOf(line))
  }
}
stripes(lines)
const pins = []
for (const [key, { area, address, dir, label }] of Object.entries(stops)) {
  const [x, y] = project(locations[key])
  const served = onStop(key)
  const terminal = served.find((line) => line.path[0] === key && !['X', 'T', 'D'].includes(line.id))
  const major = served.length > 1
  const pin = group('stations').append('g').attr('class', 'pin').attr('data-stop', key)
  const r = terminal ? 11 : major ? 6 : 3.6
  pin
    .append('circle')
    .attr('r', r)
    .attr('fill', 'white')
    .attr('stroke', terminal?.color || (major ? '#172331' : served[0].color))
    .attr('stroke-width', terminal ? 4 : major ? 2.2 : 2)
  if (terminal) pin.append('text').attr('text-anchor', 'middle').attr('y', 5).text(terminal.id)
  else if (major) pin.append('circle').attr('r', 2.3).attr('fill', '#172331')
  pin.append('circle').attr('r', Math.max(r, 8)).attr('fill', 'transparent')
  const name = labels.append('g').attr('data-stop', key)
  name
    .append('text')
    .attr('class', label ? 'major' : 'minor')
    .text(label || address)
  if (label)
    name
      .append('text')
      .attr('class', 'pop')
      .attr('y', 15)
      .text('≈ ' + fmt(population(area)))
  pins.push({ key, x, y, pin, r, name, dir, label, terminal })
}
const waters = [
  ['Puget Sound', -122.46, 47.619, -69],
  ['Elliott Bay', -122.386, 47.606, -14],
  ['Lake Washington', -122.251, 47.62, -75],
  ['Lake Union', -122.336, 47.638, -67],
].map(([title, lon, lat, angle]) => ({
  text: group('water')
    .append('text')
    .text(title)
    .attr('class', title === 'Lake Union' || title === 'Elliott Bay' ? 'small' : ''),
  point: project([lon, lat]),
  angle,
  title,
}))
let cameraState, selectedKey, activeLine
let iconSize = 1
const measure = document.createElement('canvas').getContext('2d')
function layout(transform) {
  const k = transform.k,
    small = mobile.matches
  const factor = Math.min(1.08, Math.max(small ? 0.64 : 0.8, Math.sqrt(k / 0.05)))
  iconSize = factor / k
  world.attr('transform', transform)
  for (const { text, point, angle, title } of waters) {
    const min = title === 'Lake Union' ? 0.083 : title === 'Elliott Bay' ? 0.032 : 0
    text
      .attr('transform', `translate(${point}) rotate(${angle}) scale(${1 / k})`)
      .style('display', k < min ? 'none' : null)
  }
  group('tracks')
    .selectAll('path')
    .attr('stroke-width', 5 * factor)
  const tools = document.querySelector('.tools').getBoundingClientRect()
  const occupied = [[tools.left - 4, tools.top, innerWidth, tools.bottom]]
  const top = small ? document.querySelector('.panel').getBoundingClientRect().bottom + 2 : 4
  const bottom = document.querySelector('.legend').getBoundingClientRect().top
  const panelRight = small ? 0 : document.querySelector('.panel').getBoundingClientRect().right
  function free(u, v, w, h) {
    return (
      u >= panelRight + 3 &&
      u + w <= innerWidth - 3 &&
      v >= top &&
      v + h < bottom &&
      !occupied.some(([l, t, b, d]) => u < b + 2 && u + w > l - 2 && v < d + 1 && v + h > t - 1)
    )
  }
  for (const p of pins) {
    p.pin.attr('transform', `translate(${p.x} ${p.y}) scale(${iconSize})`)
    p.sx = transform.applyX(p.x)
    p.sy = transform.applyY(p.y)
    const r = p.r * factor
    occupied.push([p.sx - r, p.sy - r, p.sx + r, p.sy + r])
  }
  const priority = (p) =>
    p.key === selectedKey
      ? 100
      : p.key === 'ud' || p.key === 'sq'
        ? 7
        : (activeLine?.path.includes(p.key) ? 10 : 0) + (p.terminal ? 4 : p.label ? 2 : 0)
  const pop = !world.classed('hide-pop')
  for (const p of [...pins].sort((a, b) => priority(b) - priority(a))) {
    const { sx: x, sy: y, name, label, key, r, dir } = p
    name.style('display', 'none')
    if (!label && k < 0.13 && key !== selectedKey) continue
    if ((activeLine || selectedKey) && name.node().style.opacity === '0.22') continue
    if (x < panelRight - 30 || x > innerWidth + 20 || y < 0 || y > bottom) continue
    const font = small || !label ? 12 : 14
    measure.font = (label ? '650 ' : '540 ') + font + 'px Inter'
    const display = small && key === 'ud' ? 'U District' : label || stops[key].address
    name.select('text').text(display)
    const w = Math.max(Math.ceil(measure.measureText(display).width) + 4, pop && label ? 60 : 0)
    const h = font + 3 + (pop && label ? 15 : 0),
      gap = factor * r + 6
    const choices = {
      e: [x + gap, y - h / 2],
      w: [x - w - gap, y - h / 2],
      n: [x - w / 2, y - gap - h],
      s: [x - w / 2, y + gap],
      nw: [x - gap - w, y - gap - h],
      ne: [x + gap, y - gap - h],
      sw: [x - w - gap, y + gap],
      se: [x + gap, y + gap],
    }
    for (const side of new Set([dir || 'e', ...Object.keys(choices)])) {
      const [u, v] = choices[side]
      if (!free(u, v, w, h)) continue
      occupied.push([u, v, u + w, v + h])
      name
        .style('display', null)
        .attr(
          'transform',
          `translate(${transform.invertX(u)} ${transform.invertY(v + font)}) scale(${1 / k})`,
        )
      break
    }
  }
  const roadLabels = []
  if (k > 0.12) {
    const used = new Set()
    measure.font = '500 11px Inter'
    for (const [x, y, angle, name, length] of streets) {
      if (length * k < 35) break
      const sx = transform.applyX(x),
        sy = transform.applyY(y)
      if (sx < panelRight || sx > innerWidth || sy < top || sy > bottom || used.has(name)) continue
      const width = measure.measureText(name).width
      if (width > length * k + 22) continue
      const w = Math.abs(Math.cos((angle * Math.PI) / 180)) * width + 20
      const h = Math.abs(Math.sin((angle * Math.PI) / 180)) * width + 20
      if (!free(sx - w / 2, sy - h / 2, w, h)) continue
      occupied.push([sx - w / 2, sy - h / 2, sx + w / 2, sy + h / 2])
      roadLabels.push({ name, transform: `translate(${x} ${y}) rotate(${angle}) scale(${1 / k})` })
      used.add(name)
    }
  }
  group('streets')
    .selectAll('text')
    .data(roadLabels)
    .join('text')
    .attr('transform', (d) => d.transform)
    .text((d) => d.name)
  const metres =
    [10, 20, 50, 100, 200, 500, 1000, 2000, 5000].filter((m) => m * k <= 88).at(-1) || 10
  $('scale').textContent = metres >= 1000 ? metres / 1000 + ' km' : metres + ' m'
  $('scale').style.width = metres * k + 'px'
}
const camera = zoom()
  .translateExtent([
    [-28000, -23500],
    [23000, 25000],
  ])
  .on('zoom', ({ transform }) => {
    cameraState = transform
    layout(transform)
    if (!playing) render()
  })
map.call(camera)
function fit(points, detailView = false) {
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1])
  const left = mobile.matches ? 0 : panel.getBoundingClientRect().right + 16
  const top = mobile.matches
    ? panel.classList.contains('open') && detailView
      ? panel.getBoundingClientRect().bottom + 6
      : 90
    : 20
  const bottom = document.querySelector('.legend').getBoundingClientRect().top - 6
  const middleX = (Math.min(...xs) + Math.max(...xs)) / 2
  const middleY = (Math.min(...ys) + Math.max(...ys)) / 2
  const k = Math.min(
    0.5,
    (innerWidth - left - 52) / (Math.max(...xs) - Math.min(...xs)),
    Math.max(45, bottom - top - 48) / (Math.max(...ys) - Math.min(...ys)),
  )
  return zoomIdentity
    .translate((left + innerWidth) / 2 - middleX * k, (top + bottom) / 2 - middleY * k)
    .scale(k)
}
function reset() {
  const home = fit(pins.map((p) => [p.x, p.y]))
  camera.scaleExtent([home.k * 0.9, 1.5])
  map.interrupt().call(camera.transform, home)
}
function scaleBy(delta) {
  const left = mobile.matches ? 0 : panel.getBoundingClientRect().right + 16
  const top = mobile.matches ? panel.getBoundingClientRect().bottom : 12
  const bottom = document.querySelector('.legend').getBoundingClientRect().top
  map.transition().call(camera.scaleBy, delta, [(innerWidth + left) / 2, (top + bottom) / 2])
}
$('in').onclick = () => scaleBy(1.55)
$('out').onclick = () => scaleBy(1 / 1.55)
$('reset').onclick = reset
addEventListener('resize', reset)
world.classed('hide-pop', true)
const fleet = lines.map((line, index) => {
  const at = schedule(line, index)
  const group = select('#traffic').append('g').attr('data-line', line.id)
  const pool = []
  function makeCar() {
    const car = group.append('g').attr('class', 'car')
    car
      .append('rect')
      .attr('x', -13)
      .attr('y', -7)
      .attr('width', 26)
      .attr('height', 14)
      .attr('rx', 4.5)
      .attr('fill', line.color)
      .attr('stroke', 'white')
      .attr('stroke-width', 2)
    car
      .append('path')
      .attr('d', 'M-7 -3v6M0 -3v6M7 -3v6')
      .attr('stroke-width', 4.8)
      .attr('stroke', 'white')
    return car
  }
  return (minute) => {
    const cars = at(minute)
    while (pool.length < cars.length) pool.push(makeCar())
    for (const [i, car] of pool.entries()) {
      const state = cars[i]
      car.style('display', state ? null : 'none')
      if (!state) continue
      const { x, y, angle } = state
      car.attr('transform', `translate(${x} ${y}) rotate(${angle}) scale(${iconSize})`)
    }
  }
})
let minute = 7 * 60 + 30
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches
let lastTime, animation
const timeline = $('minute'),
  duration = $('length')
const presets = $('pace').querySelectorAll('button')
let minutesPerDay
let shade
function daylight(time) {
  const dawnEnd = 7.5 * 60
  const duskStart = 17.5 * 60
  const t = Math.max(0, Math.min(1, Math.max(dawnEnd - time, time - duskStart) / 150))
  const darkness = Math.round(1000 * t * t * (3 - 2 * t)) / 1000
  if (shade === darkness) return
  shade = darkness
  $('night').setAttribute('opacity', darkness)
  document.body.classList.toggle('night', darkness >= 0.55)
}
function render() {
  daylight(minute)
  const h = Math.floor(minute / 60) % 24
  $('clock').textContent = (h % 12 || 12) + ':' + String(Math.floor(minute % 60)).padStart(2, '0')
  $('ampm').textContent = h >= 12 ? 'PM' : 'AM'
  timeline.value = minute
  timeline.setAttribute('aria-valuetext', $('clock').textContent + ' ' + $('ampm').textContent)
  timeline.style.setProperty('--progress', minute / 14.4 + '%')
  for (const draw of fleet) draw(minute)
}
function play(active) {
  playing = active
  document.body.classList.toggle('playing', active)
  cancelAnimationFrame(animation)
  lastTime = performance.now()
  if (active) animation = requestAnimationFrame(tick)
  $('run').setAttribute('aria-label', playing ? 'Pause' : 'Play')
  $('run').innerHTML = icon(playing ? 'pause' : 'play')
}
function tick(now) {
  minute = (minute + (Math.max(0, now - lastTime) * 0.024) / minutesPerDay) % 1440
  render()
  lastTime = now
  animation = requestAnimationFrame(tick)
}
$('run').onclick = () => play(!playing)
timeline.onpointerdown = () => play(false)
timeline.oninput = () => {
  play(false)
  minute = timeline.valueAsNumber
  render()
}
timeline.onkeydown = (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
    e.preventDefault()
    timeline.value = Math.floor(minute) + (['ArrowLeft', 'ArrowDown'].includes(e.key) ? -1 : 1)
    timeline.oninput()
  }
}
duration.oninput = () => {
  const step = duration.valueAsNumber
  const realTime = step === 61
  minutesPerDay = realTime ? 1440 : step
  $('duration').querySelector('span').textContent = realTime ? 'Real Time' : step + ' min / day'
  $('pace').querySelector('output').textContent = realTime ? '24 hours' : step + ' min'
  duration.setAttribute(
    'aria-valuetext',
    realTime ? 'Real Time, 24 hours per day' : step + ' min per day',
  )
  const fraction = (step - duration.min) / (duration.max - duration.min)
  duration.style.setProperty('--progress', fraction * 100 + '%')
  for (const button of presets) button.setAttribute('aria-pressed', button.value === duration.value)
}
for (const button of presets)
  button.onclick = () => {
    duration.value = button.value
    duration.oninput()
  }
for (const [btn, box] of [
  ['duration', 'pace'],
  ['layers', 'options'],
]) {
  const toggle = (open) => {
    $(box).hidden = !open
    $(btn).setAttribute('aria-expanded', String(open))
  }
  $(btn).onclick = () => toggle($(box).hidden)
  document.addEventListener('pointerdown', (e) => {
    if (!$(box).contains(e.target) && !$(btn).contains(e.target)) toggle(false)
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$(box).hidden) {
      e.preventDefault()
      toggle(false)
      $(btn).focus()
    }
  })
}
$('options').onchange = (e) => {
  world.classed('hide-' + e.target.value, !e.target.checked)
  layout(cameraState)
}
duration.oninput()
play(playing)
render()

const panel = document.querySelector('.panel')
reset()
document.fonts.ready.then(reset)
const detail = $('detail')
function expand(open) {
  panel.classList.toggle('open', open)
  $('toggle').setAttribute('aria-expanded', String(open))
}
function focusArea(route, stop) {
  const visible = route ? [route] : stop ? onStop(stop) : lines
  const matches = (id) => visible.some((line) => line.id === id)
  for (const node of document.querySelectorAll('#world [data-line]')) {
    node.style.opacity = matches(node.dataset.line) ? 1 : 0.12
  }
  for (const node of document.querySelectorAll('#world [data-stop]')) {
    const key = node.dataset.stop
    node.style.opacity = visible.some((line) => line.path.includes(key)) ? 1 : 0.22
  }
  group('stations')
    .selectAll('.pin')
    .classed('picked', function () {
      return this.dataset.stop === stop
    })
  stripes(visible)
  selectedKey = stop
  activeLine = route
  if (stop || route)
    map
      .interrupt()
      .call(camera.transform, fit(stop ? [project(locations[stop])] : route.points, true))
  else reset()
}
function show(route = null, stop = null) {
  const selected = route || stop
  $('directory').hidden = !!selected
  detail.hidden = !selected
  $('tooltip').hidden = true
  if (!selected) {
    expand(false)
    focusArea(null, null)
    detail.replaceChildren()
    return
  }
  expand(true)
  const back = '<button id="back">' + icon('arrow') + 'All lines</button>'
  const district = (key) =>
    '<div class="district">' +
    areas[key][0] +
    '<b>≈ ' +
    fmt(population(key)) +
    ' residents</b>1920 population estimate</div><button class="method" data-section="population">How we estimated population</button>'
  if (route) {
    const rows = route.path
      .filter((key) => stops[key])
      .map((key) => {
        const s = stops[key]
        return (
          '<button data-stop="' +
          key +
          '"><i></i><span>' +
          s.address +
          '</span>' +
          icon('chev') +
          '</button>'
        )
      })
      .join('')
    detail.innerHTML =
      back +
      '<h2>' +
      badge(route) +
      route.name +
      '</h2><div class="daily">≈ ' +
      fmt(route.daily) +
      '<small>Estimated daily rides · 1919</small></div>' +
      '<button class="method" data-section="model">How we estimated rides</button><h3>Route evidence</h3><p>' +
      cite(route.ref) +
      (route.routingSource ? ' · ' + cite(route.routingSource) : '') +
      (route.id === 'S'
        ? '<p>Georgetown to Spokane Street is an inferred link. The former 8th Avenue South bridge carried cars across the Duwamish. ' +
          cite('crossing') +
          ' · ' +
          cite('pse') +
          '</p>'
        : '') +
      '</p><h3>Simulated trip</h3><p>' +
      route.minutes +
      ' minutes including stops. Low confidence.</p><button class="method" data-section="simulation">How we modeled service</button><h3>Selected stops</h3><div class="route" style="--color:' +
      route.color +
      '">' +
      rows +
      '</div>'
  } else {
    const s = stops[stop]
    const [lon, lat] = locations[stop]
    const services = onStop(stop)
      .map(
        (line) =>
          '<button class="row" data-line="' +
          line.id +
          '">' +
          badge(line) +
          line.name +
          icon('chev') +
          '</button>',
      )
      .join('')
    detail.innerHTML =
      back +
      '<h2>' +
      (s.label || areas[s.area][0]) +
      '</h2><p>' +
      s.address +
      '</p>' +
      '<a target="_blank" rel="noopener" href="https://www.openstreetmap.org/node/' +
      s.node +
      '">OpenStreetMap · ' +
      lat.toFixed(5) +
      ', ' +
      lon.toFixed(5) +
      ' ↗</a>' +
      district(s.area) +
      '<h3>' +
      (s.ref ? 'Documented location' : 'Estimated location') +
      '</h3><p>' +
      (evidence[stop] || 'The intersection is an estimate along the mapped corridor.') +
      '</p><p>' +
      cite(s.ref || onStop(stop)[0].ref) +
      '</p><h3>Connecting lines</h3>' +
      services
  }
  detail.scrollTop = 0
  focusArea(route, stop)
  $('back').onclick = () => {
    show()
    if (mobile.matches) expand(true)
  }
}
function choose(e) {
  if (e.target.dataset.section) {
    openHistory(e.target.dataset.section)
    return
  }
  const target = e.target.closest('[data-stop],[data-line]')
  if (!target) {
    if (
      e.target.closest('#map') &&
      (activeLine || selectedKey || panel.classList.contains('open'))
    ) {
      show()
      expand(false)
    }
    return
  }
  if (target.dataset.stop) show(null, target.dataset.stop)
  else show(lines.find((l) => l.id === target.dataset.line))
}
$('lines').onclick = choose
detail.onclick = choose
$('map').addEventListener('click', choose)
$('toggle').onclick = () => {
  expand(!panel.classList.contains('open'))
  if (activeLine || selectedKey) focusArea(activeLine, selectedKey)
}
$('map').addEventListener('pointermove', (e) => {
  const hit = e.target.closest('[data-stop],[data-line]')
  const tip = $('tooltip')
  if (!hit || e.pointerType === 'touch' || e.buttons) {
    tip.hidden = true
    return
  }
  const { stop, line } = hit.dataset
  if (stop) {
    const s = stops[stop]
    tip.innerHTML =
      s.address +
      '<small>' +
      areas[s.area][0] +
      ' · ≈ ' +
      fmt(population(s.area)) +
      ' residents (est.)</small>'
  } else {
    const l = lines.find((l) => l.id === line)
    tip.innerHTML = l.name + '<small>≈ ' + fmt(l.daily) + ' daily rides (est.)</small>'
  }
  tip.hidden = false
  tip.style.left = Math.min(innerWidth - tip.offsetWidth - 10, e.clientX + 16) + 'px'
  tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 14) + 'px'
})
$('map').onpointerleave = () => ($('tooltip').hidden = true)
const modal = $('history')
const article = modal.querySelector('article')
let resume = false
$('about').onclick = () => openHistory()
$('confidence').onclick = () => openHistory('confidence')
article.onclick = (e) => {
  const link = e.target.closest('[data-section]')
  if (link) openHistory(link.dataset.section)
}
function openHistory(section) {
  const summary = section === 'confidence'
  if (!modal.open) {
    resume = playing
    play(false)
  }
  $('return-summary').hidden = !modal.open || summary
  $('article-title').textContent = summary ? 'Data confidence' : 'History & sources'
  article.innerHTML = summary ? confidence : history
  if (!modal.open) modal.showModal()
  else $('dismiss').focus()
  article.scrollTop = 0
  if (section && !summary) $(section).scrollIntoView()
}
$('return-summary').onclick = () => openHistory('confidence')
modal.onclose = () => play(resume)
$('dismiss').onclick = () => modal.close()
modal.onclick = (e) => {
  if (e.target === modal) modal.close()
}
document.addEventListener('keydown', (e) => {
  if (modal.open || e.defaultPrevented) return
  if (e.key === 'Escape' && $('options').hidden && $('pace').hidden) {
    show()
    expand(false)
  }
  if (e.code === 'Space' && e.target === document.body) {
    e.preventDefault()
    play(!playing)
  }
})
