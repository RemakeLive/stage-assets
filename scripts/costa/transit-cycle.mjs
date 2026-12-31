import * as T from 'three'
import {group, mesh, box, cyl, beam, finish} from './street-kit.mjs'
import {sides, series, mat as m, tube, sheet, PI, sin, cos} from './transit-kit.mjs'

const hide = finish('Cognac saddle',0x894528,.52,0,'leather')
const cloth = finish('Olive canvas',0x77774e,.81,0,'linen')
const tail = finish('Ruby reflector',0xac1225,.18,.18,null,{emissive:0x8b150e})
const wheelY = .349, rear = -.529, front = .53
const spin = (g, mat, x,y,z,r,w,n=16) => {
  const o = cyl(g,mat,x,y,z,r,w,r,n)
  o.rotation.x = PI / 2
}

function wheels(g) {
  for (const x of [front,rear]) {
    mesh(g,m.rubber,new T.TorusGeometry(.327,.022,8,44),x,wheelY,0)
    const ring = (mat, path, profile) => sheet(g,mat,path,profile,
      (a,[r,z])=>[x+r*cos(a),wheelY+r*sin(a),z])
    const path = series(44,0,2*PI)
    ring(m.steel,path,[[.307,.013],[.297,.011],[.29,0],[.297,-.011],[.307,-.013]])
    for (const s of sides)
      ring(m.paper,path,[[.318,.020*s],[.322,.022*s]])
    spin(g,m.steel,x,wheelY,0,.021,.101)
    for(const s of sides) {
      spin(g,m.dark,x,wheelY,.041*s,.034,.008)
      spin(g,m.steel,x,wheelY,.064*s,.015,.012,6)
    }
    for(let i=0;i<24;i++) {
      const a=i*PI/12, b=a+(i%2?.417:-.417)
      beam(g,m.steel,[x+.029*cos(b),wheelY+.029*sin(b),i%2?.041:-.041],
        [x+.293*cos(a),wheelY+.293*sin(a),0],.00172,.00172,4)
    }
    beam(g,m.dark,[x,wheelY-.291,0],[x,wheelY-.269,0],.0042)
    for (const a of [.083, .083+PI]) {
      box(g,m.orange,x+.232*cos(a),wheelY+.232*sin(a),0,.021,.074,.008,.003).rotation.z=a
    }
    // Rolled-edge mudguards, stay bridges, rubber flap and brake light.
    const sweep = series(24, x===rear?.31:.965, x===rear?3.337:3.552)
    ring(m.ocean,sweep,[[.352,-.032],[.365,-.029],[.371,-.012],[.371,.012],[.365,.029],[.352,.032]])
    for(const s of sides) {
      for(const a of (x===rear ? [2.14,3.049] : [3.268])) {
        beam(g,m.steel,[x,wheelY,.054*s],[x+.363*cos(a),wheelY+.363*sin(a),.026*s],.003,.003,6)
      }
    }
    const a=sweep.at(-1)
    box(g,m.rubber,x+.364*cos(a)+.009,wheelY+.364*sin(a)-.038,0,.013,.082,.063).rotation.z=a-PI
  }
  box(g,tail,-.899,.399,0,.018,.046,.047,.006)
}

function frame(g) {
  const axle = [-.104,.298,0], seat = [-.244,.815,0], crown = [.377,.797,0]
  beam(g,m.orange,axle,seat,.018,.016,12)
  beam(g,m.steel,seat,[-.268,.919,0],.012,.012,12)
  tube(g,m.orange,[axle,[.041,.395,0],[.168,.587,0],[.246,.69,0],crown],.022,12,12)
  tube(g,m.orange,[[-.206,.69,0],[.058,.724,0],[.241,.807,0],[.361,.845,0]],.016,10,10)
  const top = [.347,.88,0]
  beam(g,m.orange,[.408,.699,0],top,.024,.022,12)
  beam(g,m.steel,[.394,.735,0],[.403,.699,0],.026,.026,12)
  beam(g,m.dark,[.347,.878,0],[.329,.929,0],.021,.018,12)
  beam(g,m.steel,[.332,.91,0],[.37,.972,0],.014,.014)
  for(const s of sides) {
    const a=[rear,wheelY,.054*s]
    beam(g,m.orange,[-.104,.298,.028*s],a,.012,.009)
    beam(g,m.orange,[-.225,.752,.012*s],a,.011,.008)
    tube(g,m.orange,[[front,wheelY,.054*s],[.475,.421,.054*s],
      [.402,.656,.043*s],[.396,.71,.017*s]],.012,9)
    spin(g,m.steel,rear,wheelY,.054*s,.014,.012,8)
  }
  // The saddle widens behind the seatpost and narrows toward the stem.
  for (const s of sides)
    beam(g,m.steel,[-.351,.914,.043*s],[-.152,.922,.012*s],.005,.005,6)
  const saddle = [[-.392,.047,.943],[-.378,.073,.946],[-.334,.082,.947],[-.284,.079,.942],
    [-.231,.046,.938],[-.166,.025,.939],[-.134,.016,.94]]
  sheet(g,hide,saddle,[[-1,-.019],[-.938,.001],[-.6,.014],[0,.018],[.6,.014],[.938,.001],[1,-.019]],
    ([x,r,h],[s,dy])=>[x,h+dy,r*s],true)
  for(const [x,r,h] of [saddle[0],saddle.at(-1)])
    box(g,hide,x,h-.003,0,.011,.031,2*r,.004)
  // Bowed handlebars and brake cables routed to each caliper.
  const bar = [[.202,1.021,-.303],[.278,1.007,-.197],[.364,.979,-.124],
    [.37,.971,0],[.364,.979,.124],[.278,1.007,.197],[.202,1.021,.303]]
  tube(g,m.steel,bar,.012,20,10)
  for(const s of sides) {
    beam(g,hide,[.202,1.021,-.303*s],[.272,1.008,-.203*s],.018,.017,10)
    beam(g,m.dark,[.274,1.008,-.2*s],[.291,1.006,-.182*s],.018,.018)
    beam(g,m.dark,[.28,1.002,-.191*s],[.283,1.011,-.287*s],.007,.004)
    tube(g,m.dark,[[.288,1.003,-.189*s],[.399,.933,-.136*s],
      [.435,.822,-.059*s],[.374,.78,-.035*s]],.0034,12,5)
  }
  beam(g,m.dark,[.326,.987,.148],[.324,1.014,.135],.009)
  cyl(g,m.brass,.324,1.018,.135,.025,.009,.024,14)
  cyl(g,m.brass,.324,1.028,.135,.024,.012,.014,14)
  for(const s of sides){
    beam(g,m.dark,[.431,.627,.044*s],[.413,.691,.038*s],.006)
    box(g,m.dark,.437,.628,.021*s,.041,.012,.018)
  }
  tube(g,m.dark,[[.584,.737,0],[.435,.763,0],[.393,.704,0]],.006,6)
  beam(g,m.dark,[.539,.753,0],[.598,.753,0],.036,.044,14)
  beam(g,m.diffuser,[.599,.753,0],[.61,.753,0],.037,.036,14)
}
function drive(g) {
  spin(g,m.dark,-.104,.298,0,.035,.114)
  spin(g,m.dark,-.104,.298,.061,.088,.009,28)
  spin(g,m.steel,-.104,.298,.067,.079,.006,28)
  spin(g,m.dark,rear,wheelY,.059,.043,.012)
  for (let i=0;i<5;i++) {
    const a = i*2*PI/5
    spin(g,m.dark,-.104+.051*cos(a),.298+.051*sin(a),.071,.018,.003,10)
  }
  for (const s of sides) {
    const end=[-.104+.114*s,.298-.106*s,.081*s]
    beam(g,m.steel,[-.104,.298,.077*s],end,.014,.011,8)
    spin(g,m.dark,end[0],end[1],.121*s,.008,.101)
    box(g,m.dark,end[0],end[1],.132*s,.072,.017,.086)
    box(g,m.orange,end[0]-.036,end[1],.132*s,.006,.009,.057)
    beam(g,m.dark,[rear,wheelY+.043*s,.064],[-.104,.298+.088*s,.064],.004,.004,5)
  }
  spin(g,m.steel,-.104,.298,.086,.018,.015,8)
}

function pannier(g) {
  for (const s of sides) {
    tube(g,m.dark,[[rear,wheelY,.069*s],[-.764,.692,.076*s],[-.742,.736,.073*s],
      [-.327,.736,.073*s],[-.294,.71,.073*s],[rear,wheelY,.069*s]],.005,16,6)
    beam(g,m.dark,[-.279,.71,.064*s],[-.216,.719,.012*s],.005)
  }
  for (const x of [-.695,-.611,-.523,-.426,-.35])
    beam(g,m.dark,[x,.738,-.074],[x,.738,.074],.006)
  const bag = group(g,'Waxed pannier',-.568,.534,.166)
  const outline = [[-.91,-1],[.91,-1],[1,-.77],[1,.77],[.91,1],[-.91,1],[-1,.77],[-1,-.77],[-.91,-1]]
  sheet(bag,cloth,outline,[[-.169,.107,.053],[-.147,.119,.064],[.108,.153,.069],[.153,.129,.059]],
    ([x,z],[y,w,d])=>[x*w,y,z*d],true)
  box(bag,hide,0,-.163,0,.214,.016,.108,.006)
  box(bag,cloth,0,.161,.002,.317,.038,.129,.017)
  box(bag,cloth,0,.103,.067,.299,.119,.021,.009)
  for(const s of sides) {
    box(bag,hide,.083*s,.036,.082,.023,.261,.008).rotation.x=.047
    box(bag,m.brass,.083*s,.058,.089,.032,.034,.009)
    box(bag,hide,.083*s,.058,.095,.014,.017,.005)
    box(bag,hide,.083*s,.177,-.034,.022,.014,.239)
    box(bag,hide,.083*s,.192,-.117,.022,.046,.012)
  }
  for(const x of [-.093,.093]) {
    box(bag,hide,x,.164,-.092,.028,.109,.012)
    box(bag,m.brass,x,.128,-.088,.032,.014,.024)
  }
  box(bag,m.paper,0,-.071,.068,.071,.015,.009)
}

export function bicycle(root) {
  const stand=group(root,'Steel staple',0,0,-.192)
  tube(stand,m.steel,[[-.414,.01,0],[-.414,.613,0],[-.396,.718,0],[-.303,.751,0],
    [.303,.751,0],[.396,.718,0],[.414,.613,0],[.414,.01,0]],.024,30,12)
  for (const x of [-.414,.414]) {
    cyl(stand,m.dark,x,.011,0,.092,.022,.092,16)
    cyl(stand,m.steel,x,.028,0,.045,.024,.034,12)
    for(const dx of [-.065,.065]) cyl(stand,m.steel,x+dx,.024,0,.009,.01,.009,6)
  }
  const cycle=group(root,'Marigold commuter')
  wheels(cycle)
  frame(cycle)
  drive(cycle)
  pannier(cycle)
  tube(cycle,m.rubber,[[-.105,.654,.034],[-.105,.654,-.179],[-.105,.686,-.232],
    [-.105,.777,-.226],[-.105,.804,-.189],[-.105,.805,.034]],.011,12)
  beam(cycle,m.dark,[-.105,.637,.034],[-.105,.819,.034],.019,.019,10)
  beam(cycle,m.orange,[-.105,.711,.034],[-.105,.732,.034],.021,.021,10)
}
