'use strict';
// Lightweight world-space, camera-following snowfall. No assets or collision changes.
const winterSnow=(()=>{
  const count=1100, radius=28, below=10, above=22;
  const positions=new Float32Array(count*3),speed=new Float32Array(count),phase=new Float32Array(count);
  const geometry=new T3.BufferGeometry();
  const attribute=new T3.BufferAttribute(positions,3).setUsage(T3.DynamicDrawUsage);
  geometry.setAttribute('position',attribute);
  const texture=canvasTex(32,32,g=>{
    const gradient=g.createRadialGradient(16,16,0,16,16,15);
    gradient.addColorStop(0,'rgba(255,255,255,1)');
    gradient.addColorStop(.55,'rgba(250,253,255,.88)');
    gradient.addColorStop(.78,'rgba(212,230,247,.4)');
    gradient.addColorStop(1,'rgba(212,230,247,0)');
    g.fillStyle=gradient;g.fillRect(0,0,32,32);
  });
  const material=new T3.PointsMaterial({color:0xffffff,size:.18,map:texture,transparent:true,opacity:.84,depthWrite:false,depthTest:true,alphaTest:.035,sizeAttenuation:true});
  const flakes=new T3.Points(geometry,material);
  flakes.name='Winter snowfall';flakes.frustumCulled=false;flakes.visible=false;scene.add(flakes);
  for(let i=0;i<count;i++){speed[i]=.65+Math.random()*.85;phase[i]=Math.random()*Math.PI*2}
  let active=false;
  const wrap=(v,lo,span)=>lo+((v-lo)%span+span)%span;
  function update(dt,t,center,outdoor){
    flakes.visible=outdoor;
    if(!outdoor){active=false;return}
    const x0=center.x-radius,y0=center.y-below,z0=center.z-radius;
    if(!active){
      for(let i=0;i<count;i++){
        const j=i*3;
        positions[j]=x0+Math.random()*radius*2;
        positions[j+1]=y0+Math.random()*(below+above);
        positions[j+2]=z0+Math.random()*radius*2;
      }
      active=true;
    }else{
      for(let i=0;i<count;i++){
        const j=i*3,a=phase[i]+t*.8;
        positions[j]=wrap(positions[j]+(.24+Math.sin(a)*.38)*dt,x0,2*radius);
        positions[j+1]=wrap(positions[j+1]-speed[i]*dt,y0,below+above);
        positions[j+2]=wrap(positions[j+2]+Math.cos(a*.9)*.24*dt,z0,2*radius);
      }
    }
    attribute.needsUpdate=true;
  }
  return {update};
})();
