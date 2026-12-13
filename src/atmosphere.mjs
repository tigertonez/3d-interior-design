import * as T from '../vendor/three.module.min.js'
import {wallFrame,ceilingHeight} from './model.mjs'

// Diffuse sky light. Approximate each glazed opening as a soft emitter with
// a finite area. Keep the shadow-casting sun and actual lamp lights separate.
export function windowLight(groundUniforms){
  const portals=Array.from({length:12},()=>new T.Vector4())
  const uniforms={...groundUniforms,portals:{value:portals},skyPower:{value:1},portalCount:{value:0}}
  const shaderSetup=shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.fragmentShader=`
      uniform vec4 portals[12];
      uniform int portalCount;
      uniform float skyPower;
      uniform sampler2D groundMap;
      uniform vec4 groundFrame;
      uniform bool groundReady;
    `+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      vec3 P=cameraPosition-vViewPosition*mat3(viewMatrix);
      vec3 N=normal*mat3(viewMatrix);
      vec3 V=geometryViewDir*mat3(viewMatrix);
      vec3 R=reflect(-V,N);
      float sky=0.,shine=0.;
      for(int k=0;k<12;k++){
        if(k>=portalCount) break;
        vec3 L=portals[k].xyz-P;
        float area=portals[k].w;
        float r2=dot(L,L);
        vec3 D=L*inversesqrt(r2+.00001);
        float incidence=max(dot(N,D),0.);
        float spread=clamp(.05*area/(r2+.1)+pow(material.roughness,4.)*.52,.001,.36);
        shine+=incidence*area/(r2+area*.66)*exp((dot(D,R)-1.)/spread)/spread;
        sky+=area*(0.19+incidence)/(r2+area*.66);
      }
      vec3 bounce = mix(vec3(1.,.79,.61),vec3(.94,.965,1.),smoothstep(-1.,.65,N.y));
      reflectedLight.indirectDiffuse+=skyPower*material.diffuseColor*bounce*(sky*.81+.028);
      reflectedLight.indirectSpecular+=skyPower*material.specularColor*min(shine,42.)*.28;
      if(groundReady && P.y<.34){
        vec2 uv=(P.xz-groundFrame.xy)*groundFrame.zw;
        vec2 dp=1.6/vec2(textureSize(groundMap,0));
        float blocked=texture2D(groundMap,uv).r*.24;
        blocked+=.19*(texture2D(groundMap,uv+dp).r+texture2D(groundMap,uv-dp).r+
          texture2D(groundMap,uv+vec2(dp.x,-dp.y)).r+texture2D(groundMap,uv+vec2(-dp.x,dp.y)).r);
        float ao=blocked*(1.-smoothstep(.02,.34,P.y))*(.36+.64*max(0.,N.y));
        reflectedLight.indirectDiffuse*=1.-vec3(.86,.89,.92)*ao;
        reflectedLight.indirectSpecular*=1.-.84*ao;
      }
    `)
  }
  function apply(root){
    root.traverse(obj=>{
      if(!obj.isMesh)return
      for(const mat of [obj.material].flat()){
        if(!mat.isMeshStandardMaterial||mat.onBeforeCompile===shaderSetup)continue
        mat.onBeforeCompile=shaderSetup
        mat.needsUpdate=true
      }
    })
  }
  return {apply,setPower(value){uniforms.skyPower.value=value},update(project){
    const lights=[]
    for(const o of project.openings){
      if(o.type!=='window'&&!o.glazed&&o.id!=='street-door')continue
      const f=wallFrame(project,project.walls.find(w=>w.id===o.wall))
      lights.push([f.a[0]+o.at*f.dir[0],o.sill+o.height/2,f.a[1]+o.at*f.dir[1],o.width*o.height])
    }
    for(const w of project.roofWindows??[])lights.push([w.x,ceilingHeight(project,[w.x,w.z]),w.z,w.width*w.depth*1.6])
    const selected=lights.sort((a,b)=>b[3]-a[3]).slice(0,portals.length)
    selected.forEach(([x,y,z,area],i)=>portals[i].set(x/1000,y/1000,z/1000,area/1e6))
    uniforms.portalCount.value=selected.length
  }}
}

// Read depth in camera space so contact shading follows furniture, even
// during dragging. Use the same pass for the live view and PNG export.
export function makeFinishingPass(renderer){
  if(!renderer.extensions.has('EXT_color_buffer_float'))return (scene,camera)=>renderer.render(scene,camera)
  const target=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,samples:Math.min(4,renderer.capabilities.maxSamples),
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  })
  const occlusion=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const screen=new T.Scene(), flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const uniforms={
    colorMap:{value:target.texture},depthMap:{value:target.depthTexture},
    inverseProjection:{value:new T.Matrix4()},pixel:{value:new T.Vector2()},scale:{value:1},perspective:{value:true}
  }
  const occlusionMat=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:`varying vec2 coord;
      void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform sampler2D colorMap,depthMap;
      uniform mat4 inverseProjection;
      uniform vec2 pixel;
      uniform float scale;
      uniform bool perspective;
      varying vec2 coord;
      vec3 getPos(vec2 at){
        vec4 pt=inverseProjection*vec4(at*2.-1.,texture2D(depthMap,at).x*2.-1.,1.);
        return pt.xyz/pt.w;
      }
      vec3 delta(vec2 stepUV,vec3 p){
        vec3 f=getPos(coord+stepUV)-p;
        vec3 b=p-getPos(coord-stepUV);
        return abs(f.z)<abs(b.z)?f:b;
      }
      void main(){
        vec4 source=texture2D(colorMap,coord);
        float shade=0.;
        vec3 p=getPos(coord);
        float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(-p.z<60. && source.a>.8){
          vec3 n=normalize(cross(delta(vec2(pixel.x,0.),p),delta(vec2(0.,pixel.y),p)));
          float radius=perspective?.83:.54;
          float span=clamp(radius*scale/(perspective?-p.z:1.),6.,260.);
          float sum=0.;
          float a=noise*6.283185;
          vec2 dir=vec2(cos(a),sin(a));
          for(int i=0;i<18;i++){
            dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
            float t=(float(i)+.5+noise*.65)/18.;
            vec2 uv=coord+dir*pixel*(1.55+t*t*span);
            vec3 diff=getPos(uv)-p;
            float r=length(diff);
            float occ=max(0.,dot(n,diff)-.0008-r*.08)/(r+.001);
            sum+=occ*max(0.,1.-r/radius);
          }
          shade=sum/9.;
        }
        gl_FragColor=vec4(shade,0.,0.,1.);
      }`
  })
  // Denoise only the occlusion term, leaving texture and silhouette detail intact.
  const mat=new T.ShaderMaterial({
    uniforms:{...uniforms,aoMap:{value:occlusion.texture}},depthTest:false,depthWrite:false,transparent:true,
    vertexShader:occlusionMat.vertexShader,
    fragmentShader:`
      uniform sampler2D colorMap,aoMap,depthMap;
      uniform vec2 pixel;
      uniform bool perspective;
      uniform mat4 inverseProjection;
      varying vec2 coord;
      float distanceAt(vec2 uv){
        vec4 pt=inverseProjection*vec4(0.,0.,texture2D(depthMap,uv).x*2.-1.,1.);
        return -pt.z/pt.w;
      }
      void main(){
        vec4 source=texture2D(colorMap,coord);
        float z=distanceAt(coord);
        float sum=0.,weight=0.;
        for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
          vec2 offset=vec2(float(x),float(y));
          vec2 uv=coord+offset*pixel*1.35;
          float dz=(distanceAt(uv)-z)*45.;
          float wt=1./(1.+dz*dz+.14*dot(offset,offset));
          sum+=wt*texture2D(aoMap,uv).r;
          weight+=wt;
        }
        vec3 rgb=source.rgb*exp(-sum/weight*vec3(2.42,2.60,2.75));
        float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(perspective){
          vec2 d=coord-.5;
          rgb*=1.04-.84*dot(d,d);
        }
        gl_FragColor=vec4(rgb,source.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(noise-.5)/230.;
        #include <premultiplied_alpha_fragment>
      }
      `
  })
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  screen.add(plane)
  const size=new T.Vector2()
  return (scene,camera)=>{
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x,size.y);occlusion.setSize(size.x,size.y)
    uniforms.inverseProjection.value.copy(camera.projectionMatrixInverse)
    uniforms.pixel.value.set(1/size.x,1/size.y)
    uniforms.scale.value=camera.projectionMatrix.elements[5]*size.y/2
    uniforms.perspective.value=!!camera.isPerspectiveCamera
    renderer.setRenderTarget(target)
    try{
      renderer.render(scene,camera)
      renderer.setRenderTarget(occlusion)
      plane.material=occlusionMat
      renderer.render(screen,flat)
    }finally{renderer.setRenderTarget(null)}
    plane.material=mat
    renderer.render(screen,flat)
  }
}

// An illustrative, distant roofline. Never used as a light or as a measurement.
export function courtyard(){
  const canvas=document.createElement('canvas'),w=4096,h=2048
  canvas.width=w;canvas.height=h
  const g=canvas.getContext('2d')
  let seed=3814
  const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
  const gradient=g.createLinearGradient(0,0,0,h)
  for(const [at,c] of [[0,'#5485aa'],[.41,'#accbe6'],[.51,'#fff7e6'],[.82,'#a9a791'],[1,'#695f53']])gradient.addColorStop(at,c)
  g.fillStyle=gradient;g.fillRect(0,0,w,h)
  for(let i=0;i<260;i++){
    const x=rand()*w,y=815+rand()*173
    const haze=g.createRadialGradient(x,y,1,x,y,45)
    haze.addColorStop(0,'#fffefa5c');haze.addColorStop(1,'#ffffff00')
    g.fillStyle=haze;g.fillRect(x-45,y-45,90,90)
  }
  const fill=(c,...args)=>{g.fillStyle=c;g.fillRect(...args)}
  for(let row=0;row<2;row++){
    for(let x=-30;x<w;){
      const size=108+Math.floor(rand()*4)*33,y=972+rand()*65+row*23
      const tint=['#c1b6a2','#aca295','#e1d8c6','#c7b099','#d6c4a8'][Math.floor(rand()*5)]
      fill(tint,x,y,size,460)
      fill(rand()>.6?'#79655d':'#666768',x,y-24,size,26)
      fill('#9c9084',x+26,y-40,14,30);fill('#746d64',x+23,y-41,20,4)
      for(let j=0;j<7;j++){
        const top=y+7+j*56
        fill('#77685777',x,top-5,size,6)
        fill('#eee7d6',x,top-6,size,3)
        for(let l=x+10;l<x+size-21;l+=33){
          fill('#eee7d8',l,top+6,21,34)
          fill(rand()>.5?'#596169':'#727777',l+2,top+8,17,29)
          fill('#dcd6cd',l+10,top+8,1,30);fill('#dcd6cd',l,top+17,19,1)
          fill('#90887d',l-1,top+40,23,2)
          if(!j&&rand()>.42)fill('#adada9',l,top-26,17,14)
        }
      }
      x+=size
    }
    g.fillStyle=row?'#ffffff17':'#ffffff85';g.fillRect(0,910,w,700)
  }
  for(let i=0;i<48;i++){
    const x=rand()*w,y=1000+rand()*175
    for(let j=0;j<64;j++){
      const tx=x+rand()*144-72,ty=y+rand()*121+Math.abs(tx-x)*.47
      const light=18+rand()*13+(y-ty)*.1
      g.fillStyle='hsl(80 23% '+(light+4)+'%)'
      g.beginPath();g.arc(tx+12,ty+12,9,0,Math.PI*2);g.fill()
      for(let k=0;k<29;k++){
        g.fillStyle='hsl('+(66+rand()*23)+' 25% '+(light+rand()*22)+'%)'
        g.beginPath();g.arc(tx+rand()*26,ty+rand()*26,rand()*3.5,0,Math.PI*2);g.fill()
      }
    }
  }
  const sky=new T.CanvasTexture(canvas)
  sky.colorSpace=T.SRGBColorSpace;sky.mapping=T.EquirectangularReflectionMapping
  return sky
}

// A soft studio shadow under the slab. Blur the union once, so a shared
// partition leaves no external shadow and L-shaped plans retain their outline.
export function slabShadow(polygons,bounds){
  const [x0,z0,x1,z1]=[bounds.left-2100,bounds.front-2100,bounds.right+2100,bounds.back+2100]
  const w=x1-x0,d=z1-z0,scale=1024/Math.max(w,d)
  const canvas=document.createElement('canvas')
  canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(d*scale)
  const g=canvas.getContext('2d')
  g.beginPath()
  for(const loop of polygons){
    const winding=loop.reduce((a,[x,z],i)=>a+x*loop[(i+1)%loop.length][1]-z*loop[(i+1)%loop.length][0],0)
    const coords=winding<0?loop.slice().reverse():loop
    coords.forEach(([x,z],i)=>g[i?'lineTo':'moveTo']((x-x0)*scale,(z-z0)*scale))
    g.closePath()
  }
  g.fillStyle='#fff'
  for(const [s,offset,a] of [[830,265,.23],[325,110,.25],[112,26,.42]]){
    g.shadowColor='rgba(255,255,255,'+a+')'
    g.shadowBlur=s*scale;g.shadowOffsetX=offset*scale;g.shadowOffsetY=offset*.8*scale
    g.fill()
  }
  const map=new T.CanvasTexture(canvas)
  const mat=new T.MeshBasicMaterial({map,color:'#372d26',transparent:true,opacity:.88,depthWrite:false})
  const base=new T.Mesh(new T.PlaneGeometry(w/1000,d/1000),mat)
  base.rotation.x=-Math.PI/2;base.position.set((x0+x1)/2000,-.17,(z0+z1)/2000)
  base.renderOrder=-2
  return base
}
