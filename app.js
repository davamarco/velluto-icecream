const $=s=>document.querySelector(s), flavors=[
['Galaxy','Crunch','Dark chocolate, caramel and candy bar crunch.'],
['Velvet','Bloom','Red velvet, fresh raspberries and white chocolate curls.'],
['Yuzu Matcha','Garden','Matcha, lychee, toasted coconut and yuzu caramel.'],
['Violet','Crumble','Blueberry swirl with caramelized biscuit crumbs.'],
['Black Sesame','Gold','Black sesame, golden caramel and roasted hazelnuts.']]
const dialog=$('dialog'),panel=$('#panel'),stage=$('.stage'),money=n=>'$'+(n/100).toFixed(2),cost=t=>t==='cup'?850:650,nameOf=i=>flavors[i].slice(0,2).join(' ')
let i=1,type='cup',timer,cart={},total=0
try{for(const [k,v] of Object.entries(JSON.parse(localStorage.vellutoStudio)))if(/^(?:[0-4](?:cup|cone)|T[0-4]{3})$/.test(k)&&Number.isInteger(v)&&v>0&&v<=99)cart[k]=v}catch{}
const src=(n,t,w=1254)=>'images/'+t+n+'-'+w+'.webp'
const art=(n,t)=>'background-image:url('+src(n,t,200)+')'
const washes=['#f3d7be','#f8dad6','#e5ebc8','#e7dbec','#efe0c8']
const photos = new Map()
function photo(n,t) {
 const url=src(n,t)
 if(!photos.has(url)){
  const img=new Image()
  img.srcset=src(n,t,640)+' 640w, '+url+' 1254w'
  img.sizes='(max-width: 620px) 72vw, (max-width: 1600px) 40vw, 1100px'
  img.src=url
  img.alt=nameOf(n)+' · '+t
  photos.set(url,img)
 }
 return photos.get(url)
}
flavors.forEach((_,n)=>{
 const swatch=document.createElement('button')
 swatch.title=nameOf(n)
 swatch.setAttribute('aria-label',nameOf(n))
 swatch.style.setProperty('--sample','url('+src(n,'cup',200)+')')
 swatch.onclick=()=>change(n,type,n>i?1:-1)
 $('#palette').append(swatch)
})
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
function animate(el,frames,ms){return el.animate(frames,{duration:reduced.matches?0:ms,easing:'cubic-bezier(.32,.02,.18,1)'})}
function moveLens(t,initial) {
 const lens=$('.lens'), dest=t==='cup'?100:0
 const prev=getComputedStyle(lens).transform
 lens.getAnimations().forEach(a=>a.cancel())
 lens.style.transform='translateX('+dest+'%)'
 if(initial||reduced.matches)return
 const pos=new DOMMatrix(prev).m41/parseFloat(getComputedStyle(lens).width)*100
 const key=(fraction,x,y)=>'translateX('+(pos+(dest-pos)*fraction)+'%) scale('+x+','+y+')'
 lens.animate([
  {transform:prev},
  {transform:key(.52,1.20,.91),offset:.32},
  {transform:key(1.018,.95,1.035),offset:.68},
  {transform:key(1,1,1)}
 ],{duration:530,easing:'ease-in-out'})
 animate($('#'+t+' svg'),[{transform:'scale(.9)'},{transform:'scale(1.11) rotate(-7deg)'},{transform:'none'}],530)
}
function updatePrice(t) {
 const holder=$('#price'),price=money(cost(t))
 if(holder.lastElementChild?.textContent===price)return
 holder.querySelector('.outgoing')?.remove()
 const before=holder.lastElementChild
 const current=document.createElement('i')
 current.textContent=price
 holder.append(current)
 if(!before)return
 before.className='outgoing'
 before.setAttribute('aria-hidden','true')
 const sign=t==='cup'?1:-1
 animate(before,[{opacity:1},{opacity:0,filter:'blur(5px)',transform:'translateY('+(-9*sign)+'px)'}],240).onfinish=()=>before.remove()
 animate(current,[{filter:'blur(6px)',opacity:0,transform:'translateY('+(10*sign)+'px)'},{opacity:1,filter:'blur(0)',transform:'none'}],420)
}
let sequence=0
async function change(n,t=type,dir=1){
 const old=stage.lastElementChild,slide=i!==n
 if(old&&!slide&&type===t)return
 if(type!==t||!old)moveLens(t,!old)
 i=n;type=t
 document.body.style.setProperty('--wash',washes[n])
 Array.from($('#palette').children).forEach((el,j)=>el.setAttribute('aria-pressed',j===n))
 if(old&&slide&&!reduced.matches){
 const source=$('#words'),ghost=source.cloneNode(true)
 ghost.removeAttribute('id');ghost.removeAttribute('aria-live');ghost.setAttribute('aria-hidden','true')
 ghost.style.cssText='position:absolute;inset:0;pointer-events:none'
 ghost.querySelector('h1').style.marginTop='0'
 const parent=source.parentElement
 parent.querySelector('[aria-hidden]')?.remove()
 const holder=document.createElement('div')
 holder.setAttribute('aria-hidden','true')
 holder.style.cssText='position:absolute;pointer-events:none;left:'+source.offsetLeft+'px;top:'+source.offsetTop+'px;width:'+source.offsetWidth+'px'
 holder.append(ghost);parent.append(holder)
 animate(ghost,[{opacity:1,filter:'blur(0)'},{opacity:0,filter:'blur(12px)'}],260).onfinish=()=>holder.remove()
 }
 const title=$('#words h1')
 title.className=n>1&&n!==3?'long':''
 title.innerHTML=flavors[n][0]+' <em>'+flavors[n][1]+'</em>'
 $('#words p').textContent=flavors[n][2]
 updatePrice(t)
 for(const f of ['cup','cone'])$('#'+f).setAttribute('aria-pressed',f===t)
 if(old&&slide)for(const el of [$('#words')]){
 el.getAnimations().forEach(a=>a.cancel())
 animate(el,[{filter:'blur(13px)',opacity:0},{filter:'blur(9px)',opacity:.05,offset:.22},{filter:'blur(0)',opacity:1}],580)
 }
 // Commit the selection before waiting for the new image, even on a slow connection.
 const id=++sequence
 const image=photo(n,t)
 if(!image.complete && stage.childElementCount){
  try{await image.decode()}catch{image.removeAttribute('srcset');image.src=src(n,t,200)}
 }
 if(id!==sequence)return
 const pic=document.createElement('div')
 pic.className='scoop '+t
 pic.append(image.cloneNode())
 stage.append(pic)
 if(old){
  while(stage.childElementCount>2)stage.firstChild.remove()
  const {transform,opacity}=getComputedStyle(old)
  old.getAnimations().forEach(a=>a.cancel())
  old.style.transform=''
  const motion=x=>'translate3d('+x*dir+'%,0,0)'
  if(slide){
   const timing={duration:reduced.matches?0:690,easing:'cubic-bezier(.53,.015,.18,1)'}
   old.animate([{transform,opacity},{transform:motion(-122),opacity:0}],timing).onfinish=()=>old.remove()
   pic.animate([{transform:motion(122),opacity:0},{transform:'none',opacity:1}],timing)
  }else{
   animate(old,[{transform,opacity},{transform:'scale(.94)',filter:'blur(9px)',opacity:0}],285).onfinish=()=>old.remove()
   animate(pic,[{transform:'scale(.94)',opacity:0,filter:'blur(9px)'},{opacity:1,transform:'none',filter:'blur(0)'}],440)
  }
 }
}
function step(d){change((i+d+5)%5,type,d)}
$('#next').onclick=()=>step(1);$('#prev').onclick=()=>step(-1)
for(const f of ['cup','cone'])$('#'+f).onclick=()=>change(i,f)
let drag
stage.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary||!stage.lastElementChild)return
 stage.setPointerCapture(e.pointerId)
 drag={node:stage.lastElementChild,x:e.clientX,id:e.pointerId}
}
stage.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId||reduced.matches||drag.node.getAnimations().length)return
 const dx=(e.clientX-drag.x)/stage.getBoundingClientRect().width
 drag.node.style.transform='translateX('+32*Math.tanh(dx*3)+'%)'
}
function drop(e){
 if(!drag||e.pointerId!==drag.id)return
 const {node,x}=drag
 drag=null
 if(node!==stage.lastElementChild)return
 const dx=e.clientX-x
 if(e.type==='pointerup'&&Math.abs(dx)>32)step(dx<0?1:-1)
 else if(node.style.transform){
  animate(node,[{transform:node.style.transform},{transform:'none'}],310)
  node.style.transform=''
 }
}
stage.onpointerup=stage.onpointercancel=drop

// Page navigation and shared drawer
const $$=s=>Array.from(document.querySelectorAll(s))
const navLinks=$$('header nav a')
const navSections=navLinks.map(a=>$(a.hash))
const header=$('header')
function followScroll(){
 header.classList.toggle('pinned',scrollY>12)
 const current=scrollY+innerHeight>=document.documentElement.scrollHeight-3?navSections.at(-1):navSections.filter(section=>section.getBoundingClientRect().top<=innerHeight*.38).at(-1)
 navLinks.forEach(a=>a.classList.toggle('active',a.hash==='#'+current?.id))
}
followScroll()
addEventListener('scroll',followScroll,{passive:true})
addEventListener('keydown',e=>{
 if(!document.querySelector('dialog[open]')&&$('.hero').getBoundingClientRect().bottom>innerHeight*.5&&['ArrowLeft','ArrowRight'].includes(e.key))step(e.key==='ArrowRight'?1:-1)
})
function show(title,content){
 $('#notice').hidden=true
 $('#drawerTitle').textContent=title
 panel.innerHTML=content
 if(!dialog.open){
  dialog.showModal()
  animate(dialog,[{transform:'translateX(100%)'},{transform:'none'}],380)
 }
 dialog.scrollTop=0
 $('#close').focus({preventScroll:true})
}
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()}
dialog.onclose=()=>{if(!dialog.open)panel.replaceChildren()}
$('#menu').onclick=()=>{
 show('Menu','<nav>'+ $('header nav').innerHTML+'<button id="careerLink">Careers</button><button id="hello">Contact</button></nav>')
 $$('#panel a').forEach(a=>a.onclick=()=>dialog.close())
 $('#careerLink').onclick=()=>message(true)
 $('#hello').onclick=()=>message(false)
}
const mini=(n,t)=>'<div class="mini" style="'+art(n,t)+'"></div>'
const itemName=k=>k[0]==='T'?'Tasting trio':nameOf(k[0])
const parts=k=>k.slice(1).split('').map(Number)
const unit=k=>k[0]==='T'?1200:cost(k.slice(1))
const details=k=>k[0]==='T'?parts(k).map(nameOf).join(' · '):k.slice(1)==='cup'?'Cup':'Cone'
const thumb=k=>k[0]==='T'?'<div class="miniSet">'+parts(k).map(n=>mini(n,'cup')).join('')+'</div>':mini(k[0],k.slice(1))
const keys=()=>Object.keys(cart)
function sync(){
 total=keys().reduce((sum,k)=>sum+unit(k)*cart[k],0)
 const count=Object.values(cart).reduce((a,b)=>a+b,0)
 $('#count').textContent=count
 $('#bag').setAttribute('aria-label','Open bag, '+count+' items')
 try{localStorage.vellutoStudio=JSON.stringify(cart)}catch{}
}
function addItem(k,original){
 if(original===k)return bag()
 const q=original?cart[original]:1
 if((cart[k]||0)+q>99){
  show('Bag limit','<p>You can have up to 99 of each item. Your bag hasn’t changed.</p><button class="primary" id="limit">View bag</button>')
  $('#limit').onclick=bag
  return
 }
 if(original)delete cart[original]
 cart[k]=(cart[k]||0)+q
 sync()
 if(original)return bag()
 dialog.close()
 animate($('#bag'),[{transform:'scale(1)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],480)
 const note=$('#notice');note.hidden=false
 $('#notice span').textContent=itemName(k)+' added'
 clearTimeout(timer);timer=setTimeout(()=>note.hidden=true,2800)
}
$('#add').onclick=()=>addItem(i+type)
$('#bag').onclick=$('#notice button').onclick=bag
function bag(){
 if(!total){
  show('Your bag','<p>Your bag is empty.</p><button class="primary" id="more">Explore flavors</button>')
 }else{
  show('Your bag',keys().map(k=>`
   <div class="item">${thumb(k)}
    <div>${itemName(k)}<small>${details(k)} · ${money(unit(k))}</small>
     <div class="steps">
      <button data-key="${k}" data-d="-1" aria-label="Decrease ${itemName(k)}">−</button>
      <span>${cart[k]}</span>
      <button data-key="${k}" data-d="1" aria-label="Increase ${itemName(k)}" ${cart[k]===99?'disabled':''}>+</button>
     </div>
    </div>
    <div>${money(unit(k)*cart[k])}<small>
     <button class="plain" data-edit="${k}">Edit</button>
     <button class="plain" data-key="${k}" data-d="0">Remove</button>
    </small></div>
   </div>`).join('')+
   '<button id="more">+ Add another flavor</button><div class="row total">Subtotal <span>'+money(total)+'</span></div><button class="primary" id="pickup">Choose pickup</button><small class="shopDemo">Portfolio demo · No real orders or charges.</small>')
  $$('[data-key]').forEach(b=>b.onclick=()=>{
   const {key,d}=b.dataset,y=dialog.scrollTop
   if(d==='0'||(cart[key]+=Number(d))===0)delete cart[key]
   sync();bag();dialog.scrollTop=y
   panel.querySelector('[data-key="'+key+'"][data-d="'+d+'"]')?.focus({preventScroll:true})
  })
  $$('[data-edit]').forEach(b=>b.onclick=()=>{
   const k=b.dataset.edit
   if(k[0]==='T')editTrio(k)
   else product(Number(k[0]),k.slice(1),k)
  })
  $('#pickup').onclick=pickup
 }
 $('#more').onclick=()=>{dialog.close();location.hash='flavors';$('#flavors').scrollIntoView()}
}

// Flavor counter and tasting flight
function swatches(el,pick,selected){
 el.innerHTML=flavors.map((f,n)=>`<button class="pick" style="--sample:url('${src(n,'cup',200)}')" title="${nameOf(n)}" aria-label="${nameOf(n)}" aria-pressed="${n===selected}"></button>`).join('')
 Array.from(el.children).forEach((b,n)=>b.onclick=()=>pick(n))
}
function mark(flavor,container){
 Array.from(container.children).forEach((b,n)=>b.setAttribute('aria-pressed',n===flavor))
}
$('#catalog').innerHTML=flavors.map((f,n)=>`
 <button class="product" style="--tint:${washes[n]}">
 <span class="sample"><img src="${src(n,'cone',640)}" alt="" loading="lazy"><span class="plus glass" aria-hidden="true">+</span></span>
 <span><strong>${nameOf(n)}</strong><small>From $6.50</small></span>
 </button>`).join('')
$$('.product').forEach((b,n)=>b.onclick=()=>product(n,type))
function product(n,t,k){
 show(k?'Edit dessert':nameOf(n),`
  ${k?'<button class="plain back">‹ Your bag</button>':''}
  <img class="heroMini" alt="">
  ${k?'<h3 id="editFlavor"></h3><div class="swatches"></div>':''}
  <p id="recipe"></p>
  <div class="switch"><button data-type="cone">Cone · $6.50</button><button data-type="cup">Cup · $8.50</button></div>
  <button class="primary action" id="confirmProduct"></button>`)
 function render(){
  const img=$('.heroMini')
  img.src=src(n,t,640);img.alt=nameOf(n)+' '+t
  animate(img,[{opacity:.15,transform:'scale(.95)'},{opacity:1,transform:'none'}],360)
  $('#recipe').textContent=flavors[n][2]
  if(k){$('#editFlavor').textContent=nameOf(n);mark(n,$('.swatches'))}
  $$('[data-type]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.type===t))
  $('#confirmProduct').innerHTML=(k?'Save changes':'Add to bag')+'<span>'+money(cost(t)*(cart[k]||1))+'</span>'
 }
 if(k){
  $('.back').onclick=bag
  swatches($('.swatches'),choice=>{n=choice;render()},n)
 }
 $$('[data-type]').forEach(b=>b.onclick=()=>{t=b.dataset.type;render()})
 $('#confirmProduct').onclick=()=>addItem(n+t,k)
 render()
}
const picker=$('#flavorPicker')
$('#cancelFlavor').onclick=()=>picker.close()
picker.onclick=e=>{
 const r=picker.getBoundingClientRect()
 if(e.target===picker&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))picker.close()
}
const positions=['Left','Middle','Right']
function chooseFlavor(j,current,select){
 $('#cupPosition').textContent=positions[j]+' cup'
 const list=$('#flavorOptions')
 list.innerHTML=flavors.map((f,n)=>`
  <button class="flavorOption" aria-pressed="${n===current}">
    ${mini(n,'cup')}<span>${nameOf(n)}<small>${f[2]}</small></span>
    <span class="tick" aria-hidden="true">${n===current?'✓':''}</span>
  </button>`).join('')
 Array.from(list.children).forEach((button,n)=>button.onclick=()=>{
  picker.close()
  select(n)
 })
 picker.showModal()
 picker.scrollTop=0
 animate(picker,[{opacity:0,transform:'translateY(14px) scale(.98)'},{opacity:1,transform:'none'}],290)
}
function trio(root,values,original){
 const find=s=>root.querySelector(s)
 const cups=find('.cups'),rows=find('.flavorRows')
 cups.innerHTML=values.map(()=>'<button aria-haspopup="dialog"><img alt=""></button>').join('')
 rows.innerHTML=positions.map(pos=>`
  <button class="flavorRow" aria-haspopup="dialog">
   <span class="flavorDot"></span>
   <span><small>${pos} cup</small><span class="flavorName"></span></span>
   <span class="changeLabel">Change <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m3 5 4 4 4-4"/></svg></span>
  </button>`).join('')
 function paint(){
  values.forEach((n,j)=>{
   const cup=cups.children[j],row=rows.children[j],img=cup.firstChild,url=src(n,'cup',640)
   if(img.getAttribute('src')===url)return
   img.src=url
   const label='Change '+positions[j].toLowerCase()+' cup, '+nameOf(n)
   cup.setAttribute('aria-label',label)
   row.setAttribute('aria-label',label)
   row.querySelector('.flavorName').textContent=nameOf(n)
   row.firstElementChild.style.backgroundImage='url('+src(n,'cup',200)+')'
   animate(img,[{opacity:.4,transform:'translateY(-7%)'},{opacity:1,transform:'none'}],410)
   animate(row.querySelector('.flavorName'),[{opacity:0,filter:'blur(4px)'},{opacity:1,filter:'blur(0)'}],340)
  })
 }
 positions.forEach((_,j)=>{
  const cup=cups.children[j],row=rows.children[j]
  cup.onclick=row.onclick=()=>chooseFlavor(j,values[j],n=>{values[j]=n;paint()})
  for(const target of [cup,row]){
   const highlight=on=>{
    cup.classList.toggle('lift',on)
    row.classList.toggle('lit',on)
   }
   target.onpointerenter=e=>{if(e.pointerType==='mouse')highlight(true)}
   target.onfocus=()=>{if(target.matches(':focus-visible'))highlight(true)}
   target.onpointerleave=target.onblur=()=>highlight(false)
  }
 })
 find('.mix').onclick=()=>{
  const pool=[0,1,2,3,4]
  values=values.map(old=>{
   const options=pool.filter(n=>n!==old)
   const n=options[Math.floor(Math.random()*options.length)]
   pool.splice(pool.indexOf(n),1)
   return n
  })
  paint()
 }
 find('.saveTrio').onclick=()=>addItem('T'+values.join(''),original)
 paint()
}
function editTrio(k){
 show('Edit trio',`<button class="plain back">‹ Your bag</button><div class="cups"></div>
  <div class="row"><strong class="selection">Your trio</strong><button class="plain mix">Surprise me</button></div>
  <div class="flavorRows" aria-live="polite"></div>
  <button class="primary saveTrio">Save changes · ${money(unit(k)*cart[k])}</button>`)
 $('.back').onclick=bag
 trio(panel,parts(k),k)
}
trio($('#flight'),[0,1,2])

// Demo locations and pickup. All availability is calculated in New York local time.
const places=[
 {name:'W 44th Street',address:'234 W 44th St · Times Square',hours:'Mon–Thu 10 AM–10 PM · Fri–Sun 10 AM–11 PM',service:'Counter pickup'},
 {name:'Fifth Avenue',address:'Fifth Ave & E 55th St · Midtown',hours:'Daily 10 AM–10 PM',service:'Counter pickup or drive-thru'}
]
let shop=0,method=0,slotTime=''
$('#shops').innerHTML=places.map((v,id)=>`<article class="shop">
 <h3>${v.name}</h3><p>${v.address}</p>
 <small>${v.hours}</small>
 <button class="line local" aria-label="Choose ${v.name} for pickup">Choose pickup <span>↗</span></button>
 </article>`).join('')
$$('.local').forEach((el,n)=>el.onclick=()=>{
 shop=n;method=0;slotTime=''
 if(total)return pickup()
 show(places[n].name,'<p>Selected for demo pickup. Choose a dessert to start your bag.</p><button class="primary" id="browse">Explore flavors</button>')
 $('#browse').onclick=()=>{dialog.close();$('#flavors').scrollIntoView()}
})
const nyTime=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const nyLabel=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
function availability(now=Date.now()){
 const slots=[],interval=15*60000
 for(let t=Math.ceil((now+interval)/interval)*interval;t<now+48*3600000;t+=interval){
  const {hour,weekday}=Object.fromEntries(nyTime.formatToParts(t).map(({type,value})=>[type,value]))
  const end=shop===0&&['Fri','Sat','Sun'].includes(weekday)?23:22
  if(+hour>=10&&+hour<end)slots.push(t)
 }
 return slots
}
function pickup(){
 show('Pickup',`<button class="plain back">‹ Your bag</button>
 <small class="shopDemo">Demo checkout. Select a sample pickup time in New York. No payment or personal details needed.</small>
 <label>Shop<select id="shop">${places.map((v,n)=>'<option value="'+n+'">'+v.name+'</option>').join('')}</select></label>
 <label>Pickup method<select id="method"><option>Counter pickup</option><option>Drive-thru</option></select></label>
 <label>Pickup time · New York<select id="times"></select></label>
 <small id="address"></small>
 <div class="row total">Subtotal <span>${money(total)}</span></div>
 <button class="primary" id="review">Review order</button>`)
 $('.back').onclick=bag
 $('#shop').selectedIndex=shop
 function refresh(){
  $('#address').textContent=places[shop].address+' · '+places[shop].hours
  $('#method').options[1].disabled=shop!==1
  if(!shop)method=0
  $('#method').selectedIndex=method
  const times=availability()
  $('#times').innerHTML=times.map(t=>'<option value="'+t+'">'+nyLabel.format(t)+'</option>').join('')
  if(times.includes(+slotTime))$('#times').value=slotTime
  slotTime=$('#times').value
 }
 refresh()
 $('#shop').onchange=e=>{shop=e.target.selectedIndex;refresh()}
 $('#method').onchange=e=>method=e.target.selectedIndex
 $('#times').onchange=e=>slotTime=e.target.value
 $('#review').onclick=()=>{
  if(+slotTime<=Date.now()){refresh();return}
  show('Review order',`<button class="plain back">‹ Edit pickup</button>
   <p class="summary">${places[shop].name} · ${method?'Drive-thru':'Counter'}<br>${nyLabel.format(+slotTime)} ET</p>
   ${keys().map(k=>'<div class="item">'+thumb(k)+'<div>'+cart[k]+' × '+itemName(k)+'<small>'+details(k)+'</small></div>'+money(cart[k]*unit(k))+'</div>').join('')}
   <div class="row total">Demo total <span>${money(total)}</span></div>
   <button class="primary" id="finish">Complete demo order</button>
   <small class="shopDemo">This clears your demo bag. No order will be sent.</small>`)
  $('.back').onclick=pickup
  $('#finish').onclick=()=>{
   const amount=money(total)
   cart={};sync();slotTime=''
   show('Demo complete','<div class="complete">Grazie!</div><p>Your '+amount+' tasting order was a simulation. Nothing was sent, and there’s no pickup or charge.</p><button class="primary" id="done">Back to flavors</button>')
   $('#done').onclick=()=>{dialog.close();$('#flavors').scrollIntoView()}
  }
 }
}

// Contact and careers are local demonstrations without network requests.
function message(jobs){
 show(jobs?'Careers':'Contact us',`
 <small class="shopDemo">Fictional shop · Sample details only. Nothing is sent or saved.</small>
 <form autocomplete="off">
 <label>${jobs?'Position':'Topic'}<select id="topic">${(jobs?['Gelato maker','Counter team','Shift lead']:['Events & catering','Ingredients','General question']).map(x=>'<option>'+x+'</option>').join('')}</select></label>
 <p id="hint"></p>
 <label>${jobs?'Sample introduction':'Sample message'}<textarea maxlength="500" required></textarea></label>
 <button class="primary" type="submit">${jobs?'Try demo application':'Try demo message'}</button></form>`)
 const samples=jobs?[
  ['Prepare daily batches and develop seasonal recipes.','I love experimenting with citrus and chocolate. I’m available for morning shifts.'],
  ['Help guests taste flavors and prepare pickup orders.','I’d love to help customers choose their first tasting trio.'],
  ['Coordinate the counter team and daily service.','I enjoy training new staff and managing busy weekends.']
 ]:[
  ['Plan a private tasting.','Could you put together a tasting for twelve guests?'],
  ['Ask about a flavor.','What gives Yuzu Matcha Garden its citrus flavor?'],
  ['Ask the team.','Which shop has drive-thru pickup?']
 ]
 const update=()=>{const [hint,value]=samples[$('#topic').selectedIndex];$('#hint').textContent=hint;$('textarea').value=value}
 $('#topic').onchange=update;update()
 $('#panel form').onsubmit=e=>{
  e.preventDefault()
  show('Demo complete','<p>This was a sample '+(jobs?'application':'message')+'. No information was submitted.</p><button class="primary" id="done">Close</button>')
  $('#done').onclick=()=>dialog.close()
 }
}
$$('.jobs').forEach(b=>b.onclick=()=>message(true))
$('#contact').onclick=$('#write').onclick=()=>message(false)
$$('details').forEach(el=>el.ontoggle=()=>{if(el.open)animate(el.querySelector('p'),[{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],320)})
if(!reduced.matches&&'IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
  if(!isIntersecting)return
  observer.unobserve(target)
  animate(target,[{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'none'}],760)
 }),{rootMargin:'0px 0px -5% 0px'})
 $$('.intro,.flight-visual,.portrait,#story>div:last-child,#faq>div').forEach(el=>observer.observe(el))
}
change(i);sync()

// One moving glass highlight per navigation group. Measure in local coordinates for zoomed layouts.
function glassNavigation(nav){
 const links=Array.from(nav.children)
 function moveTo(link){
  if(!link){nav.classList.remove('glowing');return}
  const inset=Math.min(15,Math.round(parseFloat(getComputedStyle(nav).columnGap)*.46))
  nav.style.setProperty('--gx',(link.offsetLeft-inset)+'px')
  nav.style.setProperty('--gy',link.offsetTop+'px')
  nav.style.setProperty('--gw',(link.offsetWidth+2*inset)+'px')
  nav.style.setProperty('--gh',link.offsetHeight+'px')
  if(!nav.classList.contains('glowing')){
   nav.classList.add('snap')
   void nav.offsetWidth
   nav.classList.remove('snap')
   nav.classList.add('glowing')
  }
 }
 for(const link of links){
  link.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')moveTo(link)})
  link.addEventListener('focus',()=>{if(link.matches(':focus-visible'))moveTo(link)})
 }
 nav.onpointerleave=nav.onfocusout=()=>moveTo(null)
 addEventListener('resize',()=>moveTo(null))
}
$$('header nav,.foot nav').forEach(glassNavigation)

// Preserve links from the previous version.
if(location.hash==='#careers')message(true)
if(location.hash==='#menu-section')location.replace('#flavors')
if(location.hash==='#order-section')location.replace('#flavors')
