export function photograph(scene, era) {
  const photo = scene[era]
  if (photo.external) return photo.image
  const folder = scene.id === 'first-and-pike' ? './' : './portraits/' + scene.id + '/'
  return folder + photo.file
}

export function thumbnail(scene) {
  const image = new Image()
  image.alt = ''
  image.referrerPolicy = 'no-referrer'
  if (scene.size[0] < scene.size[1]) image.style.objectPosition = 'center 76%'
  image.onerror = () => {
    image.onerror = null
    image.src = scene.id === 'first-and-pike' ? './first-pike-1919.png' : './portraits/' + scene.id + '/old.png'
    image.title = 'Historical model preview. The original could not be loaded.'
  }
  image.src = photograph(scene, 'then')
  return image
}
