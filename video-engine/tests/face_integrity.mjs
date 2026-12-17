/* Faces on the stage stay whole (December 17th, 2026). The December 17th film shipped with Pham's face
 * mesh tearing at 9.3, 30.9 and 36.5 s: a sliced cheek, a doubled eye, a stair-stepped hair edge. The
 * puppet now gives the face a depth field, lets the lids pull their rings, untangles any expression that
 * would fold the mesh, and drawPuppet hands every frame to governFace, which calms face and head motion
 * just enough that no skin triangle flips. This sweeps every face piece in the library through head turns,
 * blinks, every expression and an open mouth, and requires that what drawPuppet would draw never folds,
 * and that the governor keeps most of the motion. Then it replays the three December 17th frames and
 * requires that no skin triangle is dropped from them. */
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
 await build({stdin:{contents:"export * from './src/stage/puppet'; export {perform} from './src/stage/perform';",
  resolveDir:engine,loader:'tsx'},outfile,bundle:true,platform:'node',format:'cjs',packages:'external',logLevel:'silent',
  loader:{'.json':'json'}});
 const api=createRequire(import.meta.url)(outfile);
 const LM=JSON.parse(fs.readFileSync(path.join(engine,'src/stage/landmarks.json'),'utf8'));
 const ids=Object.keys(LM.pieces).filter((k)=>LM.pieces[k].face);
 assert.ok(ids.length>0,'no face pieces in the library');

 // 1. every face piece, every turn, blink, expression and mouth: what is drawn never folds
 let frames=0,governed=0,keptLow=0,worst=0;
 for(const id of ids){
  const rig=api.buildRig(id);
  for(const yaw of [-16,0,16])for(const pitch of [-8,0,8])for(const blink of [0,1])for(const e of api.EXPRESSIONS)for(const open of [0,1]){
   const c={...api.restControls(),head:{yaw,pitch,roll:2},blink,exprA:e,exprB:e,exprMix:0,open,round:open?0.4:0};
   const g=api.governFace(rig,c);frames++;
   const after=api.faceFolds(rig,g);worst=Math.max(worst,after);
   assert.ok(after<=api.FOLD_LIMIT*1.0001,`${id} yaw ${yaw} pitch ${pitch} blink ${blink} ${e} open ${open}: folds ${after} after the governor`);
   if(g!==c){governed++;if((g.faceScale??1)<0.5)keptLow++;}
  }
 }
 // the governor is a guard, not the look: most frames must play untouched, and few may lose half their motion
 assert.ok(governed/frames<0.08,`the governor touched ${(100*governed/frames).toFixed(1)}% of frames`);
 assert.ok(keptLow/frames<0.01,`${(100*keptLow/frames).toFixed(2)}% of frames lost more than half their face motion`);

 // 2. the December 17th frames that shipped torn now draw every skin triangle
 const rig=api.buildRig('commissioner-pham--device');
 const shots={
  9.3:[{t:8.95,do:'look:left'},{t:10.08,do:'nod'},{t:9.54,do:'look:down'}],
  30.9:[{t:30.67,do:'nod'},{t:32.02,do:'expr:smile'},{t:30.89,do:'look:down'},{t:31.38,do:'nod'}],
  36.5:[{t:36.23,do:'raise',hold:0.6},{t:36.58,do:'nod'}],
 };
 for(const [t,cues] of Object.entries(shots)){
  const c=api.perform({char:'commissioner-pham',says:[],cues,rest_look:-0.5,painted_yaw:rig.yaw,flip:true,expr:'neutral'},[],Number(t));
  const calls=api.drawPuppet(rig,c,(x,y)=>[-x,y],(src)=>({src}),{tint:[1,1,1],wrap:[0,0,0,0],blur:0,flip:true});
  const dropped=rig.faceDraw.skin.length/3-calls[1].index.length/3;
  assert.equal(dropped,0,`Pham at ${t} s still drops ${dropped} skin triangles`);
 }
 console.log(`face integrity: ${ids.length} pieces, ${frames} frames, ${(100*governed/frames).toFixed(1)}% governed, worst fold ${(worst*1e4).toFixed(2)}bp; December 17th frames whole`);
}finally{fs.rmSync(folder,{recursive:true,force:true});}
