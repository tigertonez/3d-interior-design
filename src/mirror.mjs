import * as T from '../vendor/three.module.min.js'

// The reflective surface lies in its local XY plane. Project just the area
// bounded by its rim. The near plane sits on the glass to clip the wall behind.
export function mirrorCamera(camera,mirror,eye){
  const pos=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3()
  mirror.matrixWorld.decompose(pos,rotation,scale)
  const {w,h}=mirror.userData.mirror
  const toLocal=rotation.clone().invert()
  const view=camera.isPerspectiveCamera
    ? camera.position.clone().sub(pos).applyQuaternion(toLocal)
    : camera.getWorldDirection(new T.Vector3()).negate().applyQuaternion(toLocal)
  if(view.z<.01)return false
  eye.position.copy(pos)
  eye.quaternion.copy(rotation)
  if(camera.isPerspectiveCamera){
    eye.position.add(new T.Vector3(view.x,view.y,-view.z).applyQuaternion(rotation))
    eye.projectionMatrix.makePerspective(view.x-w/2,view.x+w/2,h/2-view.y,-h/2-view.y,view.z,view.z+80)
  }else{
    eye.projectionMatrix.makeOrthographic(-w/2,w/2,h/2,-h/2,.001,80)
    eye.projectionMatrix.elements[8]=2*view.x/(view.z*w)
    eye.projectionMatrix.elements[9]=-2*view.y/(view.z*h)
  }
  eye.rotateY(Math.PI)
  eye.updateMatrixWorld()
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
  return true
}

export function reflections(renderer){
  const pool=[],surfaces=[],perspective=new T.PerspectiveCamera(),ortho=new T.OrthographicCamera()
  const frustum=new T.Frustum(),vp=new T.Matrix4()
  return {
    reset(){surfaces.length=0},
    add(mesh){
      if(surfaces.length>=2)return
      const slot=surfaces.length
      if(!pool[slot]){
        const target=new T.WebGLRenderTarget(384,384,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
        target.texture.repeat.x=-1;target.texture.offset.x=1
        const material=new T.MeshBasicMaterial({map:target.texture,color:'#eff4f1'})
        pool.push({target,material})
      }
      surfaces.push(mesh)
    },
    render(scene,camera){
      if(!surfaces.length)return
      camera.updateMatrixWorld()
      frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      const previous=renderer.getRenderTarget(),eye=camera.isPerspectiveCamera?perspective:ortho
      try{
        for(const [i,surface] of surfaces.entries()){
          surface.updateWorldMatrix(true,false)
          if(!frustum.intersectsObject(surface)||!mirrorCamera(camera,surface,eye))continue
          surface.visible=false
          const {target,material}=pool[i]
          renderer.setRenderTarget(target)
          renderer.render(scene,eye)
          surface.material=material
        }
      }finally{
        renderer.setRenderTarget(previous)
        for(const surface of surfaces)surface.visible=true
      }
    },
  }
}
