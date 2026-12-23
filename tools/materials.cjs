// Run with Node 22+ at build time. Both maps composite over any opaque prize
// colour. No lighting, mesh construction or per-colour raster work at draw time.
const {deflateSync,crc32}=require('node:zlib')
const {writeFileSync}=require('node:fs')
const N=448, R=N/2
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const spot=(x,y,a,b)=>Math.exp(-((x/a)**2+(y/b)**2))
const unit=v=>v.map(x=>x/Math.hypot(...v))

// Subdivide the twenty faces of an icosahedron, weld the edges, then
// project each recess onto the visible hemisphere, including the silhouette.
function geodesic(n){
 const v=[],phi=(1+Math.sqrt(5))/2
 for(const a of [-1,1])for(const b of [-phi,phi])v.push([0,a,b],[b,0,a],[a,b,0])
 const centres=new Map()
 const edge=(a,b)=>Math.abs(Math.hypot(...a.map((x,k)=>x-b[k]))-2)<1e-6
 for(const [i,a] of v.entries())for(const [j,b] of v.entries())if(i<j&&edge(a,b)){
  for(const c of v.slice(j+1))if(edge(b,c)&&edge(c,a)){
   for(let s=0;s<=n;s++)for(let t=0;t<=n-s;t++){
    const p=unit(a.map((x,k)=>x*(n-s-t)+b[k]*s+c[k]*t))
    centres.set(p.map(x=>Math.round(x*1e5)).join(),p)
   }
  }
 }
 return [...centres.values()]
}
const depth=new Float32Array(N*N),tangent=new Float32Array(N*N)
for(const [u,v,w] of geodesic(5)){
 const a=u*Math.cos(.21)-w*Math.sin(.21),c=w*Math.cos(.21)+u*Math.sin(.21)
 const b=v*Math.cos(.17)+a*Math.sin(.17),x0=a*Math.cos(.17)-v*Math.sin(.17)
 const r=.114
 if(c< -r)continue
 for(let j=Math.max(0,Math.floor((b+1-r)*R));j<Math.min(N,(b+1+r)*R);j++){
  for(let i=Math.max(0,Math.floor((x0+1-r)*R));i<Math.min(N,(x0+1+r)*R);i++){
   const x=(i+.5)/R-1,y=(j+.5)/R-1,z=Math.sqrt(1-x*x-y*y)
   const d=Math.hypot(x-x0,y-b,z-c)/r,k=j*N+i
   if(!(d<1)||depth[k]>1-d)continue
   depth[k]=1-d
   tangent[k]=(-.5*(x-x0)-.7*(y-b)+.51*(z-c))/r
  }
 }
}
function dimple(x,y,z,k){
 const d=depth[k],t=tangent[k]
 const light=-.5*x-.7*y+.51*z
 const normal=light-.66*t*smooth(d/.18)
 const diffuse=.55+.422*normal+.15*z-.064*smooth(d/.48)
 const soft=spot(x+.41,y+.48,.56,.54)
 const glint=.44*soft+.42*spot(x+.42,y+.54,.26,.23)
 const sheen=clamp(.045+.88*normal)**5*.54
 return [clamp(diffuse),clamp(glint+sheen+.18*(1-z)**4)]
}
function metal(x,y,z){
 const r=Math.hypot(x,y)
 const horizon=y-.12+.23*x*x+.17*x
 const sky=1-smooth((horizon+.025)/(.08+.16*(1-z)))
 const window=spot(x+.32,y+.4,.54,.44)
 const key=spot(x+.33-.23*y,y+.46,.28,.21)
 const glint=spot(x+.4,y+.48,.16,.115)
 const fill=spot(x-.34+.38*y,y+.01,.23,.135)
 const reflected=.25*spot(x-.35+.45*y,y+.015,.132,.092)**.8
 const lip=.30*spot(r-.87,.5+x,.027,.48)*smooth((-y+.3)/.5)
 const side=spot(x-.66+.2*y,y+.18,.05,.29)
 const rim=spot(r-.938,0,.055,1)*(.26+.47*clamp(-.54*x-.84*y))
 const base=spot(x-.1,y-.72,.54,.22)
 const diffuse=.20+.57*z+.25*sky-.21*spot(x+.13,y-.47,.68,.25)+.16*base
  -.14*spot(r-.78,0,.13,1)*(1-sky)
 return [clamp(diffuse),clamp(.018+.42*window+.4*key+.35*glint+.25*fill+reflected+lip+.1*side+rim+.14*base+.23*(1-z)**4)]
}
function u32(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(type,data){
 const b=Buffer.concat([Buffer.from(type),data])
 return Buffer.concat([u32(data.length),b,u32(crc32(b))])
}
for(const material of [metal,dimple]){
 const stride=1+2*N,raw=Buffer.alloc(stride*N)
 for(let j=0;j<N;j++){
  const row=j*stride
  raw[row]=1 // PNG Sub
  let lastGrey=0,lastAlpha=0
  for(let i=0;i<N;i++){
   const x=(i+.5)/R-1,y=(j+.5)/R-1,z=Math.sqrt(Math.max(0,1-x*x-y*y))
   // Composite = colour * diffuse * (1 - specular) + specular.
   const [diffuse,specular]=material(x,y,z,j*N+i)
   const alpha=1-diffuse*(1-specular)
   const grey=Math.round(255*specular/(alpha||1)),opacity=Math.round(255*alpha)
   raw[row+1+2*i]=grey-lastGrey;raw[row+2+2*i]=opacity-lastAlpha
   lastGrey=grey;lastAlpha=opacity
  }
 }
 const header=Buffer.concat([u32(N),u32(N),Buffer.from([8,4,0,0,0])])
 writeFileSync('ball-'+material.name+'.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',header),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]))
}
