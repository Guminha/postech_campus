'use strict';
const STATIC_MESHES=[];
function rememberStatic(start,excludeInstances=false){for(let i=start;i<scene.children.length;i++){const o=scene.children[i];if(o.isMesh&&(!excludeInstances||!o.isInstancedMesh)&&!Array.isArray(o.material)&&!o.material.transparent)STATIC_MESHES.push(o)}}
// Merge architectural props by material, preserving all collision polygons and reducing
// thousands of individual draw calls on the existing WebGL campus.
function flushStatic(){
 const groups=new Map();
 for(const o of STATIC_MESHES){if(!o.parent)continue;o.updateMatrixWorld(true);const g=o.geometry;if(!g.attributes.position||!g.attributes.normal)continue;
  const key=o.material.uuid+':'+!!g.attributes.uv;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o)}
 const v=new T3.Vector3(),n=new T3.Vector3(),normal=new T3.Matrix3();
 for(const list of groups.values()){
  if(list.length<3)continue;const first=list[0],hasUV=!!first.geometry.attributes.uv;
  let vn=0,inr=0;for(const o of list){vn+=o.geometry.attributes.position.count;inr+=o.geometry.index?.count??o.geometry.attributes.position.count}
  const positions=new Float32Array(vn*3),normals=new Float32Array(vn*3),uvs=hasUV?new Float32Array(vn*2):null,indices=new Uint32Array(inr);
  let offset=0,io=0;
  for(const o of list){const g=o.geometry,p=g.attributes.position,nn=g.attributes.normal,uv=g.attributes.uv;normal.getNormalMatrix(o.matrixWorld);
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);n.fromBufferAttribute(nn,i).applyMatrix3(normal).normalize();v.toArray(positions,(offset+i)*3);n.toArray(normals,(offset+i)*3);if(uv){uvs[(offset+i)*2]=uv.getX(i);uvs[(offset+i)*2+1]=uv.getY(i)}}
   if(g.index){for(let i=0;i<g.index.count;i++)indices[io++]=offset+g.index.getX(i)}else for(let i=0;i<p.count;i++)indices[io++]=offset+i;
   offset+=p.count;o.removeFromParent();
  }
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(positions,3));g.setAttribute('normal',new T3.BufferAttribute(normals,3));if(uvs)g.setAttribute('uv',new T3.BufferAttribute(uvs,2));g.setIndex(new T3.BufferAttribute(indices,1));g.computeBoundingSphere();mesh(g,first.material,0,0,0);
 }
}
