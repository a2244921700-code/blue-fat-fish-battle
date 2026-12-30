"""Build the Tideglass stylized game props with Blender in background mode.
blender -b --factory-startup --python tools/tideglass.py -- path/to/editable.blend
The small offline mesh bank shares a palette. Each animation group is one draw.
"""
import bpy, bmesh, math, sys, struct, json, base64
from math import sin,cos,pi
from mathutils import Vector, Matrix
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name='Tideglass | Armory'
scene.render.engine='CYCLES'
scene.view_settings.view_transform='Standard'
colors=dict(ink='151d32',deep='25304a',mid='424f69',edge='8598ad',pearl='f3f0e0',gold='ed9842',
 sun='ffdb76',aqua='57ffed',sea='167e94',surf='38bbbe',wind='aeedf1',red='e85235',peach='ff9568',
 indigo='4a4085',violet='8c71d2',lilac='d9c8ff',frost='fffaff',pink='ff8aa6',jade='217366',mint='79d3ad',
 glass='184876',brass='b8693e',berry='922e48',black='071220')
palette={}
for key,code in colors.items():
    m=bpy.data.materials.new(key)
    m.diffuse_color=[((int(code[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)]+[1.]
    m.metallic=.24;m.roughness=.45;palette[key]=m
bank={'swatches':list(colors.values()),'models':{}}
def begin(name):
    global col,part,key,objects
    col=bpy.data.collections.new(name)
    scene.collection.children.link(col)
    key=name;objects=[];part='body'
def make(label,c,pts,faces,b=0):
    mesh=bpy.data.meshes.new(label)
    mesh.from_pydata(pts,[],faces)
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    if b:bmesh.ops.bevel(bm,geom=bm.edges[:],offset=b,segments=1,affect='EDGES',clamp_overlap=True)
    bmesh.ops.triangulate(bm,faces=bm.faces[:],quad_method='BEAUTY')
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bm.to_mesh(mesh);bm.free();mesh.update()
    ob=bpy.data.objects.new(label,mesh);col.objects.link(ob);mesh.materials.append(palette[c])
    objects.append((ob,part,list(colors).index(c)))
    return ob
def slab(c,poly,w,x=0,b=.002,label='Inset'):
    n=len(poly)
    pts=[(x+s*w/2,u,v) for s in (-1,1) for u,v in poly]
    faces=[list(range(n)),list(range(n,2*n))]+[[j,(j+1)%n,n+(j+1)%n,n+j] for j in range(n)]
    return make(label,c,pts,faces,b)
def box(c,u,h,L,H,W,x=0,b=.002,tilt=0):
    return slab(c,[(u+du*cos(tilt)-dz*sin(tilt),h+du*sin(tilt)+dz*cos(tilt)) for du,dz in [(-L/2,-H/2),(L/2,-H/2),(L/2,H/2),(-L/2,H/2)]],W,x,b,'Enamel')
def roll(c,u,h,r,d,x=0,axis='f',n=16,tip=None):
    pts=[]
    for s,R in [(-1,r),(1,r if tip==None else tip)]:
        for i in range(n):
            a=2*pi*(i+.5)/n
            j,k,t=R*cos(a),R*sin(a),s*d/2
            X,Y,Z=(j,t,k) if axis=='f' else (t,j,k) if axis=='x' else (j,k,t)
            pts.append((x+X,u+Y,h+Z))
    return make('Facet',c,pts,[list(range(n)),list(range(n,2*n))]+[[j,(j+1)%n,n+(j+1)%n,n+j] for j in range(n)])
def loop(c,u,h,r,t,x=0,axis='f',n=20):
    pts=[];faces=[]
    for i in range(n):
        a=2*pi*i/n
        for k in range(4):
            b=pi*k/2;R=r+t*cos(b)
            j,z,v=R*cos(a),R*sin(a),t*sin(b)
            X,Y,Z=(j,v,z) if axis=='f' else (v,j,z) if axis=='x' else (j,z,v)
            pts.append((x+X,u+Y,h+Z))
            l=(k+1)%4;m=(i+1)%n
            faces.append([i*4+k,m*4+k,m*4+l,i*4+l])
    return make('Halo',c,pts,faces)
def emblem(u,h,w,x,gem='aqua',trim='gold'):
    for sign in [-1,1]:
        for a in [-1,1]:
            poly=[(u+y*w*a,h+z*w) for y,z in [(0,-.15),(.33,.30),(1,.52),(.76,.10),(.36,-.12),(.18,-.08),(0,-.37)]]
            slab(trim,poly,.002,x*sign,0)
        for r,c,dep in [(1,'ink',.002),(.74,gem,.004)]:
            slab(c,[(u+w*y*r,h+w*z*r) for y,z in [(0,.56),(.27,0),(0,-.54),(-.27,0)]],.002,(x+dep)*sign,0)
def gemTop(u,h,r,c='lilac'):
    pts=[(r*cos(i*pi/4),u+r*sin(i*pi/4),h) for i in range(8)]+[(0,u,h+.55*r)]
    return make('Jewel',c,pts,[list(range(8))]+[[i,(i+1)%8,8] for i in range(8)])
def finish(tip=None):
    groups={}
    holder=bpy.data.objects.new(key+' • display',None)
    col.objects.link(holder)
    for ob,g,idx in objects:
        ob.parent=holder
        pts,faces,indices=groups.setdefault(g,([],[],[]))
        offset=len(pts)
        for v in ob.data.vertices:pts.extend((v.co.x,v.co.z,-v.co.y))
        for face in ob.data.polygons:
            assert len(face.vertices)==3
            faces.extend([offset//3+i for i in face.vertices]);indices.append(idx)
    holder.location=((len(bank['models'])%4)*3.3,0,2.1-(len(bank['models'])//4)*2.7)
    holder.rotation_euler[2]=-pi/2
    def enc(s,a):return base64.b64encode(struct.pack('<%d%s'%(len(a),s),*a)).decode()
    result={}
    triangles=0
    for g,(pts,faces,indices) in groups.items():
        result[g]=[enc('h',[round(x*10000) for x in pts]),enc('H',faces),enc('B',indices)]
        triangles+=len(indices)
    print('TIDE',key,triangles)
    bank['models'][key]={'parts':result,'tip':tip,'triangles':triangles}
def handle(u,h,size=1):
    def scale(poly):return [(u+y*size,h+z*size) for y,z in poly]
    slab('ink',scale([(-.046,.038),(.047,.038),(.018,-.107),(.01,-.158),(-.085,-.158),(-.052,-.03)]),.079*size,0,.009)
    slab('mid',scale([(-.036,.002),(.03,.002),(.009,-.126),(-.068,-.126)]),.082*size,0,.004)
    for j in range(4):box('deep',u-(.008+j*.005)*size,h-(.027+j*.023)*size,.059*size,.008*size,.084*size,0,0,.14)
    box('edge',u-.037*size,h-.145*size,.101*size,.018*size,.085*size,0,.003)
    box('ink',u+.108*size,h-.048*size,.126*size,.012*size,.038*size,b=.002)
    box('ink',u+.166*size,h-.022*size,.014*size,.066*size,.038*size,tilt=-.34)
    box('gold',u+.087*size,h-.018*size,.014*size,.048*size,.022*size,tilt=-.22)
def tail(length,c,trim):
    L=length
    box('ink',-.265,.04,.24,.074,.09,b=.009)
    slab(c,[(-L,-.093),(-L,.094),(-.236,.094),(-.213,.073),(-.223,.027),(-L+.089,-.018),(-L+.06,-.072)],.102,0,.007)
    box('deep',-L-.012,.001,.036,.185,.113,b=.008)
    box(trim,-L+.021,.018,.012,.131,.105,b=.002)
    box('mid',-(L+.246)/2,.093,L-.238,.036,.102,b=.006)
    for i in range(3):box('ink',-L+.054+.03*i,.045,.012,.04,.107,tilt=-.38,b=.001)
def shroud(end,h,r,trim,style):
    for offs,length,radius,c in [(-.154,.27,r*.59,'mid'),(-.113,.024,r*.87,trim),(-.071,.07,r*.83,'ink'),(-.034,.052,r,style),(-.008,.017,r*.93,trim),(.002,.005,r*.68,'black')]:
        roll(c,end+offs,h,radius,length,n=12)
    for i in range(3):roll('edge',end-.098+i*.021,h,r*.88,.006,n=12)
def rifle():
    global part
    begin('rifle')
    handle(-.10,-.03);tail(.444,'sea','gold')
    slab('ink',[(-.235,.086),(-.195,.122),(.29,.118),(.32,-.003),(.192,-.052),(.046,-.05),(-.006,-.023),(-.22,-.019)],.125,0,.009)
    slab('pearl',[(-.208,.087),(-.178,.107),(.164,.107),(.127,.042),(.068,.031),(.032,-.005),(-.18,-.009),(-.213,.014)],.131,0,.007)
    slab('sea',[(.043,.00),(.102,.106),(.513,.106),(.553,.075),(.527,.008),(.362,-.01),(.23,-.022)],.124,0,.01)
    box('gold',.107,.054,.019,.12,.134,b=.002,tilt=-.52)
    for i in range(6):
        box('ink',.225+i*.051,.057,.029,.042,.126,b=.004,tilt=-.38)
        box('surf',.224+i*.051,.051,.015,.018,.127,b=0,tilt=-.38)
    box('gold',.523,.057,.024,.096,.118,b=.004)
    box('deep',.305,-.018,.24,.033,.087,b=.006)
    for i in range(5):box('ink',.233+i*.037,-.033,.019,.014,.089,b=.002)
    box('deep',.002,.115,.51,.022,.081,b=.003)
    for i in range(10):box('mid',-.194+i*.043,.132,.023,.014,.084,b=.001)
    emblem(-.105,.044,.067,.067,'aqua','sea')
    for side in [-1,1]:
        for u in [-.177,.032]:roll('mid',u,.023,.009,.005,side*.066,'x',8)
        slab('ink',[(-.139,.14),(-.134,.215),(-.117,.232),(-.085,.226),(-.072,.137)],.014,.042*side,.003)
        box('gold',-.112,.202,.043,.015,.016,.042*side)
    box('sea',-.11,.23,.05,.017,.091,b=.004)
    box('aqua',-.107,.155,.019,.028,.011)
    box('ink',.46,.134,.052,.062,.023,b=.006);box('aqua',.453,.169,.014,.022,.009,b=.001)
    roll('deep',.604,.055,.033,.173);shroud(.856,.055,.041,'gold','sea')
    part='magazine'
    slab('deep',[(-.061,.043),(.064,.043),(.08,-.085),(.117,-.187),(.006,-.223),(-.034,-.115)],.083,0,.007)
    for i in range(3):box('mid',-.021+.03*i,-.082,.013,.16,.085,b=.002,tilt=.235)
    box('surf',.061,-.191,.126,.025,.09,b=.003,tilt=.30)
    finish([0,.055,-.86])

def cloud():
    global part
    begin('lmg')
    handle(-.116,-.04);tail(.495,'indigo','sun')
    slab('ink',[(-.25,.11),(.456,.11),(.443,-.027),(.278,-.038),(.231,-.082),(.071,-.08),(.013,-.023),(-.25,-.028)],.142,0,.008)
    slab('indigo',[(-.243,.087),(-.22,.115),(.327,.115),(.35,.075),(.286,.007),(.158,-.043),(-.175,-.013),(-.237,.01)],.151,0,.007)
    slab('frost',[(-.228,.067),(-.196,.098),(-.046,.098),(.009,.074),(.078,.072),(.012,.015),(-.18,.004)],.156,0,.005)
    emblem(-.122,.05,.069,.08,'pink','violet')
    for j in range(3):
        box('gold' if j==0 else 'lilac',.076+j*.042,.038,.017,.093,.155,b=.002,tilt=-.54)
    box('ink',.327,-.067,.17,.081,.095,b=.012)
    for j in range(4):box('mid',.28+j*.034,-.062,.014,.063,.098,b=.001)
    roll('deep',.65,.052,.067,.57,n=16)
    for j in range(10):roll('indigo' if j%3 else 'edge',.494+j*.037,.052,.073,.015,n=16)
    for u in (.44,.87):roll('gold',u,.052,.081,.022,n=16)
    for side in [-1,1]:
        slab('frost',[(.426,.084),(.84,.079),(.878,.042),(.853,.019),(.491,.008),(.443,.032)],.026,.069*side,.005)
        for j in range(6):box('indigo',.536+.048*j,.046,.023,.04,.005,.083*side,.001,-.5)
        box('deep',.57,-.04,.51,.022,.024,.048*side,tilt=-.1)
    shroud(1.045,.052,.074,'gold','indigo')
    box('gold',.797,.122,.054,.047,.035);box('lilac',.796,.153,.016,.029,.009)
    box('mid',-.171,.129,.084,.046,.094,b=.005)
    for x in (-.035,.035):box('lilac',-.198,.149,.024,.026,.016,x,b=.002)
    roll('ink',.173,.121,.122,.032,axis='h',n=24)
    part='disc'
    for h,r,H,c in [(.142,.187,.024,'gold'),(.181,.2,.062,'indigo'),(.21,.207,.015,'frost'),(.222,.195,.014,'violet'),(.232,.143,.01,'deep'),(.24,.075,.014,'sun'),(.25,.059,.014,'indigo')]:
        roll(c,.173,h,r,H,axis='h',n=32)
    for i in range(16):
        a=i*pi/8
        x,y=.19*cos(a),.173+.19*sin(a)
        roll('sun' if i%4==0 else 'lilac',y,.229,.009,.007,x,'h',6)
        roll('gold' if i%4==0 else 'violet',.173+.198*sin(a),.179,.011,.042,.198*cos(a),'h',6)
    for i in range(8):
        a=i*pi/4
        pts=[(r*cos(a+k),.173+r*sin(a+k),.239) for r,k in [(.067,0),(.102,.21),(.146,0),(.1,-.21)]]
        make('Petal','pearl' if i%2 else 'lilac',pts,[[0,3,2,1]])
    gemTop(.173,.259,.052,'lilac')
    finish([0,.052,-1.052])
def sniper():
    global part
    begin('sniper')
    handle(-.115,-.03);tail(.553,'jade','gold')
    box('deep',.023,.035,.52,.126,.115,b=.009)
    slab('jade',[(-.222,.093),(.57,.095),(.625,.044),(.553,-.007),(.235,-.023),(.062,-.032),(-.212,.016)],.126,b=.008)
    slab('mint',[(.065,.095),(.551,.095),(.513,.064),(.112,.023)],.13,b=.003)
    box('pearl',.409,.028,.337,.034,.132,b=.004,tilt=.035)
    for i in range(4):box('ink',.29+i*.051,.029,.014,.031,.134,b=.001,tilt=-.5)
    box('gold',.544,.052,.03,.099,.128,b=.003)
    roll('ink',.836,.058,.03,.554)
    for p in [.659,.703,.754,.802,.852,.909]:roll('mid',p,.058,.036,.01)
    shroud(1.15,.058,.048,'gold','jade')
    box('mid',.12,-.076,.159,.121,.084,b=.01,tilt=.08)
    box('gold',.123,-.119,.16,.014,.087,b=.002,tilt=.08)
    box('ink',.014,.112,.463,.027,.082,b=.003)
    for u in (-.109,.134):box('deep',u,.153,.062,.082,.064,b=.005)
    for u,d,r,c in [(.025,.442,.043,'ink'),(-.175,.105,.062,'jade'),(-.233,.024,.061,'deep'),(.216,.096,.056,'jade'),(.289,.105,.075,'jade'),(.336,.016,.08,'deep')]:
        roll(c,u,.201,r,d,n=20)
    for u,r in [(-.208,.065),(-.12,.061),(.14,.059),(.264,.08),(.315,.078)]:roll('gold',u,.201,r,.013,n=20)
    for u,r in [(-.246,.047),(.345,.065)]:
        roll('glass',u,.201,r,.005,n=24)
        loop('aqua',u,.201,r*.88,.003)
        roll('wind',u,.219,.009,.008,.012,n=8)
    roll('deep',.02,.251,.044,.059,axis='h');roll('mint',.02,.287,.043,.014,axis='h')
    for s in [-1,1]:
        roll('deep',.02,.201,.036,.03,.049*s,'x')
        roll('gold',.02,.201,.027,.032,.052*s,'x')
        roll('jade',.02,.201,.021,.032,.055*s,'x')
        box('mid',-.083,.061,.197,.031,.009,.065*s,b=.002)
    part='bolt'
    roll('edge',.055,0,.021,.15)
    box('mid',0,-.006,.026,.023,.1,.072,b=.004)
    roll('gold',0,-.021,.024,.046,.113)
    roll('ink',-.022,-.021,.019,.009,.113)
    part='case'
    roll('gold',0,0,.008,.047,n=8);roll('sun',-.024,0,.009,.004,n=8)
    finish([0,.058,-1.157])
def sidearm(fish):
    global part
    begin('fishpistol' if fish else 'pistol')
    c,t,g=('sea','surf','sun') if fish else ('red','peach','gold')
    handle(-.042,-.021,1.02)
    slab('deep',[(-.127,.027),(.248,.027),(.215,-.028),(.071,-.041),(-.112,-.028)],.099,b=.006)
    box(c,-.085,-.18,.119,.035,.091,b=.004)
    if fish:
        slab('peach',[(-.073,.03),(-.208,.137),(-.183,.05),(-.222,-.008),(-.072,.009)],.038,b=.005)
    part='slide'
    roll('ink',.206,.068,.04,.237)
    slab(c,[(-.134,.043),(-.105,.122),(.214,.122),(.277,.095),(.256,.019),(-.115,.022)],.113,b=.008)
    box('deep',.044,.122,.277,.024,.061,b=.003)
    box('pearl',.075,.035,.28,.025,.115,b=.004,tilt=.04)
    roll(g,.284,.068,.049,.033,n=12);roll('black',.312,.068,.028,.036,n=12)
    for j in range(4):box('ink',-.084+j*.022,.073,.01,.052,.116,b=.001,tilt=-.28)
    if fish:
        slab('peach',[(-.017,.13),(-.066,.202),(.043,.161),(.112,.12)],.022,b=.003)
        for s in [-1,1]:
            roll('ink',.17,.081,.029,.008,.058*s,'x')
            roll('sun',.17,.081,.02,.009,.061*s,'x')
            roll('ink',.174,.08,.013,.011,.063*s,'x')
            roll('pearl',.18,.088,.005,.011,.065*s,'x',8)
            slab('peach',[(.026,.081),(.122,.058),(.025,.007),(.04,.04),(-.026,.02)],.01,.064*s,.002)
    else:
        emblem(.077,.08,.054,.058,'aqua','sun')
        box('ink',.21,.074,.059,.039,.115,b=.003)
        for j in range(2):box(t,.193+j*.026,.074,.011,.027,.118,b=.001,tilt=-.28)
    for s in [-1,1]:
        box('ink',-.076,.135,.038,.03,.019,.022*s)
        box('aqua',-.094,.138,.006,.012,.01,.022*s,b=.001)
    box('deep',.185,.129,.02,.03,.016)
    finish([0,.068,-.335])

def blade(long):
    begin('sword' if long else 'knife')
    # Local positive f is the blade axis. Use the game's existing contact lengths.
    L=.52 if long else .245
    R=.0325 if long else .0225
    grip=.12 if long else .075
    roll('ink',.028-grip/2,0,.014,grip,n=10)
    for j in range(5):
        roll('jade' if long else 'sea',.02-grip*(j+.5)/5,0,.015,.007,n=10)
    roll('gold',.02-grip,0,.018,.013,n=10)
    W=.085 if long else .0525
    slab('gold',[(.041,-W),(.056,-W*.83),(.046,0),(.056,W*.85),(.038,W),(.022,0)],.026,b=.002)
    for s in [-1,1]:
        roll('indigo',.035,0,.015,.009,.014*s,'x',8)
        roll('aqua',.035,0,.009,.013,.014*s,'x',8)
    shape=[(.04,-R*.63),(.057,-R),(.04+L*.65,-R),(.04+L*.81,-R*.59),(.04+L,0),(.04+L*.81,R*.60),(.04+L*.60,R),(.072,R),(.054,R*.6),(.04,R*.6)]
    slab('wind',shape,.009,0,.002)
    for s in [-1,1]:
        slab('indigo' if long else 'sea',[(.042,-R*.43),(.066,-R*.58),(.04+L*.69,-R*.52),(.04+L*.951,0),(.04+L*.64,R*.53),(.042,R*.42)],.002,.005*s,0)
        slab('aqua',[(.049,0),(.08,-.004),(.04+L*.72,0),(.08,.004)],.001,.0065*s,0)
    finish([0,0,-.04-L])
def grenade():
    begin('grenade')
    roll('deep',0,0,.099,.137,axis='h')
    for sign in (-1,1):
        roll('sea',0,.081*sign,.096 if sign>0 else .058,.062,axis='h',n=16,tip=.058 if sign>0 else .096)
        roll('gold',0,.068*sign,.1,.009,axis='h')
        for j in range(10):
            a=j*pi/5
            roll('surf',.089*sin(a),.033*sign,.022,.05,.089*cos(a),'h',n=6)
    roll('ink',0,0,.112,.023,axis='h',n=20)
    loop('aqua',0,0,.112,.006,axis='h')
    roll('mid',0,.13,.04,.043,axis='h')
    slab('gold',[(-.073,.161),(.044,.161),(.057,.14),(-.055,.134),(-.111,.048),(-.125,.048)],.038,b=.003)
    loop('pearl',.05,.151,.035,.006,.048,'x')
    for s in [-1,1]:
        roll('ink',0,0,.043,.008,.108*s,'x',8)
        roll('gold',0,0,.035,.01,.11*s,'x',8)
        roll('sea',0,0,.027,.011,.113*s,'x',8)
    emblem(0,0,.026,.121,'aqua','sun')
    finish()
def relics():
    for stage in ('rocket','barrage','summon','charge','split'):
        begin('tide_'+stage)
        c={'rocket':'sea','barrage':'indigo','summon':'jade','charge':'berry','split':'violet'}[stage]
        roll('deep',.13,0,.085,.65)
        for j in range(4):roll('gold' if j%3==0 else c,-.17+.082*j,0,.096,.021)
        if stage in ('rocket','barrage'):
            points=[(0,.18),(-.236,-.15),(.236,-.15)] if stage=='barrage' else [(0,0)]
            radius=.197 if len(points)>1 else .32
            roll(c,.34,0,.36,.48,n=8,tip=.43)
            for x,h in points:
                for u,r,d,colr in [(.77,.97,.74,c),(.605,1.04,.069,'gold'),(.845,1,.032,'mint'),(1.085,1.02,.09,'gold'),(1.154,.94,.053,'deep'),(1.18,.78,.027,'ink')]:
                    roll(colr,u,h,r*radius,d,x,n=12)
                loop('aqua',1.197,h,.57*radius,.046*radius,x,n=12)
            for s in [-1,1]:
                slab('gold',[(.2,0),(.12,.45),(.6,.25),(.79,0),(.22,-.16)],.064,.39*s,.014)
                slab(c,[(.15,.39),(.43,.16),(.75,0),(.44,-.03)],.079,.39*s,.01)
            finish([0,0,-1.2])
        elif stage=='split':
            roll(c,.6,0,.205,.85,n=10)
            for u,r in [(.32,.4),(.91,.56),(1.13,.32)]:loop('gold',u,0,r,.042)
            for i in range(6):
                a=pi*i/3
                roll('lilac',.81,.43*sin(a),.101,.517,.43*cos(a),n=5,tip=.021)
            finish([0,0,-1.21])
        else:
            L=2.17 if stage=='charge' else 1.94
            roll(c,.74,0,.072,1.15)
            for u in [.3,.45,.72,1.05,1.15]:roll('gold',u,0,.088,.037)
            loop('gold',1.23,0,.2,.043,axis='x')
            for s in [-1,1]:
                mult=1 if stage=='summon' else .48
                poly=[(u,h*s*mult) for u,h in [(.85,.06),(1.19,.33),(1.69,.44),(1.58,.29),(1.26,.22),(1.18,.015)]]
                slab('gold',poly,.102,b=.014)
            slab('wind',[(1,-.044),(1.41,-.19),(L,0),(1.41,.19),(1,.044)],.09,b=.018)
            slab(c,[(1,-.03),(1.41,-.146),(L-.11,0),(1.41,.146),(1,.03)],.105,b=.012)
            emblem(1.43,0,.217,.058,'aqua')
            finish([0,0,-L])
rifle();sniper();cloud();sidearm(False);sidearm(True);blade(False);blade(True);grenade();relics()
out=Path(__file__).resolve().parents[1]/'assets/equipment/tideglass.js'
out.write_text('/* Generated by Blender with tools/tideglass.py */\nwindow.Tideglass='+json.dumps(bank,separators=(',',':'))+';\n','utf-8')
print('TIDE DATA',out.stat().st_size)
bpy.context.preferences.filepaths.save_version=0
for a in bpy.context.screen.areas:
    if a.type=='VIEW_3D':
        s=a.spaces.active;s.region_3d.view_distance=11;s.region_3d.view_location=Vector((4.6,0,-1.9));s.shading.color_type='MATERIAL';s.overlay.show_overlays=False
bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[sys.argv.index('--')+1]).resolve()),compress=True)
