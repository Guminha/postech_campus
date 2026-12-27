'use strict';
// Zones register callbacks before scene construction. No geometry is generated during registration.
const CampusZones=(()=>{
 const zones=new Map();let sorted=null;const ordered=()=>sorted??(sorted=[...zones.values()].sort((a,b)=>a.order-b.order));
 function register(id,config){
  if(zones.has(id))throw new Error('Duplicate campus zone: '+id);
  zones.set(id,{id,order:100,...config});sorted=null;
 }
 function run(hook,...args){for(const z of ordered())z[hook]?.(...args)}
 function any(hook,...args){return ordered().some(z=>z[hook]?.(...args))}
 function first(hook,...args){for(const z of ordered()){const value=z[hook]?.(...args);if(value!==undefined&&value!==null)return value}return null}
 function last(hook,...args){let last=null;for(const z of ordered()){const value=z[hook]?.(...args);if(value!==undefined&&value!==null)last=value}return last}
 function terrain(x,z,visual=false){let y=terrainElevation(x,z);for(const zone of ordered())if(zone.terrain)y=zone.terrain(x,z,y,visual);return y}
 function interiors(){for(const z of [...ordered()].sort((a,b)=>(a.interiorOrder??a.order)-(b.interiorOrder??b.order)))z.interior?.()}
 function area(p){let best=null;for(const zone of ordered()){const result=zone.area?.(p);if(result&&(!best||result.priority<best.priority))best=result}return best}
 function collect(hook,...args){return ordered().flatMap(z=>z[hook]?.(...args)??[])}
 function room(id){return ordered().map(z=>z.rooms?.[id]).find(Boolean)||null}
 return Object.freeze({register,run,any,first,last,collect,area,terrain,interiors,room,ids:()=>ordered().map(z=>z.id)});
})();
