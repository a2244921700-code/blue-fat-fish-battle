"""blender -b --factory-startup -P tools/story-night.py -- D:/art/NightRoute.blend
The .blend is an editable assembly of linked prefabs. The game reads the same
placements and solid volumes plus quantized, vertex-painted triangle streams."""
import bpy, bmesh, math, struct, base64, sys, json, random
from pathlib import Path
from mathutils import Vector, Matrix
from math import pi
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(709)
root=Path(__file__).resolve().parents[1]
models={}; mats={}; meshes={}; maps={}; solids={}
ink='142036'; navy='233552'; steel='49637c'; trim='82a2b7'; ice='c3dfed'; white='f4f1de'
aqua='!65faff'; gold='!ffbd5b'; coral='!ff535e'; blue='!7ebaff'; violet='!d89bff'
sun='f9883d'; teal='148487'; sea='226079'
def begin(name):
    global key, bm, palette
    key=name;bm=bmesh.new();palette=[]
def part(kind,x,y,z,w,h,d,c,b=0,rz=0,rx=0,ry=0,n=12):
    if c not in palette: palette.append(c)
    prior=set(bm.faces)
    if kind=='box': vs=bmesh.ops.create_cube(bm,size=1)['verts']
    elif kind=='round': vs=bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=n//2,radius=.5)['verts']
    else: vs=bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=n,radius1=.5,radius2=kind*.5,depth=1)['verts']
    bmesh.ops.scale(bm,verts=vs,vec=(w,d,h))
    if b:
        bm.normal_update()
        bmesh.ops.bevel(bm,geom=vs+list({e for v in vs for e in v.link_edges}),offset=b,profile=.5,segments=3 if b>.07 else 1,affect='EDGES',clamp_overlap=True)
        vs=list({v for f in set(bm.faces)-prior for v in f.verts})
    R=Matrix.Rotation(ry,3,'Z')@Matrix.Rotation(rz,3,'Y')@Matrix.Rotation(rx,3,'X')
    for v in vs: v.co=R@v.co+Vector((x,-z,y))
    for f in set(bm.faces)-prior:
        f.material_index=palette.index(c)
        if kind=='round': f.smooth=True
def box(*args,**kw): part('box',*args,**kw)
def ball(*args,**kw): part('round',*args,**kw)
def tube(x,y,z,w,h,c,**kw): part(1,x,y,z,w,h,w,c,**kw)
def end():
    bm.normal_update()
    m=bpy.data.meshes.new(key);bm.to_mesh(m);bm.free()
    for c in palette:
        if c not in mats:
            mat=bpy.data.materials.new(c)
            mat.diffuse_color=tuple((v/255)**2.2 for v in bytes.fromhex(c[-6:]))+(1,)
            mats[c]=mat
        m.materials.append(mats[c])
    meshes[key]=m
    m.calc_loop_triangles()
    streams=[bytearray(),bytearray()]
    for tri in m.loop_triangles:
        f=m.polygons[tri.polygon_index]; col=palette[f.material_index]
        for idx in tri.vertices:
            v=m.vertices[idx];p=v.co; q=v.normal if f.use_smooth else tri.normal
            streams[col.startswith('!')].extend(struct.pack('<3h3b3B',*[round(j*1000) for j in (p.x,p.z,-p.y)],*[round(127*j) for j in (q.x,q.z,-q.y)],*bytes.fromhex(col[-6:])))
    models[key]=[base64.b64encode(a).decode() for a in streams]
def scene(name,dx):
    global mapid,offset,collection
    mapid=name;offset=dx;maps[name]=[];solids[name]=[]
    collection=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(collection)
def place(k,x,y,z,a=0,w=1,h=1,d=1):
    obj=bpy.data.objects.new(k,meshes[k]);collection.objects.link(obj)
    obj.location=(x+offset,-z,y);obj.rotation_euler.z=a;obj.scale=(w,d,h)
    maps[mapid].append([k,x,y,z,round(a,5),w,h,d])
def solid(x,z,w,d,h=4,y=0):
    solids[mapid].append([x,y+h/2,z,w,h,d])
def block(c,x,y,z,w,h,d,hit=False):
    if c not in meshes:
        begin(c);box(0,0,0,1,1,1,c);end()
    place(c,x,y,z,0,w,h,d)
    if hit:solid(x,z,w,d,h,y-h/2)

# A stationary, chibi paper-label figure in a layered varsity jacket.
begin('host')
skin='ffcc9f'; hair='403653'
for s in [-1,1]:
    box(.136*s,.082,.05,.232,.164,.34,ink,.052)
    box(.136*s,.044,.058,.24,.056,.35,white,.023)
    box(.127*s,.25,0,.213,.31,.225,'323857',.054)
    ball(.409*s,1.164,0,.153,.2,.167,skin)
    ball(.333*s,.473,.079,.135,.161,.146,skin)
    box(.309*s,.62,.019,.172,.33,.2,'344c68',.066,rz=-s*.24)
    tube(.34*s,.5,.064,.165,.061,teal,rz=-s*.24)
box(0,.588,0,.537,.505,.358,'244461',.098)
box(0,.61,.178,.218,.42,.032,'f2d59c',.014)
box(0,.55,.2,.018,.3,.021,ink)
for s in [-1,1]:
    box(.106*s,.688,.207,.052,.26,.036,teal,.012,rz=s*.37)
    ball(s*.09,.77,.202,.187,.083,.112,'cb593f',rz=s*.25)
ball(0,.77,.247,.109,.089,.064,sun)
box(0,1.215,0,.827,.78,.71,skin,.184)
box(0,1.487,-.098,.881,.513,.752,hair,.19)
for s in [-1,1]:
    box(.396*s,1.323,-.019,.112,.315,.486,hair,.047)
    ball(.25*s,1.502,.267,.402,.221,.196,hair,rz=-s*.43)
ball(-.095,1.541,.302,.542,.19,.201,'4a415e',rz=.21)
ball(.085,1.671,-.08,.28,.089,.108,hair,rz=.46)
ball(-.126,1.692,-.06,.244,.081,.115,hair,rz=-.53)
end()
# Electric two-seat courier. Nose faces -Z.
begin('coupe')
box(0,.43,0,2.07,.55,4.27,'057886',.162)
box(0,.711,-.025,2,.371,4.16,'11a6ab',.148)
box(0,1.013,.174,1.775,.703,2.19,'1a324b',.194)
box(0,1.344,.248,1.669,.111,1.76,'14c5be',.052)
box(0,1.038,-.953,1.68,.635,.112,'244760',.052,rx=-.593)
box(0,1.046,1.338,1.67,.549,.105,ink,.049,rx=.608)
for s in [-1,1]:
    for z in [-1.35,1.33]:
        tube(s*.965,.373,z,.734,.276,'0a1527',rz=pi/2,n=20)
        tube(s*1.114,.373,z,.517,.042,trim,rz=pi/2)
        tube(s*1.142,.373,z,.36,.035,ink,rz=pi/2)
        tube(s*1.164,.373,z,.206,.019,teal,rz=pi/2)
    box(.878*s,1.08,.31,.065,.514,.122,teal)
    box(.918*s,.784,.06,.055,.074,3.81,white)
    box(.951*s,.537,.03,.128,.09,1.59,sun)
    box(1.004*s,1.021,-.581,.287,.149,.203,teal,.043)
    box(.655*s,.632,2.126,.616,.144,.051,coral,.021)
    box(.669*s,.61,-2.126,.614,.146,.051,aqua,.019)
    box(.693*s,.902,1.796,.081,.19,.114,ink)
box(0,.986,1.806,1.94,.083,.337,ink,.028)
box(0,.539,2.138,.526,.179,.036,white)
box(0,.286,2.091,1.788,.161,.105,ink,.04)
box(0,.33,2.15,1.41,.03,.03,coral)
end()
begin('sentry')
for s in [-1,1]:
    box(.146*s,.31,0,.212,.538,.252,ink,.054)
    box(.146*s,.106,.058,.266,.193,.392,steel,.048)
    box(.374*s,.812,0,.204,.411,.293,steel,.055,rz=s*.107)
    box(.378*s,.619,.081,.168,.191,.202,ink,.035)
    box(.357*s,.963,0,.268,.213,.39,sun,.042)
box(0,.755,0,.58,.633,.418,navy,.08)
box(0,.82,.221,.429,.292,.087,steel,.039)
box(0,.847,.271,.206,.042,.021,gold)
box(0,1.342,0,.744,.567,.639,ice,.117)
box(0,1.323,.272,.642,.311,.178,ink,.066)
box(0,1.35,.369,.481,.047,.019,coral)
tube(.234,1.71,-.159,.034,.289,ink)
ball(.234,1.862,-.159,.084,.084,.084,coral)
for s in [-1,1]:tube(.36*s,1.324,0,.266,.109,sun,rz=pi/2)
end()
begin('barrier')
box(0,.421,0,2.89,.842,.59,'586882',.041)
box(0,.451,0,2.95,.456,.623,sun)
for j in range(-2,3):
    for s in [-1,1]:box(j*.561,.448,s*.316,.243,.45,.02,white,rz=.34)
for s in [-1,1]:box(1.219*s,.946,0,.213,.179,.189,gold,.023)
end()
begin('crate')
box(0,.739,0,1.5,1.478,1.5,sea,.053)
for s in [-1,1]:
    for j in [-1,1]:box(.715*s,.74,.715*j,.128,1.52,.128,steel,.014)
    for y in [.182,1.296]:
        box(0,y,.75*s,1.481,.116,.061,ink)
        box(.75*s,y,0,.061,.116,1.481,ink)
    box(0,1.021,.751*s,.651,.194,.031,trim)
    box(0,.745,.765*s,.5,.044,.025,gold)
    box(.753*s,.74,0,.058,.125,1.645,trim,rx=.55)
box(0,1.479,0,1.39,.076,1.39,steel)
end()
begin('case')
box(0,.18,0,.828,.36,.525,'264760',.052)
box(0,.31,0,.844,.067,.537,aqua)
box(0,.378,0,.794,.085,.488,teal,.025)
for s in [-1,1]:box(s*.253,.209,0,.079,.429,.551,ink,.017)
end()
begin('station')
box(0,.899,0,1.291,1.793,.575,navy,.095)
box(0,1.305,.301,1.084,.743,.172,ink,.049)
box(0,1.305,.395,.917,.589,.026,'!13506e')
for j in range(4):box(-.052*j,1.471-j*.114,.42,.72-.112*j,.037,.031,aqua)
box(0,.787,.317,1.023,.179,.57,steel,.043,rx=-.22)
for s in [-1,1]:box(.562*s,.488,.303,.084,.813,.05,sun)
end()
begin('lamp')
tube(0,.51,0,.227,1.02,navy)
tube(0,2.945,0,.114,5.89,steel)
box(.884,5.858,0,1.893,.173,.217,steel,.032)
box(1.504,5.735,0,1.435,.165,.527,navy,.032)
box(1.504,5.638,0,1.278,.06,.39,'!fff1b1')
tube(0,1,0,.238,.083,aqua)
end()
for index in range(4):
    begin('shop'+str(index))
    ht=[13,18,10,15][index];c=[aqua,coral,violet,gold][index]
    box(0,ht/2,0,9.71,ht,5,[navy,'303756',sea,'343c62'][index])
    box(0,ht-.2,0,9.93,.624,5.34,ink)
    box(0,ht+.481,.1,4.743,.989,3,navy)
    for y in range(5,ht-1,3):
        box(0,y-.979,2.603,9.711,.191,.35,steel)
        for j in range(-3,4):
            box(j*1.276,y,2.516,1.011,1.537,.081,rng.choice(['192838','253654','!4777a4','!ffbd78','!6f6aac']))
            box(j*1.276,y+.375,2.573,1.016,.071,.059,ink)
    box(0,1.523,2.58,8.9,2.864,.19,'!285478')
    for j in range(-3,4):box(j*1.442,1.49,2.737,.091,2.98,.155,ink)
    box(0,3.054,2.987,9.63,.37,1.138,ink,.06)
    box(0,2.975,3.553,9.513,.103,.045,c)
    box(-3.836,5.122,3.065,.233,3.36,1.594,c,.063)
    for j in range(-1,2):box(-3.837,5.122+j*.914,3.81,.247,.102,.162,ink)
    end()
begin('truss')
for x in [-1,1]:
    box(.429*x,3,0,.158,6,.64,steel)
    box(.41*x,1,0,.231,2,.795,sun)
for y in range(2,6):box(0,y+.5,0,1.256,.14,.49,trim,rz=(-1)**y*.84)
end()
begin('tank')
tube(0,2.993,0,3.62,5.986,steel,n=24)
part(.46,0,6.379,0,3.62,.787,3.62,trim,n=24)
for y in [.44,3.867,5.834]:tube(0,y,0,3.79,.241,navy,n=24)
tube(0,4.425,0,3.646,.17,aqua,n=24)
tube(0,6.949,0,1.08,.374,ink)
end()
begin('capsule')
for y in [.219,3.663]:
    tube(0,y,0,3.53,.438,steel,n=32)
    tube(0,y,0,3.554,.12,aqua,n=32)
    tube(0,y+.216,0,3.244,.124,navy,n=32)
for i in range(5):
    x=1.64*math.cos(pi*i/4);z=-1.64*math.sin(pi*i/4)
    tube(x,1.94,z,.173,3.213,trim)
    tube(x,1.94,z+.052,.117,3.209,aqua)
tube(0,4.673,0,1.66,1.74,navy)
end()
begin('shutter')
box(0,2.7,0,7.62,5.4,.54,navy)
for j in range(12):
    box(0,.244+.445*j,.263,7.44,.415,.099,steel)
for s in [-1,1]:
    box(s*3.53,2.7,.35,.212,5.4,.17,sun)
    box(s*.359,2.219,.352,.49,.114,.111,coral)
box(0,2.7,.322,.081,5.4,.068,ink)
end()
begin('pipe')
tube(0,0,0,.592,9.973,sea,rx=pi/2)
for z in [-4.78,0,4.78]:
    tube(0,0,z,.745,.272,ink,rx=pi/2)
    tube(0,0,z+.065,.761,.042,trim,rx=pi/2)
end()
begin('leaf')
tube(0,1.518,0,.266,3.036,'694756')
for x,y,z in [(0,3,0),(.548,2.727,.396),(-.69,2.65,-.13),(0,3.58,0)]:ball(x,y,z,1.957,1.719,1.679,rng.choice([teal,sea,'3a767d']),n=7)
end()
scene('street',0)
block('242f47',0,-.201,10,30,.4,168)
for j in range(-6,14):block('aec0c9',0,.006,j*6,.144,.012,3.53)
for s in [-1,1]:
    block('e7c274',7.01*s,.007,24,.14,.014,119)
    block(steel,s*10.417,-.032,25,5.78,.26,120)
    solid(12*s,13,1,155,20)
    for i in range(12):
        z=80-10*i
        place('shop'+str((i+2*s+rng.randrange(2))%4),s*14.471,0,z,-s*pi/2)
        if i%2==0:place('lamp',s*8,0,z,0 if s==-1 else pi)
        else:place('leaf',s*9.5,0,z)
        block(ice,s*7.681,.079,z,.34,.199,9.95)
        block('475b71',s*4.004,.005,z,.186,.011,9.98)
    for j in range(18):
        ht=rng.randrange(18,39);x=s*rng.randrange(23,40);z=rng.randrange(-67,96)
        block('1c2543',x,ht/2,z,8,ht,8)
        block(violet if j%2 else aqua,x,ht-.56,z,8.12,.15,8.14)
    for z in [76,40,1,-21]:
        for j in range(6):block('9ba8bc',s*(.712+j*1.121),.011,z,.546,.012,2.69)
for z in [57,14,-20]:
    for s in [-1,1]:place('truss',s*8,0,z)
    block(ink,0,5.92,z,17,.68,.812)
    block(steel,0,6.392,z,8.52,2.31,.944)
    block(aqua,0,5.412,z,8.426,.088,.977)
for x,z in [(4.633,47),(-4.633,24),(4.633,2),(-4.633,-14)]:
    for j in [-1,1]:place('barrier',x+j*1.482,0,z)
    solid(x,z,5.881,.7,.98)
for x,z,w,d in [(-4,-35,2,1),(3,-40,1,2),(-2,-45,2,1),(-7,-50,1,2),(4,-54,2,1),(8,-59,1,1)]:
    place('crate',x,0,z,0,w,1.45,d);solid(x,z,1.56*w,1.56*d,2.18)
for s in [-1,1]:
    block(navy,s*12,2.4,-49,1,4.8,31)
    for z in [-41,-51,-61]:
        place('pipe',s*11.332,3.91,z)
        place('tank',s*15,0,z,0,1.5,1.74,1.5)
        place('lamp',s*11.12,0,z,0 if s==-1 else pi)
    block(steel,s*8,3.9,-65,8.1,7.8,3,True)
    block(sun,s*4,2.8,-63.464,.42,5.6,.2)
    for j in range(4):
        block(ink,s*(6+j*2),4.473,-63.5,1.396,4.39,.215)
        block(blue,s*(6+j*2),4.476,-63.36,.204,4.064,.122)
    place('tank',s*7.75,7.8,-66)
block(ink,0,7.3,-65,8.55,3.8,3.81)
block(aqua,0,5.54,-63,8.52,.117,.216)
place('shutter',0,0,-63.5);solid(0,-63.5,8,.75,6)
solid(0,82,24,1,5)
# Loaded into this same Blender scene so linked props are shared between acts.
import runpy
runpy.run_path(str(root/'tools/story-foundry.py'),init_globals=globals())
# Dawn highway. Separate route on the far side of the factory.
begin('arch')
for s in [-1,1]:
    box(8.45*s,8.8,0,1.12,17.6,1.682,ice,.09,rz=-s*.062)
    box(8.45*s,8.8,.863,.261,17.5,.062,aqua,rz=-s*.062)
    box(9*s,.611,0,2.131,2.24,2.026,steel,.082)
    tube(7.92*s,17.977,0,.507,.9,coral)
for y in [10.7,14.2,17.2]:
    box(0,y,0,16.1,.78,1.449,steel,.05)
    box(0,y,.747,15.92,.161,.08,gold)
end()
begin('beacon')
part(.52,0,10.9,0,7.5,21.8,7.5,ice,n=16)
for y in [5,12,18]:
    tube(0,y,0,7.1-y*.151,.68,sea,n=16)
tube(0,22.05,0,6.17,1.22,steel,n=16)
tube(0,23.67,0,4.79,2.08,gold,n=16)
for j in range(8):tube(math.sin(j*pi/4)*2.46,23.7,math.cos(j*pi/4)*2.46,.194,2.5,ink)
tube(0,24.93,0,6.17,.48,teal,n=16)
part(.09,0,26.26,0,6.77,2.32,6.77,sea,n=16)
tube(0,28.04,0,.326,1.85,coral)
end()
scene('bridge',182)
block('4b5264',0,-.32,4,18,.64,178)
block('33698c',0,-6.5,0,340,.27,340)
for s in [-1,1]:
    block(steel,s*8.09,.472,2,.371,.944,170)
    block(gold,s*8.09,.973,2,.42,.062,170)
    block(white,s*7.38,.009,2,.124,.018,170)
    for z in range(-80,90,5):
        block(white,s*2.69,.012,z,.121,.024,2.14)
        block(ink,s*8.062,.624,z,.586,1.248,.265)
    for z in range(-75,86,20):
        place('lamp',7.943*s,0,z,0 if s==-1 else pi)
        x=s*rng.randrange(41,84)
        for j in range(4):
            h=rng.randrange(12,39)
            block(rng.choice([navy,steel,sea]),x+s*rng.randrange(1,16),h*.5-6,z+5*j,5,h,5)
            block(gold,s*rng.randrange(9,23),-6.341,z,3.51,.023,.31)
    for z in [51,2,-47]:
        for d in [-1,1]:
            for j in range(1,6):
                delta=j*3.98
                a=math.atan2(delta,15.241)
                k='cable'+str(j)+str(d)
                if k not in meshes:
                    begin(k)
                    tube(0,0,0,.087,(delta**2+15.241**2)**.5,trim,rx=a*d)
                    end()
                place(k,s*8.15,8.421,z+d*delta/2)
for z in [51,2,-47]:place('arch',0,0,z)
place('beacon',-10,-6,-78,0,1.94,1.95,1.94)
for x,z in [(-4.15,34),(4.15,10),(-4.15,-11)]:
    for j in [-1,1]:place('barrier',x+j*1.482,0,z)
    solid(x,z,5.881,.7,.98)
scene('actors',132)
for i,k in enumerate(['host','sentry','coupe','case']):place(k,i*4,0,0)
del maps['actors'],solids['actors']
if '--' in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1],compress=True)
out=root/'assets/scenery/story-night.js'
out.write_text('/* Blender | tools/story-night.py */\nwindow.FishNightData='+json.dumps(dict(models=models,maps=maps,solids=solids),separators=(',',':'))+';\n',encoding='utf8')
print(out, out.stat().st_size)
