import * as THREE from 'three';

export function makeTexture(kind,anisotropy=1){
  const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');
  if(kind==='wall'){
    g.fillStyle='#555f42';g.fillRect(0,0,128,128);
    for(let y=0;y<128;y+=32){g.fillStyle=y%64?'#626b4b':'#4b563c';g.fillRect(0,y,128,29);g.fillStyle='#343d2e';g.fillRect(0,y+29,128,3);}
    for(let y=0;y<128;y+=32){for(let x=(y%64?0:32);x<128;x+=64){g.fillStyle='#3c4631';g.fillRect(x,y,3,32);}}
    for(let i=0;i<170;i++){const v=Math.random()*40;g.fillStyle=`rgba(${v|0},${(v+8)|0},${v|0},.15)`;g.fillRect(Math.random()*128,Math.random()*128,1+Math.random()*5,1+Math.random()*4);}
  }else{
    g.fillStyle='#242b1e';g.fillRect(0,0,128,128);g.strokeStyle='#333b2a';g.lineWidth=2;for(let x=0;x<128;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,128);g.stroke();}for(let y=0;y<128;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(128,y);g.stroke();}
    g.fillStyle='#586142';for(let x=6;x<128;x+=32)for(let y=6;y<128;y+=32)g.fillRect(x,y,3,3);
  }
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=anisotropy;t.wrapS=t.wrapT=THREE.RepeatWrapping;const repeat=kind==='wall'?2:5;t.repeat.set(repeat,repeat);
  return t;
}
