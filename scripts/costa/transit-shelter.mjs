import {group, box, cyl, beam} from './street-kit.mjs'
import {sides, series, mat as m, tube, sheet, PI, sin, cos} from './transit-kit.mjs'

// The same stations define the arc of the ribs, the glazing and both edge rails.
function canopy(parent) {
  const g = group(parent, 'Cantilever canopy')
  const elbow = series(10, 0, PI / 2).map(a => [2.191 + .307 * sin(a), -.252 - .307 * cos(a), sin(a), -cos(a)])
  const crown = series(12, -.252, .853).slice(1).map(z => {
    const t = (z + .252) / 1.105
    return [2.498 + .114 * sin(2.502 * t), z, 1, -.258 * cos(2.502 * t)]
  })
  const path = [[.166, -.559, 0, -1], ...elbow, ...crown]
  const ribs = [-1.824, -.711, .411, 1.524]
  for (const x of ribs) {
    const at = ([y, z, ny, nz], [u, v]) => [x + u, y + v * ny, z + v * nz]
    const w = .034, h = .047
    for (const s of sides) {
      sheet(g, m.dark, path, [[-w, s*h], [w, s*h]], at, s < 0)
      sheet(g, m.dark, path, [[s*w, -h], [s*w, h]], at, s > 0)
      sheet(g, m.steel, path, [[s*(w+.001), -.027], [s*(w+.001), -.016]], at, s > 0)
    }
    box(g, m.dark, x, .125, -.559, .089, .204, .121, .008)
    box(g, m.iron, x, .019, -.559, .196, .038, .233, .009)
    for (const dx of [-.068, .068]) for (const dz of [-.081, .081])
      cyl(g, m.steel, x+dx, .047, -.559+dz, .013, .019, .013, 6)
    const root = x>1 ? [x,2.216,-.25] : [x,1.921,-.529]
    beam(g, m.dark, root, [x,2.553,.23], .023,.023,10)
    for (const [y,z] of [[1.945, -.505], [2.525, .203]])
      cyl(g, m.steel, x, y, z, .025, .084, .025, 10).rotation.z = PI / 2
  }
  for (let i=1; i<ribs.length; i++) {
    const left = ribs[i-1] + .018, right = ribs[i] - .018
    sheet(g, m.glass, path, [left, right], ([y,z,ny,nz],x) => [x,y+.023*ny,z+.023*nz])
    // Visibility bands sit on the glass with discrete breaks at each rib.
    for (const y of [.949, .994, 1.438]) {
      box(g, y===.949 ? m.ocean : m.paper, (left+right)/2, y, -.535, right-left, y===.949?.039:.014, .005)
    }
    for (let k=0; k<10; k++)
      cyl(g,m.paper,left+.062+k*.105,1.385,-.528,.013,.006,.013,8).rotation.x = PI / 2
  }
  for (const [y,z] of [[.184,-.559],[2.18,-.559],[2.578,.536]])
    box(g,m.dark,-.15,y,z,3.418,.034,.047)
  // Opal downlights below individual hardwood sun baffles.
  for (let i=0;i<9;i++) {
    const [y,z,,slope] = crown[i]
    box(g,i%3===1?m.end:m.wood,-.15,y-.075,z,3.477,.078,.038,.005).rotation.x = Math.atan(slope)
    if (i===2 || i===7) box(g,m.diffuser,-.15,y-.116,z,3.241,.009,.02)
  }
  box(g,m.ocean,-.15,2.515,.852,3.62,.195,.094,.018)
  box(g,m.steel,-.15,2.61,.855,3.636,.017,.101,.005)
  box(g,m.diffuser,-.15,2.416,.878,3.42,.007,.017)
  // Small line symbol, shown on the fascia rather than sticker textures.
  box(g,m.orange,-1.42,2.516,.901,.445,.029,.008)
  for(const x of [-1.632,-1.418,-1.204])
    cyl(g,m.paper,x,2.516,.907,.039,.007,.039,14).rotation.x=PI/2

  const bus = group(g,'Transit insignia',1.473,2.516,.902)
  box(bus,m.paper,0,0,0,.133,.119,.008,.003)
  box(bus,m.ocean,0,.009,.006,.109,.058,.006)
  box(bus,m.orange,0,.048,.006,.063,.009,.006)
  for(const s of sides) {
    box(bus,m.paper,s*.043,-.067,.001,.02,.021,.009)
    cyl(bus,m.ocean,s*.041,-.04,.007,.009,.007,.009,10).rotation.x=PI/2
  }
  // Wind screen on the upwind end, leaving the passenger approach open.
  const x = -1.824
  sheet(g,m.glass,[-.554,.333],[.239,2.164],(z,y)=>[x,y,z])
  box(g,m.dark,x,1.203,.34,.045,1.963,.032)
  for (const y of [.239,2.164]) box(g,m.dark,x,y,-.104,.044,.033,.912)
  for (const y of [.949,.994,1.438]) box(g,y===.949?m.ocean:m.paper,x,y,-.091,.006,y===.949?.039:.014,.859)
}

function seating(parent) {
  const g = group(parent, 'Iroko perch', -.597, 0, -.189)
  for(const x of [-.906,.906]) {
    box(g,m.dark,x,.215,0,.073,.388,.143,.01)
    box(g,m.dark,x,.398,0,.076,.064,.512,.008)
    box(g,m.iron,x,.014,0,.179,.028,.348,.008)
    for(const z of [-.134,.134]) cyl(g,m.steel,x,.036,z,.012,.016,.012,6)
  }
  for (let i=0;i<6;i++) {
    const z = -.195 + i * .078
    box(g,i%3?m.wood:m.end,0,.449,z,2.153,.046,.067,.006)
    for(const x of [-.906,.906]) cyl(g,m.steel,x,.472,z,.005,.003,.005,6)
  }
  for(const x of [-1.045, -.352, .352, 1.045]) {
    tube(g,m.dark,[[x,.408,-.255],[x,.621,-.252],[x,.665,-.212],
      [x,.649,.122],[x,.618,.171],[x,.419,.171]],.018,14)
    box(g,m.wood,x,.679,-.013,.052,.026,.266,.008).rotation.x=.052
  }
}

function stopSign(parent) {
  const g = group(parent,'Route totem',1.424,0,-.215)
  box(g,m.iron,0,.027,0,.59,.054,.315,.012)
  box(g,m.ocean,0,1.132,0,.471,2.228,.183,.028)
  box(g,m.orange,.238,1.118,0,.044,2.198,.187,.012)
  for (const x of [-.246,.246]) for(const z of [-.126,.126])
    cyl(g,m.steel,x,.061,z,.014,.016,.014,6)
  box(g,m.paper,-.012,1.356,.095,.384,.838,.012,.004)
  // Schematic two-line network and transfer stops.
  const stop=(x,y,r,color)=>cyl(g,color,x,y,.113,r,.005,r,12).rotation.x=PI/2
  for(const [x,c] of [[-.126,m.ocean],[.014,m.orange]]) {
    box(g,c,x,1.343,.104,.014,.532,.005)
    for (let i=0;i<6;i++) {
      const y=1.114+i*.093
      stop(x,y,.021,c)
      box(g,m.dark,x+.055,y,.107,.057,.007,.004)
      box(g,m.steel,x+.049,y-.014,.107,.045,.004,.004)
    }
  }
  box(g,m.dark,-.056,1.392,.115,.139,.022,.007)
  for(const x of [-.126,.014]) stop(x,1.392,.015,m.paper)
  box(g,m.ocean,-.012,1.691,.106,.347,.072,.007)
  box(g,m.screen,-.012,.765,.099,.182,.209,.026,.011)
  cyl(g,m.light,-.012,.779,.116,.052,.012,.052,20).rotation.x=PI/2
  cyl(g,m.dark,-.012,.779,.125,.034,.012,.034,20).rotation.x=PI/2
  // Raised route number 07.
  for(const [x,segments] of [[-.099,'abcdef'],[.072,'abc']]) {
    const bars = {a:[0,.113],b:[.055,.057],c:[.055,-.057],d:[0,-.113],e:[-.055,-.057],f:[-.055,.057]}
    for (const s of segments) {
      const [u,v]=bars[s]
      box(g,m.diffuser,x+u,2.008+v,.097,u?.024:.11,u?.111:.024,.011)
    }
  }
}

export function shelter(root) {
  canopy(root)
  seating(root)
  stopSign(root)
}
