import {WebGLRenderer,Scene,PerspectiveCamera,Vector3,Color,HemisphereLight,DirectionalLight,DoubleSide} from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

export function photoCamera({size:[w,h],focal,position,quaternion:[qw,qx,qy,qz],principal:[cx,cy],near,far}) {
  const camera=new PerspectiveCamera(2*Math.atan(h/(2*focal))*180/Math.PI,w/h,near,far)
  camera.setViewOffset(w,h,w/2-cx,h/2-cy,w,h)
  camera.position.fromArray(position)
  camera.quaternion.set(qx,qy,qz,qw).normalize()
  camera.updateMatrixWorld()
  return camera
}

export async function inspect(canvas,folder,era,signal,distance=20) {
  async function load(name) {
    const response=await fetch(folder+'/'+name,{signal})
    if (!response.ok) throw Error(name+' '+response.status)
    return response
  }
  const [info,glb]=await Promise.all([load('camera.json').then(r=>r.json()),load(era+'.glb').then(r=>r.arrayBuffer())])
  const model=await new GLTFLoader().parseAsync(glb,'')
  const scene=new Scene()
  scene.add(model.scene)
  const camera=photoCamera(info)
  let renderer,controls,observer
  function dispose() {
    observer?.disconnect()
    controls?.dispose()
    const resources=new Set()
    scene.traverse(o=>{
      if (!o.isMesh) return
      resources.add(o.geometry)
      for (const m of [o.material].flat()) {
        resources.add(m)
        for (const v of Object.values(m)) if (v?.isTexture) resources.add(v)
      }
    })
    resources.forEach(v=>v.dispose())
    renderer?.dispose()
    canvas.onkeydown=null
  }
  try {
    signal.throwIfAborted()
    renderer=new WebGLRenderer({canvas,antialias:true})
    camera.up.set(0,1,0).applyQuaternion(camera.quaternion)
    controls=new OrbitControls(camera,canvas)
    // Restore original pose after the controls constructor's initial lookAt.
    const pose=photoCamera(info)
    camera.quaternion.copy(pose.quaternion)
    camera.position.copy(pose.position)
    camera.up.set(0,1,0).applyQuaternion(camera.quaternion)
    const axis=camera.getWorldDirection(new Vector3())
    controls.target.copy(camera.position).addScaledVector(axis,distance)
    controls.enablePan=false
    controls.minDistance=.68*distance
    controls.maxDistance=1.11*distance
    controls.update()
    const a=controls.getAzimuthalAngle(), p=controls.getPolarAngle()
    controls.minAzimuthAngle=a-.22
    controls.maxAzimuthAngle=a+.22
    controls.minPolarAngle=p-.21
    controls.maxPolarAngle=p+.045
    controls.saveState()
    if (pose.quaternion.angleTo(camera.quaternion)>1e-5 || pose.position.distanceTo(camera.position)>1e-5)
      throw Error('Orbit initialization changed photo pose')
    scene.background=new Color(era==='old'?0xeeeef0:0xa2cee6)
    scene.add(new HemisphereLight(0xfffbf2,0xcbd8e7,2))
    const sun=new DirectionalLight(0xffeed2,2.4)
    sun.position.copy(camera.position).sub(controls.target).setY(distance)
    scene.add(sun)
    scene.traverse(o=>{if(o.isMesh) for(const m of [o.material].flat()) m.side=DoubleSide})
    const draw=()=>renderer.render(scene,camera)
    const resize=()=>{
      if (!canvas.clientWidth) return
      renderer.setPixelRatio(Math.min(devicePixelRatio,2))
      renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
      draw()
    }
    controls.addEventListener('change',draw)
    observer=new ResizeObserver(resize)
    observer.observe(canvas)
    signal.addEventListener('abort',dispose,{once:true})
    canvas.onkeydown=e=>{
      const key={ArrowLeft:['rotateLeft',.04],ArrowRight:['rotateLeft',-.04],ArrowUp:['rotateUp',.04],ArrowDown:['rotateUp',-.04],Home:['reset',0]}[e.key]
      if(!key) return
      e.preventDefault()
      controls[key[0]](key[1])
      controls.update()
    }
    resize()
  } catch(e) {dispose();throw e}
}
