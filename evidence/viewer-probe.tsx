import assert from "node:assert/strict"
import {chromium} from "playwright"
import {Circuit} from "tscircuit"
import {createServer} from "vite"
import {ForumExampleBoard} from "../pcb-viewer/tests/fixtures/differential-pair-phase-skew/forum-example-board/forum-example-board"

const run=process.env.SNAPSHOT
assert(run === "before" || run === "after")
const isFixed=run!=="before"
const circuit=new Circuit()
circuit.add(<ForumExampleBoard/>)
await circuit.renderUntilSettled()
const elements=circuit.getCircuitJson()
const longName="TRACE_N_"+"UNBROKEN_TRACE_NAME_".repeat(4)
let narrow=false
const server=await createServer({root:process.cwd(),server:{host:"127.0.0.1",port:0},logLevel:"error"})
await server.listen()
const browser=await chromium.launch({headless:true})
try {
  const page=await browser.newPage({viewport:{width:850,height:650},hasTouch:true})
  page.setDefaultTimeout(4000)
  const errors=[]
  page.on("pageerror",e=>errors.push(e.message))
  await page.route("**/forum-example.circuit.json",route=>route.fulfill({json:narrow?elements.map(e=>e.type==="source_trace"&&e.name==="TRACE_N"?{...e,name:longName}:e):elements}))
  const url=new URL("tests/differential-pair-phase-skew/",server.resolvedUrls.local[0]).href
  await page.goto(url,{timeout:30000})
  await page.waitForSelector(".pcb-layer-top",{timeout:20000})
  await page.locator("[data-view-menu] > div > div").first().click({delay:350})
  const label=page.getByText("Show Differential Pair Phase Skew",{exact:true})
  await label.click()
  await page.mouse.click(400,560)
  await label.waitFor({state:"detached"})
  const tool=page.locator("[data-phase-skew-hover]").locator("..").first()
  let x=371,y=272
  const inspect=async(tag,locator=tool)=>{
    await page.waitForTimeout(150)
    const box=await locator.boundingBox()
    const text=await locator.innerText()
    const viewport=await page.locator(".pcb-layer-top").first().boundingBox()
    const fits=box.x>=viewport.x&&box.y>=viewport.y&&box.x+box.width<=viewport.x+viewport.width+0.1&&box.y+box.height<=viewport.y+viewport.height+0.1
    console.log(JSON.stringify({tag,x,y,box,viewport,text,fits}))
    await page.screenshot({path:"../evidence/"+run+"-"+tag+".png",clip:viewport})
    if(isFixed)assert(fits,tag)
    if(!narrow) {
      assert(text.includes("TRACE_N"))
      assert(text.includes("26.140 mm"))
      if(!tag.includes("zoom"))assert(text.includes("Lagging 2.351 mm"))
    }
  }
  await page.mouse.move(x,y)
  await inspect("center")
  for(const [tag,px,py] of [["corner",792,592],["right",792,272],["bottom",371,592],["left",8,272],["top",450,8],["top-right",792,8],["bottom-left",8,592],["back",371,272]]){
    await page.mouse.down({button:"middle"})
    await page.mouse.move(px,py,{steps:5})
    await page.mouse.up({button:"middle"})
    x=px;y=py
    await page.mouse.move(x,y)
    await inspect(tag)
    if(tag==="corner"){
      await page.mouse.move(810,y)
      await page.waitForTimeout(100)
      const visible=await tool.count()
      console.log(JSON.stringify({tag:"outside",visible}))
      if(isFixed)assert.equal(visible,0)
      await page.touchscreen.tap(x,y)
      await inspect("touch")
      await page.mouse.move(x,y)
    }
  }
  await page.mouse.wheel(0,-85)
  await page.waitForTimeout(500)
  await page.mouse.move(x+1,y)
  await page.mouse.move(x,y)
  await page.mouse.down({button:"middle"})
  x=794;y=594
  await page.mouse.move(x,y,{steps:6})
  await page.mouse.up({button:"middle"})
  await page.mouse.move(x,y)
  await inspect("zoom")
  narrow=true
  await page.route(url,async route=>{
    const response=await route.fetch()
    await route.fulfill({response,body:(await response.text()).replace("width:800px","width:240px")})
  })
  await page.goto(url,{timeout:20000})
  await page.waitForSelector(".pcb-layer-top")
  await page.waitForTimeout(250)
  x=111;y=292
  await page.mouse.move(x,y)
  const narrowTooltip=page.getByText(longName,{exact:true}).first().locator("..")
  await inspect("narrow",narrowTooltip)
  assert((await narrowTooltip.innerText()).includes(longName))
  assert.deepEqual(errors,[])
  console.log("PASS",run)
}finally{
  await browser.close()
  await server.close()
}
