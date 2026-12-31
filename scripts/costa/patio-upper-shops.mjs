// Four small artisan windows. Original cut brass lettering, no fonts,
// commercial graphics or external textures. Coordinates are in each shop.
import {box,post,group,walnut,timber,halfPi} from './urban-kit.mjs'
import {lathe} from './villa-kit.mjs'
import {teal,stone,brass,ivory,clay,sage,terracotta,lamp,pane,trough,glass} from './patio-upper-kit.mjs'

const strokes={
  A:'00 24 40|11 31', B:'00 04 34 43 32 02|32 41 30 00',
  R:'00 04 34 43 32 02|22 40', O:'10 01 03 14 34 43 41 30 10',
  F:'00 04 44|02 32', L:'04 00 40', I:'20 24|10 30|14 34',
  N:'00 04 40 44', U:'04 01 10 30 41 44', Z:'04 44 00 40',
}

function sign(g,label){
  for(const [i,key] of [...label].entries()){
    const x=(i-(label.length-1)/2)*.396
    for(const run of strokes[key].split('|')){
      const points=run.split(' ').map(([a,b])=>[x+.059*(a-2),3.422+.074*(b-2)])
      for(let j=1;j<points.length;j++){
        const [u,v]=points[j-1],[p,q]=points[j]
        box(g,brass,(u+p)/2,(v+q)/2,.122,Math.hypot(p-u,q-v)+.029,.036,.029).rotation.z=Math.atan2(q-v,p-u)
      }
    }
  }
}

function pottery(g,x,y,z,m,s){
  const pot=group(g,'Thrown vessels',x,y,z)
  pot.scale.setScalar(s)
  lathe(pot,m,0,0,0,[[.113,0],[.186,.217],[.179,.316],[.082,.398],[.076,.504],[.059,.504],[.058,.378]],10)
}

export function display(g,i){
  sign(g,['BARRO','FLOR','LINO','LUZ'][i])
  for(const h of [.794,1.494]){
    box(g,timber,-.527,h,-.667,2.174,.056,.393)
    const y=h+.028
    if(i===0){
      for(let j=0;j<4;j++){
        const s=.77+.251*Math.cos(j+2*h)
        pottery(g,-1.274+.492*j,y,-.663,[clay,ivory,teal,stone][j],s)
      }
    }else if(i===1){
      for(const x of [-1.105,-.06])trough(g,x,y,-.67,.83,.163,16)
    }else if(i===2){
      for(let k=0;k<3;k++)for(let j=0;j<=k+1;j++){
        box(g,[terracotta,stone,sage,ivory,clay][(k+j)%5],-1.219+k*.704,y+.064+j*.131,-.661,.564,.125,.359)
      }
    }else{
      for(const x of [-1.245,-.567,.143]){
        post(g,brass,x,y+.018,-.639,.148,.034,10)
        post(g,teal,x,y+.184,-.639,.023,.346,8)
        post(g,x<-.8?terracotta:lamp,x,y+.423,-.639,.13,.189,12,.249)
      }
    }
  }
  for(const x of [-1.522,.457])box(g,teal,x,1.267,-.879,.039,2.064,.062)
  box(g,lamp,-.547,2.347,-.623,1.978,.051,.057)
}

export function sideEntry(g,sign){
  const p=group(g,'Arcade service entrance',8*sign,0,-5,sign*halfPi)
  box(p,stone,0,.2,.001,9.823,.398,.041)
  box(p,teal,-2.741,1.197,.047,1.428,2.394,.104)
  box(p,brass,-2.227,1.147,.113,.029,.521,.05)
  for(let i=0;i<8;i++)box(p,teal,-2.726,1.772+i*.068,.134,1.267,.044,.109).rotation.x=.301
  box(p,stone,-2.699,2.473,.329,2.217,.139,.66)
  box(p,lamp,-2.726,2.387,.323,.853,.036,.078)
  for(const x of [.151,3.127]){
    box(p,teal,x,1.677,.028,2.187,2.484,.061)
    box(p,ivory,x,1.679,.067,1.948,2.262,.026)
    post(p,clay,x-.15,1.867,.095,.632,.024,24).rotation.x=halfPi
    box(p,sage,x,1.172,.116,1.748,.487,.041)
    for(let i=0;i<8;i++)box(p,teal,x+.084*i,1.611,.154,.036,1.688,.042)
    pane(p,glass,x,1.677,.214,2.187,2.484)
    for(const side of [-1,1]){
      box(p,walnut,x+side*1.104,1.677,.105,.076,2.491,.262)
      box(p,stone,x,1.677+side*1.249,.106,2.274,.08,.278)
    }
  }
}
