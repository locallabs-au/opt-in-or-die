import * as THREE from 'three';
import { DISCOVERIES, SHOP_ITEMS, COMMUTE_STOPS, PLAYER_START } from './world.js';

const signData = [
  {cell:[6,3],brand:'MALLOW',tag:'MEMORY PLAN AVAILABLE'},
  {cell:[4,5],brand:'VANTA',tag:'YOUR PLAN, YOUR WAY'},
  {cell:[8,7],brand:'HUMAN™',tag:'CHECK IN HERE'},
  {cell:[4,9],brand:'NORTHSTAR',tag:'ROUTE GUIDANCE INSIDE'},
  {cell:[9,11],brand:'LUMA+',tag:'WELLNESS PLAN AVAILABLE'},
  {cell:[7,13],brand:'CORE PAY',tag:'PAYMENTS ACCEPTED HERE'}
];
const wallBrands=['MALLOW™','LifePlus™','PayPath™','HomeHub™','MetaMall™','CookieCorp™','VANTA','NORTHSTAR','Luma+','CorePay™','SOUL / SAFE','goodfriend.exe'];
const earlyCopy=['A MORE PERSONAL YOU.','SHARE MORE. LIVE BETTER.','GET PAID FASTER.','FIND YOUR WAY HOME.','COOKIES INCLUDED.','YOUR FUTURE, ON FILE.','A BETTER PROFILE AWAITS.'];
const lateCopy=['THE MALL IS OPEN LATE.','YOUR PREFERENCES ARE SHOWING.','NOW AVAILABLE IN YOUR AREA.','YOU HAVE SHOPPED HERE BEFORE.','HOME IS SPONSORED.','PAY TO KEEP YOUR ACCOUNT.','THE OTHER AISLE IS OPEN.','YOUR SEAT IS RESERVED.'];

function fitLines(ctx,text,maxWidth,maxLines){
  const words=text.split(/\s+/);const lines=[];let line='';
  for(const word of words){const next=line?`${line} ${word}`:word;if(ctx.measureText(next).width>maxWidth&&line){lines.push(line);line=word}else line=next;}
  if(line)lines.push(line);
  if(lines.length>maxLines){lines.length=maxLines;let last=lines[maxLines-1];while(last&&ctx.measureText(`${last}…`).width>maxWidth)last=last.slice(0,-1);lines[maxLines-1]=`${last.trim()}…`;}
  return lines;
}

function canvasTexture(draw,w=256,h=128){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;return t;}
function findWall(maze,x,z){for(const [dx,dz,ry] of [[0,-1,0],[0,1,Math.PI],[-1,0,Math.PI/2],[1,0,-Math.PI/2]])if(maze[z+dz]?.[x+dx]==='#')return[dx,dz,ry];return[0,-1,0];}
function labelTexture(title,sub,bg='#11170f',accent='#e1c66e'){return canvasTexture((g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=accent;g.lineWidth=5;g.strokeRect(4,4,w-8,h-8);g.fillStyle=accent;g.textAlign='center';g.font='bold 26px monospace';g.fillText(title,w/2,43,w-20);g.fillStyle='#d4d1b8';g.font='13px monospace';g.fillText(sub,w/2,72,w-20);},240,88);}
function makeAdTexture(brand,line,color,style,deep){return canvasTexture((g,w,h)=>{
  const dark=style===1?'#111121':deep?'#26111d':'#121a16';g.fillStyle=dark;g.fillRect(0,0,w,h);g.fillStyle=color;g.globalAlpha=.9;g.fillRect(0,0,style===2?w:Math.floor(w*.12),h);g.globalAlpha=1;
  g.strokeStyle=color;g.lineWidth=4;g.strokeRect(3,3,w-6,h-6);
  // Reserve the right column for the mascot so copy can never run underneath it.
  if(style===0||deep){const cx=w*.79,cy=h*.51,r=h*.27;g.fillStyle=deep?'#ef7654':'#edcf74';g.beginPath();g.arc(cx,cy,r,0,Math.PI*2);g.fill();g.fillStyle='#18201b';g.beginPath();g.arc(cx-r*.3,cy-r*.1,2.5,0,Math.PI*2);g.arc(cx+r*.3,cy-r*.1,2.5,0,Math.PI*2);g.fill();g.strokeStyle='#823e3a';g.lineWidth=2;g.beginPath();g.arc(cx,cy+r*.12,r*.28,.15,Math.PI-.15);g.stroke();}
  g.textAlign='left';g.fillStyle='#f5edca';g.font='bold 15px monospace';g.fillText(brand,12,21, w-42);
  const copyWidth=(style===0||deep)?w*.61:style===2?w*.56:w-40;g.fillStyle=deep?'#ffad6d':'#f2dc84';g.font=`bold ${style===2?15:16}px monospace`;const lines=fitLines(g,line,copyWidth,2);lines.forEach((row,i)=>g.fillText(row,12,55+i*18,copyWidth));
  g.fillStyle=deep?'#df8e85':'#c4d59d';g.font='9px monospace';g.fillText(deep?'AVAILABLE NEAR YOU':'PERSONALIZED FOR YOU',12,h-10,style===2?w*.56:w-48);
  if(style===1){g.fillStyle=color;g.fillRect(w-28,6,22,17);g.fillStyle='#120f18';g.font='bold 12px monospace';g.textAlign='center';g.fillText('X',w-17,19)}
  if(style===2){g.fillStyle='#0b0b0b';g.fillRect(w*.64,h*.72,w*.31,h*.2);g.fillStyle='#fff0b2';g.font='bold 9px monospace';g.textAlign='center';g.fillText('ACCEPT ALL',w*.795,h*.855)}
},192,112);}

export function buildEnvironment(scene,maze,cell){
  const lights=[];
  const wallAds=[],adDescriptors=[];let adNumber=0;
  for(let z=1;z<maze.length-1;z++)for(let x=1;x<maze[z].length-1;x++)if(maze[z][x]==='#'){
    const depth=Math.hypot(x-PLAYER_START[0],z-PLAYER_START[1]),density=depth<5?.36:depth<9?.68:.91;
    for(const [dx,dz,rotation] of [[0,-1,Math.PI],[0,1,0],[-1,0,-Math.PI/2],[1,0,Math.PI/2]]){
      if(adDescriptors.length>=100||maze[z+dz]?.[x+dx]!=='.'||Math.random()>density)continue;
      const brandIndex=(adNumber*7+Math.floor(Math.random()*wallBrands.length))%wallBrands.length,brand=wallBrands[brandIndex],copyPool=depth>9?lateCopy:earlyCopy,line=copyPool[(adNumber*3+Math.floor(Math.random()*copyPool.length))%copyPool.length];
      const style=brandIndex%3,color=['#d54c99','#55b9d1','#e0ae40','#76bd76','#a771d0','#d75a42'][brandIndex%6],deep=depth>9;
      const width=style===2?3.35:2.95,height=style===1?2.25:style===2?1.35:1.75,y=style===1?2.15:2.42;
      adDescriptors.push({brand,brandIndex,deep,line,color,style,width,height,y,x,z,dx,dz,rotation});
      adNumber++;
    }
  }
  // Reuse a small texture/material palette and instance matching posters into a few draw calls.
  const adBatches=new Map(),adTextures=new Map(),adMaterials=new Map(),adGeo=new THREE.PlaneGeometry(1,1),dummy=new THREE.Object3D();
  for(const ad of adDescriptors){const key=`${ad.brandIndex}:${ad.deep?1:0}`;if(!adBatches.has(key))adBatches.set(key,[]);adBatches.get(key).push(ad);if(!adTextures.has(key)){const tex=makeAdTexture(ad.brand,ad.line,ad.color,ad.style,ad.deep);adTextures.set(key,tex);adMaterials.set(key,new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,toneMapped:false}));}}
  for(const [key,items] of adBatches){const batch=new THREE.InstancedMesh(adGeo,adMaterials.get(key),items.length);items.forEach((ad,index)=>{const wx=ad.x*cell+cell/2,wz=ad.z*cell+cell/2;dummy.position.set(wx+ad.dx*(cell/2+.035),ad.y,wz+ad.dz*(cell/2+.035));dummy.rotation.set(0,ad.rotation,0);dummy.scale.set(ad.width,ad.height,1);dummy.updateMatrix();batch.setMatrixAt(index,dummy.matrix);});batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();scene.add(batch);}
  for(const d of signData){const [x,z]=d.cell;if(maze[z]?.[x]!=='.')continue;const [dx,dz,ry]=findWall(maze,x,z);const tex=canvasTexture((g,w,h)=>{g.fillStyle='#11170f';g.fillRect(0,0,w,h);g.fillStyle='#6b794d';g.fillRect(4,4,w-8,h-8);g.fillStyle='#12170e';g.fillRect(8,8,w-16,h-16);g.fillStyle='#d1d889';g.textAlign='center';g.font='bold 29px monospace';g.fillText(d.brand,w/2,54);g.fillStyle='#a09e72';g.font='13px monospace';g.fillText(d.tag,w/2,86);g.fillStyle='#8c422d';g.fillRect(w/2-4,102,8,8);});const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.9,.92),new THREE.MeshBasicMaterial({map:tex}));sign.position.set(x*cell+cell/2+dx*1.42,2.72,z*cell+cell/2+dz*1.42);sign.rotation.y=ry;scene.add(sign);
    const frame=new THREE.Mesh(new THREE.BoxGeometry(2.05,1.05,.09),new THREE.MeshStandardMaterial({color:0x444b36,roughness:1}));frame.position.copy(sign.position);frame.position.add(new THREE.Vector3(dx*.07,0,dz*.07));frame.rotation.y=ry;scene.add(frame);sign.position.add(new THREE.Vector3(-dx*.07,0,-dz*.07));
  }
  // Ceiling fixtures and imperfect fluorescent pools mark junctions and make sightlines legible.
  for(let z=1;z<maze.length-1;z++)for(let x=1;x<maze[z].length-1;x++)if(maze[z][x]==='.'){
    const links=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dz])=>maze[z+dz]?.[x+dx]==='.').length;
    if(links<3||(x+z)%3!==0)continue;
    const warm=(x+z)%2===0,color=warm?0xd0a356:0xa9d477;const housing=new THREE.Mesh(new THREE.BoxGeometry(1.15,.14,.62),new THREE.MeshStandardMaterial({color:0x434b35,roughness:1}));housing.position.set(x*cell+2,3.77,z*cell+2);scene.add(housing);
    const emitter=new THREE.Mesh(new THREE.BoxGeometry(.92,.035,.38),new THREE.MeshBasicMaterial({color}));emitter.position.set(x*cell+2,3.68,z*cell+2);scene.add(emitter);
    if(lights.length<10){const light=new THREE.PointLight(color,links===4?2.1:1.45,9,2);light.position.set(x*cell+2,3.35,z*cell+2);scene.add(light);lights.push({light,base:light.intensity,phase:x*7+z*3});}
    if(links===4){const post=new THREE.Mesh(new THREE.OctahedronGeometry(.18,0),new THREE.MeshBasicMaterial({color:0xb8c86a}));post.position.set(x*cell+2,3.1,z*cell+2);scene.add(post);}
  }
  // An abandoned operator console, plus a corporate compliance notice nearby.
  const consoleGroup=new THREE.Group();consoleGroup.position.set(COMMUTE_STOPS[0].cell[0]*cell+2,0,COMMUTE_STOPS[0].cell[1]*cell+2);scene.add(consoleGroup);
  const cabinet=new THREE.Mesh(new THREE.BoxGeometry(1.15,1.25,.55),new THREE.MeshStandardMaterial({color:0x363c31,roughness:1}));cabinet.position.y=.68;consoleGroup.add(cabinet);
  const screenTex=canvasTexture((g,w,h)=>{g.fillStyle='#050a05';g.fillRect(0,0,w,h);g.fillStyle='#8dc164';g.font='bold 17px monospace';g.fillText('USER 04: EXIT DENIED',8,25);g.fillText('USER 05: OPTED OUT',8,49);g.fillStyle='#b34d34';g.fillText('USER 05: RETAINED',8,76);g.fillStyle='#818b69';g.font='12px monospace';g.fillText('LAST INPUT: PLEASE STOP',8,104);});const screen=new THREE.Mesh(new THREE.PlaneGeometry(.92,.53),new THREE.MeshBasicMaterial({map:screenTex}));screen.position.set(0,1.2,-.29);consoleGroup.add(screen);
  const terminalGlow=new THREE.PointLight(0x80b753,.5,3);terminalGlow.position.set(0,1.5,-.45);consoleGroup.add(terminalGlow);
  const transit=new THREE.Group();transit.position.set(COMMUTE_STOPS[1].cell[0]*cell+2,0,COMMUTE_STOPS[1].cell[1]*cell+2);scene.add(transit);
  const gateSteel=new THREE.MeshStandardMaterial({color:0x555b50,roughness:.72,metalness:.25}),gateRed=new THREE.MeshStandardMaterial({color:0x963b32,roughness:.65}),gateGreen=new THREE.MeshStandardMaterial({color:0x77c46c,emissive:0x315e2d,emissiveIntensity:.7});
  for(const side of [-1,1]){
    const post=new THREE.Mesh(new THREE.BoxGeometry(.25,2.45,.3),gateSteel);post.position.set(side*1.55,1.22,0);transit.add(post);
    const reader=new THREE.Mesh(new THREE.BoxGeometry(.34,.7,.38),gateSteel);reader.position.set(side*1.25,1.05,-.05);transit.add(reader);
    const screen=new THREE.Mesh(new THREE.BoxGeometry(.19,.12,.045),new THREE.MeshBasicMaterial({color:side<0?0x77c46c:0xd9a64d,emissive:side<0?0x315e2d:0x6d431d,emissiveIntensity:.8}));screen.position.set(side*1.25,1.28,-.27);transit.add(screen);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(.95,.07,.1),gateRed);arm.position.set(side*1.12,.98,.22);arm.rotation.y=side*.5;transit.add(arm);
    const status=new THREE.Mesh(new THREE.SphereGeometry(.1,6,5),side<0?gateGreen:new THREE.MeshBasicMaterial({color:0xc94a3b,emissive:0x6d1b16}));status.position.set(side*1.25,1.52,-.05);transit.add(status);
  }
  const gateHeader=new THREE.Mesh(new THREE.BoxGeometry(3.65,.72,.24),gateSteel);gateHeader.position.set(0,2.82,-.2);transit.add(gateHeader);
  const gateSign=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.55),new THREE.MeshBasicMaterial({map:labelTexture('TRANSIT GATE','TAP CARD  ·  ONE WAY')}));gateSign.position.set(0,2.83,-.335);transit.add(gateSign);
  const gateMat=new THREE.Mesh(new THREE.PlaneGeometry(2.7,1.15),new THREE.MeshBasicMaterial({color:0x323b2d}));gateMat.rotation.x=-Math.PI/2;gateMat.position.set(0,.015,.72);transit.add(gateMat);
  for(let i=-2;i<=2;i++){const stripe=new THREE.Mesh(new THREE.BoxGeometry(.04,.012,1.08),new THREE.MeshBasicMaterial({color:i===0?0x8bc778:0x78805c}));stripe.position.set(i*.42,.025,.72);transit.add(stripe)}
  const gateLight=new THREE.PointLight(0xd5a345,.7,4);gateLight.position.set(0,2.2,-.15);transit.add(gateLight);
  const noodleCell=SHOP_ITEMS.find(item=>item.id==='noodles').cell;
  const noodleShop=new THREE.Group();noodleShop.position.set(noodleCell[0]*cell+3,0,noodleCell[1]*cell+2);noodleShop.rotation.y=Math.PI/2;scene.add(noodleShop);
  const stallFrame=new THREE.MeshStandardMaterial({color:0x542d26,roughness:.85}),stallTrim=new THREE.MeshStandardMaterial({color:0xb94a32,roughness:.72,emissive:0x45190f,emissiveIntensity:.22});
  const counter=new THREE.Mesh(new THREE.BoxGeometry(3.05,.82,.72),stallFrame);counter.position.set(0,.57,.42);noodleShop.add(counter);
  const counterTop=new THREE.Mesh(new THREE.BoxGeometry(3.18,.12,.82),new THREE.MeshStandardMaterial({color:0xb38d58,roughness:.72}));counterTop.position.set(0,1.04,.42);noodleShop.add(counterTop);
  const awning=new THREE.Mesh(new THREE.BoxGeometry(3.5,.2,1.15),stallTrim);awning.position.set(0,2.55,-.45);noodleShop.add(awning);
  for(const side of [-1,1]){const support=new THREE.Mesh(new THREE.BoxGeometry(.13,2,.14),gateSteel);support.position.set(side*1.58,1.55,-.65);noodleShop.add(support);}
  const stallSign=new THREE.Mesh(new THREE.PlaneGeometry(3.05,.68),new THREE.MeshBasicMaterial({map:labelTexture('NOODLES','SOUP  ·  HOT WATER  ·  CASH ONLY','#28130f','#efb64b')}));stallSign.position.set(0,2.05,-1.13);noodleShop.add(stallSign);
  const menu=new THREE.Mesh(new THREE.PlaneGeometry(.88,.78),new THREE.MeshBasicMaterial({map:canvasTexture((g,w,h)=>{g.fillStyle='#10130e';g.fillRect(0,0,w,h);g.fillStyle='#e5cb78';g.font='bold 16px monospace';g.fillText('MENU',8,21);g.fillStyle='#cfc9a4';g.font='12px monospace';g.fillText('SOUP  $2',8,43);g.fillText('ADD EGG +50¢',8,62);},120,84)}));menu.position.set(1.04,1.58,-.72);noodleShop.add(menu);
  const soupGlow=new THREE.PointLight(0xdba65b,.55,3);soupGlow.position.set(0,1.8,-.35);noodleShop.add(soupGlow);
  const milkCell=SHOP_ITEMS.find(item=>item.id==='milk').cell;const cooler=new THREE.Group();cooler.position.set(milkCell[0]*cell+2,0,milkCell[1]*cell+2);cooler.rotation.y=-Math.PI/2;scene.add(cooler);
  const coolerBody=new THREE.Mesh(new THREE.BoxGeometry(.95,1.7,.6),new THREE.MeshStandardMaterial({color:0x45545a,roughness:.7,metalness:.12}));coolerBody.position.set(.78,.88,-.65);cooler.add(coolerBody);
  const coolerDoor=new THREE.Mesh(new THREE.BoxGeometry(.72,1.24,.035),new THREE.MeshStandardMaterial({color:0x243640,roughness:.35,metalness:.2,transparent:true,opacity:.8}));coolerDoor.position.set(.78,.92,-.97);cooler.add(coolerDoor);
  const coldSign=new THREE.Mesh(new THREE.PlaneGeometry(.72,.35),new THREE.MeshBasicMaterial({map:labelTexture('COLD','MILK / WATER','#10202a','#9ed9df')}));coldSign.position.set(.78,1.65,-.995);cooler.add(coldSign);
  const paypath=new THREE.Group();paypath.position.set(COMMUTE_STOPS[2].cell[0]*cell+2,0,COMMUTE_STOPS[2].cell[1]*cell+2);scene.add(paypath);const kiosk=new THREE.Mesh(new THREE.BoxGeometry(1.1,1.8,.65),new THREE.MeshStandardMaterial({color:0x453742,roughness:.7}));kiosk.position.y=.9;paypath.add(kiosk);const payScreen=new THREE.Mesh(new THREE.PlaneGeometry(.87,.62),new THREE.MeshBasicMaterial({map:canvasTexture((g,w,h)=>{g.fillStyle='#07140e';g.fillRect(0,0,w,h);g.fillStyle='#a1e28f';g.font='bold 17px monospace';g.fillText('PAYPATH™',8,25);g.fillStyle='#e4cd76';g.font='13px monospace';g.fillText('PAYCHECK READY',8,47);g.fillStyle='#d25742';g.fillText('TAP TO CLAIM',8,68);})}));payScreen.position.set(0,1.3,-.34);paypath.add(payScreen);const cashSlot=new THREE.Mesh(new THREE.BoxGeometry(.62,.12,.045),new THREE.MeshBasicMaterial({color:0x090c09}));cashSlot.position.set(0,.64,-.34);paypath.add(cashSlot);const keypadMat=new THREE.MeshStandardMaterial({color:0x232923,roughness:.65});for(let row=0;row<3;row++)for(let col=0;col<3;col++){const key=new THREE.Mesh(new THREE.BoxGeometry(.1,.08,.035),row===0&&col===0?new THREE.MeshBasicMaterial({color:0xb1d777}):keypadMat);key.position.set(.39+col*.13,.94-row*.13,-.35);paypath.add(key)}const payLight=new THREE.PointLight(0x77cf7b,1,4);payLight.position.set(0,1.5,-.55);paypath.add(payLight);
  const shopItems=SHOP_ITEMS.map((item,index)=>{const group=new THREE.Group();const merchandiseOffset=index===0?[-.55,0,1.0]:[1.42,0,.42];group.position.set(item.cell[0]*cell+2+merchandiseOffset[0],0,item.cell[1]*cell+2+merchandiseOffset[2]);group.rotation.y=index===0?-Math.PI/2:Math.PI/2;item.baseYaw=group.rotation.y;scene.add(group);if(index===0){const carton=new THREE.Mesh(new THREE.BoxGeometry(.62,.92,.48),new THREE.MeshStandardMaterial({color:0xd8d3b9,roughness:.8}));carton.position.y=.55;group.add(carton);const label=new THREE.Mesh(new THREE.PlaneGeometry(.5,.5),new THREE.MeshBasicMaterial({map:canvasTexture((g,w,h)=>{g.fillStyle='#263a48';g.fillRect(0,0,w,h);g.fillStyle='#e9e1c8';g.font='bold 17px monospace';g.fillText('MILK™',8,31);g.font='10px monospace';g.fillText('TRACE MINERALS',7,47);})}));label.position.set(0,.57,-.245);group.add(label);}else{const cup=new THREE.Mesh(new THREE.CylinderGeometry(.28,.38,.7,6),new THREE.MeshStandardMaterial({color:0xc43e36,roughness:.65}));cup.position.y=1.42;group.add(cup);const label=new THREE.Mesh(new THREE.PlaneGeometry(.48,.34),new THREE.MeshBasicMaterial({map:canvasTexture((g,w,h)=>{g.fillStyle='#e7d276';g.fillRect(0,0,w,h);g.fillStyle='#51231c';g.font='bold 13px monospace';g.fillText('NOODLES',5,23);})}));label.position.set(0,1.42,-.3);group.add(label);}const marker=new THREE.PointLight(index?0xd58c43:0xcde58e,.9,3);marker.position.y=1.1;group.add(marker);item.mesh=group;return item;});
  const warningTex=canvasTexture((g,w,h)=>{g.fillStyle='#28110d';g.fillRect(0,0,w,h);g.strokeStyle='#d45d38';g.lineWidth=6;g.strokeRect(4,4,w-8,h-8);g.textAlign='center';g.fillStyle='#e2744a';g.font='bold 26px monospace';g.fillText('DO NOT FOLLOW IT',w/2,53);g.fillStyle='#c5b987';g.font='14px monospace';g.fillText('IT HAS NO OPT-OUT',w/2,84);},220,100);const warning=new THREE.Mesh(new THREE.PlaneGeometry(1.55,.7),new THREE.MeshBasicMaterial({map:warningTex}));warning.position.set(9*cell+2,2.15,9*cell+1.7);scene.add(warning);
  // Past the backbone, the network grows a false shopping district: arches, portals, and mascot-like sentries.
  const mallArch=(x,z,brand,color)=>{const group=new THREE.Group();group.position.set(x*cell+2,0,z*cell+2);scene.add(group);const trim=new THREE.MeshStandardMaterial({color,roughness:.65,emissive:color,emissiveIntensity:.16});for(const side of [-1,1]){const post=new THREE.Mesh(new THREE.BoxGeometry(.32,3.25,.38),trim);post.position.set(side*1.72,1.62,0);group.add(post);}const lintel=new THREE.Mesh(new THREE.BoxGeometry(3.9,.32,.42),trim);lintel.position.y=3.22;group.add(lintel);const tex=canvasTexture((g,w,h)=>{g.fillStyle='#130f17';g.fillRect(0,0,w,h);g.fillStyle='#eee2a0';g.textAlign='center';g.font='bold 25px monospace';g.fillText(brand,w/2,49);g.fillStyle='#b7a581';g.font='12px monospace';g.fillText('NOW OPEN / ALWAYS OPEN',w/2,77);});const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.8,.9),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));sign.position.set(0,2.83,.23);group.add(sign);return group;};
  const arches=[mallArch(11,11,'MALL OF YOU',0x9a3c54),mallArch(13,13,'LOYALTY DISTRICT',0x794a93)];
  const discoveries=DISCOVERIES.map((item,index)=>{const group=new THREE.Group();group.position.set(item.cell[0]*cell+2,0,item.cell[1]*cell+2);scene.add(group);const metal=new THREE.MeshStandardMaterial({color:0x505443,roughness:1,flatShading:true});
    if(index===0){const desk=new THREE.Mesh(new THREE.BoxGeometry(1.2,.75,.55),metal);desk.position.y=.42;group.add(desk);const screen=new THREE.Mesh(new THREE.BoxGeometry(.9,.68,.1),new THREE.MeshBasicMaterial({color:0x12231a,emissive:0x1d7946,emissiveIntensity:.5}));screen.position.set(0,1.08,-.25);group.add(screen);}
    else if(index===1){for(const side of [-1,1]){const pillar=new THREE.Mesh(new THREE.BoxGeometry(.5,2.4,.5),new THREE.MeshStandardMaterial({color:side<0?0x714a37:0x5c5366,roughness:1}));pillar.position.set(side*1.4,1.1,0);group.add(pillar);}const broken=new THREE.Mesh(new THREE.BoxGeometry(3,.2,.4),metal);broken.position.set(0,2.35,0);broken.rotation.z=.12;group.add(broken);}
    else if(index===2){const note=new THREE.Mesh(new THREE.PlaneGeometry(1.25,.8),new THREE.MeshBasicMaterial({map:canvasTexture((g,w,h)=>{g.fillStyle='#0c1311';g.fillRect(0,0,w,h);g.strokeStyle='#77dc94';g.strokeRect(3,3,w-6,h-6);g.fillStyle='#bbdfad';g.font='15px monospace';g.fillText('CACHE 07',10,25);g.fillText('READ ME',10,49);g.fillText('♥ 1,000*',10,72);})}));note.position.y=1.7;group.add(note);}
    else {const seat=new THREE.Mesh(new THREE.BoxGeometry(.85,.18,.8),new THREE.MeshStandardMaterial({color:0x693e68,roughness:.8}));seat.position.y=.65;group.add(seat);for(const side of [-1,1]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.12,.65,.12),metal);leg.position.set(side*.3,.3,0);group.add(leg);}const mascot=new THREE.Mesh(new THREE.IcosahedronGeometry(.45,0),new THREE.MeshBasicMaterial({color:0xd08939,emissive:0x8f4d22,emissiveIntensity:.4}));mascot.position.set(0,1.5,0);group.add(mascot);}
    const marker=new THREE.Mesh(new THREE.OctahedronGeometry(.14,0),new THREE.MeshBasicMaterial({color:index===3?0xe3a443:0x9ae78c,emissive:index===3?0xe3a443:0x9ae78c,emissiveIntensity:.45}));marker.position.y=2.25;group.add(marker);item.mesh=group;return item;
  });
  let district=0;
  return {discoveries,shopItems,wallAdCount:adNumber,update(t){for(const {light,base,phase} of lights){light.intensity=base*(.9+.1*Math.sin(t*1.8+phase));}for(const {glow,base,phase} of wallAds)glow.intensity=base*(.9+Math.sin(t*1.1+phase)*.08);terminalGlow.intensity=.35+Math.max(0,Math.sin(t*1.1))*.35;for(const d of discoveries)if(!d.found)d.mesh.rotation.y=Math.sin(t*.5+d.cell[0])*.06;for(const item of shopItems)if(item.mesh.visible)item.mesh.rotation.y=item.baseYaw+Math.sin(t*.8+item.cell[0])*.12;},setDistrict(level){district=level;for(const arch of arches){arch.visible=level>0;}for(const {light,base} of lights)light.intensity=base*(level===0?.85:level===1?.95:1.05);return district;}};
}
