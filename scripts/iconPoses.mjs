// THE UNIT IN THE ICONS: the game's own rig, in its own suit, photographed doing the thing (crouch, crawl, vault, lift, put down,
// push, throw), four turns each, colour and normals, for tools/blender/ui/itemicons.py. A dev server must be up.
//   node scripts/iconPoses.mjs http://127.0.0.1:5199
import { chromium } from 'playwright-core';
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
const O=process.env.OUT||'/tmp/iconposes/', URL_=process.argv[2]||'http://127.0.0.1:5199'; mkdirSync(O,{recursive:true});
const b=await chromium.launch({executablePath:['/opt/pw-browsers/chromium-1194/chrome-linux/chrome','/opt/pw-browsers/chromium'].find(existsSync),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:800,height:600}})).newPage(); p.setDefaultTimeout(100000); p.on('pageerror',e=>console.log('PE',e.message));
await p.goto(URL_+'/?quick&unlockall'); await p.waitForFunction(()=>window.__game?.local&&window.__game.view,null,{polling:500}); await p.waitForTimeout(1500);
const out=await p.evaluate(async()=>{
  const res=performance.getEntriesByType('resource').map(r=>r.name), three=res.find(n=>/deps\/three\.js/.test(n))||res.find(n=>/three/.test(n)&&/\.js/.test(n));
  const T=await import(three), {HumanRig}=await import('/src/entities/humanRig.ts'), {worldMaterial}=await import('/src/gfx/materials.ts'), {GLOWU}=await import('/src/gfx/postfx.ts');
  const {GLTFLoader}=await import(res.find(n=>/GLTFLoader/.test(n))??'/node_modules/three/examples/jsm/loaders/GLTFLoader.js');
  const g=window.__game, r=g.pr?.renderer??g.renderer, u=g.local, N=864, rt=new T.WebGLRenderTarget(N,N,{type:T.HalfFloatType,samples:0}), scene=new T.Scene();
  const sun=(c,k,x,y,z)=>{const l=new T.DirectionalLight(c,k);l.position.set(x,y,z);scene.add(l)}; scene.add(new T.HemisphereLight(0xe8ecf6,0x6a6460,1.15)); sun(0xffeccc,2.7,-2.2,3.6,2.6); sun(0x9ab4ff,.5,3,1.2,1.5); sun(0xffffff,1.0,1.5,2.5,-3.5);
  const load=(f)=>new Promise(ok=>new GLTFLoader().load('/models/bl/'+f+'.glb',m=>ok(m.scene),undefined,e=>{console.log('noload',f,e);ok(null)}));
  const base={speed:0,stance:'stand',full:'',action:'',actionT:0,actionDur:1,twoHanded:false,limp:0,tired:0,panic:0,cold:0,aimPitch:0,holdingLight:false,holding:false,lookYaw:0,weapon:'unarmed',fidget:false,lod:1,hasPack:true};
  const P=[['crouch',{stance:'sneak'},0.9,null],['crawl',{stance:'crawl',speed:.6},0.95,null],['vault',{full:'vault'},1.0,null],['lift',{action:'carry',holding:true},0.75,'box'],['putdown',{action:'pickup'},0.8,'floor'],['push',{action:'push',speed:.5},1.0,'drum'],['toss',{action:'throw'},0.75,null]], pics=[];
  for(const [n,inp,yaw,prop] of P){
    const rig=new HumanRig(u.app,worldMaterial({noVis:true,noFog:true,noGrid:true}),{secondary:true}); rig.setOutfit(u.rig.outfit); scene.add(rig.root); rig.root.rotation.y=yaw; const dur=n==='vault'?.6:1; let t=0; const stop=n==='toss'?.38:n==='putdown'?.5:n==='vault'?.3:.9;
    for(;t<stop;t+=1/30) rig.update(1/30,{...base,...inp,actionT:t,actionDur:dur});
    let q=null; if(prop){ q=await load(prop==='drum'?'barrel_oil':'item_toolbox_item'); if(q){ const bx=new T.Box3().setFromObject(q), s=bx.getSize(new T.Vector3()), k=(prop==='drum'?.95/s.y:prop==='box'?.5/Math.max(s.x,s.z):.5/Math.max(s.x,s.z)); q.scale.setScalar(k); const f=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw)), d=prop==='drum'?.72:prop==='box'?.42:.45, y=prop==='box'?.92:0; q.position.set(f.x*d,y-bx.min.y*k,f.z*d); q.rotation.y=yaw; scene.add(q);} }
    rig.root.updateMatrixWorld(true); const box=new T.Box3().setFromObject(rig.root); if(q) box.expandByObject(q); const c=box.getCenter(new T.Vector3()), cam=new T.OrthographicCamera(-1,1,1,-1,.1,50), el=.42; cam.position.set(c.x,c.y+Math.sin(el)*10,c.z+Math.cos(el)*10); cam.lookAt(c); cam.updateMatrixWorld(true);
    for(const f of [-1,0,1,2]){ const az=-f/16*Math.PI*2; cam.position.set(c.x+Math.sin(az)*Math.cos(el)*10,c.y+Math.sin(el)*10,c.z+Math.cos(az)*Math.cos(el)*10); cam.lookAt(c); cam.updateMatrixWorld(true);
    const inv=cam.matrixWorldInverse, v=new T.Vector3(); let mx=[1e9,1e9,-1e9,-1e9]; scene.traverse(o=>{ if(!o.isMesh||!o.visible) return; const a=o.geometry.attributes.position; for(let i=0;i<a.count;i+=2){ o.isSkinnedMesh?o.getVertexPosition(i,v):v.fromBufferAttribute(a,i); v.applyMatrix4(o.matrixWorld).applyMatrix4(inv); mx=[Math.min(mx[0],v.x),Math.min(mx[1],v.y),Math.max(mx[2],v.x),Math.max(mx[3],v.y)]; }});
    const w=Math.max(mx[2]-mx[0],mx[3]-mx[1])/2*1.03, cx=(mx[0]+mx[2])/2, cy=(mx[1]+mx[3])/2; Object.assign(cam,{left:cx-w,right:cx+w,top:cy+w,bottom:cy-w}); cam.updateProjectionMatrix();
    const shot=(mat,srgb)=>{ const o0=r.getRenderTarget(),a0=r.getClearAlpha(),c0=r.getClearColor(new T.Color()),gl=GLOWU.uGlowN.value; GLOWU.uGlowN.value=0; scene.overrideMaterial=mat; r.setRenderTarget(rt); r.setClearColor(0,0); r.clear(true,true,true); r.render(scene,cam); const h=new Uint16Array(N*N*4); r.readRenderTargetPixels(rt,0,0,N,N,h); r.setRenderTarget(o0); r.setClearColor(c0,a0); GLOWU.uGlowN.value=gl; scene.overrideMaterial=null; const px=new Uint8Array(N*N*4); for(let i=0;i<h.length;i++){ let x=T.DataUtils.fromHalfFloat(h[i]); if(i%4===3) px[i]=x>.5?255:0; else { if(srgb){ x*=.8; x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); x=x<=.0031308?x*12.92:1.055*Math.pow(x,1/2.4)-.055; } px[i]=Math.max(0,Math.min(255,Math.round(x*255))); } } let s=''; for(let i=0;i<px.length;i+=32768) s+=String.fromCharCode(...px.subarray(i,i+32768)); return btoa(s); };
    pics.push([n+'_'+(f+1),shot(null,true),shot(new T.MeshNormalMaterial({flatShading:false}),false)]); }
    scene.remove(rig.root); if(q) scene.remove(q);
  } return pics; });
for(const [n,a,m] of out){ writeFileSync(O+n+'.rgba',Buffer.from(a,'base64')); writeFileSync(O+n+'.nrm',Buffer.from(m,'base64')); } console.log(out.map(q=>q[0]).join(' ')); await b.close();
