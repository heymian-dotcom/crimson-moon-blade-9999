// node --test tests/battle-screen.cjs
const test=require('node:test')
const assert=require('node:assert/strict')
const source=require('node:fs').readFileSync(__dirname+'/../battle-screen.js','utf8')
function device(touch=true){
 const view=Object.assign(new EventTarget(),{width:390,height:844,pageTop:0,pageLeft:0,scale:1})
 const win=Object.assign(new EventTarget(),{visualViewport:view})
 const handlers={},frames=[]
 const stage={
  clientWidth:390,clientHeight:844,style:{transform:''},
  addEventListener(name,fn,opts){handlers[name]={fn,opts}},
  getBoundingClientRect(){
   const [left,top,k]=this.style.transform.match(/[-.\d]+/g)?.map(Number)||[0,0,1]
   return {left,top,width:this.clientWidth*k,height:this.clientHeight*k}
  }
 }
 const doc=Object.assign(new EventTarget(),{querySelector:()=>stage})
 // A touch-capable WebKit instance can report zero maxTouchPoints.
 const screen=new Function('window','document','navigator','matchMedia','requestAnimationFrame',
  source+'\nreturn BattleScreen')(win,doc,{maxTouchPoints:0},()=>({matches:touch}),cb=>frames.push(cb))
 function flush(){while(frames.length)frames.shift()()}
 function fire(type,target,count=1,timeStamp=0){
  const {fn,opts}=handlers[type]
  assert.equal(opts.passive,false)
  let prevented=false
  fn({timeStamp,target:{closest:q=>q.split(',').includes(target)},touches:Array(count),cancelable:true,preventDefault(){prevented=true}})
  return prevented
 }
 return {view,stage,screen,fire,flush,win}
}
test('battle touches consume native zoom without suppressing panel scrolling, normal clicks or text selection',()=>{
 const {fire}=device()
 for(const target of ['.skill','canvas#game','#joystick']){
  assert(fire('gesturestart',target))
  assert(fire('gesturechange',target))
  assert(fire('dblclick',target))
  assert(fire('touchstart',target,2))
  assert(fire('touchmove',target,2))
  for(let i=0;i<24;i++)assert(fire('touchend',target,0))
 }
 assert(!fire('touchend','#settings',0))
 assert(!fire('touchmove','#panel'))
 assert(!fire('dblclick','input'))
 assert(!fire('dblclick','#privateCode'))
})
test('rapid changes between buttons suppress smart zoom on touchstart only inside battle',()=>{
 const {fire}=device()
 assert(!fire('touchstart','#joystick',1,500))
 assert(fire('touchstart','.skill',1,650))
 assert(fire('touchstart','canvas#game',1,735))
 assert(!fire('touchstart','#settings',1,750))
 assert(!fire('touchstart','.skill',1,1250))
 assert(fire('touchstart','.skill',2,1900))
})
test('a zoomed, panned or restored tab keeps the same logical aim and boss bounds',()=>{
 const {stage,screen,view,win,flush}=device()
 Object.assign(view,{width:195,height:422,pageTop:136,pageLeft:51,scale:2})
 win.dispatchEvent(new Event('pageshow'))
 flush()
 assert.deepEqual(stage.getBoundingClientRect(),{left:51,top:136,width:195,height:422})
 assert.deepEqual(screen.point({clientX:121,clientY:196}),{x:140,y:120})
 assert.deepEqual(screen.rect({getBoundingClientRect:()=>({left:71,top:166,right:101,bottom:196,width:30,height:30})}),
  {left:40,top:60,right:100,bottom:120,width:60,height:60})
 view.pageLeft=65
 view.dispatchEvent(new Event('scroll'))
 flush()
 assert.equal(screen.point({clientX:135,clientY:196}).x,140)
 Object.assign(stage,{clientWidth:844,clientHeight:390})
 Object.assign(view,{width:422,height:195,pageTop:12})
 win.dispatchEvent(new Event('orientationchange'))
 flush()
 assert.deepEqual(stage.getBoundingClientRect(),{left:65,top:12,width:422,height:195})
 Object.assign(view,{width:844,height:390,pageLeft:0,pageTop:0,scale:1})
 view.dispatchEvent(new Event('resize'))
 flush()
 assert.equal(stage.style.transform,'')
})
test('keyboard height changes at normal scale and desktop zoom leave the stage alone',()=>{
 for(const touch of [true,false]){
  const {stage,view,flush}=device(touch)
  Object.assign(view,{height:360,scale:touch?1:2})
  view.dispatchEvent(new Event('resize'))
  flush()
  assert.equal(stage.style.transform,'')
 }
})
