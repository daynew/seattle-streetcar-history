import { photograph } from './photographs.js'
const $ = id => document.getElementById(id)
const dialog = document.querySelector('dialog')
const slider = $('amount')
const pike = 'first-and-pike'
const keys = ['archive', 'old', 'modern', 'recent']
const pikeKeys = ['photo1919', '1919', '2023', 'photo2023']
const stops = document.querySelectorAll('[data-stage]')
const end = 300
let playback
let orbit
let active

// The original First & Pike comparison predates the portrait folders.
export function files(scene) {
  const original = scene.id === pike
  const folder = original ? '.' : './portraits/' + scene.id
  return {
    folder,
    archive: photograph(scene, 'then'),
    old: original ? './first-pike-1919' : folder + '/old',
    modern: original ? './first-pike-2023' : folder + '/modern',
    recent: photograph(scene, 'now')
  }
}

function timelineDate(date) {
  const years = date.match(/\d{4}/g)
  if (date.length <= 8 || years?.length !== 1 || /[–-]\d{2}$/.test(date)) return date
  return /^(c\.|ca\.|circa|probably|about|around)/i.test(date) ? 'c. ' + years[0] : years[0]
}

function setup(scene) {
  const {title, subtitle, then, now, captions, size, locationNote} = scene
  const paths = files(scene)
  $('location').textContent = title
  document.querySelector('header p').textContent = subtitle
  document.title = title + ' | Seattle Streetcar History'
  $('note').textContent = locationNote || ''
  const details = dialog.querySelector('details')
  details.open = size[0]<size[1] && innerWidth>=860 && innerHeight>=740
  details.hidden = !locationNote
  dialog.style.setProperty('--aspect', size[0] / size[1])
  dialog.classList.toggle('portrait',size[0]<size[1])
  for (const [era, photo] of [['then', then], ['now', now]]) {
    $(era + 'Date').textContent = timelineDate(photo.date) === photo.date ? '' : ' · ' + photo.date
    $(era + 'Credit').textContent = photo.credit
    $(era + 'Credit').href = photo.source
  }
  $('thenFile').href = paths.old + '.blend'
  $('nowFile').href = paths.modern + '.blend'
  const src = [paths.archive, paths.old + '.png', paths.modern + '.png', paths.recent]
  const stages = keys.map((id, i) => {
    const date = i < 2 ? then.date : now.date
    const button = stops[i]
    button.replaceChildren(timelineDate(date) + ' ', button.querySelector('span'))
    const label = date + ' ' + button.querySelector('span').textContent
    button.setAttribute('aria-label', label)
    const image = $(id)
    image.alt = title + ', ' + label + '. ' + captions[i]
    image.referrerPolicy = 'no-referrer'
    image.removeAttribute('style')
    const photo = i===0 ? then : i===3 ? now : null
    if (photo?.external && photo.cropXYWH) {
      // South Alki's repeat is part of a complete newspaper scan.
      const [x,y,w,h] = photo.cropXYWH
      const [width,height] = photo.originalSize
      Object.assign(image.style, {
        objectFit:'fill', width:100*width/w+'%', height:100*height/h+'%',
        left:-100*x/w+'%', top:-100*y/h+'%'
      })
    }
    image.src = src[i]
    return {image, label, caption: captions[i]}
  })
  $('archive').classList.toggle('cropped', scene.id === pike)
  return {scene, stages, paths}
}
function draw(value) {
  const {stages} = active
  $('orbit').hidden = value < 100 || value > 200
  slider.value = value
  slider.style.setProperty('--fill', value / end * 100 + '%')
  const index = Math.round(value / 100)
  const stage = stages[index]
  slider.setAttribute('aria-valuetext', stage.label + ', ' + Math.round(value / end * 100) + '%')
  for (const [i, {image}] of stages.entries()) {
    image.style.opacity = Math.min(1, Math.max(0, (value - (i - 1) * 100) / 100))
    image.setAttribute('aria-hidden', String(i !== index))
    stops[i].setAttribute('aria-current', String(i === index))
  }
  if ($('caption').textContent !== stage.caption) $('caption').textContent = stage.caption
}

function pause() {
  cancelAnimationFrame(playback)
  playback = undefined
  $('run').setAttribute('aria-label','Play transition')
  $('run').querySelector('path').setAttribute('d','M6 4v16l14-8Z')
}

function stopOrbit() {
  orbit?.abort()
  orbit = undefined
  $('photo').querySelector('canvas')?.remove()
  $('orbit').querySelector('span').textContent = 'Explore in 3D'
  $('hint').hidden = true
}

function seek(value) {
  pause()
  stopOrbit()
  draw(value)
}

function play() {
  if (playback !== undefined) return pause()
  stopOrbit()
  const value = slider.valueAsNumber === end ? 0 : slider.valueAsNumber
  const hold = 1600
  const models = [100, 200]
  const start = performance.now() - value * 40 - models.filter(at => value > at).length * hold
  $('run').setAttribute('aria-label','Pause transition')
  $('run').querySelector('path').setAttribute('d','M5 4h5v16H5zM14 4h5v16h-5z')
  function tick(now) {
    let elapsed = Math.max(0, now - start)
    for (const at of models) {
      if (elapsed > at * 40) elapsed = Math.max(at * 40, elapsed - hold)
    }
    const position = Math.min(end, Math.round(elapsed / 40))
    draw(position)
    if (position === end) pause()
    else playback = requestAnimationFrame(tick)
  }
  playback = requestAnimationFrame(tick)
}

async function explore() {
  if (orbit) return stopOrbit()
  const {scene, paths, stages} = active
  const index = slider.valueAsNumber >= 150 ? 2 : 1
  seek(index * 100)
  orbit = new AbortController()
  const {signal} = orbit
  const canvas = document.createElement('canvas')
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', stages[index].label + '. Drag or use arrow keys to rotate.')
  canvas.style.visibility = 'hidden'
  $('photo').append(canvas)
  $('hint').hidden = false
  $('hint').textContent = 'Opening 3D model…'
  $('orbit').querySelector('span').textContent = 'Back to photo angle'
  try {
    if (scene.id === pike) {
      const {inspect} = await import('./inspect-3d.js?v=5')
      signal.throwIfAborted()
      await inspect(canvas, index === 1 ? 1919 : 2023, signal)
      // The original inspector supports rotation only. Reload to restore its saved pose.
      canvas.addEventListener('keydown', event => {
        if (event.key !== 'Home') return
        event.preventDefault()
        stopOrbit()
        explore()
      })
    } else {
      const {inspect} = await import('./portraits/inspect-3d.js')
      signal.throwIfAborted()
      await inspect(canvas, paths.folder, keys[index], signal, scene.distance)
    }
    signal.throwIfAborted()
    canvas.style.visibility = 'visible'
    canvas.focus({preventScroll:true})
    $('hint').textContent = 'Drag to rotate · Scroll or pinch to zoom'
  } catch (error) {
    if (signal.aborted) return
    stopOrbit()
    $('hint').textContent = '3D unavailable. Use the slider or Blender files.'
    $('hint').hidden = false
  }
}

function finish() {
  active = undefined
  pause()
  stopOrbit()
}

export function dismiss() {
  finish()
  dialog.close()
}

export async function compare(scene, key) {
  finish()
  const session = active = setup(scene)
  const controls = dialog.querySelectorAll('button:not(#close),input')
  for (const control of controls) control.disabled = true
  draw(0)
  $('caption').textContent = 'Loading the photographs and models…'
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  try {
    await Promise.all(session.stages.map(async (stage, i) => {
      const image = stage.image
      const photo = i===0 ? scene.then : i===3 ? scene.now : null
      if (!photo?.external) return image.decode()
      let timer
      try {
        await Promise.race([image.decode(), new Promise((_,reject) => {
          timer = setTimeout(() => reject(new Error('Photo timed out')), 20000)
        })])
      } catch {
        if (session !== active) return
        const alternate = i===0 ? 1 : 2
        stage.caption = 'The photograph is unavailable. Showing the ' +
          (i===0 ? 'historical' : 'imagined') + ' model. The photo credit below links to the source.'
        stage.label = 'Model preview, photograph unavailable'
        image.alt = stage.caption
        for (const name of ['width','height','left','top','object-fit']) image.style.removeProperty(name)
        image.src = session.stages[alternate].image.src
        await image.decode()
      } finally {
        clearTimeout(timer)
      }
    }))
  } catch (error) {
    if (session === active) $('caption').textContent = 'Could not load the views. Close and reopen to retry.'
    return
  }
  if (session !== active) return
  for (const control of controls) control.disabled = false
  const index = Math.max(0, keys.indexOf(key), scene.id === pike ? pikeKeys.indexOf(key) : -1)
  draw(index * 100)
}

$('run').onclick = play
$('orbit').onclick = explore
for (const button of stops) button.onclick = () => seek(Number(button.dataset.stage))
slider.oninput = () => seek(slider.valueAsNumber)
$('close').onclick = () => dialog.close()
dialog.addEventListener('close', () => { if (!dialog.open) finish() })
dialog.onclick = e => {
  if (e.target !== dialog) return
  const box = dialog.getBoundingClientRect()
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close()
}
