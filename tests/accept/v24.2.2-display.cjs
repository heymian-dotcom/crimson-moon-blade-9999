'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs')
function display(touch=false,userAgent='Chrome'){
 const source=fs.readFileSync(require.resolve('../../display.js'),'utf8')
 return vm.runInNewContext(source+'\n;({FrameBudget,BattleDisplay})',{devicePixelRatio:3,navigator:{maxTouchPoints:touch?5:0,userAgent}})
}
test('a dense fight, touch screen and WebKit start at one pixel per CSS point, including the first frame',()=>{
 const a=display(),b=display(true),c=display(false,'AppleWebKit')
 assert.equal(new a.FrameBudget().scale(393,659,3100000),2)
 for(const budget of [new a.FrameBudget(true),new b.FrameBudget(),new c.FrameBudget()]){
  assert.equal(budget.scale(393,659,3100000),1)
  assert.ok(budget.scale(3840,2160,3100000)**2*3840*2160<=1000001)
 }
 a.BattleDisplay.fast=true
 assert.equal(new a.FrameBudget().scale(393,659,3100000),.8)
})
test('a loading hitch cannot force low resolution, sustained slow frames do, and no up/down thrashing occurs',()=>{
 const {FrameBudget}=display()
 const b=new FrameBudget()
 let resizes=0
 function frames(count,dt){for(let i=0;i<count;i++)if(b.sample(dt))resizes++}
 frames(1,3);frames(120,1/60)
 assert.equal(resizes,0)
 frames(30,1/29)
 assert.equal(b.level,1)
 frames(100,1/60);frames(7,1/12);frames(120,1/60)
 assert.equal(resizes,1)
 frames(36,1/12)
 assert.equal(b.level,2)
 frames(200,1/60);frames(60,.09)
 assert.equal(resizes,2)
})
