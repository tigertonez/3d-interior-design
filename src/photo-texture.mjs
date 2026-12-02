export function validPhotoQuad(quad){
  if(!Array.isArray(quad)||quad.length!==4||!quad.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1)))return false
  return quad.every(([ax,ay],i)=>{
    const [bx,by]=quad[(i+1)%4],[cx,cy]=quad[(i+2)%4]
    return (bx-ax)*(cy-by)-(by-ay)*(cx-bx)>.0001
  })
}

// Map normalized surface coordinates into the source photograph by a homography.
export function photoUv(quad,u,v,rotate=false){
  if(rotate)[u,v]=[v,1-u]
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=quad
  const dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3
  const dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3
  const determinant=dx1*dy2-dx2*dy1
  const g=(dx3*dy2-dx2*dy3)/determinant,h=(dx1*dy3-dx3*dy1)/determinant
  const a=x1-x0+g*x1,b=x3-x0+h*x3,d=y1-y0+g*y1,e=y3-y0+h*y3
  const w=g*u+h*v+1
  return [(a*u+b*v+x0)/w,(d*u+e*v+y0)/w]
}
