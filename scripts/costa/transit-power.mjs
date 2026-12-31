import * as T from 'three'
import {group,mesh,box,beam,cyl} from './street-kit.mjs'
import {mat as m, sides, series, PI, cos, sin, tube, sheet} from './transit-kit.mjs'

export function bollard(root) {
  const post=group(root,'Reeded drum')
  const profile=(material,rows,segments=36)=>
    sheet(post,material,series(segments,0,2*PI),rows, (a,[y,r])=>[r*sin(a),y,r*cos(a)])
  cyl(post,m.iron,0,.009,0,.157,.018,.153,36)
  profile(m.dark,[[.015,.129],[.034,.119],[.048,.117],[.053,.107],[.123,.107],[.131,.098],[.659,.091]])
  for(let i=0;i<4;i++) {
    const a=i*PI/2+.533
    cyl(post,m.steel,.138*sin(a),.025,.138*cos(a),.009,.013,.009,6)
  }
  const slats=group(root,'Oiled iroko')
  for(let i=0;i<16;i++){
    const a=i*PI/8
    const stave=box(slats,i%3?m.wood:m.end,.098*sin(a),.393,.098*cos(a),.034,.526,.019,.004)
    stave.rotation.order='YXZ'
    stave.rotation.y=a
    stave.rotation.x=-.012
  }
  const head=group(root,'Shielded lantern')
  profile(m.dark,[[.652,.104],[.665,.109],[.703,.109],[.709,.104],[.715,.081]])
  for(const y of [.124,.665]) cyl(post,m.brass,0,y,0,.11,.009,.11,36)
  cyl(head,m.diffuser,0,.767,0,.08,.119,.08,32)
  for(let i=0;i<4;i++) {
    const a=i*PI/2
    box(head,m.dark,.088*sin(a),.767,.088*cos(a),.018,.118,.014,.003).rotation.y=a
  }
  for(const y of [.723,.748,.773,.798,.823])
    cyl(head,m.dark,0,y,0,.102,.006,.099,32)
  profile(m.dark,[[.826,.091],[.832,.112],[.855,.112],[.862,.109],[.873,.069]])
  cyl(head,m.dark,0,.872,0,.071,.005,.066,36)
  cyl(head,m.brass,0,.876,0,.017,.003,.016,24)
}

function display(g) {
  // Screen, charge gauge and a raised lightning glyph drawn from points.
  box(g,m.screen,0,1.315,.146,.327,.316,.019,.009)
  const face=group(g,'Charging gauge',0,1.315,.157)
  mesh(face,m.light,new T.TorusGeometry(.084,.005,6,32,PI*1.57)).rotation.z=-.087
  const bolt=new T.Shape()
  bolt.moveTo(.009,.063)
  for(const [x,y] of [[-.034,-.002],[-.006,-.002],[-.017,-.061],[.036,.013],[.006,.013]]) bolt.lineTo(x,y)
  bolt.closePath()
  mesh(face,m.paper,new T.ShapeGeometry(bolt),0,0,.002)
  for(const x of [-.03,-.015,0,.015,.03]) box(face,m.light,x,-.106,0,.009,.018,.004)
  box(g,m.dark,0,1.069,.142,.245,.083,.019,.008)
  for(const x of [-.064,0,.064]) cyl(g,m.steel,x,1.069,.154,.018,.01,.018,16).rotation.x=PI/2
  box(g,m.dark,0,.899,.14,.138,.145,.026,.011)
  for(let j=0;j<3;j++){
    const arc=new T.TorusGeometry(.019+j*.009,.0024,4,14,1.26)
    mesh(g,m.paper,arc,-.025,.898,.157).rotation.z=-.63
  }
  cyl(g,m.light,-.017,.898,.158,.006,.005,.006,8).rotation.x=PI/2
}

function flex(g) {
  // One continuous cable from the strain relief, past the lowest bend, to the plug.
  const route=[[-.151,.762,.013],[-.248,.693,.052],[-.278,.477,.126],
    [-.252,.236,.16],[-.113,.137,.192],[.133,.144,.191],
    [.297,.281,.176],[.325,.55,.123],[.322,.769,.036],[.356,.947,.029]]
  tube(g,m.rubber,route,.018,45,10)
  beam(g,m.dark,[-.143,.792,0],[-.238,.703,.052],.041,.029,14)
  for(let i=0;i<4;i++) {
    const a=new T.Vector3(...route[0]), b=new T.Vector3(...route[1])
    const at=t=>a.clone().lerp(b,t).toArray()
    beam(g,m.rubber,at(.748+i*.071),at(.791+i*.071),.031,.031,12)
  }
  beam(g,m.dark,[.201,1.111,.021],[.267,1.111,.021],.086,.077,18)
  beam(g,m.orange,[.263,1.111,.021],[.296,1.111,.021],.061,.063,18)
  tube(g,m.dark,[[.277,1.111,.021],[.318,1.109,.022],[.387,1.076,.024],
    [.385,1.03,.026],[.355,.947,.029]],.037,15,12)
  beam(g,m.orange,[.354,.939,.029],[.363,.966,.027],.033,.038,14)
  beam(g,m.rubber,[.356,.944,.029],[.342,.894,.028],.026,.021,12)
  tube(g,m.steel,[[.306,1.089,.02],[.284,1.024,.02],[.294,.979,.022],[.366,.979,.022]],.011,9)
  box(g,m.orange,.339,1.139,.021,.053,.012,.032,.005).rotation.z=-.24
}

export function charger(root) {
  const lower=group(root,'Service plinth')
  box(lower,m.iron,0,.026,0,.548,.052,.401,.022)
  box(lower,m.dark,0,.094,0,.399,.087,.313,.021)
  box(lower,m.ocean,0,.488,0,.34,.791,.222,.034)
  box(lower,m.dark,0,.51,.112,.254,.564,.012,.005)
  box(lower,m.ocean,0,.51,.118,.236,.54,.009,.004)
  for(const s of sides) {
    for(const k of sides) cyl(lower,m.steel,.229*s,.058,.159*k,.013,.016,.013,6)
    for(const y of [.27,.735])
      cyl(lower,m.steel,.087*s,y,.124,.007,.009,.007,6).rotation.x=PI/2
  }
  for(let i=0;i<7;i++) box(lower,m.dark,0,.323+.024*i,.125,.162,.01,.012)
  const head=group(root,'Enamel head')
  box(head,m.dark,0,1.164,0,.454,.82,.271,.039)
  box(head,m.paper,0,1.167,.099,.406,.772,.084,.036)
  box(head,m.ocean,0,1.164,-.079,.449,.815,.132,.042)
  box(head,m.dark,0,1.577,0,.404,.022,.22,.007)
  box(head,m.light,0,1.577,.111,.366,.013,.012,.005)
  box(head,m.dark,0,1.601,0,.443,.039,.253,.015)
  for(const s of sides) {
    box(head,m.orange,.226*s,1.16,-.012,.009,.671,.016)
    for(let j=0;j<8;j++)
      box(head,m.iron,.226*s,.837+j*.017,-.069,.009,.008,.073)
  }
  display(head)
  flex(group(root,'Docked plug'))
}
