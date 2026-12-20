import { locations, sections } from './docs/geo.js'
import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { lines, stops, areas, districts, population, annual, evidence } from './docs/data.js'
import { trips, pauseMinutes } from './docs/service.js'
import { sources, intervals } from './docs/sources.js'

const records = [
  ['Subject', 'Name', 'Period', 'Value', 'Unit', 'Status', 'Method or scope', 'Sources'],
  [
    'Network',
    'Seattle',
    1919,
    annual,
    'trips/year',
    'Published peak',
    'Streetcars and cable cars',
    ['peak', 'scope'],
  ],
  ['Network', 'Seattle', 1920, 315312, 'residents', 'Census', 'City limits', ['census']],
  [
    'Benchmark',
    'Eastlake',
    1922,
    9700000,
    'boardings/year',
    'Reported',
    'Part of 97.5 million municipal boardings',
    ['news'],
  ],
  [
    'Benchmark',
    'Queen Anne counterbalance',
    1923,
    6000000,
    'trips/year',
    'Reported lower bound',
    'Hill segment only',
    ['hill'],
  ],
  [
    'Benchmark',
    'Capitol Hill',
    '1901-11-16',
    12,
    'min between cars',
    'Opening announcement',
    'Every 12 minutes each way from 6 AM to 12:30 AM. Announced the day before opening.',
    ['hillNotice'],
  ],
  [
    'Route',
    'East Madison car',
    '1919-04-12',
    '40th',
    'advertised destination',
    'Newspaper account',
    'Nursery directions in the Seattle Star. No interval given.',
    ['star'],
  ],
  [
    'Benchmark',
    'Green Lake night service',
    1910,
    '02:25 / 03:45 / 05:10',
    'AM departures',
    'Published schedule',
    'From city end. Last car terminated at Fremont. Earlier comparison only.',
    ['raymer'],
  ],
  [
    'Fleet',
    'Streetcars purchased',
    '1919-04-01',
    540,
    'streetcars',
    'Reported inventory',
    'Puget Sound Traction, Light & Power transfer to Seattle. Count acquired, not the active fleet.',
    ['operations'],
  ],
  [
    'Network',
    'Track purchased',
    '1919-04-01',
    206,
    'track miles',
    'Approximate',
    'Track acquired in purchase. Excludes existing city property.',
    ['operations'],
  ],
  [
    'Operations',
    'Municipal passenger trips',
    'April to June 1919',
    33015082,
    'passengers',
    'Reported',
    'First 91 days of municipal ownership. No extrapolation to a full year.',
    ['operations'],
  ],
  [
    'Operations',
    'Municipal car mileage',
    'April to June 1919',
    4146850,
    'car-miles',
    'Reported',
    'First 91 days of municipal ownership.',
    ['operations'],
  ],
  [
    'Operations',
    'Municipal passenger revenue',
    'April to December 1919',
    4031000,
    'USD',
    'Reported',
    'Comptroller statement reproduced by Douglas, table II, thousands of dollars.',
    ['accounts'],
  ],
  [
    'Schedule',
    'Alki car from North Seattle barn',
    '1919-04-01',
    '04:30 AM',
    'departure',
    'Newspaper account',
    'First car from the barn that day. First passenger stop and headway unknown.',
    ['opening'],
  ],
  [
    'Schedule',
    'Division C to Burien, city end',
    '1919-04-22',
    '5:20 / 1:10',
    'first / last',
    'Transcription',
    'Outside map. AM or PM unspecified in transcription.',
    ['firstLast'],
  ],
  [
    'Schedule',
    'Division C to Burien, outer end',
    '1919-04-22',
    '5:30 / 12:35',
    'first / last',
    'Transcription',
    'Outside map. AM or PM unspecified in transcription.',
    ['firstLast'],
  ],
  [
    'Route',
    'Alki and Fauntleroy',
    '1919-09-05',
    'Massachusetts, Holgate, Hanford',
    'selected station names',
    'Transcription',
    'Elevated railway announcement. Station names do not establish modern coordinates.',
    ['elevated'],
  ],
  [
    'Benchmark',
    'Rail speed',
    1922,
    9.3,
    'mph',
    'Derived',
    'Rail only. (15362185 car-miles - 258822 bus-miles) / (1654969 car-hours - 28463 bus-hours), rounded. Not a 1919 speed.',
    ['hours'],
  ],
  [
    'Benchmark',
    'Most lines off peak',
    '1930s',
    '10 to 15',
    'min between cars',
    'Historical account',
    'Later comparison only. Does not set the animation pace.',
    ['later'],
  ],
  ...intervals.map(([line, minutes]) => [
    'Benchmark',
    line,
    1910,
    minutes,
    'min between cars',
    'Published schedule',
    'Private operation. Earlier comparison only. Routes may differ from the map.',
    ['raymer'],
  ]),
]
for (const l of lines) {
  records.push([
    'Corridor',
    l.id + ' ' + l.name,
    1919,
    l.daily,
    'rides/day',
    'Model estimate',
    '133000000 / 365 × (' +
      l.calc +
      '), rounded to 100. ' +
      (l.id === 'U' ? '1922 share proxy.' : '80% pool, divided by district weights.') +
      ' Stops in route order: ' +
      l.path
        .filter((k) => stops[k])
        .map((k) => stops[k].address)
        .join(' | '),
    ['peak', l.id === 'U' ? 'news' : 'density', l.ref, l.routingSource].filter(Boolean),
  ])
}
for (const [id, [name, weight]] of Object.entries(areas)) {
  records.push([
    'District',
    name,
    1920,
    population(id),
    'residents',
    'Low-confidence estimate',
    '315312 × ' +
      weight +
      ' / ' +
      Object.values(areas).reduce((n, a) => n + a[1], 0) +
      ', rounded to 1000. Visual weight from 1910 dot map. Split between lines: ' +
      (districts[id] || 'Excluded'),
    ['census', 'density'],
  ])
}
for (const [id, { area: district, address, ref, node }] of Object.entries(stops)) {
  const routes = lines.filter((l) => l.path.includes(id))
  records.push([
    'Location',
    address,
    'c. 1919',
    routes.map((l) => l.id).join(' '),
    'line letters',
    ref ? 'Documented location' : 'Estimated location',
    areas[district][0] + (ref ? ' · ' + evidence[id] : ''),
    ref
      ? [ref, 'osm']
      : [
          ...new Set([
            'osm',
            ...routes.flatMap((l) => (l.id === 'R' ? [l.ref] : ['track', l.ref])),
          ]),
        ],
    locations[id][1],
    locations[id][0],
    'https://www.openstreetmap.org/node/' + node,
  ])
}
records[0].push('Latitude', 'Longitude', 'Modern OpenStreetMap node')
for (const row of records.slice(1)) while (row.length < records[0].length) row.push('')
records[0].push('Evidence confidence')
for (const row of records.slice(1)) {
  const [subject, , , , , status] = row
  if (subject === 'Location') row.push(status === 'Documented location' ? 'Medium' : 'Low')
  else if (subject === 'District' || subject === 'Corridor') row.push('Low')
  else if (
    [
      'Published peak',
      'Transcription',
      'Historical account',
      'Newspaper account',
      'Reported lower bound',
    ].includes(status) ||
    row[1] === 'Eastlake'
  )
    row.push('Medium')
  else row.push('High')
}
const attribution =
  '© OpenStreetMap contributors, ODbL 1.0. Historical alignment and stop coordinates are approximate.'
const features = []
for (const line of lines) {
  const coordinates = [locations[line.path[0]]]
  for (let i = 1; i < line.path.length; i++) {
    const key = line.path[i - 1] + ' ' + line.path[i]
    coordinates.push(...sections[key], locations[line.path[i]])
  }
  features.push({
    type: 'Feature',
    properties: {
      id: line.id,
      name: line.name,
      source: sources[line.ref][1],
      routingSource: line.routingSource && sources[line.routingSource][1],
      stops: line.path,
      alignment: 'Estimated',
      attribution,
    },
    geometry: { type: 'LineString', coordinates },
  })
}
for (const [key, stop] of Object.entries(stops)) {
  features.push({
    type: 'Feature',
    properties: {
      id: key,
      location: stop.address,
      osmNode: stop.node,
      lines: lines.filter((line) => line.path.includes(key)).map((line) => line.id),
      evidence: evidence[key],
      source: stop.ref ? sources[stop.ref][1] : null,
      history: stop.ref ? 'Documented location' : 'Estimate',
      attribution,
    },
    geometry: { type: 'Point', coordinates: locations[key] },
  })
}
writeFileSync('docs/network.geojson', JSON.stringify({ type: 'FeatureCollection', features }))
const toCSV = (rows) =>
  rows
    .map((row) =>
      row
        .map((cell) => {
          const value = Array.isArray(cell)
            ? cell.map((id) => sources[id].join(' ')).join(' | ')
            : String(cell)
          return '"' + value.replaceAll('"', '""') + '"'
        })
        .join(','),
    )
    .join('\r\n') + '\r\n'
writeFileSync('docs/research.csv', toCSV(records))
const timeOfDay = (minutes) =>
  new Date(Math.round(minutes * 60) * 1000).toISOString().slice(11, 19) +
  (minutes >= 1440 ? ' next day' : '')
const samples = [
  [
    'Basis',
    'Line',
    'Corridor',
    'Origin',
    'Destination',
    'Sample trip start',
    'Leaves origin',
    'Arrives at destination',
    'Sample trip end',
    'Full trip minutes incl. endpoint pauses',
    'Minutes from departure to arrival',
    'Seconds per stop',
    'Source for schedule',
    'Source for trip duration',
  ],
]
for (const [index, line] of lines.entries()) {
  const pause = pauseMinutes(line)
  for (const { t, reverse } of trips(line, index)) {
    const end = t + line.minutes
    samples.push([
      'Illustrative simulation',
      line.id,
      line.name,
      stops[line.path.at(reverse ? -1 : 0)].address,
      stops[line.path.at(reverse ? 0 : -1)].address,
      timeOfDay(t),
      timeOfDay(t + pause),
      timeOfDay(end - pause),
      timeOfDay(end),
      line.minutes,
      (line.minutes - 2 * pause).toFixed(2),
      (pause * 60).toFixed(2),
      'docs/service.js',
      'docs/data.js',
    ])
  }
}
const sampleCsv = toCSV(samples)
writeFileSync('docs/timetable.csv', sampleCsv)
writeFileSync('Simulated-timetable.csv', sampleCsv)

const asset = (file, mime) =>
  'data:' + mime + ';base64,' + readFileSync('docs/' + file).toString('base64')
const text = (file) => readFileSync('docs/' + file, 'utf8')
const nightColors = {
  '#cde6f2': '#0b2037',
  '#b3d7e5': '#34536a',
  '#bedfe9': '#325067',
  '#f9f9f5': '#27374a',
  '#e0eddb': '#1e4244',
  '#e3e5df': '#324458',
  '#dee1dc': '#3b4f63',
}
const nightMap = text('osm.svg').replace(/#[a-f0-9]{6}/gi, (color) => {
  if (!nightColors[color]) throw new Error('Missing night color for ' + color)
  return nightColors[color]
})
writeFileSync('docs/night.svg', nightMap)
const js = await build({
  entryPoints: ['docs/app.js'],
  bundle: true,
  format: 'iife',
  minify: true,
  write: false,
})
const css = text('style.css').replace('inter.woff2', asset('inter.woff2', 'font/woff2'))
const script = js.outputFiles[0].text
  .replace('timetable.csv', asset('timetable.csv', 'text/csv'))
  .replace('research.csv', asset('research.csv', 'text/csv'))
  .replace('network.geojson', asset('network.geojson', 'application/geo+json'))
const offline = text('map.html')
  .replace(/<a href="\.\/"[^>]*>(<img[^>]+>)<\/a>/, '$1')
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + css + '</style>')
  .replaceAll('tram.svg', asset('tram.svg', 'image/svg+xml'))
  .replace('osm.svg', asset('osm.svg', 'image/svg+xml'))
  .replace('night.svg', asset('night.svg', 'image/svg+xml'))
  .replace(/<script type="module" src="app.js"><\/script>/, () => '<script>' + script + '</script>')
  .replace(
    '</body>',
    () => '<template>' + text('font-license.txt') + text('d3-license.txt') + '</template></body>',
  )
writeFileSync('Seattle-1919.html', offline)
