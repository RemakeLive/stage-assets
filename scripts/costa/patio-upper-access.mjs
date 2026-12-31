// First residential landing. The central cutout remains open to the two
// flights below and the corridor runs from one daylight opening to the other.
import {box,post,group,timber,walnut,verticalGarden,halfPi} from './urban-kit.mjs'
import {teal,stone,ivory,terracotta,brass,velvet,sage,lamp} from './patio-upper-kit.mjs'

function numeral(g,n,x,y,z,scale){
  const bars=['abcdef','bc','abdeg','abcdg','bcfg','acdfg']
  for(const key of bars[n]){
    const [u,v,r]={
      a:[0,1,0],b:[.5,.5,1],c:[.5,-.5,1],d:[0,-1,0],
      e:[-.5,-.5,1],f:[-.5,.5,1],g:[0,0,0],
    }[key]
    box(g,brass,x+u*scale,y+v*scale,z,(r?.15:.87)*scale,(r?.94:.15)*scale,.009)
  }
}

function entrance(g,x,number,lite){
  box(g,walnut,x,1.138,0,1.124,2.276,.084)
  for(const s of [-1,1])box(g,teal,x+s*.574,1.169,0,.052,2.338,.182)
  box(g,teal,x,2.313,0,1.101,.05,.182)
  box(g,ivory,x,2.664,0,1.2,.652,.16)
  if(lite)return
  box(g,brass,x,.007,.09,1.099,.014,.097)
  for(let i=0;i<8;i++)box(g,timber,x-.468+i*.1337,1.154,.049,.132,2.199,.017)
  for(const y of [.364,1.882])box(g,brass,x,y,.062,1.068,.012,.012)
  box(g,teal,x+.425,1.061,.075,.094,.265,.034)
  box(g,brass,x+.422,1.066,.113,.034,.042,.049)
  box(g,brass,x+.355,1.066,.142,.165,.031,.027)
  post(g,brass,x,1.512,.071,.025,.022,10).rotation.x=halfPi
  post(g,teal,x,1.512,.086,.016,.013,10).rotation.x=halfPi
  box(g,teal,x+.851,1.535,.099,.341,.191,.047)
  const digits=[1,0,number]
  for(let i=0;i<3;i++)numeral(g,digits[i],x+.769+.081*i,1.535,.126,.049)
  box(g,teal,x+.816,1.104,.103,.112,.194,.05)
  box(g,lamp,x+.816,1.139,.133,.079,.06,.024)
  post(g,brass,x+.816,1.062,.139,.025,.026,10).rotation.x=halfPi
  box(g,brass,x-.834,1.81,.118,.087,.564,.102)
  box(g,lamp,x-.834,1.81,.183,.047,.497,.033)
  box(g,sage,x,.009,.446,.978,.018,.52)
  for(const s of [-1,1])box(g,stone,x,.019,.446+s*.201,.972,.003,.018)
}

export function landing(root,lite=false){
  if(lite==='distant'){
    // The shortened background model still leaves the stair opening clear.
    box(root,ivory,0,5.495,-5.539,23.6,2.99,.16)
    return
  }
  const north=group(root,'Hill flats',0,4,-7.88)
  const south=group(root,'Court flats',0,4,-5.539,Math.PI)
  function walls(g,min,max,doors){
    let start=min
    function run(end){
      box(g,ivory,(start+end)/2,1.495,0,end-start,2.99,.16)
      if(!lite)box(g,teal,(start+end)/2,.057,.089,end-start,.114,.021)
    }
    for(const [x,id] of doors){
      run(x-.6)
      entrance(g,x,id,lite)
      start=x+.6
    }
    run(max)
  }
  walls(north,-11.8,-3.8,[[-6.57,1]])
  walls(north,-.75,.463,[])
  walls(north,3.433,11.8,[[4.91,2]])
  liftLanding(root,lite)
  walls(south,-11.8,11.8,[[-7.58,3],[2.14,4],[8.01,5]])
  const stair=group(root,'Stair enclosure')
  for(const x of [-3.88,-.67])box(stair,ivory,x,5.495,-10.88,.16,2.99,5.84)
  if(lite)return
  const hall=group(root,'Landing lights and inlay')
  for(const s of [-1,1]){
    box(hall,brass,0,4.002,-6.708+s*.855,23.6,.004,.032)
    box(hall,teal,0,6.953,-6.708+s*.658,23.6,.074,.079)
    box(hall,lamp,0,6.911,-6.708+s*.658,23.6,.011,.041)
  }
  for(let i=0;i<=18;i++)box(hall,stone,(i-9)*1.238,4.001,-6.708,.009,.002,2.174)
  for(const x of [-3.83,-.72]){
    box(hall,teal,x,5.474,-7.761,.075,2.948,.077)
    box(hall,brass,x,5.474,-7.715,.027,2.948,.025)
  }
  box(hall,teal,-2.275,6.884,-7.803,3.206,.211,.155)
  box(hall,lamp,-2.275,6.773,-7.794,3.097,.017,.092)
  for(let i=0;i<10;i++){
    const x=-.609+i*.101
    box(hall,i%2?timber:walnut,x,5.489,-7.769,.091,2.974,.069)
  }
  box(hall,teal,-.139,5.726,-7.709,1.071,.888,.068)
  numeral(hall,0,-.363,5.726,-7.671,.283)
  numeral(hall,1,.066,5.726,-7.671,.283)
  gallery(hall,-5.187,-5.65,Math.PI)
  gallery(hall,2.661,-5.65,Math.PI)
  gallery(hall,9.573,-7.767,0)
  for(let j=0;j<2;j++){
    const z=j?-7.785:-5.632
    const runs=j?[[-11.8,-7.67],[-5.46,-3.89],[6.051,8.321]]:[[-11.8,-9.104],[-6.942,-3.302],[-1.04,6.48],[8.66,11.8]]
    for(const [a,b] of runs){
      box(hall,stone,(a+b)/2,4.456,z,b-a,.677,.03)
      box(hall,brass,(a+b)/2,4.805,z,b-a,.028,.042)
    }
  }
  // A wall-mounted seat leaves 1.63 m of the 2.18 m corridor unobstructed.
  for(const x of [8.63,10.51])box(hall,teal,x,4.212,-7.521,.081,.424,.434)
  for(let i=0;i<6;i++)box(hall,timber,9.57,4.451,-7.756+.086*i,2.189,.067,.077)
  box(hall,sage,9.57,4.526,-7.516,2.128,.096,.428,.027)
  for(let i=0;i<22;i++)box(hall,i%3?terracotta:timber,8.536+.099*i,4.847,-7.757,.079,.593,.067)
  for(const [x,z,phase] of [[7.282,-7.509,.54],[-10.174,-5.913,.13]]){
    const pot=group(hall,'Window planter',x,4,z)
    pot.scale.setScalar(.62)
    verticalGarden(pot,0,0,0,phase)
  }
}

// Align the upper landing doors to the lift centre in the podium at
// X 1.71, Z -10.14. The two-metre recess is clear of apartment doors.
function liftLanding(g,lite){
  const p=group(g,'Lift recess',1.71,4,-10.14)
  box(p,stone,0,1.495,-1.365,3.682,2.99,2.73)
  for(const x of [-1.167,1.643])box(p,stone,x,1.495,1.17,.16,2.99,2.34)
  box(p,teal,0,1.26,.044,1.994,2.52,.096)
  for(const s of [-1,1]){
    box(p,velvet,s*.378,1.16,.099,.75,2.32,.024)
    box(p,brass,s*.85,1.19,.14,.085,2.38,.181)
  }
  box(p,brass,0,2.433,.14,1.789,.122,.181)
  if(lite)return
  box(p,teal,0,2.76,.036,.47,.21,.078)
  numeral(p,1,-.019,2.76,.079,.069)
  box(p,teal,1.167,1.12,.052,.157,.361,.112)
  for(const y of [1.053,1.184])post(p,brass,1.167,y,.118,.035,.024,10).rotation.x=halfPi
  box(p,teal,.144,2.928,1.021,1.942,.124,.159)
  box(p,lamp,.144,2.853,1.021,1.819,.027,.114)
  for(let i=0;i<4;i++)box(p,brass,0,.003,.163+i*.028,1.529,.006,.014)
  for(let i=0;i<6;i++)box(p,timber,1.56,1.495,1.423+i*.134,.07,2.99,.081)
}

function gallery(g,x,z,yaw){
  const p=group(g,'Ceramic relief',x,5.657,z,yaw)
  box(p,teal,0,0,0,1.902,1.162,.071)
  box(p,stone,0,0,.039,1.847,1.087,.031)
  post(p,terracotta,-.397,.069,.074,.353,.031,28).rotation.x=halfPi
  for(let i=0;i<12;i++){
    const y=.45-.281*Math.cos(i*.41+z)
    box(p,i%3?teal:sage,-.811+.145*i,y*.5-.496,.104,.126,y,.037)
  }
  box(p,teal,0,.718,.061,1.18,.061,.131)
  box(p,lamp,0,.679,.067,1.123,.021,.092)
}
