/* A person on the stage is a whole painting (December 24th, 2026). This test used to ask only that no
 * triangle of a warped face mesh folded over, and it passed while a split lip, mismatched eyes, smeared
 * blinks and a stretched jacket shipped and a viewer asked if the AI was possessed. Not folded is not
 * undistorted. It now asks for the thing itself: for every painting in the library, under every cue the
 * shot plan can name, what is drawn is that one painting, once, moved, turned and scaled as a whole, with
 * every distance inside it kept in proportion. Any warp, blend, borrowed feature or bent arm fails here. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
const engine=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const folder=fs.mkdtempSync(path.join(engine,'.face-integrity-test-'));
try{
 const outfile=path.join(folder,'probe.cjs');
 await build({stdin:{contents:"export * from './src/stage/puppet'; export {perform,MAX_LEAN} from './src/stage/perform'; export {paintingAt} from './src/stage/coverage';",
  resolveDir:engine,loader:'tsx'},outfile,bundle:true,platform:'node',format:'cjs',packages:'external',logLevel:'silent',
  loader:{'.json':'json'}});
 const api=createRequire(import.meta.url)(outfile);
 const LM=JSON.parse(fs.readFileSync(path.join(engine,'src/stage/landmarks.json'),'utf8'));
 const ids=Object.keys(LM.pieces);
 assert.ok(ids.length>0,'no pieces in the library');
 // every verb the planner accepts, read from the planner itself
 const plan=fs.readFileSync(path.join(engine,'../scripts/shot_plan.py'),'utf8');
 const acts=[...plan.match(/^ACTS = \(([\s\S]*?)\)/m)[1].matchAll(/"([^"]+)"/g)].map((m)=>m[1]);
 assert.ok(acts.length>10,'could not read ACTS from scripts/shot_plan.py');
 const verbs=[...acts,...api.EXPRESSIONS.map((e)=>`expr:${e}`),'look:left','look:down'];

 let frames=0;
 for(const id of ids){
  const rig=api.buildRig(id);
  const probe=[[0,0],[rig.W,0],[rig.W,rig.H],[0,rig.H],rig.nose,[rig.W*0.3,rig.H*0.6]];
  if(rig.face)for(const i of [33,263,61,291,152])probe.push([rig.face[i*3],rig.face[i*3+1]]);
  for(const verb of verbs)for(const flip of [false,true])for(let t=0.6;t<2.4;t+=0.1){
   const c=api.perform({char:rig.char,cues:[{t:1,do:verb},{t:1.1,do:'nod'}],facing:1,flip},t);
   assert.ok(Math.abs(c.lean)<=api.MAX_LEAN+1e-9,`${id} ${verb}: leans ${c.lean} degrees`);
   const calls=api.drawPuppet(rig,c,(x,y)=>[x,y],(src)=>({src}),{tint:[1,1,1],wrap:[0,0,0,0],blur:0});
   assert.equal(calls.length,1,`${id} ${verb}: ${calls.length} layers drawn, a person is one painting`);
   assert.equal(calls[0].tex.src,rig.src,`${id} ${verb}: draws ${calls[0].tex.src}`);
   assert.equal(calls[0].pos.length,8,`${id} ${verb}: a painting is drawn on one rectangle, not a mesh`);
   // the same scale between every pair of points: nothing inside the person stretches
   const at=probe.map(([x,y])=>api.carry(rig,c,x,y));
   for(let a=0;a<probe.length;a++)for(let b=a+1;b<probe.length;b++){
    const was=Math.hypot(probe[a][0]-probe[b][0],probe[a][1]-probe[b][1]);
    if(was<4)continue;
    const now=Math.hypot(at[a][0]-at[b][0],at[a][1]-at[b][1]);
    assert.ok(Math.abs(now/was-c.scale)<1e-6,`${id} ${verb} at ${t.toFixed(1)} s: stretched ${(100*(now/was/c.scale-1)).toFixed(3)}%`);
   }
   // and the rectangle drawn is that same carry
   for(let k=0;k<4;k++)assert.ok(Math.hypot(calls[0].pos[k*2]-at[k][0],calls[0].pos[k*2+1]-at[k][1])<0.01,`${id} ${verb}: drawn off its carry`);
   frames++;
  }
 }

 // a change of painting lands on the word, is a painting that exists, and never pops at a cut's edge
 const shot={t0:10,t1:13};
 const who={char:'rep-wright',pose:'stand',cues:[{t:11.5,do:'explain'}]};
 assert.equal(api.paintingAt(who,'medium',true,shot,11.4),'rep-wright--stand');
 assert.equal(api.paintingAt(who,'medium',true,shot,11.5),'rep-wright--present');
 assert.equal(api.paintingAt(who,'medium',true,shot,12.9),'rep-wright--present');
 assert.equal(api.paintingAt({...who,cues:[{t:12.9,do:'explain'}]},'medium',true,shot,12.95),'rep-wright--stand');
 assert.equal(api.paintingAt({...who,cues:[{t:10.1,do:'explain'}]},'medium',true,shot),'rep-wright--present');
 assert.equal(api.paintingAt({...who,cues:[{t:11,do:'expr:worried'}]},'close',true,shot,11.2),'rep-wright--face-worried');
 console.log(`face integrity: ${ids.length} paintings, ${frames} frames, each one whole painting with nothing stretched`);
}finally{fs.rmSync(folder,{recursive:true,force:true});}
