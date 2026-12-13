import * as T from '../vendor/three.module.min.js'

// Cosine-weighted hemisphere, evenly spaced in projected solid angle. Each
// sample projects the silhouette seen from a different patch of sky.
export function skySlopes(count){
  const directions=new Float32Array(count*2)
  for(let i=0;i<count;i++){
    const a=2.39996323*i,t=.87*(i+.5)/count,r=Math.sqrt(t/(1-t))
    directions[2*i]=Math.cos(a)*r
    directions[2*i+1]=Math.sin(a)*r
  }
  return directions
}

// Only positions are needed. Pack the casters into one draw, including
// instances but excluding glass, lamps, floor plates and the hidden roof.
export function shadowGeometry(groups,limit=220000){
  const meshes=[]
  let vertices=0,indices=0
  for(const root of groups){
    root.updateWorldMatrix(true,true)
    root.traverseVisible(mesh=>{
      if(!mesh.isMesh||!mesh.castShadow||mesh.userData.skipFloorShadow||mesh.isSkinnedMesh)return
      const {geometry,material}=mesh,pos=geometry.attributes.position
      if(!pos||material.colorWrite===false||material.transparent&&material.opacity<.65)return
      const count=mesh.isInstancedMesh?mesh.count:1
      const n=(geometry.index?.count??pos.count)*count
      if(n>3*limit-indices)return
      meshes.push(mesh);vertices+=pos.count*count;indices+=n
    })
  }
  if(!indices)return null
  const buffer=new Float32Array(vertices*3),faces=new Uint32Array(indices)
  const point=new T.Vector3(),world=new T.Matrix4()
  let offset=0,index=0
  for(const mesh of meshes){
    const {index:order,attributes:{position}}=mesh.geometry
    for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++){
      if(mesh.isInstancedMesh){
        mesh.getMatrixAt(i,world);world.premultiply(mesh.matrixWorld)
      }else world.copy(mesh.matrixWorld)
      for(let j=0;j<position.count;j++){
        point.fromBufferAttribute(position,j).applyMatrix4(world).toArray(buffer,(offset+j)*3)
      }
      const n=order?.count??position.count
      for(let j=0;j<n;j++)faces[index++]=offset+(order?order.getX(j):j)
      offset+=position.count
    }
  }
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(buffer,3))
  geo.setIndex(new T.BufferAttribute(faces,1))
  return geo
}

export function floorShadows(renderer){
  // 85 directions x 3 byte levels = one full channel. Each instance has its
  // own depth. Strict LessDepth lets overlapping triangles add only once.
  const small=renderer.capabilities.maxTextureSize<8192||matchMedia('(pointer:coarse)').matches
  const n=small?51:85, size=small?512:1024
  const target=new T.WebGLRenderTarget(size,size,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const scene=new T.Scene(),camera=new T.Camera()
  const uniforms={groundMap:{value:target.texture},groundFrame:{value:new T.Vector4()},groundReady:{value:false}}
  const mat=new T.ShaderMaterial({
    uniforms:{groundFrame:uniforms.groundFrame},
    vertexShader:`
      attribute vec2 slope;
      uniform vec4 groundFrame;
      void main(){
        vec2 p=position.xz-slope*clamp(position.y,0.,1.65);
        vec2 uv=(p-groundFrame.xy)*groundFrame.zw;
        gl_Position=vec4(uv*2.-1.,.95-float(gl_InstanceID)*(1.9/${n}.),1.);
      }`,
    fragmentShader:`void main(){gl_FragColor=vec4(vec3(1./${n}.),1.);}`,
    transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
    depthFunc:T.LessDepth,depthWrite:true,toneMapped:false,
  })
  let timer,pending,lastRoot,lastKey
  function bake(groups,b){
    const geo=shadowGeometry(groups,small?90000:220000)
    if(!geo)return
    uniforms.groundFrame.value.set(b.left/1000-.1,b.front/1000-.1,1000/(b.right-b.left+200),1000/(b.back-b.front+200))
    geo.setAttribute('slope',new T.InstancedBufferAttribute(skySlopes(n),2))
    geo.instanceCount=n
    const mesh=new T.Mesh(geo,mat)
    mesh.frustumCulled=false
    scene.add(mesh)
    const previous=renderer.getRenderTarget(),dirty=renderer.shadowMap.needsUpdate
    try{
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
      uniforms.groundReady.value=true
    }finally{
      renderer.setRenderTarget(previous)
      renderer.shadowMap.needsUpdate=dirty
      scene.remove(mesh);geo.dispose()
    }
  }
  function flush(){
    if(!pending)return
    clearTimeout(timer)
    const {groups,b,render}=pending
    pending=null
    bake(groups,b)
    render()
  }
  return {uniforms,flush,update(groups,b,key,render){
    if(lastRoot===groups[0]&&lastKey===key)return
    lastRoot=groups[0];lastKey=key
    clearTimeout(timer)
    uniforms.groundReady.value=false
    pending={groups,b,render}
    timer=setTimeout(flush,120)
  }}
}
