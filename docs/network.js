import { locations, sections } from './geo.js'

export const project = ([lon, lat]) => [(lon + 122.34) * 75000, (47.61 - lat) * 111200]

export function network(lines) {
  const segments = new Map()
  for (const line of lines) {
    line.points = [project(locations[line.path[0]])]
    line.stations = [0]
    line.path.slice(1).forEach((end, i) => {
      const start = line.path[i]
      const key = start + ' ' + end
      if (!segments.has(key)) {
        const points = [locations[start], ...sections[key], locations[end]].map(project)
        segments.set(key, { points, services: [] })
      }
      const segment = segments.get(key)
      segment.services.push(line)
      line.points.push(...segment.points.slice(1))
      line.stations.push(line.points.length - 1)
    })
  }
  return segments
}
