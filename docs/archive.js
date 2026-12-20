import { thumbnail } from './photographs.js'
const $ = id => document.getElementById(id)
function child(parent,tag,label='') {
  const el=document.createElement(tag)
  el.textContent=label
  parent.append(el)
  return el
}
function link(parent,text,url) {
  const a=child(parent,'a',text)
  a.href=url
  return a
}
async function cards() {
  const scenes=await (await fetch('portraits/catalog.json')).json()
  for(const scene of scenes) {
    const card=child($('cards'),'article')
    const view=link(card,scene.title+' →','then-and-now.html?scene='+scene.id+'#compare')
    const image=thumbnail(scene)
    image.loading='lazy'
    view.prepend(image)
    for (const era of ['then','now']) {
      const photo=scene[era]
      const line=child(card,'p')
      child(line,'span',(era==='then'?'Then':'Now')+' · '+photo.date+'  ')
      link(line,photo.credit,photo.source)
      line.append(' · ')
      const original=link(line,'Image',photo.image)
      original.setAttribute('aria-label',scene.title+', '+photo.date+' photograph')
      if(photo.item)original.title=photo.item
    }
    child(card,'p',scene.locationNote)
    const details=child(card,'details')
    child(details,'summary','Source notes')
    for(const era of ['then','now']) {
      const photo=scene[era]
      const credit=photo.creditLine||photo.collection||photo.repository
      const note=child(details,'p',[photo.date,credit,photo.item,photo.dateBasis,photo.rights].filter(Boolean).join(' · '))
      const publication=photo.printSource||photo.reproductionSource
      if(publication && /^https?:/.test(publication)) {
        note.append(' ')
        link(note,'Published reproduction',publication)
      }
      const license=photo.rights.match(/https:\/\/creativecommons\.org\/licenses\/[^ ]+/)
      if(license){
        note.textContent=note.textContent.replace(license[0],'')
        link(note,'License',license[0])
      }
    }
  }
}
async function index(){
  const records=await (await fetch('archive-index.json')).json()
  for(const label of new Set(records.map(r=>r[2]))) child($('kind'),'option',label)
  let hits,limit
  function show(){
    $('records').replaceChildren()
    $('count').textContent=hits.length.toLocaleString()+' of '+records.length.toLocaleString()+' records'
    for(const [title,url,kind,owner,place,image,date,id] of hits.slice(0,limit)){
      const li=child($('records'),'li')
      link(li,title+' ↗',url)
      const line=child(li,'small',[owner,place,date,kind].filter(Boolean).join(' · '))
      if(id){
        line.append(' · ')
        link(line,'Open comparison','then-and-now.html?scene='+id+'#compare')
      }
      if(image){
        line.append(' · ')
        link(line,'Image',image)
      }
    }
    $('more').hidden=hits.length<=limit
    if(!hits.length)child($('records'),'li','No records match. Try a different spelling or clear the filters.')
  }
  function filter(){
    const terms=$('search').value.toLowerCase().trim().split(/\s+/)
    hits=records.filter(([title,url,kind,owner,place,image,date])=>{
      if($('kind').value && $('kind').value!==kind)return false
      const text=[title,owner,place,date].join(' ').toLowerCase()
      return terms.every(term=>text.includes(term))
    })
    limit=40
    show()
  }
  const form=document.querySelector('form')
  form.oninput=filter
  form.onsubmit=e=>e.preventDefault()
  form.onreset=()=>setTimeout(filter)
  $('more').onclick=()=>{limit+=40;show()}
  filter()
}
cards().then(()=>{if(location.hash==='#index') $('index').scrollIntoView()}).catch(()=>{$('cards').textContent='Could not load the comparisons. Reload to try again.'})
index().catch(()=>{$('count').textContent='Could not load the index. Try the CSV download.'})
