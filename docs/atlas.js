import { streets } from './streets.js'
import { locations } from './geo.js'
import { network, project } from './network.js'
import { select, zoom, zoomIdentity, line as polyline } from './d3.js'
import { stops, lines } from './data.js'
import { thumbnail } from './photographs.js'
import { compare, dismiss } from './viewer.js?v=8'

const $ = id => document.getElementById(id)
const gallery = []
const panel = document.querySelector('.panel')
const pageTitle = document.title
const dialog = document.querySelector('dialog')
let selected
const onStop = (key) => lines.filter((line) => line.path.includes(key))
const mobile = matchMedia('(max-width:760px) and (min-height:561px), (max-width:559px)')

function expand(open) {
  panel.classList.toggle('expanded', open)
  $('markers').inert = open
  $('expand').setAttribute('aria-expanded', open)
  $('expand').textContent = open ? 'Show less' : 'Show all'
}

$('expand').onclick = () => expand(!panel.classList.contains('expanded'))
panel.onkeydown = e => {
  if (e.key === 'Escape' && panel.classList.contains('expanded')) {
    expand(false)
    $('expand').focus()
  }
}

function addScene(scene, i) {
  const row = document.createElement('button')
  const marker = document.createElement('button')
  const image = thumbnail(scene)
  const number = document.createElement('b')
  number.textContent = i + 1
  marker.className = 'marker'
  marker.dataset.scene = scene.id
  marker.title = scene.title + ' · ' + scene.then.date
  marker.setAttribute('aria-label', 'Compare ' + marker.title)
  marker.append(image, number)
  $('markers').append(marker)
  const line = group('leaders').append('g')
  line.append('path')
  line.append('circle').attr('r', 3.5)

  row.dataset.location = scene.id
  const name = document.createElement('strong')
  name.textContent = scene.title
  const place = document.createElement('span')
  place.textContent = [scene.short === scene.title ? '' : scene.short, scene.then.date].filter(Boolean).join(' · ')
  row.append(number.cloneNode(true), thumbnail(scene), name, place)
  $('directory').append(row)
  gallery.push({scene, row, marker, line, point: project(scene.point)})
  const reveal = () => row.scrollIntoView({block:'nearest', inline:'nearest'})
  marker.addEventListener('focus', reveal)
  marker.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && !event.buttons) reveal()
  })
  for (const button of [row, marker]) {
    button.onclick = () => {
      expand(false)
      const url = new URL(location.href)
      if (selected.scene !== scene) url.searchParams.delete('stage')
      url.searchParams.set('scene', scene.id)
      url.hash = 'compare'
      history.pushState({fromMap:true}, '', url)
      navigate()
    }
    const highlight = () => {
      marker.classList.toggle('highlight', row.matches(':hover,:focus-visible'))
      row.classList.toggle('highlight', marker.matches(':hover,:focus-visible'))
      line.classed('highlight', row.matches(':hover,:focus-visible') || marker.matches(':hover,:focus-visible'))
    }
    for (const event of ['pointerenter','pointerleave','focus','blur']) button.addEventListener(event, highlight)
  }
}

function navigate() {
  const params = new URLSearchParams(location.search)
  const hash = location.hash.slice(1)
  const byId = id => gallery.find(entry => entry.scene.id === id)
  const linked = byId(hash)
  selected = linked || byId(params.get('scene')) || byId('first-and-pike') || gallery[0]
  for (const entry of gallery) {
    if (entry === selected) entry.marker.id = 'marker'
    else entry.marker.removeAttribute('id')
    entry.row.setAttribute('aria-current', entry === selected)
  }
  if (params.has('scene')) selected.row.scrollIntoView({block:'nearest', inline:'nearest'})
  if (map.node().__zoom) layout(map.node().__zoom)
  if (linked || hash === 'compare') {
    compare(selected.scene, params.get('stage'))
  } else {
    document.title = pageTitle
    if (dialog.open) dismiss()
  }
}

dialog.addEventListener('close', () => {
  if (dialog.open || !location.hash) return
  if (history.state?.fromMap) history.back()
  else {
    history.replaceState(null, '', location.pathname + location.search)
    navigate()
  }
})
const map = select('#map')
const world = select('#world')
const labels = select('#labels')

const group = (id) => select('#' + id)
const segments = network(lines)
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
const measure = document.createElement('canvas').getContext('2d')
function layout(transform) {
  const k = transform.k,
    small = mobile.matches
  const factor = Math.min(1.08, Math.max(small ? 0.64 : 0.8, Math.sqrt(k / 0.05)))
  const iconSize = factor / k
  world.attr('transform', transform)
  for (const { text, point, angle, title } of waters) {
    const min = title === 'Lake Union' ? 0.083 : title === 'Elliott Bay' ? 0.032 : 0
    text
      .attr('transform', `translate(${point}) rotate(${angle}) scale(${1 / k})`)
      .style('display', k < min ? 'none' : null)
  }
  group('tracks')
    .selectAll('path')
    .attr('stroke-width', 3.8 * factor)
  const tools = document.querySelector('.tools').getBoundingClientRect()
  const occupied = [[tools.left - 4, tools.top, innerWidth, tools.bottom]]
  const top = small ? panel.getBoundingClientRect().bottom + 3 : 4
  const bottom = innerHeight - 24
  const panelRight = small ? 0 : panel.getBoundingClientRect().right
  const width = small || innerWidth < 850 ? 42 : 56
  const height = 44
  const visible = []
  for (const item of gallery) {
    const [x, y] = transform.apply(item.point)
    const outside = x < panelRight || x > innerWidth || y < top || y >= bottom
    item.marker.hidden = outside
    item.line.style('display', outside ? 'none' : null)
    if (!outside) visible.push({item, x, y})
  }
  // The selected pin's tip stays on its subject. Nearby photos fan out on leader lines.
  for (const pin of visible) {
    pin.priority = pin.item === selected ? Infinity : visible.reduce((weight, p) =>
      weight + Math.max(0, 90 - Math.hypot(pin.x - p.x, pin.y - p.y)), 0)
  }
  visible.sort((a, b) => b.priority - a.priority)
  const placed = []
  for (const {item, x, y} of visible) {
    const {marker, line} = item
    const gap = 18
    const pinWidth = item === selected ? width + gap : width
    let left = x - width - gap
    let y0 = y - height / 2
    if (item !== selected || !free(left, y0, pinWidth, height)) {
      // Prefer the empty side of a cluster so closely spaced leads point outwards.
      let awayX = 0, awayY = 0
      for (const other of visible) {
        const dx = x - other.x, dy = y - other.y
        const d = Math.hypot(dx, dy)
        if (d > 0 && d < 90) {
          awayX += dx/d * (90-d)
          awayY += dy/d * (90-d)
        }
      }
      const start = Math.hypot(awayX, awayY) > 12 ? Math.atan2(awayY, awayX) : Math.PI
      let best = Infinity
      for (let radius = width / 2 + gap; radius < Math.hypot(innerWidth, innerHeight); radius += 12) {
        for (let i = 0; i < 24; i++) {
          const angle = start + (i % 2 ? -1 : 1) * Math.ceil(i/2) * Math.PI / 12
          const u = x + Math.cos(angle) * radius - width / 2
          const v = y + Math.sin(angle) * radius - height / 2
          if (!free(u, v, pinWidth, height)) continue
          const cx = u + width / 2, cy = v + height / 2
          let score = radius + (coversPoint(u, v) ? 84 : 0)
          if (score >= best) continue
          for (const pin of placed) {
            if (blocks(x, y, cx, cy, pin.cx, pin.cy) || blocks(pin.x, pin.y, pin.cx, pin.cy, cx, cy)) score += 75
          }
          if (score < best) {
            left = u
            y0 = v
            best = score
          }
        }
        if (radius >= best) break
      }
    }
    placed.push({x, y, cx: left+width/2, cy: y0+height/2})
    marker.style.left = left + 'px'
    marker.style.top = y0 + 'px'
    marker.style.width = pinWidth + 'px'
    line.select('path').attr('d', 'M' + (left + width/2) + ',' + (y0 + height/2) + 'L' + x + ',' + y)
    line.select('circle').attr('cx', x).attr('cy', y)
    occupied.push([left - 5, y0 - 5, left + pinWidth + 2, y0 + height + 3])
  }
  // Penalize leaders that run behind another photo, even when their endpoints are clear.
  function blocks(x, y, cx, cy, px, py) {
    const dx = cx-x, dy = cy-y
    const t = Math.min(1, Math.max(0, ((px-x)*dx + (py-y)*dy) / (dx*dx+dy*dy)))
    return Math.abs(px-x-t*dx) < width/2 + 2 && Math.abs(py-y-t*dy) < height/2 + 2
  }
  function coversPoint(u, v) {
    return visible.some(({x,y}) => x > u - 5 && x < u + width + 5 && y > v - 5 && y < v + height + 5)
  }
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

  const priority = p => p.terminal ? 4 : p.label ? 2 : 0
  for (const p of [...pins].sort((a, b) => priority(b) - priority(a))) {
    const { sx: x, sy: y, name, label, key, r, dir } = p
    name.style('display', 'none')
    if (key === "firstPike" || (!label && k < 0.13)) continue
    if (x < panelRight - 30 || x > innerWidth + 20 || y < 0 || y > bottom) continue
    const font = small || !label ? 12 : 14
    measure.font = (label ? '650 ' : '540 ') + font + 'px Inter'
    const display = small && key === 'ud' ? 'U District' : label || stops[key].address
    name.select('text').text(display)

    const w = Math.ceil(measure.measureText(display).width) + 4
    const h = font + 3, gap = factor * r + 6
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

  .on('start', () => expand(false))
  .on('zoom', ({ transform }) => layout(transform))
function frame() {
  const left = mobile.matches ? 76 : panel.getBoundingClientRect().right + 96
  const top = mobile.matches ? panel.getBoundingClientRect().bottom + 48 : 56
  const right = innerWidth - 86
  const bottom = innerHeight - 70
  return {x: (left+right)/2, y: (top+bottom)/2, width: right-left, height: bottom-top}
}

function reset() {
  expand(false)
  const {x,y,width,height} = frame()
  const [left,top] = [0,1].map(i => Math.min(...gallery.map(item => item.point[i])))
  const [right,bottom] = [0,1].map(i => Math.max(...gallery.map(item => item.point[i])))
  const k = Math.min(0.17, Math.max(1,width) / (right-left), Math.max(1,height) / (bottom-top))
  camera.scaleExtent([Math.min(k,innerWidth / 17500,innerHeight / 24600),1.5])
  map.interrupt().call(camera.transform, zoomIdentity.translate(x,y).scale(k).translate(-(left+right)/2,-(top+bottom)/2))
}

function scaleBy(delta) {
  const {x,y} = frame()
  map.transition().call(camera.scaleBy, delta, [x,y])
}

async function init() {
  const response = await fetch('./portraits/catalog.json', {cache:'no-cache'})
  if (!response.ok) throw Error('Scene catalog ' + response.status)
  const scenes = await response.json()
  if (!scenes.length) throw Error('Empty scene catalog')
  $('count').textContent = scenes.length + (scenes.length === 1 ? ' location' : ' locations')
  scenes.forEach(addScene)
  navigate()
  map.call(camera)
  $('in').onclick = () => scaleBy(1.55)
  $('out').onclick = () => scaleBy(1 / 1.55)
  $('reset').onclick = reset
  addEventListener('resize', reset)
  addEventListener('popstate', navigate)
  reset()
  document.fonts.ready.then(reset)
}

init().catch(error => {
  console.error(error)
  $('count').textContent = 'Could not load photographs. Refresh to retry.'
})
