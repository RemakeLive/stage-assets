import {m,pi,group,box,cyl,lathe,beam,curve,vase} from './villa-kit.mjs'
import {steel} from './modules-kit.mjs'

function faucet(g,x) {
  const tap=group(g,'Mixer',x,.773,-.164)
  lathe(tap,m.brass,0,0,0,[[0,0],[.031,0],[.031,.011],[.018,.016],[.018,.126],[.013,.13]],20)
  curve(tap,m.brass,[[0,.119,0],[0,.252,0],[0,.297,.022],
    [0,.319,.071],[0,.318,.133],[0,.289,.178],[0,.247,.186]],.014,24)
  cyl(tap,m.brass,0,.237,.186,.018,.037)
  cyl(tap,steel,0,.218,.186,.014,.008)
  for(const side of [-1,1]){
    const xx=.128*side
    cyl(tap,m.brass,xx,.008,0,.032,.016)
    cyl(tap,m.brass,xx,.042,0,.018,.066)
    box(tap,m.brass,xx+.019*side,.079,0,.088,.014,.021,.006)
    cyl(tap,side<0?m.clay:m.art,xx,.086,0,.006,.003,.006,8)
  }
}

function vessel(g,x) {
  const bowl=lathe(g,m.bone,x,.773,.062,[
    [0,0],[.093,0],[.112,.008],[.159,.051],[.179,.094],[.183,.132],
    [.18,.138],[.169,.138],[.165,.131],[.163,.096],[.145,.061],[.11,.029],[.05,.017],[0,.017],
  ],32)
  bowl.scale.x=1.47
  cyl(g,steel,x,.794,.062,.029,.009,.029,24)
  cyl(g,m.dark,x,.8,.062,.024,.006,.024,24)
  cyl(g,m.brass,x,.806,.062,.027,.007,.026,24)
  faucet(g,x)
}
function lights(g,x) {
  for(const [mat,r,z] of [[m.walnut,.319,-.232],[m.brass,.316,-.214],[m.mirror,.299,-.196]]){
    const disc=cyl(g,mat,x,1.544,z,r,.021,r,48)
    disc.rotation.x=pi/2
    disc.scale.z=1.374
  }
  const lamp=group(g,'Picture light',x,2.067,-.241)
  box(lamp,m.brass,0,0,.019,.18,.081,.047,.012)
  for(const s of [-1,1]){
    beam(lamp,m.brass,[s*.068,0,.016],[s*.068,0,.123],.009)
    beam(lamp,m.brass,[s*.229,0,.126],[s*.274,0,.126],.027,.027,16)
    beam(lamp,m.frame,[s*.235,0,.126],[s*.241,0,.126],.029,.029,16)
  }
  beam(lamp,m.lamp,[-.235,0,.126],[.235,0,.126],.024,.024,16)
}
function front(g,x,y) {
  box(g,m.walnut,x,y,.241,.866,.289,.027,.007)
  for(let i=0;i<28;i++){
    const xx=x+(i-13.5)*.03
    box(g,m.oak,xx,y,.26,.018,.268,.018)
  }
  for(const s of [-1,1])
    box(g,m.brass,x+s*.104,y+.065,.274,.015,.016,.032)
  box(g,m.brass,x,y+.065,.291,.249,.02,.016,.006)
}
// Bottom drawers pull towards +Z by up to 360 mm.
function drawer(g,s) {
  const x=.438*s
  const slide=group(g,s<0?'VanityDrawerL':'VanityDrawerR',x,.287,0)
  front(slide,0,0)
  box(slide,m.timber,0,-.118,-.002,.815,.023,.459)
  box(slide,m.oak,0,-.016,-.22,.815,.217,.022)
  for(const side of [-1,1]){
    box(slide,m.oak,side*.397,-.016,0,.021,.217,.442)
    box(slide,steel,side*.412,-.043,0,.009,.026,.412)
    box(slide,m.linen,side*.195,-.064,-.016,.341,.083,.328,.032)
    box(slide,s>0?m.moss:m.canvas,side*.195,.029,-.016,.338,.099,.312,.032)
  }
}
function tray(g) {
  box(g,m.tile,0,.789,.043,.221,.033,.342,.015)
  for(const s of [-1,1]) {
    const x=.049*s
    cyl(g,s>0?m.art:m.olive,x,.893,.001,.042,.175,.042,20)
    cyl(g,m.brass,x,.997,.001,.021,.034)
    box(g,m.brass,x,1.023,.018,.017,.016,.059,.004)
    cyl(g,m.linen,x,.876,.001,.043,.05,.043,20)
  }
  box(g,m.bone,0,.827,.125,.115,.043,.079,.018)
  vase(g,-.783,.773,.016,m.clay,.566,3)
  for(let j=0;j<2;j++)
    box(g,j?m.linen:m.moss,.782,.806+.063*j,.056,.181,.064,.297,.026)
}
export function vanity(g) {
  const cabinet=group(g,'FlutedCabinet')
  box(cabinet,m.frame,0,.055,-.031,1.673,.11,.441)
  box(cabinet,m.walnut,0,.123,-.011,1.784,.03,.513)
  box(cabinet,m.walnut,0,.592,-.009,1.783,.306,.47)
  for(const x of [-.88,0,.88])
    box(cabinet,m.walnut,x,.289,-.01,.021,.308,.466)
  for(const s of [-1,1]){
    front(cabinet,s*.438,.587)
    drawer(g,s)
  }
  box(cabinet,m.stone,0,.755,.029,1.8,.036,.542,.009)
  box(cabinet,m.stone,0,.825,-.234,1.8,.161,.043,.005)
  const splash=group(g,'TravertineWall')
  box(splash,m.basalt,0,1.1,-.282,1.798,2.2,.036)
  for(let i=0;i<12;i++)
    box(splash,i%3?m.travertine:m.stone,(i-5.5)*.15,1.479,-.254,.147,1.439,.023,.002)
  const dressing=group(g,'Washstands')
  for(const s of [-1,1]){
    vessel(dressing,s*.438)
    lights(dressing,s*.438)
  }
  tray(dressing)
}
