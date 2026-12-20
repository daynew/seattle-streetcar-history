import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
await mkdir('.shots',{recursive:true})
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
const base=process.argv[2]||'http://localhost:5173/'
const publicSite=base.startsWith('https')
const tag=publicSite?'hosted':'preview'
const p=await b.newPage({viewport:{width:1360,height:900}})
p.setDefaultTimeout(40000)
const errors=[]
p.on('response',r=>{if(r.status()>=400) console.log('response',r.status(),r.url())})
p.on('pageerror',err=>errors.push(err.message))
try{
await p.goto(base,{waitUntil:'networkidle'})
await p.locator('a[href="then-and-now.html"]').click()
await p.waitForSelector('.marker')
await p.waitForLoadState('networkidle')
assert.equal(await p.locator('.marker').count(),14)
console.log('14 markers, preview fallback count',await p.locator('.marker img[title]').count())
await p.screenshot({path:'.shots/'+tag+'-atlas.png'})
for(const slug of ['first-and-pike','south-alki','wallingford']){
 await p.locator('[data-scene="'+slug+'"]').click()
 await p.waitForSelector('#amount:enabled')
 for(const value of [0,100,200,300]){
  await p.locator('[data-stage="'+value+'"]').click()
  assert.equal(await p.inputValue('#amount'),String(value))
  const caption=await p.textContent('#caption')
  console.log(slug,value,caption.slice(0,53))
  if(slug==='south-alki'&&value===300)await p.screenshot({path:'.shots/'+tag+'-alki.png'})
  if(slug==='wallingford'&&value===100){
    await p.click('#orbit')
    await p.waitForSelector('canvas:visible')
    await p.click('#orbit')
  }
 }
 await p.click('#close')
 await p.waitForURL(base+'then-and-now.html')
}
await p.click('a[href="streetcar-sources.html"]')
await p.waitForSelector('#records li a')
assert.equal(await p.locator('article').count(),14)
assert((await p.innerText('#count')).includes('2,046'))
console.log('archive',await p.innerText('#count'))
const offline=await b.newPage()
await offline.route('**/*',req=>req.request().url().startsWith(base)?req.continue():req.abort())
await offline.goto(base+'then-and-now.html?scene=ave#compare')
await offline.waitForSelector('#amount:enabled')
for(const v of [0,300]){
 await offline.click('[data-stage="'+v+'"]')
 assert.match(await offline.innerText('#caption'),/unavailable/)
}
console.log('Both blocked photo fallbacks passed')
assert.deepEqual(errors,[])
}finally{await b.close()}
