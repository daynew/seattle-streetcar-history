import { locations, sections } from './geo.js'

export const project = ([lon, lat]) => [(lon + 122.34) * 75000, (47.61 - lat) * 111200]

export function network(lines) {
  const segments = new Map()
  for (const line of lines) {
    line.points = [project(locations[line.path[0]])]
    line.stations = [0]
    line.path.slice(1).forEach((end, i) => {
      const start = line.path[i]
      const points = [locations[start], ...sections[start + ' ' + end], locations[end]].map(project)
      // Shared track can appear in opposite orders in two itineraries.
      const key = JSON.stringify(start < end ? points : points.toReversed())
      if (!segments.has(key)) segments.set(key, { points, services: [] })
      segments.get(key).services.push(line)
      line.points.push(...points.slice(1))
      line.stations.push(line.points.length - 1)
    })
  }
  return segments
}
