"""Three cold-chain works sets. Executed in the story-night.py Blender build."""
rust='954c36'; saffron='f7aa45'; brick='70364a'; bone='ffe1a6'; jade='39b5a4'; leaf='85ca83'
mauve='6d5186'; plum='473354'; mint='!adffd6'; peach='!ffd491'; rose='!ff748c'
# Corrugated containers, inspection rails and the gantry hook.
for name,c,c2 in [('freight',rust,saffron),('reefer',sea,ice),('cargo',teal,jade)]:
    begin(name)
    box(0,1.6,0,7.95,3.1,3.04,c,.07)
    for s in [-1,1]:
        for i in range(15):box((i-7)*.507,1.56,s*1.524,.191,2.81,.164,c2,.043)
        for y in [.139,3.08]:box(0,y,1.54*s,8.08,.19,.212,ink)
        for z in [-1.51,1.51]:box(3.949*s,1.6,z,.191,3.25,.296,ink)
        for z in [-.9,0,.9]:box(3.975*s,1.59,z,.153,2.91,.087,trim)
        box(-2.48*s,2.3,s*1.67,1.77,.651,.091,ice,.033)
        box(2.98*s,.62,s*1.676,.96,.146,.082,gold)
    end()
begin('beam')
for y in [.05,1.34]:box(0,y,0,10.1,.2,.74,saffron)
for j in range(8):box((j-3.5)*1.25,.687,0,1.772,.19,.35,sun,rz=(-1)**j*.775)
for s in [-1,1]:box(s*4.826,.68,0,.27,1.34,.62,ink)
box(0,-.112,0,3.81,.14,.52,peach)
end()
begin('spreader')
box(0,0,0,6.28,.55,2.13,saffron,.048)
for j in range(-5,6):box(j*.525,0,1.077,.201,.55,.036,ink,rz=.41)
for s in [-1,1]:
    box(2.66*s,2.841,0,.128,5.33,.134,trim)
    box(2.66*s,-.46,0,.67,.39,1.61,ink)
    box(2.66*s,-.32,.839,.37,.18,.03,coral)
end()
begin('cabin')
box(0,.356,0,4.212,.711,2.962,sun,.088)
box(0,1.557,0,4.118,1.972,2.88,'!307094',.069)
box(0,2.58,0,4.34,.24,3.17,navy,.057)
for z in [-1.47,1.47]:
    for x in [-2.03,-.66,.66,2.03]:box(x,1.54,z,.129,2,.107,ink)
    box(0,2.24,z,3.741,.124,.152,peach)
end()
begin('roller')
box(0,.55,0,6,.28,1.77,ink)
for j in range(11):tube((j-5)*.54,.723,0,.272,1.6,trim,rx=pi/2,n=8)
for s in [-1,1]:
    box(0,.679,.82*s,6,.25,.156,saffron)
    for x in [-2.37,2.37]:box(x,.285,.72*s,.132,.564,.138,steel)
end()
begin('counter')
box(0,.5,0,3.42,.994,1.73,'734649',.031)
box(0,1.03,0,3.627,.185,1.933,'dc9d6b',.046)
for i in [-1,0,1]:
    box(i*1.04,.556,.868,.961,.677,.05,'b1664e',.03)
    box(i*1.04,.669,.918,.45,.044,.046,bone)
end()
begin('meal')
box(0,.04,0,.85,.08,.56,teal,.033)
for x in [-.204,.19]:
    part(1.4,x,.15,0,.227,.183,.227,white)
    ball(x,.245,0,.296,.092,.301,peach if x<0 else white,n=8)
for d in [0,.044]:box(.28+d,.19,.043,.019,.018,.482,rust,rx=.6)
end()
begin('stool')
tube(0,.29,0,.136,.55,steel)
tube(0,.038,0,.556,.061,navy)
tube(0,.57,0,.684,.153,saffron,n=16)
end()
begin('pendant')
tube(0,2.03,0,.047,4.03,ink)
part(.25,0,0,0,1.85,.729,1.85,sun)
tube(0,-.344,0,1.77,.098,peach)
ball(0,-.399,0,.54,.312,.54,peach)
end()
begin('switch')
box(0,1.72,0,2.8,3.44,1.74,steel,.053)
for i in [-1,1]:
    box(.66*i,1.74,.89,1.19,3.072,.097,navy)
    box(.66*i,2.56,.971,.913,.612,.116,ink)
    for j in range(4):box(.66*i,.528+j*.201,.967,.916,.061,.073,trim)
    for j in [-1,0,1]:tube(.66*i+j*.259,2.56,1.013,.147,.083,gold if j else aqua,rx=pi/2,n=8)
    box(.66*i,1.817,1,.531,.185,.132,saffron)
end()
begin('valve')
tube(0,.777,0,.85,1.553,steel)
tube(0,1.22,0,.958,.197,saffron)
tube(0,1.531,.384,.349,.862,ink,rx=pi/2)
tube(0,1.531,.851,.283,.154,gold,rx=pi/2)
for k in range(12):
    a=k*pi/6
    box(.53*math.sin(a),1.531+.53*math.cos(a),.848,.33,.084,.134,sun,rz=-a)
    if k%3==0:box(.266*math.sin(a),1.531+.266*math.cos(a),.85,.073,.527,.083,trim,rz=-a)
end()
begin('flora')
part(1.12,0,.474,0,2.64,.948,2.64,sea)
tube(0,.872,0,3.053,.214,ice)
tube(0,.949,0,3.065,.068,mint)
for j in range(11):
    a=j*2.4;l=1+j%4*.27
    ball(l*.539*math.sin(a),1.85+j%4*.327,l*.539*math.cos(a),.844,2.6+l*.45,.361,[teal,jade,leaf][j%3],rx=-.24-l*.244,ry=a,n=7)
    if j%2:ball(1.436*math.sin(a),2.716+j%4*.342,1.436*math.cos(a),.389,.781,.358,violet if j%3 else peach,n=7)
end()
begin('book')
box(0,1.49,0,4.067,2.975,.942,rust)
for row in range(4):
    y=.452+row*.677
    box(0,y-.281,.561,4.12,.131,.42,bone)
    for j in range(13):
        h=.41+(j*17+row)%4*.045
        box((j-6)*.291,y+.5*h-.179,.562,.263,h,.237,[sea,white,mauve,sun,teal,trim][(j*5+row)%6],rz=.063 if j%4==0 else 0)
end()
begin('whale')
ball(0,0,0,7.387,4.168,3.802,'398ec2',n=16)
ball(-.261,-.691,.221,6.533,3.018,3.555,ice)
part(.31,4.031,-.008,0,3.231,4.292,2.418,sea,rz=-1.31)
for s in [-1,1]:
    ball(6.35,.901,s*.998,2.657,.477,1.57,teal,ry=s*-.56,n=10)
    ball(-1.807,.331,s*1.612,.537,.62,.236,ink)
    ball(-1.89,.451,s*1.723,.142,.151,.087,white,n=7)
    ball(.133,-.354,s*1.982,3.239,.541,1.695,teal,ry=-s*.61,n=9)
for j in range(3):ball(-1+j*.514,2.51+j%2*.366,0,.308,.557,.317,aqua,n=8)
end()
begin('rotor')
tube(0,0,0,6.101,1.07,ink,rx=pi/2,n=24)
tube(0,0,.54,5.667,.123,sea,rx=pi/2,n=24)
for i in range(12):
    a=i*pi/6
    box(1.77*math.sin(a),1.77*math.cos(a),.761,.827,1.842,.137,steel,rz=-a-.309)
    box(2.822*math.sin(a),2.822*math.cos(a),.642,.835,.093,.097,gold,rz=-a)
tube(0,0,.83,1.702,.38,ink,rx=pi/2)
tube(0,0,1.05,1.077,.09,aqua,rx=pi/2)
end()
begin('clerk')
# The factory's time clock became its final auditor.
box(0,0,0,6.647,4.574,3.816,navy,.68)
box(0,.149,1.529,6.103,3.629,1.261,'d58b41',.37)
box(0,.079,2.089,5.592,2.963,.654,ink,.217)
tube(0,.218,2.474,2.394,.154,rust,rx=pi/2,n=24)
tube(0,.218,2.567,1.93,.191,coral,rx=pi/2,n=24)
tube(0,.218,2.724,.997,.142,ink,rx=pi/2,n=16)
tube(-.212,.44,2.815,.297,.05,white,rx=pi/2)
box(0,-2.111,1.34,3.27,.488,1.869,steel,.073)
box(0,-2.89,1.961,2.59,1.338,.091,bone)
for j in range(-4,5):box(j*.241,-2.94,2.029,.074+j%3*.034,.65,.062,navy)
for s in [-1,1]:
    tube(s*3.3,0,0,2.283,1.35,steel,rz=pi/2,n=16)
    tube(s*3.95,0,0,1.981,.239,saffron,rz=pi/2)
    box(s*4.663,-.4,0,1.059,3.711,1.119,navy,.155,rz=s*.33)
    box(s*5.179,-2.38,.305,2.11,1.407,1.686,sun,.106)
    for i in [-1,0,1]:box(s*5.179+i*.625,-3.358,.616,.553,.916,.644,ink,.058)
    for j in range(3):box(s*1.978,-.391+j*.457,2.443,.846,.129,.049,gold)
    tube(s*1.921,2.802,0,.303,2.761,steel)
    tube(s*1.921,4.167,0,.671,.713,coral)
end()

# The attendance machine stamps its own oversized leave slips.
begin('leaveSlip')
box(0,.022,0,4.42,.028,5.89,ink)
box(0,.044,0,4.21,.02,5.72,bone)
for s in [-1,1]:
    box(s*1.69,.062,0,.044,.01,5.7,rust)
    for j in range(-4,5):tube(s*1.907,.07,j*.594,.223,.022,ink,n=8)
for j in range(4):box(0,.058,-2.37+j*.184,2.989,.015,.082,steel)
for j in range(11):box((j-5)*.26,.061,2.161,.076+(j%3)*.04,.024,.637,ink)
end()
begin('punch')
tube(0,.222,0,4.12,.393,coral,n=24)
tube(0,.632,0,4.42,.652,navy,n=24)
tube(0,1.143,0,3.89,.413,saffron,n=24)
tube(0,1.506,0,2.49,.38,steel,n=16)
tube(0,5.48,0,1.21,8.12,trim,n=16)
for j in range(12):
    a=j*pi/6
    box(math.sin(a)*2.17,.658,math.cos(a)*2.17,.54,.503,.11,gold,ry=a)
end()
def crate(x,z,h=1.51,w=1,d=1):
    place('crate',x,0,z,0,w,h/1.5,d);solid(x,z,w*1.57,d*1.57,h)
def fre(x,z,k='freight',a=0,two=False):
    place(k,x,0,z,a)
    if two:place('reefer' if k=='cargo' else 'cargo',x,3.23,z,a)
    solid(x,z,3.18 if a else 8.16,8.16 if a else 3.18,6.42 if two else 3.22)
def stool(x,z):
    place('stool',x,0,z);solid(x,z,.67,.67,.68)
def meal(x,z):
    place('counter',x,0,z);solid(x,z,3.61,1.95,1.13)
    for s in [-1,1]:
        place('meal',x+s*.916,1.125,z)
        stool(x+s*.916,z+s*1.565)
def device(x,z,k='station',a=0):
    place(k,x,0,z,a)
    w,d,h={'switch':(2.84,2.04,3.47),'book':(4.16,1.42,3),'valve':(1.04,1.25,1.9),'tank':(3.71,3.71,6.5),'flora':(3.01,3.01,1),'capsule':(3.426,3.426,4)}.get(k,(1.32,1.08,1.8))
    solid(x,z,d if abs(a)>1 and abs(a)<2 else w,w if abs(a)>1 and abs(a)<2 else d,h)
def line(x,z,w,d,c):block(c,x,.016,z,w,.023,d)
def wall(x,z,w,d,h=10,c=navy,light=aqua):
    block(c,x,h/2,z,w,h,d,True)
    block(ink,x,.452,z,w+.12,.891,d+.12)
    block(light,x,1.074,z,w+.076,.079,d+.076)
    block(steel,x,h-.392,z,w+.211,.51,d+.211)
def divide(z,gaps,c=navy,light=aqua):
    tail=-40
    for a,b in gaps+[(40,40)]:
        if a>tail:wall((tail+a)/2,z,a-tail,1,10,c,light)
        if b>a:
            block(steel,(a+b)/2,7.76,z,b-a,4.48,1,True)
            for x in [a,b]:
                block(ink,x,2.74,z,.452,5.48,1.45)
                block(light,x,2.741,z,.107,5.29,1.52)
            block(light,(a+b)/2,5.547,z,b-a,.183,1.22)
        tail=b
def rails(z,x,w):
    block(steel,x,.5,z,w,1,.239,True);block(peach,x,1.036,z,w,.071,.254)
def shell(k,offset,c,trimColor,floor,roof=True):
    scene(k,offset)
    block(floor,0,-.31,0,80.42,.62,105)
    if roof:block(ink,0,10.342,0,81,.672,105)
    for sign in [-1,1]:
        wall(sign*40.4,0,.8,104,10,c,trimColor)
        wall(0,sign*52.1,81,.751,10,c,trimColor)
        for z in range(-45,51,10):
            place('pipe',39.36*sign,6.123,z)
            place('truss',39.23*sign,0,z,0,1.15,1.65,1.34)
            block(trimColor,38.969*sign,3.673,z,.181,3.902,.184)
            solid(39.2*sign,z,1.5,.968,9.88)
    for z in range(-50,52,5):block(steel,0,.002,z,80,.007,.048)
    for x in range(-35,36,5):block(steel,x,.003,0,.048,.008,104)
    for z in range(-45,50,15):
        for j in range(-4,4):
            if k=='vault' and abs(j)<2 and abs(z)<19:continue
            place('beam',5+j*10,8.461,z)
    for x in [-21,21]:
        for z in [-45,-30,-15,0,15,30,45]:
            block(ink,x,8.008,z,1.314,.439,5.791)
            block(trimColor,x,7.766,z,.784,.181,5.355)
    for x in [-18,18]:
        for z in range(-45,50,10):place('pipe',x,8.05,z)

# Freight terminal: three loading berths, staff canteen, generator, bonded warehouse.
shell('port',420,'40364a',peach,'4c4653')
divide(17,[(-27,-19),(19,27)],'684454',gold)
divide(-15,[(-27,-19),(19,27)],'564056',gold)
for j,x in enumerate([-23,0,23]):
    fre(x,25,['cargo','freight','reefer'][j])
    for s in [-1,1]:
        line(x+s*4.67,30,.13,9,saffron)
        block(ink,x+s*4.05,3.898,25,.279,1.831,.22)
    line(x,34,9.442,.136,saffron)
    place('cabin',x,4.476,25)
    for z in [20,31]:block(trim,x,7.517,z,10.466,.436,.343)
for s in [-1,1]:
    for z in [42,22]:
        fre(12*s,z,'freight',pi/2,True)
    line(3.82*s,42,.16,15,saffron)
    for x in [4,7,10,13,16]:place('barrier',s*x,0,18.8)
    block('644c42',s*21,.008,38,13,.008,5.842)
    for z in [-21,-34]:
        fre(s*11,z,'cargo' if z==-21 else 'freight',0,True)
    for j in range(4):
        # Short infeed leaves a marked cross-aisle at the north warehouse door.
        length=4 if j==3 else 6
        z=-38+j*6-(1 if j==3 else 0)
        place('roller',s*18,0,z,pi/2,length/6,1,1);solid(s*18,z,1.83,length,.865)
    for x in range(13,24,2):line(s*x,-16.86,.91,1.92,peach)
    for z in [-38,-26]:crate(s*18,z,1.6)
    fre(s*34,-24,'reefer',pi/2,True)
    fre(s*31,-38)
    line(s*4.86,-32,.164,31,gold)
device(-31,37)
for x,z in [(-21,42),(-7,35),(9,32),(26,40),(-33,-34),(10,-39),(29,-22)]:crate(x,z,2.35,2,1)
for s in [-1,1]:
    for z in [12,-9]:wall(12*s,z,1,9,8,'5a4252',gold)
for x in [-32,-22]:
    for z in [10,1]:
        meal(x,z);place('pendant',x,4.14,z)
for x in [-36,-31,-26,-21,-16]:device(x,-13,'book')
device(-30,-8)
for x in [18,34]:
    for z in [9,-4]:device(x,z,'tank')
for z in [13,-7]:
    for x in [23,26,29]:device(x,z,'switch')
for x in [-5,-2.5,2.5,5]:device(x,-13,'switch')
device(0,-9);device(33,-10)
for x,z in [(-4,6),(5,1),(-4,-27),(6,-29)]:crate(x,z,2.3,2,1)
device(27,-32)
for s in [-1,1]:
    wall(s*21.91,-41,36.17,.712,10,navy,gold)
    place('truss',s*4.31,0,-41,0,1.47,1.62,2.22)
    block(ink,4*s,8,-36,.298,.424,23)
block(steel,0,7.9,-41,8.4,4.2,.7,True)
place('shutter',0,0,-51.23)

# Memory garden. Amber furnished mock home opposite a violet condenser nursery.
shell('vault',520,'30345f',violet,'39465c')
divide(16,[(-29,-21),(-4,4),(21,29)],'65406a',violet)
divide(-19,[(-4,4)],sea,mint)
for s in [-1,1]:
    for z in [11,-10]:wall(9*s,z,1.1,11,9,plum,violet)
    for x in [11,29]:
        for z in [25,42]:device(s*x,z,'flora')
    for z in [25,37]:
        block(trim,s*22,.417,z,8.42,.835,1.072,True)
        block(violet,s*22,.779,z,8.53,.088,1.083)
    for z in [19,31,43]:
        for x in [9,34]:
            place('truss',s*x,0,z,0,1.2,1.43,1.21)
            solid(s*x,z,1.38,.99,8.65)
    for z in [-25,-39]:
        for x in [11,32]:device(s*x,z,'capsule')
    for z in [-29,-38]:device(38*s,z,'switch',-s*pi/2)
    device(s*23,-44)
    for j in range(7):line(s*(4.1+j*.328),-35,.087,12.1,blue if j%2 else trim)
    for x,z in [(5,38),(5,-6),(15,-32),(28,-28)]:
        crate(s*x,z,1.291,2,1)
    wall(s*21.82,-47,36.22,.7,10,sea,aqua)
    line(s*3.4,31,.091,24,violet)
block(steel,0,7.8,-47,8.21,4.4,.73,True)
place('shutter',0,0,-51.21)
device(0,23)
place('whale',0,6.41,30,.328,1.26,1.26,1.26)
for i in range(20):
    a=i*pi/10
    place(ice,6.91*math.sin(a),.037,30+6.91*math.cos(a),a,1.997,.058,.27)
    place(violet,6.92*math.sin(a),.068,30+6.92*math.cos(a),a,1.99,.014,.064)
for x in [-37,-33,-29,-25,-21,-17,-13]:
    device(x,-17,'book')
    block(bone,x,3.57,-17,.182,1,.101)
for x,z in [(-33,8),(-19,5),(-31,-6),(-15,-11)]:
    meal(x,z);place('pendant',x,4.16,z)
for x,z in [(-35,1),(-23,-13),(-14,11)]:device(x,z)
block('a25954',-24,.014,-.4,26,.011,28)
for x in [-36,-12]:block(bone,x,.025,-.4,.135,.012,27.6)
# A miniature, purposely incomplete second copy of the whale from the home.
place('whale',-33,2.017,8,0,.337,.337,.337)
for x,z in [(13,10),(34,10),(23,4),(32,0),(15,-7),(26,-12),(37,-15)]:device(x,z,'flora')
for x,z in [(15,1),(35,-7),(21,-13)]:
    device(x,z,'valve');device(x,z-2.9,'tank')
    block(mint,x,.019,z,3.44,.02,.163)
    for s in [-1,1]:block(trim,x+s*1.52,2,z-2.33,.17,4,.22)
for z in [-13,3,11]:place('beam',25,5.53,z)
device(0,-35,'capsule')
for x in [-2.7,2.7]:
    block(aqua,x,.024,-35,.107,.029,6)
    block(aqua,0,.024,-35+x,5.4,.03,.12)
for j in range(8):
    x=(j-3.5)*1.137
    block(steel,x,4.116,-41,.772,8.231,.714,True)
    block(aqua,x,4.17,-40.593,.143,7.359,.063)
# Tidal outfall, raised walk, machinery court, emergency ferry garage.
shell('pump',620,'21546b',aqua,'395367',False)
divide(18,[(-27,-19),(19,27)],'314159',gold)
divide(-18,[(-27,-19),(19,27)],sea,coral)
for x in range(-35,36,10):
    block('153046',x,12.12,-51.54,8.44,11.918,1.042)
    for y in range(9,18,2):
        for i in range(4):
            block(gold if (y+i+x)%4 else blue,x-2.72+i*1.77,y,-50.992,1,.677,.144)
# Four low risers on both edges of the maintenance bridge.
block(steel,0,.413,32,79.84,.826,12.02,True)
for i in range(4):
    for s in [-1,1]:
        z=32+s*(6.331+.64*i)
        block(steel,0,.0826*(4-i),z,79.84,.1652*(4-i),.641,True)
        block(peach,0,.1652*(4-i)+.002,z,79.8,.012,.088)
for sign in [-1,1]:
    for z in [22,43]:
        for x in [10,33]:device(x*sign,z,'tank')
    for j in [10,25]:
        x=j*sign
        block(ink,x,1.41,27,.446,1.18,1.062,True)
        block(peach,x,1.79,27,8.487,.062,.083)
        block(steel,x,1.399,27,8.443,1.14,.072)
        solid(x,27,8.443,.19,1.14,.826)
    for x in ([15,32] if sign<0 else [33]):
        place('rotor',x*sign,4.97,18.88)
        solid(x*sign,19.7,5.97,1.55,8.03)
    for j in [-1,1]:
        for x in [15,32]:device(sign*x,j*10,'tank')
        for z in [4,13]:crate(sign*(22 if z==13 else 7),z*j,1.49,2,1)
    for z in [-39,-27]:
        fre(sign*11,z,'cargo' if sign<0 else 'reefer',0,z==-39)
        place('coupe',sign*32,0,z,pi if sign<0 else 0);solid(sign*32,z,2.22,4.44,1.44)
    for z in range(-49,-22,7):place('lamp',36*sign,0,z,pi if sign>0 else 0)
    for z in [-42,-33,-24]:line(19*sign,z,32,.127,ice)
    for x in [-3,0,3]:place('barrier',sign*17+x,0,-49)
    wall(sign*22,-50,36,.66,8,steel,gold)
    for z in [-33,-27]:crate(4*sign,z,1.34,1,1)
for x in [-25,29]:
    place('station',x,.826,31);solid(x,31,1.33,1.091,1.8,.826)
# Keep the exit and opening clear of turbine housings.
for x in [-7,1,9]:place('rotor',x,4.4,18.874)
for x in [-16,16]:place('leaveSlip',x,0,2)
for x in [-26,26]:
    device(x,1);line(x,1,5.24,.191,aqua)
for x in [-4,4]:line(x,1,.17,31,peach)
for x,z in [(0,7),(-12,-12),(12,-12)]:device(x,z,'valve')
place('shutter',0,0,-50)
device(-29,-33)
place('coupe',0,0,-45);solid(0,-45,2.21,4.373,1.46)
for s in [-1,1]:
    for z in [-4,-34,31]:
        for y in [6.62,7.58]:place('pipe',s*37,y,z)
        block(ice,s*36,5,z,.42,10,.42,True)
        block(rose,s*36,9,z,.49,.14,.49)
