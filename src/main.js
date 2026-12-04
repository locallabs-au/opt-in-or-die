import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import './style.css';
import { MAZE, CELL, WORLD, PLAYER_START, EXIT, COMMUTE_STOPS, cellOpen, worldAt } from './world.js';
import { generateAdEvent } from './ads.js';
import { Auditor } from './auditor.js';
import { makeTexture } from './textures.js';
import { GameUI } from './ui.js';
import { buildEnvironment } from './environment.js';
import { AudioBed } from './audio.js';
import './overrides.css';
import './touch.css';

const ui = new GameUI();
window.__maze = MAZE;
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
const renderScale=Math.min(devicePixelRatio,1.5);renderer.setPixelRatio(renderScale); renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = false; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.domElement.id = 'view'; document.querySelector('#game').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x090d09); scene.fog = new THREE.Fog(0x090d09, 9, 39);
const fovFor=aspect=>aspect<1?Math.min(90,2*Math.atan(Math.tan(THREE.MathUtils.degToRad(27.5))/aspect)*180/Math.PI):74;
const camera = new THREE.PerspectiveCamera(fovFor(innerWidth/innerHeight), innerWidth / innerHeight, .12, 42); camera.rotation.order = 'YXZ';
const clock = new THREE.Clock();
scene.add(new THREE.HemisphereLight(0xa3b67a, 0x21170e, 1.25));
const ambient = new THREE.AmbientLight(0x82935a, .48); scene.add(ambient);
const fill = new THREE.DirectionalLight(0xa5ac75, .35); fill.position.set(1,5,-2); scene.add(fill);
const textureAnisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
const floorMat = new THREE.MeshStandardMaterial({ map: makeTexture('floor',textureAnisotropy), roughness: 1, color: 0xb5bd96 });
const wallMat = new THREE.MeshStandardMaterial({ map: makeTexture('wall',textureAnisotropy), roughness: 1, color: 0xb1b98d, flatShading: true });
const ceilMat = new THREE.MeshStandardMaterial({ color: 0x283222, flatShading: true });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(WORLD, WORLD), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.set(WORLD / 2, 0, WORLD / 2); scene.add(floor);
const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(WORLD, WORLD), ceilMat); ceiling.rotation.x = Math.PI / 2; ceiling.position.set(WORLD / 2, 4, WORLD / 2); scene.add(ceiling);
const wallGeo = new THREE.BoxGeometry(CELL, 4, CELL),wallCount=MAZE.reduce((n,row)=>n+[...row].filter(c=>c==='#').length,0),walls=new THREE.InstancedMesh(wallGeo,wallMat,wallCount),wallDummy=new THREE.Object3D(),wallTint=new THREE.Color();let wallIndex=0;
for (let z = 0; z < MAZE.length; z++) for (let x = 0; x < MAZE[z].length; x++) if (MAZE[z][x] === '#') {
  const depth=Math.hypot(x-PLAYER_START[0],z-PLAYER_START[1]),hue=depth<5?.28:depth<9?.12:.91,sat=depth<5?.22:.36,light=depth<9?.41:.34;wallTint.setHSL(hue+Math.random()*.025,sat,light+Math.random()*.055);wallDummy.position.set(x*CELL+CELL/2,2,z*CELL+CELL/2);wallDummy.updateMatrix();walls.setMatrixAt(wallIndex,wallDummy.matrix);walls.setColorAt(wallIndex,wallTint);wallIndex++;
}
walls.instanceMatrix.needsUpdate=true;if(walls.instanceColor)walls.instanceColor.needsUpdate=true;walls.computeBoundingSphere();scene.add(walls);
// Unreliable pools of fluorescent light make the architecture feel inhabited.
for (const [x, z, color] of [[6,6,0xa6d36c],[10,6,0xd6a34a],[14,8,0x89bc62],[8,12,0xc7853c],[14,14,0x91c64e]]) {
  const light = new THREE.PointLight(color, 2.5, 16, 2); light.position.set(x * CELL + 2, 3.3, z * CELL + 2); scene.add(light);
}
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));const fxaaPass=new ShaderPass(FXAAShader);fxaaPass.material.uniforms.resolution.value.set(1/(innerWidth*renderScale),1/(innerHeight*renderScale));composer.addPass(fxaaPass);composer.addPass(new OutputPass());
const environment = buildEnvironment(scene,MAZE,CELL);
const discoveries=environment.discoveries;
const audio = new AudioBed();

let nextAdAt=18+Math.random()*9,adCount=0,lastAdType='';
function openPopup(ad){
  if(modalOpen||ended)return;
  modalOpen=true;nextAdAt=Infinity;hunter.hear(player.x,player.z);document.exitPointerLock?.();
  const finish=(choice,message,traceCost=0)=>{
    hunter.recordChoice(choice);trace=Math.min(100,trace+traceCost);modalOpen=false;ui.closeAd();ui.say(message,2600);
    nextAdAt=elapsed+(adCount<3?25:32)+Math.random()*20;if(!isTouch)renderer.domElement.requestPointerLock?.();
  };
  ui.showAd(ad,{
    dismiss:()=>finish('decline','WINDOW CLOSED. THE INTERRUPTION IS RECORDED.'),
    optin:()=>finish('accept',`OFFER ACCEPTED. ${ad.brand} WILL CONTACT YOU.`,23),
    lead:()=>finish('accept',`DETAILS RECORDED FOR THIS DEMO. ${ad.brand} WILL CONTACT YOU.`,18),
    captcha:()=>finish('decline','VERIFICATION PASSED. CONTINUE.',9),
    wrong:()=>{trace=Math.min(100,trace+7);ui.say('THAT SELECTION WAS NOT ACCEPTED. TRY AGAIN.',1800);}
  });
}

// A recognizable home door marks the route end; the prize stays on its door plate.
const homeGate=new THREE.Group();homeGate.position.set(EXIT[0]*CELL+2,0,EXIT[1]*CELL+2);scene.add(homeGate);
const homeFrame=new THREE.MeshStandardMaterial({color:0x505744,roughness:.82}),homeDoorMat=new THREE.MeshStandardMaterial({color:0x24352b,roughness:.74}),doorTrim=new THREE.MeshStandardMaterial({color:0xb98a43,roughness:.62,metalness:.18});
for(const side of [-1,1]){const post=new THREE.Mesh(new THREE.BoxGeometry(.24,3.35,.32),homeFrame);post.position.set(side*1.48,1.68,0);homeGate.add(post)}
const lintel=new THREE.Mesh(new THREE.BoxGeometry(3.18,.28,.34),homeFrame);lintel.position.y=3.28;homeGate.add(lintel);
const doorLeaf=new THREE.Group();doorLeaf.position.set(1.22,0,-.12);doorLeaf.rotation.y=-.72;homeGate.add(doorLeaf);
const doorSlab=new THREE.Mesh(new THREE.BoxGeometry(1.72,3.02,.16),homeDoorMat);doorSlab.position.set(-.82,1.52,0);doorLeaf.add(doorSlab);
const doorPanel=new THREE.Mesh(new THREE.BoxGeometry(1.36,2.58,.035),new THREE.MeshStandardMaterial({color:0x304638,roughness:.8}));doorPanel.position.set(-.82,1.56,-.1);doorLeaf.add(doorPanel);
const handle=new THREE.Mesh(new THREE.SphereGeometry(.085,8,6),doorTrim);handle.position.set(-.22,1.45,-.14);doorLeaf.add(handle);
const prizeCanvas=document.createElement('canvas');prizeCanvas.width=256;prizeCanvas.height=128;const pc=prizeCanvas.getContext('2d');pc.fillStyle='#12150d';pc.fillRect(0,0,256,128);pc.strokeStyle='#c8bd6b';pc.lineWidth=5;pc.strokeRect(5,5,246,118);pc.fillStyle='#d4dc88';pc.textAlign='center';pc.font='bold 43px monospace';pc.fillText('1,000*',128,59);pc.font='13px monospace';pc.fillText('HOME ACCESS',128,91);const ptex=new THREE.CanvasTexture(prizeCanvas);ptex.magFilter=THREE.NearestFilter;const prizePlate=new THREE.Mesh(new THREE.PlaneGeometry(1.25,.62),new THREE.MeshBasicMaterial({map:ptex}));prizePlate.position.set(-.82,2.25,-.13);doorLeaf.add(prizePlate);
const homeMat=new THREE.Mesh(new THREE.PlaneGeometry(2.8,1.05),new THREE.MeshBasicMaterial({color:0x353d2c}));homeMat.rotation.x=-Math.PI/2;homeMat.position.set(0,.018,.82);homeGate.add(homeMat);
const homeLight=new THREE.PointLight(0xc6dc73,2.1,7);homeLight.position.set(0,2.5,-.2);homeGate.add(homeLight);

const player = { x: PLAYER_START[0]*CELL+CELL/2, z: PLAYER_START[1]*CELL+CELL/2, yaw: Math.PI, pitch: 0, speed: 4.4, moving: false };
camera.position.set(player.x,1.67,player.z);
const hunter = new Auditor(scene, CELL, MAZE, player, camera);
let active=false, ended=false, modalOpen=false, elapsed=0, trace=0, lastMessage=0, stepSound=0, itemsCollected=0, findsCollected=0;
const keys = new Set();
const touchMove={forward:0,side:0},touchLook={id:null,x:0,y:0};
const isTouch=matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch',isTouch);
let district=-1,nextAuditorLine=0,commuteStage=0;
const districtInfo=[
  {name:'OFFICE INTRANET // CLOCK OUT',fog:0x090d09,far:39,ambient:.48},
  {name:'TRANSIT EXCHANGE // VALIDATED ROUTE',fog:0x120d0a,far:34,ambient:.42},
  {name:'MALL // LOYALTY DISTRICT',fog:0x10090e,far:28,ambient:.35},
  {name:'RESIDENTIAL NETWORK // HOME',fog:0x10090e,far:25,ambient:.32}
];
function updateDistrict(){const [x,z]=[Math.floor(player.x/CELL),Math.floor(player.z/CELL)],depth=Math.hypot(x-PLAYER_START[0],z-PLAYER_START[1]),level=depth<4?0:depth<7?1:depth<11?2:3;if(level===district)return;district=level;const d=districtInfo[level];scene.background.set(d.fog);scene.fog.color.set(d.fog);scene.fog.far=d.far;ambient.intensity=d.ambient;environment.setDistrict(Math.min(level,2));ui.say('NETWORK LAYER // '+d.name,3600);audio.tone(level===0?330:level===1?250:170,.28,'sawtooth',.06);}
function start(){ if(active||ended)return; active=true;audio.start(); ui.startGame();if(!isTouch)renderer.domElement.requestPointerLock?.(); ui.say('SHIFT ENDED. ROUTE HOME: ASSIGNED.',3200); }
ui.onStart(start);
document.addEventListener('pointerlockchange',()=>{if(active&&!ended&&!modalOpen)ui.pause(document.pointerLockElement!==renderer.domElement)});
document.addEventListener('mousemove',e=>{if(!active||ended||modalOpen||document.pointerLockElement!==renderer.domElement)return;player.yaw-=e.movementX*.0022;player.pitch=Math.max(-1.35,Math.min(1.35,player.pitch-e.movementY*.0022));});
document.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['w','a','s','d','e','arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys.add(k);if(k==='e'&&!e.repeat)interact();});
document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
ui.onResume(()=>{if(!isTouch)renderer.domElement.requestPointerLock?.()}); ui.onRestart(()=>location.reload());
if(isTouch)setupTouch();
function setupTouch(){
  const zone=document.querySelector('#move-zone'),pad=document.querySelector('#move-pad'),thumb=pad.querySelector('i'),view=renderer.domElement,button=document.querySelector('#touch-interact');
  const stick={id:null,x:0,y:0},radius=48,deadZone=.16;
  const release=()=>{stick.id=null;touchLook.id=null;touchMove.forward=0;touchMove.side=0;thumb.style.transform='';pad.classList.remove('active');pad.style.left=pad.style.top=''};
  const steer=e=>{let x=(e.clientX-stick.x)/radius,y=(e.clientY-stick.y)/radius;const len=Math.hypot(x,y);if(len>1){x/=len;y/=len}thumb.style.transform=`translate(${x*radius}px,${y*radius}px)`;const idle=len<deadZone;touchMove.side=idle?0:x;touchMove.forward=idle?0:-y;};
  // The stick appears wherever the thumb lands, so nobody has to look for it.
  zone.addEventListener('pointerdown',e=>{if(stick.id!==null)return;e.preventDefault();stick.id=e.pointerId;stick.x=e.clientX;stick.y=e.clientY;zone.setPointerCapture(e.pointerId);const r=zone.getBoundingClientRect();pad.style.left=`${e.clientX-r.left}px`;pad.style.top=`${e.clientY-r.top}px`;pad.classList.add('active');});
  zone.addEventListener('pointermove',e=>{if(e.pointerId===stick.id)steer(e)});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(type,e=>{if(e.pointerId!==stick.id)return;stick.id=null;touchMove.forward=0;touchMove.side=0;thumb.style.transform='';pad.classList.remove('active');pad.style.left=pad.style.top='';});
  // Any drag on the game view turns the camera.
  view.addEventListener('pointerdown',e=>{if(touchLook.id!==null)return;view.setPointerCapture(e.pointerId);touchLook.id=e.pointerId;touchLook.x=e.clientX;touchLook.y=e.clientY});
  view.addEventListener('pointermove',e=>{if(touchLook.id!==e.pointerId||!active||modalOpen)return;player.yaw-=(e.clientX-touchLook.x)*.007;player.pitch=Math.max(-1.35,Math.min(1.35,player.pitch-(e.clientY-touchLook.y)*.005));touchLook.x=e.clientX;touchLook.y=e.clientY});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(type,e=>{if(e.pointerId===touchLook.id)touchLook.id=null});
  button.addEventListener('pointerdown',e=>{e.preventDefault();interact()});
  document.querySelector('.hud-left').addEventListener('click',e=>e.currentTarget.classList.toggle('expanded'));
  // A modal or app switch can swallow the finger-up event; never leave the player walking.
  ui.onControlsHidden(release);document.addEventListener('visibilitychange',()=>{if(document.hidden)release()});
}
function move(dt){
  const forward=Math.max(-1,Math.min(1,(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)+touchMove.forward)), side=Math.max(-1,Math.min(1,(keys.has('d')?1:0)-(keys.has('a')?1:0)+touchMove.side));
  const rot=(keys.has('arrowright')?1:0)-(keys.has('arrowleft')?1:0); if(rot)player.yaw-=rot*dt*1.7;
  const len=Math.hypot(forward,side)||1, dx=(-Math.sin(player.yaw)*forward+Math.cos(player.yaw)*side)/len*player.speed*dt, dz=(-Math.cos(player.yaw)*forward-Math.sin(player.yaw)*side)/len*player.speed*dt;
  player.moving=!!(forward||side); if(!player.moving)return;
  const radius=.27; const can=(x,z)=>{const tests=[[x-radius,z-radius],[x+radius,z-radius],[x-radius,z+radius],[x+radius,z+radius]];return tests.every(([a,b])=>cellOpen(MAZE,...worldAt(a,b,CELL)))};
  if(can(player.x+dx,player.z))player.x+=dx; if(can(player.x,player.z+dz))player.z+=dz;
  stepSound-=dt;if(stepSound<=0){stepSound=.43;trace=Math.min(100,trace+.24);audio.footstep(player.x,player.z);}
}
function interact(){if(!active||ended||modalOpen)return;
  const finding=discoveries.find(item=>!item.found&&Math.hypot(player.x-(item.cell[0]*CELL+2),player.z-(item.cell[1]*CELL+2))<2.6);if(finding){finding.found=true;findsCollected++;finding.mesh.visible=false;hunter.recordChoice('curious');hunter.hear(finding.cell[0]*CELL+2,finding.cell[1]*CELL+2);ui.say(finding.text,6800);audio.tone(710,.14,'triangle',.055);return;}
  const stopAt=(cell)=>Math.hypot(player.x-(cell[0]*CELL+2),player.z-(cell[1]*CELL+2))<2.8;
  if(commuteStage===0&&stopAt(COMMUTE_STOPS[0].cell)){commuteStage=1;hunter.recordChoice('curious');ui.say('CLOCK-OUT RECORDED. TRANSIT GATE IS OPEN.',3800);audio.tone(520,.16,'triangle',.05);return;}
  if(commuteStage===1&&stopAt(COMMUTE_STOPS[1].cell)){commuteStage=2;ui.say('FARE VALIDATED. CONTINUE THROUGH THE MALL.',3800);audio.tone(520,.16,'triangle',.05);return;}
  const item=environment.shopItems.find(it=>!it.collected&&Math.hypot(player.x-(it.cell[0]*CELL+2),player.z-(it.cell[1]*CELL+2))<2.5);
  if(commuteStage===2&&item){item.collected=true;itemsCollected++;item.mesh.visible=false;hunter.recordChoice('accept');trace=Math.min(100,trace+8);ui.say(`${item.name} ADDED. PURCHASE HISTORY UPDATED.`,3200);audio.tone(610,.12,'triangle',.05);if(environment.shopItems.every(it=>it.collected))ui.say('SHOPPING COMPLETE. PAYPATH™ HAS YOUR CHECK.',3200);return;}
  if(commuteStage===2&&stopAt(COMMUTE_STOPS[2].cell)&&environment.shopItems.every(it=>it.collected)){commuteStage=3;ui.say('PAYPATH™: PAYCHECK READY. COMPLETE VERIFICATION.',3600);audio.tone(470,.18,'square',.05);return;}
  if(commuteStage===3&&stopAt(COMMUTE_STOPS[2].cell)){modalOpen=true;document.exitPointerLock?.();ui.showCommuteCaptcha({success:()=>{commuteStage=4;modalOpen=false;ui.closeAd();trace=Math.min(100,trace+14);hunter.recordChoice('decline');ui.say('PAYCHECK RELEASED: 1,000*. HOME IS NOW AVAILABLE.',4200);if(!isTouch)renderer.domElement.requestPointerLock?.();},wrong:()=>{trace=Math.min(100,trace+5);ui.say('VERIFICATION FAILED. TRY AGAIN.',1800);}});return;}
  const ex=EXIT[0]*CELL+2,ez=EXIT[1]*CELL+2;if(commuteStage===4&&Math.hypot(player.x-ex,player.z-ez)<3){modalOpen=true;document.exitPointerLock?.();ui.showCommuteRating(()=>endGame(true));return;}
  ui.say('NOTHING TO INTERACT WITH HERE.',2200);
}
function updateTrace(dt){if(hunter.state==='pursuit')trace=Math.min(100,trace+dt*2.2);else if(hunter.state==='intercept')trace=Math.min(100,trace+dt*.75);else if(!player.moving)trace=Math.max(0,trace-dt*.35);ui.trace(trace);if(trace>=100&&active&&!ended){trace=58;hunter.forceAlert(8);ui.say('TRACE LIMIT REACHED. LOCATION SIGNAL SHARED.',3600);}}
function scoreNow(win=false){return Math.floor(elapsed*10)+itemsCollected*600+findsCollected*900+(commuteStage===4?1200:0)+(win?2500:0)}
function endGame(win){ended=true;active=false;modalOpen=false;document.exitPointerLock?.();if(!win)audio.captured(hunter.pos.x,hunter.pos.z);ui.closeAd();ui.end(win,elapsed,scoreNow(win),itemsCollected,findsCollected);}
let nextAnnouncement=19;const announcements=['YOUR REFUSAL HAS BEEN RECORDED.','YOUR APPEAL WAS REVIEWED. THE DECISION STANDS.','NOTICE: SOME ROUTES MAY BE CLOSED.','PRIVACY TERMS HAVE CHANGED. CONTINUED USE INDICATES ACCEPTANCE.','A PREVIOUS USER LEFT THROUGH A SERVICE DOOR.'];
function tick(){
  requestAnimationFrame(tick);
  const dt=Math.min(clock.getDelta(),.05);
  if(active&&!ended){
    elapsed+=dt;ui.points(scoreNow());
    if(!modalOpen)move(dt);
    updateDistrict();hunter.update(dt);updateTrace(dt);ui.auditorState(hunter.state);environment.update(elapsed);audio.update(elapsed,{x:player.x,z:player.z,yaw:player.yaw},{x:hunter.pos.x,z:hunter.pos.z,state:hunter.state,occluded:!hunter.lineClear});
    if(hunter.dialogueQueue.length&&elapsed>=nextAuditorLine&&performance.now()>ui.messageUntil){ui.say(hunter.dialogueQueue.shift(),3100);nextAuditorLine=elapsed+7;}
    if(!modalOpen&&document.pointerLockElement===renderer.domElement&&elapsed>=nextAdAt){const ad=generateAdEvent(lastAdType);lastAdType=ad.type;adCount++;openPopup(ad); }
    if(hunter.sawPlayer&&!hunter.revealed){hunter.revealed=true;audio.spotted(hunter.pos.x,hunter.pos.z,!hunter.lineClear);ui.say('MOTION DETECTED AHEAD.',3600);document.body.classList.add('glitch');setTimeout(()=>document.body.classList.remove('glitch'),700);}
    if(elapsed>nextAnnouncement){ui.say(announcements[Math.floor(Math.random()*announcements.length)],3400);audio.tone(440,.12,'square',.04);audio.tone(523,.19,'square',.035);nextAnnouncement=elapsed+20+Math.random()*20;}
    if(!modalOpen){const reach=r=>isTouch?r:3.6;const finding=discoveries.find(d=>!d.found&&Math.hypot(player.x-(d.cell[0]*CELL+2),player.z-(d.cell[1]*CELL+2))<reach(2.6)),shop=environment.shopItems.find(it=>!it.collected&&Math.hypot(player.x-(it.cell[0]*CELL+2),player.z-(it.cell[1]*CELL+2))<reach(2.5)),stop=COMMUTE_STOPS[Math.min(commuteStage,3)],stopNear=stop&&Math.hypot(player.x-(stop.cell[0]*CELL+2),player.z-(stop.cell[1]*CELL+2))<reach(2.8);if(shop&&commuteStage===2)ui.adPrompt(true,shop.name,'[E] PICK UP','MALL PURCHASE');else if(stopNear)ui.adPrompt(true,stop.label,'[E] INTERACT','COMMUTE CHECKPOINT');else if(finding)ui.adPrompt(true,finding.label,'[E] READ','FOUND MESSAGE');else ui.adPrompt(false);const objectives=['CLOCK OUT AT YOUR DESK','VALIDATE YOUR TRANSIT FARE','PICK UP 2 ITEMS AT THE MALL ('+environment.shopItems.filter(it=>it.collected).length+'/2)','COLLECT YOUR PAYCHECK AT PAYPATH™','FIND THE DOOR HOME · 1,000*'];ui.objective('OBJECTIVE: '+objectives[commuteStage]);ui.clock(elapsed);const targets=commuteStage===2?environment.shopItems.filter(it=>!it.collected).map(it=>({cell:it.cell,kind:'shop'})):[{cell:COMMUTE_STOPS[commuteStage===4?3:commuteStage===3?2:commuteStage].cell,kind:commuteStage===4?'home':'objective'}];ui.updateMap(player,hunter,targets);}
    camera.position.set(player.x,1.67+(player.moving?Math.sin(elapsed*13)*.035:0),player.z);camera.rotation.set(player.pitch,player.yaw,0,'YXZ');
    // A faint flicker is communicated as hostile transmission noise, not camera shake.
    if(Math.random()<.0018)document.body.classList.add('glitch');else if(Math.random()<.18)document.body.classList.remove('glitch');
    if(Math.hypot(player.x-(EXIT[0]*CELL+2),player.z-(EXIT[1]*CELL+2))<1.6&&commuteStage===4)ui.adPrompt(true,'HOME GATE','[E] ENTER HOME','FINAL CHECK');
    if(hunter.state==='caught')endGame(false);
  }
  homeLight.intensity=1.8+Math.max(0,Math.sin(clock.elapsedTime*1.4))*.45;composer.render();
}
tick();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.fov=fovFor(camera.aspect);camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);fxaaPass.material.uniforms.resolution.value.set(1/(innerWidth*renderScale),1/(innerHeight*renderScale));});
