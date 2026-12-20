// Run at the site root with playwright-core available. See references/browser.md.
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const {chromium}=createRequire(process.cwd()+'/package.json')('playwright-core')
const [url,dir]=process.argv.slice(2)
if(!url||!dir) throw Error('Expected map URL without fragment and output directory')
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
try {
  for (const [width,height] of [[1440,960],[390,844],[320,640],[844,390]]) {
    const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
    p.setDefaultTimeout(18000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await p.goto(url,{waitUntil:'networkidle'})
    const shot=name=>p.screenshot({path:dir+'/'+width+'-'+name+'.png'})
    await shot('map')
    const lines=await p.evaluate(()=>{
      const m=document.querySelector('#marker').getBoundingClientRect()
      if(m.left<0||m.top<0||m.right>innerWidth||m.bottom>innerHeight) throw Error('Pin outside viewport')
      // Clustered thumbnails can move away from the photographed location.
      const index=[...document.querySelectorAll('#markers .marker')].indexOf(document.querySelector('#marker'))
      const dot=document.querySelectorAll('#leaders circle')[index].getBoundingClientRect()
      const pin=new DOMPoint(dot.left+dot.width/2,dot.top+dot.height/2)
      const nearest={}
      for(const path of document.querySelectorAll('.rail')){
        // This map draws M/L polylines in projected meters. Pixel tolerances change with zoom.
        const {x,y}=pin.matrixTransform(path.getScreenCTM().inverse())
        const key=path.dataset.line
        const coords=path.getAttribute('d').split(/[ML]/).slice(1).map(pair=>pair.split(',').map(Number))
        let d=nearest[key]??Infinity
        for(let i=1;i<coords.length;i++){
          const [a,b]=coords[i-1],u=coords[i][0]-a,v=coords[i][1]-b
          const t=Math.min(1,Math.max(0,((x-a)*u+(y-b)*v)/(u*u+v*v||1)))
          d=Math.min(d,Math.hypot(x-a-u*t,y-b-v*t))
        }
        nearest[key]=d
      }
      if(!Object.values(nearest).length || !Object.values(nearest).every(Number.isFinite))throw Error('Missing route geometry')
      return Object.entries(nearest).filter(([,d])=>d<=2).map(([id])=>id).sort()
    })
    if (process.env.EXPECTED_LINES!==undefined) assert.deepEqual(lines,process.env.EXPECTED_LINES.split(',').filter(Boolean).sort())
    await p.click('#marker')
    await p.waitForSelector('#amount:enabled')
    await p.evaluate(()=>document.fonts.ready)
    for(const value of [0,50,100,150,200,250,300]){
      await p.locator('#amount').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},value)
      const state=await p.evaluate(()=>{
        const nodes=['archive','old','modern','recent'].map(id=>document.getElementById(id))
        const d=document.querySelector('dialog')
        return {layers:nodes.map(el=>Number(getComputedStyle(el).opacity)),
          visible:nodes.filter(el=>el.getAttribute('aria-hidden')==='false').map(el=>el.id),
          label:document.querySelector('#amount').getAttribute('aria-valuetext'),
          overflow:d.scrollWidth-d.clientWidth,scroll:d.scrollHeight-d.clientHeight}
      })
      assert.deepEqual(state.layers,[0,1,2,3].map(i=>Math.min(1,Math.max(0,value/100-i+1))))
      assert.deepEqual(state.visible,[['archive','old','modern','recent'][Math.round(value/100)]])
      assert(state.label && state.overflow<=1,JSON.stringify(state))
      if(state.scroll>2)console.log(width,'vertical scroll',state.scroll)
      await shot(value)
    }
    await p.click('[data-stage="0"]')
    await p.focus('#amount')
    await p.keyboard.press('ArrowRight')
    assert.equal(await p.inputValue('#amount'),'1')
    await p.click('#run')
    await p.waitForFunction(()=>document.querySelector('#amount').valueAsNumber>5)
    await p.click('#run')
    if(width>=1440||width===390) {
      for(const [stage,key] of [[100,'old'],[200,'modern']]){
        await p.click('[data-stage="'+stage+'"]')
        await p.click('#orbit')
        const canvas=p.locator('#photo canvas')
        await canvas.waitFor({state:'visible'})
        await shot(key+'-initial')
        const prev=await canvas.screenshot()
        await p.keyboard.press('ArrowRight')
        const next=await canvas.screenshot()
        assert(!prev.equals(next),'Orbit did not change')
        await p.keyboard.press('Home')
        await shot(key+'-reset')
        await p.click('#orbit')
        await canvas.waitFor({state:'detached'})
      }
    }
    await p.keyboard.press('Escape')
    assert(!await p.isVisible('dialog'))
    assert.deepEqual(errors,[])
    console.log(width,lines.join(','),'passed')
    await p.close()
  }
  // Capture unoccluded native first frames through the real stage button.
  const native=await browser.newPage({viewport:{width:1920,height:1360},deviceScaleFactor:1})
  await native.goto(url)
  await native.click('#marker')
  await native.waitForSelector('#amount:enabled')
  const [w,h]=await native.locator('#old').evaluate(el=>[el.naturalWidth,el.naturalHeight])
  assert(w>0&&h>0)
  await native.setViewportSize({width:w+96,height:h+360})
  await native.addStyleTag({content:
    'dialog[open]{margin:0!important;display:block!important;width:' + w + 'px!important;max-width:none!important;max-height:none!important}' +
    'dialog header{display:none!important}#photo{height:'+h+'px!important;width:'+w+'px!important}#hint{display:none!important}'})
  for (const [value,key] of [[100,'old'],[200,'modern']]) {
    await native.click('[data-stage="'+value+'"]')
    await native.click('#orbit')
    const canvas=native.locator('canvas')
    await canvas.waitFor({state:'visible'})
    await native.evaluate(()=>document.querySelector('#orbit').style.visibility='hidden')
    assert.deepEqual(await canvas.evaluate(c=>[c.width,c.height]),[w,h])
    const base=await canvas.screenshot({path:dir+'/'+key+'-first.png'})
    assert.deepEqual([base.readUInt32BE(16),base.readUInt32BE(20)],[w,h])
    const box=await canvas.boundingBox()
    await native.mouse.move(box.x+w/2,box.y+h/2)
    await native.mouse.down()
    await native.mouse.move(box.x+w*.55,box.y+h*.48,{steps:5})
    await native.mouse.up()
    assert(!base.equals(await canvas.screenshot({path:dir+'/'+key+'-drag.png'})))
    await native.evaluate(()=>document.querySelector('#orbit').style.visibility='')
    await native.click('#orbit')
  }
  console.log('Native first frames recorded and drag passed',w,h)
  await native.close()
  const p=await browser.newPage()
  await p.route('**/*.glb*',r=>r.abort())
  await p.goto(url)
  await p.click('#marker')
  await p.click('[data-stage="200"]')
  await p.click('#orbit')
  await p.waitForFunction(()=>document.querySelector('#hint').textContent.includes('unavailable'))
  await p.click('[data-stage="300"]')
  assert.equal(await p.inputValue('#amount'),'300')
  console.log('Unavailable GLB fallback passed')
} finally {await browser.close()}
