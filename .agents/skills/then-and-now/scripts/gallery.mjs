import {createRequire} from 'node:module'
const {chromium}=createRequire(process.cwd()+'/package.json')('playwright-core')
import assert from 'node:assert/strict'
import {readFile,mkdir} from 'node:fs/promises'
import path from 'node:path'
const [url,dir,web]=process.argv.slice(2)
if(!url||!dir) throw Error('Expected bare map URL and output directory, optionally followed by the local site root')
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
const scenes=await (await fetch(new URL('portraits/catalog.json',url))).json()
const marker=id=>'[data-scene="'+id+'"]'
const row=id=>'[data-location="'+id+'"]'
const isTouch=w=>w<=844
const errors=[]
async function page(width,height) {
  const p=await browser.newPage({viewport:{width,height}, hasTouch:isTouch(width)})
  p.setDefaultTimeout(30000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400) errors.push(r.url())})
  return p
}
async function checkLayout(p,count) {
  const pins=await p.locator('.marker').evaluateAll(elements=>elements.map(el=>{
    const {x,y,width,height}=el.getBoundingClientRect()
    const hit=document.elementFromPoint(x+width/2,y+height/2)
    return {id:el.dataset.scene,hit:hit?.closest('.marker')?.dataset.scene,x,y,width,height}
  }))
  assert.equal(pins.length,count)
  for(const a of pins){
    assert.equal(a.hit,a.id,'covered or hidden '+JSON.stringify(a))
    for (const b of pins) {
      if (a.id===b.id) continue
      assert(!(a.x+a.width>b.x && a.x<b.x+b.width && a.y+a.height>b.y && a.y<b.y+b.height),JSON.stringify([a,b]))
    }
  }
  return pins
}
async function expectScene(p,scene,value=0) {
  await p.waitForSelector('dialog[open] #amount:enabled')
  assert.equal(await p.textContent('#location'),scene.title)
  assert.equal(await p.inputValue('#amount'),String(value))
  assert.equal(await p.textContent('#caption'),scene.captions[value/100])
  assert.equal(await p.getAttribute('#marker','data-scene'),scene.id)
  const folder=scene.id==='first-and-pike'?'':'portraits/'+scene.id+'/'
  const layer=['archive','old','modern','recent'][value/100]
  const expected=[scene.then.file,folder?'old.png':'first-pike-1919.png',folder?'modern.png':'first-pike-2023.png',scene.now.file][value/100]
  const active=await p.locator('#'+layer).evaluate(img=>[img.currentSrc,img.naturalWidth,getComputedStyle(img).opacity])
  const photo=value===0?scene.then:value===300?scene.now:null
  assert.equal(active[0],photo?.external ? photo.image : new URL(folder+expected,url).href)
  assert(active[1]>0)
  assert.equal(active[2],'1')
  for (const era of ['then','now']) {
    const credit=p.locator('#'+era+'Credit')
    assert.equal(await credit.innerText(),scene[era].credit)
    assert.equal(await credit.getAttribute('href'),scene[era].source)
    assert(await credit.isVisible())
  }
}
const shot=(p,name)=>p.screenshot({path:path.join(dir,name+'.png')})
try {
 for(const [width,height] of [[1440,960],[390,844],[320,640],[844,390]]) {
  const p=await page(width,height)
  await p.goto(url,{waitUntil:'networkidle'})
  const initial=await checkLayout(p,scenes.length)
  await shot(p,'real-'+width)
  const transform=()=>p.locator('#world').getAttribute('transform')
  const before=await transform()
  await p.click('#in')
  await p.waitForTimeout(420)
  assert.notEqual(await transform(),before)
  await p.click('#reset')
  assert.deepEqual(await checkLayout(p,scenes.length),initial)
  for(const scene of scenes) {
    if(isTouch(width)) await p.tap(marker(scene.id))
    else await p.click(marker(scene.id))
    await expectScene(p,scene)
    for (const value of [100,200,300]) {
      await p.click('[data-stage="'+value+'"]')
      await expectScene(p,scene,value)
    }
    if(width===1440 && web) {
      for(const link of ['#thenFile','#nowFile']){
        const [download]=await Promise.all([p.waitForEvent('download'),p.click(link)])
        const old=link==='#thenFile'
        const filename=scene.id==='first-and-pike'
          ? 'first-pike-'+(old?'1919':'2023')+'.blend'
          : 'portraits/'+scene.id+'/'+(old?'old':'modern')+'.blend'
        assert.equal(download.url(),new URL(filename,url).href)
        const local=path.join(web,filename)
        assert.equal(await download.failure(),null)
        assert((await readFile(await download.path())).equals(await readFile(local)))
      }
    }
    await p.goBack()
    await p.waitForSelector('dialog',{state:'hidden'})
    assert.equal(p.url(),url)
    await p.goForward()
    await expectScene(p,scene)
    await p.keyboard.press('Escape')
    await p.waitForURL(url)
    if(await p.isVisible('#expand')) await p.click('#expand')
    if(isTouch(width)) await p.tap(row(scene.id))
    else await p.click(row(scene.id))
    await expectScene(p,scene)
    await p.click('#close')
    await p.waitForURL(url)
  }
  console.log(width,'map pins and directory passed on',scenes.length,'registered scenes')
  const crowd=scenes.filter(s=>['ave','wallingford','first-and-pike'].includes(s.id))
  const ave=crowd.find(s=>s.id==='ave')
  for(const [n,[lon,lat]] of [[-122.338,47.61],[-122.34,47.6103],[-122.341,47.603],[-122.339,47.608],[-122.32,47.612],[-122.305,47.6035],[-122.384,47.668],[-122.339,47.638],[-122.323,47.611]].entries()) {
    crowd.push({...ave,title:'Intersection '+n,id:'fixture-'+n,point:[lon,lat]})
  }
  await p.route('**/portraits/catalog.json',route=>route.fulfill({json:crowd}))
  await p.route('**/portraits/fixture-*/**',route=>route.continue({url:route.request().url().replace(/fixture-\d+/, 'ave')}))
  await p.reload({waitUntil:'networkidle'})
  await checkLayout(p,crowd.length)
  await shot(p,'fixture-'+width)
  for (const scene of crowd){
    await p.click(marker(scene.id))
    await expectScene(p,scene)
    await p.click('#close')
    await p.waitForURL(url)
  }
  console.log(width,'12 crowded pins passed')
  await p.close()
 }
 const p=await page(390,844)
 for(const [link,id,stage] of [
    ['?stage=2023#first-and-pike','first-and-pike',200],
    ['?scene=ave&stage=old#compare','ave',100],
    ['./portraits/?scene=ave&stage=recent#compare','ave',300],
    ['./portraits/index.html?stage=modern#compare','wallingford',200]
 ]) {
   await p.goto(new URL(link,url).href)
   await p.waitForURL('**/then-and-now.html*')
   await expectScene(p,scenes.find(s=>s.id===id),stage)
   await p.click('#close')
   await p.waitForFunction(()=>!location.hash)
   assert.equal(await p.isVisible('dialog'),false)
 }
 console.log('legacy and direct links passed')
 await p.goto(url)
 let release
 const gate = new Promise(resolve=>release=resolve)
 await p.route('**/old.glb',async route=>{await gate;await route.abort()})
 await p.click(marker('ave'))
 await p.click('[data-stage="100"]')
 const request=p.waitForRequest('**/old.glb')
 await p.click('#orbit')
 await request
 await p.click('#close')
 await p.waitForURL(url)
 await p.click(marker('wallingford'))
 await expectScene(p,scenes.find(s=>s.id==='wallingford'))
 release()
 await p.waitForTimeout(250)
 assert.equal(await p.isVisible('#hint'),false)
 assert.equal(await p.locator('canvas').count(),0)
 console.log('canceling delayed orbit and changing scenes passed')
 assert.deepEqual(errors,[])
} finally {await browser.close()}
