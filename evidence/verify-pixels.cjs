const sharp=require("sharp")
const assert=require("node:assert/strict")
;(async()=>{
for(const tag of ["center","top","left","back","corner"]){
 const [a,b]=await Promise.all(["before","after"].map(k=>sharp(__dirname+"/"+k+"-"+tag+".png").ensureAlpha().raw().toBuffer()))
 const xs=[],ys=[]
 for(let i=0;i<a.length;i+=4){
  if(!a.subarray(i,i+4).equals(b.subarray(i,i+4))){
   xs.push(i/4%800)
   ys.push(Math.floor(i/4/800))
  }
 }
 if(!xs.length){
  assert.notEqual(tag,"corner")
  console.log(tag,"identical")
  continue
 }
 let bounds=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]
 console.log(tag,xs.length,"different pixels",bounds)
 if(tag==="back") assert(bounds[0]>=630 && bounds[1]>=582,"changes outside watermark")
 else if(tag==="corner") assert(bounds[0]>=676 && bounds[1]>=528 && bounds[2]<781 && bounds[3]<581,"changes outside tooltip")
 else assert.fail("unexpected change at "+tag)
}
})().catch(e=>{console.error(e);process.exitCode=1})
