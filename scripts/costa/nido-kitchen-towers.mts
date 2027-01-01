import type {Detail as CostaDetail} from "../../sdk/shared/types.mjs"
import type {Object3D as CostaObject3D,Group as CostaGroup} from 'three'
import * as T from 'three'
import {m,pi,group,mesh,box,cyl,lathe,curve,beam} from './villa-kit.mjs'
import {steel,enamel,clear} from './modules-kit.mjs'
import {oak,green,brass,celadon,tint,casework,plinth,facade,pull,drawer,display} from './nido-kitchen-kit.mjs'

// The paired towers share a return, crown and top vent.
function tower(g:CostaObject3D,w:number,compact:CostaDetail){
  plinth(g,w)
  casework(g,w,.106,2.52,.617)
  box(g,enamel,0,2.328,.607,w-.039,.361,.021)
  facade(g,0,2.335,.651,w-.006,.301,oak,compact)
  box(g,brass,0,2.2,.664,w*.274,.011,.027,compact?0:.004)
  box(g,green,0,2.163,.631,w-.006,.03,.04)
  for(let i=-1;i<=1;i++)box(g,brass,0,2.161+i*.008,.652,w-.046,.002,.003)
  if(!compact)for(let i=-8;i<=8;i++)
    box(g,enamel,i*w/21,2.503,.618,w*.034,.01,.006)
}

function cooler(g:CostaObject3D){
  box(g,m.bone,0,1.515,.048,.853,1.25,.046)
  for(const s of [-1,1]){
    box(g,m.bone,s*.41,1.515,.339,.04,1.25,.534)
    box(g,m.bone,0,1.515+s*.606,.339,.79,.038,.534)
    box(g,m.lamp,s*.389,1.663,.452,.012,.753,.022)
  }
  for(let i=0;i<4;i++){
    const y=1.168+i*.245
    box(g,clear,0,y,.315,.787,.014,.465)
    box(g,steel,0,y,.549,.784,.022,.016)
    for(const s of [-1,1])
      box(g,steel,.381*s,y-.012,.309,.024,.014,.449)
  }
  for(const s of [-1,1]){
    box(g,clear,s*.192,1.035,.558,.371,.196,.012)
    box(g,steel,s*.192,1.135,.558,.37,.018,.026)
    for(let i=0;i<4;i++){
      const fruit=mesh(g,i%2?m.umber:m.clay,new T.SphereGeometry(.05,8,6),
        .192*s+(i%2-.5)*.11,.977,.438-.13*Math.floor(i/2))
      fruit.scale.y=1.133
    }
  }
  for(let k=0;k<3;k++){
    const x=-.303+k*.129
    lathe(g,k%2?green:m.bone,x,1.176,.346,
      [[0,0],[.049,0],[.049,.133],[.021,.165],[.021,.195],[0,.195]],12)
    cyl(g,brass,x,1.374,.346,.024,.013,.024,10)
  }
  for(let k=0;k<3;k++){
    const x=.071+k*.117
    cyl(g,k%2?celadon:m.bone,x,1.481,.393,.039,.119,.052,10)
    cyl(g,green,x,1.542,.393,.056,.011,.056,10)
  }
}

export function fridge(root:CostaGroup,compact:CostaDetail=false){
  const g=group(root,'Refrigerator')
  tower(g,.9,compact)
  if(!compact)cooler(g)
  else box(g,m.bone,0,1.52,.08,.823,1.286,.083)
  drawer(root,'Freezer',0,.107,.881,.9,compact,true)
  for(const s of [-1,1]){
    const door=group(root,s<0?'FridgeLeft':'FridgeRight',.447*s,1.513,.651)
    const x=-.222*s
    facade(door,x,0,0,.444,1.256,oak,compact)
    pull(door,-.389*s,-.083,0,.648,true,compact)
    if(s<0){
      box(door,green,x,.384,.004,.193,.103,.011,compact?0:.005)
      display(door,x-.034,.394,.012,'04',compact)
      display(door,x+.036,.394,.012,'-18',compact)
      box(door,brass,x,.361,.014,.129,.004,.003)
    }
    if(compact)continue
    // A shallow seal at the rear of each door clears the shelf nosings.
    box(door,enamel,x,0,-.033,.424,1.236,.011)
    box(door,m.bone,x,0,-.043,.393,1.193,.025)
    for(const y of [-.453,-.103,.247]){
      box(door,clear,x,y,-.074,.342,.015,.045)
      box(door,clear,x,y+.049,-.095,.342,.106,.008)
      box(door,steel,x,y+.099,-.095,.343,.013,.012)
    }
    for(const y of [-.528,.528])
      cyl(door,steel,-.006*s,y,-.004,.008,.102,.008,8)
  }
}

function convection(root:CostaGroup,g:CostaObject3D,compact:CostaDetail) {
  box(g,enamel,0,1.473,.587,.742,.148,.128)
  display(g,0,1.489,.655,'19:05',compact,.016)
  for(const s of [-1,1]){
    const x=.244*s
    cyl(g,brass,x,1.477,.677,.042,.058,.042,compact?8:20).rotation.x=pi/2
    if(compact)continue
    cyl(g,enamel,x,1.477,.706,.034,.007,.034,16).rotation.x=pi/2
    box(g,m.lamp,x,1.499,.711,.003,.017,.003)
    for(let j=-5;j<=5;j++){
      const a=j*.431
      box(g,steel,x+.056*Math.sin(a),1.477+.056*Math.cos(a),.652,.004,.007,.003).rotation.z=-a
    }
    for(let k=0;k<2;k++){
      const px=s*(.104+.045*k)
      box(g,steel,px,1.487,.652,.018,.003,.003)
      if(k)box(g,steel,px,1.487,.652,.003,.018,.003)
    }
  }
  if(!compact)for(let k=-7;k<=7;k++)
    box(g,m.frame,.018*k,1.431,.654,.012,.012,.006)
  box(g,enamel,0,1.148,.093,.713,.531,.088)
  for(const s of [-1,1]){
    box(g,m.frame,s*.323,1.142,.369,.068,.524,.478)
    box(g,m.frame,0,1.142+.233*s,.369,.594,.048,.478)
  }
  const door=group(root,'OvenDoor',0,.898,.65)
  for(const s of [-1,1]){
    box(door,enamel,s*.33,.25,-.02,.082,.496,.04,compact?0:.003)
    box(door,enamel,0,.25+s*.202,-.02,.581,.092,.04,compact?0:.003)
    box(door,brass,0,.25+s*.16,-.004,.577,.003,.011)
  }
  box(door,tint,0,.25,-.021,.581,.319,.017)
  pull(door,0,.446,0,.582,false,compact)
  if(compact)return
  // The glazed leaf opens clear of the two telescopic racks.
  for(const y of [1.049,1.244]){
    for(const z of [.195,.568])beam(g,steel,[-.279,y,z],[.279,y,z],.005,.005,6)
    for(let j=-6;j<=6;j++)
      beam(g,steel,[.043*j,y,.189],[.043*j,y,.573],.003,.003,6)
    for(const s of [-1,1])box(g,steel,.28*s,y-.012,.377,.023,.02,.416)
  }
  cyl(g,m.frame,0,1.138,.145,.164,.029,.164,24).rotation.x=pi/2
  cyl(g,steel,0,1.138,.163,.047,.012,.047,16).rotation.x=pi/2
  for(let i=0;i<14;i++){
    const a=pi*i/7
    box(g,enamel,.098*Math.cos(a),1.138+.098*Math.sin(a),.161,.083,.014,.007).rotation.z=a+.23
  }
  box(g,m.lamp,0,1.351,.497,.289,.014,.021)
}

function coffee(g:CostaObject3D,compact:CostaDetail) {
  box(g,enamel,0,1.836,.331,.741,.56,.242)
  for(const s of [-1,1])box(g,steel,s*.301,1.839,.54,.136,.56,.203)
  box(g,enamel,0,2.036,.548,.741,.201,.206)
  display(g,0,2.049,.655,'02',compact,.016)
  box(g,enamel,0,1.583,.548,.74,.067,.206)
  box(g,steel,0,1.626,.546,.464,.024,.199)
  box(g,brass,0,1.854,.548,.189,.173,.165,compact?0:.023)
  for(const s of [-1,1]){
    const x=.071*s
    cyl(g,steel,x,1.757,.571,.013,.047,.018,8)
    if(compact)cyl(g,m.bone,x,1.678,.571,.035,.08,.054,10)
    else{
      lathe(g,m.bone,x,1.639,.571,[[0,0],[.033,0],[.05,.081],[.044,.081],[.029,.013],[0,.013]],12)
      cyl(g,m.dark,x,1.705,.571,.04,.003,.041,12)
      curve(g,m.bone,[[x+.041*s,1.704,.571],[x+.071*s,1.696,.571],[x+.064*s,1.665,.571],[x+.037*s,1.665,.571]],.006,6)
    }
    cyl(g,brass,s*.301,2.039,.664,.032,.028,.032,compact?8:16).rotation.x=pi/2
  }
  if(compact)return
  for(let j=-9;j<=9;j++)box(g,enamel,j*.022,1.638,.555,.008,.003,.151)
  for(let j=-2;j<=2;j++)box(g,brass,j*.038,1.981,.656,.023,.006,.013)
  curve(g,steel,[[-.216,1.927,.572],[-.219,1.845,.617],[-.189,1.781,.619],[-.188,1.716,.619]],.009,8)
}

export function oven(root:CostaGroup,compact:CostaDetail=false) {
  const g=group(root,'OvenAndCoffee')
  tower(g,.75,compact)
  drawer(root,'WarmingDrawer',0,.57,.884,.75,compact)
  drawer(root,'PotDrawer',0,.107,.57,.75,compact,true)
  convection(root,g,compact)
  coffee(g,compact)
}
