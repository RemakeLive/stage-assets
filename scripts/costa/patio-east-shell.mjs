import {T,group,mesh,box,cyl,beam,pi,m,pale,sand,red,buff,oxide,ink,amber,
  metal,opal,window,cream,brass,glass,forma,disc,stroke} from './patio-east-kit.mjs'

// Broad, shallow segmental arches over a shaded first-floor loggia.
// Generate the extrados and side cheeks as a continuous masonry return.
function head(g,span,base,height,lite) {
  const r=span*.414
  const outline=new T.Shape()
  outline.moveTo(-span/2,0)
  outline.lineTo(-r,0)
  outline.bezierCurveTo(-r,height*.853,-r*.53,height,0,height)
  outline.bezierCurveTo(r*.53,height,r,height*.853,r,0)
  outline.lineTo(span/2,0)
  outline.lineTo(span/2,height+.24)
  outline.lineTo(-span/2,height+.24)
  outline.closePath()
  const geo=new T.ExtrudeGeometry(outline,{depth:.36,bevelEnabled:false,curveSegments:lite?3:10})
  mesh(g,red,geo,0,base,-.36)
  if(lite)return
  const p0=new T.Vector2(-r,0),p1=new T.Vector2(-r,height*.853)
  const p2=new T.Vector2(-r*.53,height),p3=new T.Vector2(0,height)
  const arch=new T.CubicBezierCurve(p0,p1,p2,p3)
  for(const s of [-1,1])for(let i=0;i<12;i++){
    const a=arch.getPointAt(i/12),b=arch.getPointAt((i+1)/12)
    stroke(g,buff,a.x*s,base+a.y,b.x*s,base+b.y,-.001,.071,.025)
    if(i%2)continue
    const t=arch.getTangentAt(i/12)
    stroke(g,red,a.x*s,base+a.y,(a.x-.132*t.y)*s,base+a.y+.132*t.x,.013,.012,.006)
  }
}

function gallery(parent,x,z,yaw,length,n,lite){
  const g=group(parent,'Arcade',x,0,z,yaw)
  const sky=lite==='distant',w=length/n
  const base=5.66,h=1.44
  // Opaque reflective glazing keeps the top storey closed. The first
  // daylight row is set back behind terracotta piers and operable screens.
  box(g,window,0,5.625,-.705,length,3.57,.115)
  box(g,oxide,0,4.089,-.397,length,.383,.524)
  box(g,pale,0,4.308,-.351,length,.056,.641)
  for(let i=0;i<n;i++){
    const f=group(g,'Bay',(i-(n-1)/2)*w,0,0)
    head(f,w,base,h,lite)
    for(const s of [-1,1])
      box(f,red,w*.457*s,4.75,-.18,w*.086,1.82,.36)
    if(sky)continue
    for(let j=-1;j<=1;j++)box(f,ink,w*.231*j,5.707,-.62,.057,2.816,.085)
    box(f,metal,0,6.427,-.62,w*.91,.047,.054)
    if(!lite) {
      for(const s of [-1,1]){
        box(f,buff,s*w*.414,4.995,-.002,.07,1.33,.024)
        for(let j=0;j<3;j++)box(f,buff,(w*.43+j*.082)*s,4.798,.009,.033,1.707,.028)
      }
      for(let j=-4;j<=4;j++)box(f,ink,j*w*.082,4.613,-.059,.022,.552,.023)
      box(f,brass,0,4.901,-.059,w*.854,.034,.047)
    }
    // Window shades shift from one side of each arch to the other.
    const blades=lite?3:10,hand=i%2?-1:1
    for(let j=0;j<blades;j++){
      const u=.072+.34*(j+.5)/blades
      box(f,amber,hand*u*w,5.582,-.506,lite?.16:.044,2.491,.135).rotation.y=.49*hand
    }
    if(!lite)box(f,ink,hand*w*.247,5.69,-.54,w*.393,.041,.063)
  }
}

function storefront(parent,x,z,yaw,length,entry,lite) {
  const g=group(parent,'Window line',x,0,z,yaw)
  const sky=lite==='distant'
  const glazing=sky?window:glass
  const bay=length/4
  for(let j=0;j<4;j++) {
    const u=entry&&j===2?2:(j-1.5)*bay
    if(j===2&&entry) {
      // 2.0 m wide walk-through below the transom. Both leaves have slid
      // behind the sidelights with only the finger pulls still visible.
      for(const s of [-1,1]){
        box(g,glazing,u+s*1.49,1.318,0,.946,2.61,.017)
        box(g,ink,u+s*1.026,1.32,.02,.048,2.64,.151)
        if(!lite){
          box(g,glass,u+s*1.557,1.295,-.092,1.01,2.58,.02)
          for(const t of [-1,1])box(g,metal,u+s*1.557,1.297+t*1.255,-.092,1.014,.061,.059)
          cyl(g,brass,u+s*1.092,1.067,.109,.016,.55,.016,12)
          for(const t of [-1,1])box(g,brass,u+s*1.092,1.067+t*.206,.055,.021,.028,.127)
        }
      }
      box(g,oxide,u,2.699,.044,3.791,.155,.19)
      if(!sky)forma(g,u,3.077,.083,.401,true)
      box(g,oxide,u,3.152,0,3.884,.751,.107)
      box(g,brass,u,.005,0,2.002,.01,.188)
      continue
    }
    box(g,glazing,u,1.817,0,bay-.177,3.425,.018)
    box(g,ink,u,.061,0,bay-.169,.122,.111)
    if(sky)continue
    box(g,oxide,u,2.75,0,bay-.154,.077,.127)
    for(const s of [-1,1]){
      box(g,ink,u+bay*.157*s,1.817,.012,.043,3.426,.105)
      if(!lite)box(g,brass,u+bay*.157*s,1.82,.069,.021,3.408,.009)
    }
    if(!lite) {
      box(g,pale,u,.052,.108,bay-.133,.104,.109)
      for(const y of [.967,1.037])box(g,cream,u,y,.013,bay-.17,.013,.004)
    }
  }
  for(let j=-2;j<=2;j++){
    const v=j*bay
    box(g,pale,v,1.765,.017,.214,3.53,.291)
    if(!lite){
      box(g,m.travertine,v,.19,.018,.214,.38,.319)
      box(g,red,v,1.947,.167,.103,3.134,.057)
      box(g,brass,v,1.945,.2,.023,3.12,.012)
    }
  }
}

function rooftop(root,lite){
  const g=group(root,'Parapets and plant')
  box(g,pale,0,7.419,0,16,.158,10)
  box(g,m.basalt,0,7.533,0,15.82,.069,9.83)
  for(const s of [-1,1]){
    box(g,red,0,7.667,s*4.875,15.99,.343,.175)
    box(g,pale,0,7.87,s*4.875,16,.065,.218)
    box(g,red,s*7.878,7.667,0,.17,.343,9.589)
    box(g,pale,s*7.878,7.87,0,.213,.065,9.557)
  }
  box(g,pale,-5.801,8.257,-2.658,3.143,1.38,2.779)
  box(g,ink,-5.801,8.947,-2.658,3.248,.145,2.869)
  box(g,oxide,-5.801,8.208,-1.247,1.167,1.282,.081)
  if(lite==='distant')return
  for(const x of [-3.174,-1.902]){
    box(g,cream,x,8.048,-2.569,1.142,.975,1.603)
    box(g,ink,x,8.061,-1.761,.985,.794,.051)
    if(!lite) {
      for(let i=0;i<8;i++)box(g,metal,x,7.724+i*.092,-1.719,.949,.037,.049)
      cyl(g,ink,x,8.546,-2.569,.482,.069,.482,22)
      for(let i=0;i<7;i++)box(g,metal,x,8.584,-2.569,.912,.016,.019).rotation.y=i*pi/7
    }
  }
  // Pairs of tilted photovoltaic arrays on triangular rail mounts.
  for(const z of [-2.514,.452]){
    for(const x of [.35,3.572,6.69]){
      box(g,metal,x,7.722,z-.713,.087,.319,.087)
      box(g,metal,x,7.615,z+.655,.087,.102,.087)
    }
    const p=group(g,'Solar array',3.523,7.812,z)
    p.rotation.x=.16
    box(p,metal,0,0,0,6.662,.08,1.998)
    box(p,oxide,0,.047,0,6.588,.029,1.946)
    if(!lite) {
      for(let i=-5;i<=5;i++)box(p,metal,i*.553,.063,0,.019,.014,1.953)
      for(let i=-3;i<=3;i++)box(p,ink,0,.063,i*.244,6.569,.016,.015)
    }
  }
}

function ceiling(g,lite) {
  for(const x of [-6,-2,2,6]){
    box(g,ink,x,3.479,-.241,.054,.088,8.149)
    if(lite) {
      box(g,opal,x,3.428,-.241,.038,.021,7.904)
      continue
    }
    for(let j=0;j<5;j++){
      const z=-3.72+j*1.733
      box(g,ink,x,3.384,z,.03,.113,.048)
      const p=group(g,'Pin spot',x,3.333,z)
      p.rotation.z=.26*Math.sin(4*j+x)
      cyl(p,oxide,0,-.043,0,.081,.129,.073,10)
      cyl(p,opal,0,-.113,0,.065,.018,.065,10)
    }
  }
}

export function atelier(root,lite=false){
  const sky=lite==='distant'
  const g=group(root,'Studio shell')
  box(g,m.shell,0,-.118,0,16,.164,10)
  box(g,sand,0,-.018,0,16,.036,10)
  if(!lite)for(const s of [-1,1]){
    box(g,brass,s*7.347,.001,0,.025,.002,8.724)
    box(g,brass,0,.001,s*4.126,14.698,.002,.023)
  }
  box(g,pale,0,1.765,-4.859,16,3.53,.262)
  box(g,pale,-7.859,1.765,-.189,.261,3.53,9.109)
  box(g,pale,7.859,1.765,-3.836,.261,3.53,2.116)
  // Local X = 2 m on the courtyard elevation aligns with world Z = 2 m.
  storefront(g,0,4.382,0,15.784,true,lite)
  storefront(g,7.778,.774,pi/2,7.027,false,lite)
  box(g,oxide,0,3.613,0,16,.166,10)
  box(g,pale,0,3.768,0,16,.148,10)
  if(!sky){
    box(g,cream,0,3.505,-.161,15.525,.046,9.02)
    box(g,amber,0,3.499,4.8,15.571,.059,.386)
    box(g,opal,0,3.464,4.905,15.668,.014,.027)
    ceiling(g,lite)
    // A closed lift and a staff door serve the private top floor.
    for(const x of [-5.804,-3.092]){
      const leaf=group(g,'Service core',x,0,-4.719)
      box(leaf,ink,0,1.301,0,1.956,2.602,.061)
      for(const s of [-1,1])box(leaf,x<-4?metal:amber,.444*s,1.212,.044,.88,2.42,.038)
      if(!lite){
        box(leaf,oxide,0,2.51,.04,.465,.146,.027)
        disc(leaf,opal,0,2.51,.06,.034)
        box(leaf,metal,1.089,1.08,.024,.125,.28,.058)
        for(const s of [-1,1])disc(leaf,ink,1.089,1.08+s*.06,.058,.028)
      }
    }
  }
  const upper=group(root,'Terracotta arcade')
  gallery(upper,0,4.954,0,15.862,4,lite)
  gallery(upper,0,-4.954,pi,15.862,4,lite)
  for(const s of [-1,1]){
    gallery(upper,s*7.946,0,s*pi/2,8.291,2,lite)
    for(const j of [-1,1])box(upper,red,s*7.646,5.593,j*4.371,.609,3.504,.472)
  }
  rooftop(root,lite)
}
