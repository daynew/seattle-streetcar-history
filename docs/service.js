export const peakGap = (line) => Math.max(14, 32 - line.daily / 2400)
export const pauseMinutes = (line) => Math.min(1.8, (line.minutes * 0.4) / line.path.length)
export function trips(line, index) {
  const departures = []
  for (let t = (index * 7) % 23, i = 0; t < 1380; i++) {
    const hour = t / 60
    const peak = (hour >= 7 && hour < 9) || (hour >= 16 && hour < 19)
    const night = hour < 5 || hour >= 23
    if (!night || 'BUGSW'.includes(line.id)) departures.push({ t, reverse: i % 2 === 1 })
    t += night ? 60 : peak ? peakGap(line) : hour < 6 || hour >= 20 ? 47 : 32
  }
  if ('BUGSW'.includes(line.id)) departures.push({ t: 1384 + index * 3, reverse: true })
  return departures
}

export function schedule(line, index) {
  const distance = [0]
  for (let i = 1; i < line.points.length; i++) {
    const [x, y] = line.points[i],
      [u, v] = line.points[i - 1]
    distance.push(distance[i - 1] + Math.hypot(x - u, y - v))
  }
  const stations = line.stations.map((i) => distance[i])
  const dwell = pauseMinutes(line)
  const cruise = (line.minutes - stations.length * dwell) / distance.at(-1)
  const times = stations.map((d, i) => d * cruise + i * dwell)
  const departures = trips(line, index)
  function position(d) {
    let i = 1
    while (i < distance.length - 1 && d > distance[i]) i++
    const [x, y] = line.points[i - 1],
      [u, v] = line.points[i]
    const ratio = (d - distance[i - 1]) / (distance[i] - distance[i - 1])
    return {
      x: x + (u - x) * ratio,
      y: y + (v - y) * ratio,
      angle: (Math.atan2(v - y, u - x) * 180) / Math.PI,
    }
  }
  return (minute) => {
    const cars = []
    for (const { t, reverse } of departures) {
      const age = (minute - t + 1440) % 1440
      if (age >= line.minutes) continue
      const local = reverse ? line.minutes - age : age
      const next = times.findIndex((time) => time > local)
      const i = next === -1 ? times.length - 1 : next - 1
      const d = stations[i] + Math.max(0, local - times[i] - dwell) / cruise
      cars.push(position(d))
    }
    return cars
  }
}
