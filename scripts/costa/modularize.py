#!/usr/bin/env python3
"""Modularize building GLBs into atomic, deduplicated modules + compositions.

Source GLBs (catalog ``Buildings``/``Architecture``) ship each building as one
baked file: geometry welded per assembly and material, with the same elements
copied into every variant (shell / furnished / medium / distant). This tool
cuts every building into its smallest connected elements (triangles joined by
shared edges -- never joined elements or large groups), stores each unique
element once in sharded binary module packs with shared external textures,
and rewrites each building as a composition JSON: placements (module index,
position, yaw, assembly) that assemble the building in the original frame.

Module ids are ``m-<sha256[:20]>`` of the canonical element (relative
positions rounded to 0.1 mm, normals, UVs, colour, topology, material key),
canonicalised over the four Y yaws so rotated copies share one module.
Recomposing a composition reproduces the source triangles within 0.25 mm.

Storage format (see docs/modular-buildings.md):
  public/assets/modules/pack-NN.bin     binary records (pos/normal/uv/colour/indices)
  public/assets/modules/materials.json  shared glTF materials (external textures)
  public/assets/modules/textures/       deduplicated texture images by hash
  public/assets/modules.json            global index: id -> shard, offset, sizes, uses
  public/assets/compositions/<id>.stage-composition.json  per-building placements

Usage (from the repository root):
  python3 scripts/costa/modularize.py            # build packs + compositions
  python3 scripts/costa/modularize.py --verify   # recompose and compare
  python3 scripts/costa/modularize.py --only costa-villa,cottage
  python3 scripts/costa/modularize.py --extract m-xxxx out.glb   # one piece as GLB
Stdlib only; deterministic output (sorted ids, no timestamps).
"""
import collections, hashlib, json, math, struct, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / 'public' / 'assets'
MODULES_DIR = ASSETS / 'modules'
COMP_DIR = ASSETS / 'compositions'
SHARDS = 16
FT = {5126:'f', 5123:'H', 5125:'I', 5121:'B', 5120:'b', 5122:'h'}
NC = {'SCALAR':1, 'VEC2':2, 'VEC3':3, 'VEC4':4}
EXT = {'image/png':'.png', 'image/jpeg':'.jpg', 'image/webp':'.webp'}

# ---------- GLB reading ----------
def load_glb(path):
    d = Path(path).read_bytes()
    if d[:4] != b'glTF': raise ValueError(f'{path}: not a GLB')
    ln = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20+ln])
    off = 20+ln; bln = struct.unpack('<I', d[off:off+4])[0]
    return j, d[off+8:off+8+bln]

def acc_tuples(j, buf, i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    base = bv.get('byteOffset',0) + a.get('byteOffset',0)
    fc = FT[a['componentType']]; n = NC[a['type']]; cnt = a['count']
    stride = bv.get('byteStride') or struct.calcsize(fc)*n
    fmt = '<' + fc*n
    return [struct.unpack_from(fmt, buf, base+k*stride) for k in range(cnt)]

def image_bytes(j, buf, idx):
    img = j['images'][idx]
    if 'bufferView' not in img: raise ValueError('external source images unsupported')
    bv = j['bufferViews'][img['bufferView']]; o = bv.get('byteOffset',0)
    return buf[o:o+bv['byteLength']], img.get('mimeType','image/png')

def material_def(j, buf, mi, tex_pool):
    """Canonical key + glTF material with textures replaced by hashes.
    tex_pool[hash] = (bytes, mime)."""
    if mi is None: return 'none', {'name':'Default'}
    m = json.loads(json.dumps(j['materials'][mi]))
    def fix(tex):
        t = j['textures'][tex['index']]
        data, mime = image_bytes(j, buf, t['source'])
        h = hashlib.sha256(data).hexdigest(); tex_pool[h] = (data, mime)
        out = {'source':'tex:'+h}
        for k in ('wrapS','wrapT','minFilter','magFilter'):
            if k in t: out[k] = t[k]
        for k in ('texCoord','strength','wrapS','wrapT','minFilter','magFilter'):
            if k in tex: out[k] = tex[k]
        return out
    pbr = m.get('pbrMetallicRoughness')
    if pbr:
        for k in ('baseColorTexture','metallicRoughnessTexture'):
            if k in pbr: pbr[k] = fix(pbr[k])
    for k in ('normalTexture','occlusionTexture','emissiveTexture'):
        if k in m: m[k] = fix(m[k])
    return json.dumps(m, sort_keys=True), m

def material_for_pool(mdef):
    """Material dict for materials.json: texture hashes become external URIs."""
    m = json.loads(json.dumps(mdef))
    def conv(tex):
        if tex is None: return None
        h = tex['source'].split('tex:')[1]
        out = {'index':'tex:'+h}
        for k in ('texCoord','strength','wrapS','wrapT','minFilter','magFilter'):
            if k in tex: out[k] = tex[k]
        return out
    pbr = m.get('pbrMetallicRoughness')
    if pbr:
        for k in ('baseColorTexture','metallicRoughnessTexture'):
            if k in pbr: pbr[k] = conv(pbr[k])
    for k in ('normalTexture','occlusionTexture','emissiveTexture'):
        if k in m: m[k] = conv(m[k])
    return m

# ---------- transforms ----------
def mat_mul(A,B): return [sum(A[r*4+k]*B[k*4+c] for k in range(4)) for r in range(4) for c in range(4)]
def trs_matrix(n):
    if 'matrix' in n: return list(n['matrix'])
    t = n.get('translation',[0,0,0]); q = n.get('rotation',[0,0,0,1]); s = n.get('scale',[1,1,1])
    x,y,z,w = q
    R = [1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),0, 2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),0,
         2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y),0, 0,0,0,1]
    S = [s[0],0,0,0, 0,s[1],0,0, 0,0,s[2],0, 0,0,0,1]
    M = mat_mul(R,S); M[12],M[13],M[14] = t[0],t[1],t[2]
    return M
def xform(M,v):
    return (M[0]*v[0]+M[4]*v[1]+M[8]*v[2]+M[12], M[1]*v[0]+M[5]*v[1]+M[9]*v[2]+M[13],
            M[2]*v[0]+M[6]*v[1]+M[10]*v[2]+M[14])
def normal_matrix(M):
    a,b,c = M[0],M[4],M[8]; d,e,f = M[1],M[5],M[9]; g,h,i = M[2],M[6],M[10]
    cof = [e*i-f*h, f*g-d*i, d*h-e*g,  c*h-b*i, a*i-c*g, b*d-a*h,  b*f-c*e, c*d-a*f, a*e-b*d]
    det = a*cof[0] + b*cof[1] + c*cof[2]
    if abs(det) < 1e-12: return [1,0,0, 0,1,0, 0,0,1]
    return [v/det for v in cof]  # inverse-transpose = cofactor matrix / det
def xnormal(NM,v):
    r = (NM[0]*v[0]+NM[1]*v[1]+NM[2]*v[2], NM[3]*v[0]+NM[4]*v[1]+NM[5]*v[2], NM[6]*v[0]+NM[7]*v[1]+NM[8]*v[2])
    l = math.sqrt(sum(c*c for c in r)) or 1.0
    return tuple(c/l for c in r)

# ---------- component extraction ----------
def rnd(t, nd=6): return tuple(round(float(c), nd) for c in t)

def iter_components(path, tex_pool):
    j, buf = load_glb(path); out = []; skipped = []
    def walk(idx, M, parts):
        n = j['nodes'][idx]; M2 = mat_mul(M, trs_matrix(n)); NM = normal_matrix(M2)
        name = n.get('name') or ''
        if 'mesh' in n:
            for prim in j['meshes'][n['mesh']]['primitives']:
                if prim.get('mode',4) != 4:
                    skipped.append(prim.get('mode',4)); continue
                at = prim['attributes']
                P = [xform(M2,v) for v in acc_tuples(j,buf,at['POSITION'])]
                N = [xnormal(NM,v) for v in acc_tuples(j,buf,at['NORMAL'])] if 'NORMAL' in at else [(0.,0.,0.)]*len(P)
                U = acc_tuples(j,buf,at['TEXCOORD_0']) if 'TEXCOORD_0' in at else None
                C = acc_tuples(j,buf,at['COLOR_0']) if 'COLOR_0' in at else None
                if C is not None:
                    ca = j['accessors'][at['COLOR_0']]
                    if ca['componentType'] != 5126:
                        mx = {5123:65535.0,5121:255.0,5122:32767.0}[ca['componentType']]
                        C = [tuple(v/mx for v in t) for t in C]
                I = [t[0] for t in acc_tuples(j,buf,prim['indices'])] if 'indices' in prim else list(range(len(P)))
                tris = [(I[t],I[t+1],I[t+2]) for t in range(0, len(I)-2, 3)]
                keys = [(rnd(P[k]),rnd(N[k]),rnd(U[k]) if U else None,rnd(C[k]) if C else None) for k in range(len(P))]
                wid = {}; wlist = []
                for k in keys:
                    if k not in wid: wid[k] = len(wlist); wlist.append(k)
                wtris = [(wid[keys[a]],wid[keys[b]],wid[keys[c]]) for a,b,c in tris]
                parent = list(range(len(wtris)))
                def find(x):
                    while parent[x]!=x: parent[x]=parent[parent[x]]; x=parent[x]
                    return x
                owner = {}
                for ti,t in enumerate(wtris):
                    for a,b in ((t[0],t[1]),(t[1],t[2]),(t[2],t[0])):
                        k = (a,b) if a<b else (b,a)
                        if k in owner:
                            ra,rb = find(ti),find(owner[k])
                            if ra!=rb: parent[ra]=rb
                        else: owner[k] = ti
                groups = collections.defaultdict(list)
                for ti in range(len(wtris)): groups[find(ti)].append(wtris[ti])
                mk, mdef = material_def(j, buf, prim.get('material'), tex_pool)
                WP = [w[0] for w in wlist]; WN = [w[1] for w in wlist]
                WU = [w[2] for w in wlist] if U else None; WC = [w[3] for w in wlist] if C else None
                for tc in groups.values():
                    out.append({'P':WP,'N':WN,'U':WU,'C':WC,'tris':tc,'matkey':mk,'matdef':mdef,
                                'assembly':parts[-1] if parts else name})
        for c in n.get('children',[]): walk(c, M2, parts+[name])
    I4 = [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
    for r in j['scenes'][j.get('scene',0)].get('nodes',[]): walk(r, I4, [])
    return out, skipped

def rotY(p, s):
    for _ in range(s): p = (p[2], p[1], -p[0])
    return p

def canonical(comp):
    """(hash, yawSteps, seq6, tri, origin). Hash on 4dp-rounded relative
    positions/normals (0.1 mm) so float noise through different assembly
    transforms still deduplicates; stored geometry keeps 6dp values.
    Placement yaw = -90*yawSteps degrees restores the original orientation."""
    P,N,U,C,tris = comp['P'],comp['N'],comp['U'],comp['C'],comp['tris']
    verts = sorted(set(v for t in tris for v in t))
    xs=[P[v][0] for v in verts]; ys=[P[v][1] for v in verts]; zs=[P[v][2] for v in verts]
    origin = ((min(xs)+max(xs))/2, min(ys), (min(zs)+max(zs))/2)
    base4 = {v:(rnd((P[v][0]-origin[0],P[v][1]-origin[1],P[v][2]-origin[2]),4), rnd(N[v],4),
               rnd(U[v]) if U else None, rnd(C[v]) if C else None) for v in verts}
    base6 = {v:(rnd((P[v][0]-origin[0],P[v][1]-origin[1],P[v][2]-origin[2]),6), rnd(N[v],6),
               rnd(U[v]) if U else None, rnd(C[v]) if C else None) for v in verts}
    best = None
    for s in range(4):
        cand = {v:(rotY(p,s),rotY(n,s),u,c) for v,(p,n,u,c) in base4.items()} if s else base4
        order = sorted(verts, key=lambda v: cand[v])
        rem = {v:i for i,v in enumerate(order)}
        seq = [cand[v] for v in order]
        tri = sorted(tuple(rem[v] for v in t) for t in tris)
        h = hashlib.sha256(repr((seq,tri,comp['matkey'])).encode()).hexdigest()
        if best is None or h < best[0]: best = (h, s, order, tri)
    h, s, order, tri = best
    seq6src = {v:(rotY(p,s),rotY(n,s),u,c) for v,(p,n,u,c) in base6.items()} if s else base6
    seq = [seq6src[v] for v in order]
    return h, s, seq, tri, origin

def yaw_degrees(steps):
    d = (-90*steps) % 360
    return d-360 if d > 180 else d

# ---------- binary module records ----------
# record: u32 verts, u32 tris, u8 flags, pos f32*3v, normal f32*3v,
#         uv f32*2v (flag 1), colour f32*nc*v (flag 2: nc=3, flag 4: nc=4),
#         indices u32*3t
def write_record(seq, tri):
    verts = len(seq)
    has_uv = bool(seq) and seq[0][2] is not None
    cn = 0
    if seq and seq[0][3] is not None: cn = len(seq[0][3])
    flags = (1 if has_uv else 0) | (2 if cn==3 else 4 if cn==4 else 0)
    out = bytearray(struct.pack('<IIB', verts, len(tri), flags))
    out += struct.pack('<'+'f'*3*verts, *[c for v in seq for c in v[0]])
    out += struct.pack('<'+'f'*3*verts, *[c for v in seq for c in v[1]])
    if has_uv: out += struct.pack('<'+'f'*2*verts, *[c for v in seq for c in v[2]])
    if cn: out += struct.pack('<'+'f'*cn*verts, *[c for v in seq for c in v[3]])
    out += struct.pack('<'+'I'*3*len(tri), *[i for t in tri for i in t])
    return bytes(out), flags, cn

def read_record(buf, off):
    verts, tris, flags = struct.unpack_from('<IIB', buf, off); o = off+9
    def take(n, fmt):
        nonlocal o; vals = struct.unpack_from('<'+fmt*n, buf, o); o += 4*n if fmt=='f' else 4*n; return vals
    pos = take(3*verts,'f'); nor = take(3*verts,'f')
    uv = take(2*verts,'f') if flags & 1 else None
    cn = 3 if flags & 2 else 4 if flags & 4 else 0
    col = take(cn*verts,'f') if cn else None
    idx = take(3*tris,'I')
    seq = []
    for k in range(verts):
        seq.append(((pos[3*k],pos[3*k+1],pos[3*k+2]), (nor[3*k],nor[3*k+1],nor[3*k+2]),
                    (uv[2*k],uv[2*k+1]) if uv else None,
                    tuple(col[cn*k:cn*k+cn]) if col else None))
    tri = sorted((idx[3*t],idx[3*t+1],idx[3*t+2]) for t in range(tris))
    return seq, tri

# ---------- build ----------
def source_files(only=None):
    cat = json.loads((ASSETS/'catalog.json').read_text())
    rows = [a for a in cat['assets'] if a['category'] in ('Buildings','Architecture')]
    if only: rows = [r for r in rows if r['id'] in only or r['model'] in only]
    return rows

def build(only=None):
    tex_pool = {}; modules = {}  # hash -> dict(seq,tri,matkey,matdef,uses,tris)
    compositions = []
    for row in source_files(only):
        path = ASSETS/row['model']
        comps, skipped = iter_components(path, tex_pool)
        if skipped: print(f"WARN {row['model']}: skipped primitive modes {collections.Counter(skipped)}", file=sys.stderr)
        objects = []
        for c in comps:
            h, steps, seq, tri, origin = canonical(c)
            mod = modules.setdefault(h, {'seq':seq,'tri':tri,'matkey':c['matkey'],'matdef':c['matdef'],'uses':0,'tris':len(tri)})
            mod['uses'] += 1
            objects.append((h, origin, yaw_degrees(steps), c['assembly']))
        sha = hashlib.sha256(path.read_bytes()).hexdigest()
        compositions.append((row, objects, sha))
        print(row['model'], len(objects), 'placements', flush=True)
    # shared textures + materials pool
    texdir = MODULES_DIR/'textures'; texdir.mkdir(parents=True, exist_ok=True)
    for h,(data,mime) in sorted(tex_pool.items()):
        (texdir/(h[:16]+EXT.get(mime,'.png'))).write_bytes(data)
    matkeys = sorted({m['matkey'] for m in modules.values()})
    mat_index = {k:i for i,k in enumerate(matkeys)}
    matdef_by_key = {}
    for m in modules.values(): matdef_by_key.setdefault(m['matkey'], m['matdef'])
    pool = []
    for k in matkeys:
        md = material_for_pool(matdef_by_key[k])
        # resolve tex hashes to external files relative to materials.json location (modules/)
        def uri(tex):
            if tex is None: return None
            h = tex['index'].split('tex:')[1]
            data, mime = tex_pool[h]
            out = {'source':'textures/'+h[:16]+EXT.get(mime,'.png')}
            for kk in ('texCoord','strength','wrapS','wrapT','minFilter','magFilter'):
                if kk in tex: out[kk] = tex[kk]
            return out
        pbr = md.get('pbrMetallicRoughness')
        if pbr:
            for kk in ('baseColorTexture','metallicRoughnessTexture'):
                if kk in pbr: pbr[kk] = uri(pbr[kk])
        for kk in ('normalTexture','occlusionTexture','emissiveTexture'):
            if kk in md: md[kk] = uri(md[kk])
        pool.append(md)
    (MODULES_DIR/'materials.json').write_text(json.dumps(pool, separators=(',',':'))+'\n')
    # shard records
    MODULES_DIR.mkdir(parents=True, exist_ok=True)
    shards = collections.defaultdict(bytearray); records = {}  # hash -> (shard, offset, flags, cn)
    for h in sorted(modules):
        mod = modules[h]; shard = int(h[:2],16) % SHARDS
        rec, flags, cn = write_record(mod['seq'], mod['tri'])
        records[h] = (shard, len(shards[shard]), flags, cn)
        shards[shard] += rec
    pack_bytes = {}
    for shard in sorted(shards):
        (MODULES_DIR/f'pack-{shard:02d}.bin').write_bytes(bytes(shards[shard]))
        pack_bytes[f'pack-{shard:02d}.bin'] = len(shards[shard])
    # global index (parallel arrays keep modules.json compact)
    ids = sorted(modules)
    index = {'version':3,'shards':SHARDS,'packs':pack_bytes,'textures':len(tex_pool),
             'materials':'modules/materials.json',
             'ids':['m-'+h[:20] for h in ids],
             'shard':[records[h][0] for h in ids],
             'offset':[records[h][1] for h in ids],
             'verts':[len(modules[h]['seq']) for h in ids],
             'tris':[modules[h]['tris'] for h in ids],
             'material':[mat_index[modules[h]['matkey']] for h in ids],
             'flags':[records[h][2] for h in ids],
             'uses':[modules[h]['uses'] for h in ids]}
    (ASSETS/'modules.json').write_text(json.dumps(index, separators=(',',':'))+'\n')
    # compositions (v3): per-building module table + compact placement rows
    by_hash = {h:m for h,m in modules.items()}
    COMP_DIR.mkdir(parents=True, exist_ok=True)
    comp_index = []
    for row, objects, sha in compositions:
        table_hashes = sorted({h for h,_,_,_ in objects})
        tidx = {h:i for i,h in enumerate(table_hashes)}
        assemblies = sorted({a for _,_,_,a in objects}); aidx = {a:i for i,a in enumerate(assemblies)}
        table = []
        for h in table_hashes:
            shard, off, flags, cn = records[h]
            table.append(['m-'+h[:20], shard, off, len(by_hash[h]['seq']), by_hash[h]['tris'],
                          mat_index[by_hash[h]['matkey']], flags])
        rows = [[tidx[h], round(o[0],6), round(o[1],6), round(o[2],6), yaw, aidx[a]] for h,o,yaw,a in objects]
        doc = {'version':3,'name':row['name'],'source':row['model'],'sourceSha256':sha,
               'units':'meter','assemblies':assemblies,'modules':table,'objects':rows}
        fn = row['id']+'.stage-composition.json'
        data = (json.dumps(doc, separators=(',',':'))+'\n').encode()
        (COMP_DIR/fn).write_bytes(data)
        comp_index.append({'id':row['id'],'name':row['name'],'source':row['model'],
                           'composition':'compositions/'+fn,'objects':len(rows),
                           'uniqueModules':len(table),'triangles':sum(by_hash[h]['tris'] for h in table_hashes),
                           'assemblies':len(assemblies),'bytes':len(data)})
    (ASSETS/'compositions.json').write_text(json.dumps({'version':3,'compositions':comp_index}, separators=(',',':'))+'\n')
    # reflect the modular layer in catalog.json (per-asset `modular` links;
    # the top-level summary only on a full build)
    cat_path = ASSETS/'catalog.json'; catalog = json.loads(cat_path.read_text())
    by_id = {row['id']: row for row in catalog['assets']}
    for entry in comp_index:
        if entry['id'] in by_id: by_id[entry['id']]['modular'] = entry['composition']
    if only is None:
        catalog['modules'] = {'index':'modules.json','compositions':'compositions.json',
          'materials':'modules/materials.json','shards':SHARDS,'packs':pack_bytes,
          'moduleCount':len(modules),'placementCount':sum(e['objects'] for e in comp_index),
          'uniqueTriangles':sum(m['tris'] for m in modules.values()),'textures':len(tex_pool)}
    cat_path.write_text(json.dumps(catalog, indent=2, ensure_ascii=False)+'\n')
    print(f"modules={len(modules)} placements={sum(len(c[1]) for c in compositions)} "
          f"uniqueTris={sum(m['tris'] for m in modules.values())} textures={len(tex_pool)} "
          f"materials={len(pool)} packBytes={sum(pack_bytes.values())}")

# ---------- verify ----------
def verify(only=None):
    """Recompose every composition from the packs and compare with the source
    GLB component by component: module id, origin and yaw must match the
    canonical form, restored vertices within 0.25 mm of source vertices
    (hash-equal twins may differ by <0.1 mm by construction)."""
    index = json.loads((ASSETS/'modules.json').read_text())
    idmap = {mid:i for i,mid in enumerate(index['ids'])}
    pack_bufs = {}
    def module_seq(mid):
        i = idmap[mid]; shard = index['shard'][i]
        buf = pack_bufs.setdefault(shard, (MODULES_DIR/f'pack-{shard:02d}.bin').read_bytes())
        return read_record(buf, index['offset'][i])
    ok = True
    for row in source_files(only):
        comp = json.loads((COMP_DIR/(row['id']+'.stage-composition.json')).read_text())
        tex2 = {}; comps, skipped = iter_components(ASSETS/row['model'], tex2)
        if skipped: print(f"FAIL {row['id']}: skipped primitives {collections.Counter(skipped)}"); ok = False
        if len(comps) != len(comp['objects']):
            print(f"FAIL {row['id']}: {len(comps)} source components vs {len(comp['objects'])} placements"); ok = False; continue
        maxerr = 0.0; bad = 0
        for c, obj in zip(comps, comp['objects']):
            mi, x, y, z, yaw, _ai = obj
            mid = comp['modules'][mi][0]
            h, steps, seq6, tri6, origin = canonical(c)
            if mid != 'm-'+h[:20] or yaw != yaw_degrees(steps) or (x,y,z) != (round(origin[0],6),round(origin[1],6),round(origin[2],6)):
                bad += 1; continue
            pseq, ptri = module_seq(mid)
            if ptri != tri6 or len(pseq) != len(seq6): bad += 1; continue
            for a,b in zip(pseq, seq6):
                for av,bv in zip(a[0]+a[1], b[0]+b[1]): maxerr = max(maxerr, abs(av-bv))
                for sa,sb in ((a[2],b[2]),(a[3],b[3])):
                    if (sa is None) != (sb is None): bad += 1; continue
                    if sa is not None and max(abs(av-bv) for av,bv in zip(sa,sb)) > 1e-6: bad += 1
            th = math.radians(yaw); cs, sn = round(math.cos(th)), round(math.sin(th))
            restored = [(p[0]*cs+p[2]*sn+x, p[1]+y, -p[0]*sn+p[2]*cs+z) for p,n,u,col in pseq]
            srcverts = sorted(set(v for t in c['tris'] for v in t)); used = set()
            for rp in restored:
                bestd = None; bestv = None
                for v in srcverts:
                    if v in used: continue
                    d = max(abs(rp[0]-c['P'][v][0]),abs(rp[1]-c['P'][v][1]),abs(rp[2]-c['P'][v][2]))
                    if bestd is None or d < bestd: bestd, bestv = d, v
                if bestd is None or bestd > 2.5e-4: bad += 1; break
                used.add(bestv)
        tris = sum(len(c['tris']) for c in comps)
        print(f"{'OK' if not bad else 'FAIL'} {row['id']}: {tris} tris, {len(comps)} placements, packErr={maxerr:.1e}m, bad={bad}")
        if bad: ok = False
    print('VERIFY', 'PASS' if ok else 'FAIL')
    return 0 if ok else 1

# ---------- extract one module as standalone GLB ----------
def extract(mid, out_path):
    index = json.loads((ASSETS/'modules.json').read_text())
    i = index['ids'].index(mid); shard = index['shard'][i]
    buf = (MODULES_DIR/f'pack-{shard:02d}.bin').read_bytes()
    seq, tri = read_record(buf, index['offset'][i])
    materials = json.loads((MODULES_DIR/'materials.json').read_text())
    mat = materials[index['material'][i]]
    tex_pool = {}
    for texfile in (MODULES_DIR/'textures').glob('*'):
        tex_pool[texfile.stem] = texfile.read_bytes()
    # build a one-module GLB with embedded textures
    binbuf = bytearray(); views = []; accessors = []; images = []; textures = []
    def add_view(data):
        while len(binbuf) % 4: binbuf.append(0)
        views.append({'buffer':0,'byteOffset':len(binbuf),'byteLength':len(data)}); binbuf.extend(data); return len(views)-1
    def add_acc(data, ct, atype, count, mn=None, mx=None):
        vi = add_view(data); a = {'bufferView':vi,'componentType':ct,'type':atype,'count':count}
        if mn is not None: a['min']=mn; a['max']=mx
        accessors.append(a); return len(accessors)-1
    def conv(tex):
        if tex is None: return None
        stem = Path(tex['source']).stem
        data = tex_pool[stem]; ext = Path(tex['source']).suffix
        mime = {' .png':'image/png'}.get(ext, 'image/png' if ext=='.png' else 'image/jpeg')
        vi = add_view(data); images.append({'bufferView':vi,'mimeType':mime,'name':stem})
        textures.append({'source':len(images)-1})
        out = {'index':len(textures)-1}
        for k in ('texCoord','strength'):
            if k in tex: out[k] = tex[k]
        return out
    m = json.loads(json.dumps(mat))
    pbr = m.get('pbrMetallicRoughness')
    if pbr:
        for k in ('baseColorTexture','metallicRoughnessTexture'):
            if k in pbr: pbr[k] = conv(pbr[k])
    for k in ('normalTexture','occlusionTexture','emissiveTexture'):
        if k in m: m[k] = conv(m[k])
    pos = [v[0] for v in seq]
    pa = add_acc(struct.pack('<'+'f'*3*len(pos), *[c for p in pos for c in p]), 5126, 'VEC3', len(pos),
                 [round(min(p[i] for p in pos),6) for i in range(3)],[round(max(p[i] for p in pos),6) for i in range(3)])
    na = add_acc(struct.pack('<'+'f'*3*len(seq), *[c for v in seq for c in v[1]]), 5126, 'VEC3', len(seq))
    attrs = {'POSITION':pa,'NORMAL':na}
    if seq[0][2] is not None:
        attrs['TEXCOORD_0'] = add_acc(struct.pack('<'+'f'*2*len(seq), *[c for v in seq for c in v[2]]), 5126, 'VEC2', len(seq))
    if seq[0][3] is not None:
        cn = len(seq[0][3])
        attrs['COLOR_0'] = add_acc(struct.pack('<'+'f'*cn*len(seq), *[c for v in seq for c in v[3]]),
                                   5126, {2:'VEC2',3:'VEC3',4:'VEC4'}[cn], len(seq))
    flat = [i for t in tri for i in t]
    ia = add_acc(struct.pack('<'+'I'*len(flat), *flat), 5125, 'SCALAR', len(flat))
    gltf = {'asset':{'version':'2.0','generator':'stage-assets modularize.py'},
            'scene':0,'scenes':[{'name':mid,'nodes':[0]}],
            'nodes':[{'name':mid,'mesh':0}],
            'meshes':[{'name':mid,'primitives':[{'attributes':attrs,'indices':ia,'material':0}]}],
            'materials':[m],'accessors':accessors,'bufferViews':views,
            'buffers':[{'byteLength':len(binbuf)}]}
    if images: gltf['images'] = images; gltf['textures'] = textures
    jb = json.dumps(gltf, separators=(',',':')).encode()
    while len(jb) % 4: jb += b' '
    binb = bytes(binbuf)
    while len(binb) % 4: binb += b'\0'
    total = 12 + 8+len(jb) + 8+len(binb)
    Path(out_path).write_bytes(b'glTF' + struct.pack('<II', 2, total) +
        struct.pack('<I', len(jb)) + b'JSON' + jb + struct.pack('<I', len(binb)) + b'BIN\0' + binb)
    print(out_path, total, 'bytes')

if __name__ == '__main__':
    args = sys.argv[1:]
    only = None
    if '--extract' in args:
        i = args.index('--extract'); extract(args[i+1], args[i+2]); sys.exit(0)
    if '--only' in args:
        i = args.index('--only'); only = set(args[i+1].split(',')); del args[i:i+2]
    if '--verify' in args: sys.exit(verify(only))
    build(only)
