"""Southbound electric cars on First Avenue."""

from math import atan2, hypot
from kit import box, cyl, ball, beam, mesh, text, group

IRON = '#25272a'
STEEL = '#57554d'
WOOD = '#643326'
IVORY = '#bba88c'
BRASS = '#9a7954'
ROOF = '#3f453f'
GREEN = '#223d38'
GLASS = '#203239'


def streetcar(x, y, number, route, destination, paint, length, detail=False, *, long_bench=False):
    group(f'Streetcar {number} | route {route}')
    width = 1.18
    nose = .944 if long_bench else 1.077
    sill = 1.24 if long_bench else 1.49
    top = 2.305 if long_bench else 2.50

    def pt(u, v, z):
        # The two cars have different clerestory heights.
        if 2.78<=z<4 and v>=1.2:
            z += -.16 if long_bench else .128
        return (x+u, y+v, z)

    def block(u, v, z, w, d, h, color, rot=0):
        box(pt(u,v,z), (w,d,h), color, rot=rot)

    def rod(a, b, r=.017, color=STEEL):
        beam(pt(*a), pt(*b), r, color)

    def deck(footprint, base, high, color, taper=1):
        mid = length / 2
        count = len(footprint)
        verts = [pt(u,v,base) for u,v in footprint]
        verts += [pt(u*taper,mid+(v-mid)*taper,high) for u,v in footprint]
        faces = [tuple(reversed(range(count))),tuple(range(count,2*count))]
        for i in range(count):
            j = (i+1)%count
            faces.append((i,j,j+count,i+count))
        mesh(verts,faces,color)

    panes = [(-nose,.27),(-.37,.025),(.37,.025),(nose,.27)]
    footprint = panes + [(width,1.39),(width,length-1.39)]
    footprint += [(-u,length-v) for u,v in panes]
    footprint += [(-width,length-1.39),(-width,1.39)]

    # The end platforms are narrower than the passenger cabin.
    deck(footprint,.50 if long_bench else .63,.62 if long_bench else .70,IRON)
    deck(footprint,.62 if long_bench else .70,sill,paint)
    deck(footprint,sill-.052,sill,BRASS)
    deck(footprint,top-.04,top+.085,IVORY)
    deck([(u*1.07,v-.08 if v<1 else v) for u,v in footprint],top+.085,top+.15,IRON)
    deck(footprint,top+.15,top+(.515 if long_bench else .45),'#898574',.88)
    block(0,length/2,2.94,1.52,length-2.65,.26,GREEN)
    block(0,length/2,3.08,1.83,length-2.48,.10,'#aca18a')
    block(0,length/2,3.145,1.68,length-2.61,.04,'#999584')
    for u in (-.5,0,.5):
        block(u,length/2,3.175,.04,length-2.87,.04,IRON)
    for i in range(7):
        v = 1.65 + (length-3.30)*i/6
        block(0,v,3.187,1.64,.048,.055,ROOF)
        block(0,v,3.228,.56,.186,.055,STEEL)
    block(0,length/2,.47,1.53,length-2.6,.48,IRON)
    for v in (2.32,length-2.32):
        for t in (-.67,.67):
            for side in (-1,1):
                cyl(pt(.63*side,v+t,.32),pt(.825*side,v+t,.32),.32,IRON,n=16)
                cyl(pt(.825*side,v+t,.32),pt(.86*side,v+t,.32),.245,STEEL)
                if detail:
                    cyl(pt(.86*side,v+t,.32),pt(.96*side,v+t,.32),.093,IRON)
                    block(.93*side,v+t,.34,.16,.18,.165,STEEL)
        for side in (-1,1):
            block(.897*side,v,.465,.14,1.78,.087,IRON)
            block(.945*side,v,.54,.098,1.51,.071,STEEL)
            if detail:
                for t in (-.33,-.17,0,.17,.33):
                    cyl(pt(.901*side,v+t,.24),pt(.901*side,v+t,.47),.057,STEEL,n=8)
    for side in (-1,1):
        block(.82*side,length/2,.50,.27,1.86,.27,STEEL)
        block(width*side,length/2,.72,.035,length-2.64,.063,BRASS)
        block(width*side,length/2,sill,.045,length-2.64,.059,IVORY)
        block(width*side,length/2,top-.3,.075,length-2.62,.043,IVORY)
        block(.765*side,length/2,3.012,.028,length-2.75,.145,GLASS)
        door = 1.38
        N = 10 if long_bench else 9
        step = (length-2*door)/N
        for i in range(N+1):
            v = door+step*i
            block(width*side,v,(sill+top)/2,.084,.063,top-sill,IVORY)
            block(.79*side,v,3.005,.033,.053,.154,BRASS)
            if i==N:
                break
            v += step/2
            pane = [GLASS,'#303f40','#25383f','#424b48'][i%4]
            block((width-.065)*side,v,(sill+top)/2,.025,step,top-sill,pane)
            if detail:
                block((width-.026)*side,v,top-.156,.023,step-.069,.156,'#506060')
                block((width-.113)*side,v,1.44,.17,.49,.49,WOOD)
                block((width-.13)*side,v,1.331,.26,.55,.14,'#603e2a')
                if i%3!=1:
                    u = (width-.041)*side
                    ball(pt(u,v,sill+.244),(.041,.15,.22),GREEN)
                    ball(pt(u,v-.02,sill+.498),(.05,.073,.108),'#b78260',n=8)
                    block((width-.028)*side,v-.024,sill+.58,.092,.24,.033,IRON)
                    block((width-.03)*side,v-.018,sill+.622,.077,.145,.075,IRON)
        if long_bench:
            for i in range(5):
                rod((side*1.23,1.37,sill+.056+i*.079),(side*1.23,length-1.37,sill+.056+i*.079),.011,STEEL)
        for v in (.8,length-.8):
            block(1.133*side,v,1.42,.085,1.02,2.06,WOOD)
            block(1.177*side,v,1.81,.018,.905,1.09,GLASS)
            block(1.227*side,v,.356,.316,1.03,.089,STEEL)
            block(1.167*side,v,.558,.247,.97,.067,IRON)
            for t in (-.44,0,.44):
                block(1.197*side,v+t,1.57,.038,.044,1.77,BRASS)
            rod((1.245*side,v+.46,.48),(1.245*side,v+.46,1.98),.021,IVORY)
        if detail:
            text(number,pt(1.205*side,length/2,1.075),.141,IVORY,face='W' if side<0 else 'E',width=.57)
    block(0,length-.245,(sill+top)/2,2*nose,.044,top-sill,GLASS)
    for u,v in panes:
        block(u,v,(sill+top)/2,.062,.089,top-sill,IVORY)
    for i,((u1,v1),(u2,v2)) in enumerate(zip(panes,panes[1:])):
        angle=atan2(v2-v1,u2-u1)
        w=hypot(u2-u1,v2-v1)
        a,b=(u1+u2)/2,(v1+v2)/2
        block(a,b+.039,(sill+top)/2,w,.025,top-sill,GLASS if i!=2 else '#334748',angle)
        block(a,b-.026,sill+.017,w,.071,.047,BRASS,angle)
        block(a,b-.026,top-.254,w,.048,.042,STEEL,angle)
        block(a,b-.026,.64 if long_bench else .715,w,.047,.037,BRASS,angle)
    block(-.656,.098,top-.129,.546,.09,.192,IRON,-.32)
    # Destination slats above the windscreen, type indistinct in the photograph.
    if detail:
        for i,w in enumerate([.037,.025,.021,.03,.056,.017,.025,.04]):
            u=-.849+i*.052
            block(u,.032-(u+.656)*.32,top-.129,w,.01,.065,IVORY,-.32)
    if destination: text(destination,pt(-.713,-.055,top-.136),.094,IVORY,width=.61)
    if detail: text(number,pt(-.614 if long_bench else -.676,-.035,.815 if long_bench else 1.155),.211,IVORY,width=.535)
    if detail:
        block(.031,.028,sill+.257,.375,.056,.442,'#314049')
        ball(pt(.029,.009,sill+.574),(.097,.054,.124),'#bf916d')
        block(.033,-.011,sill+.691,.245,.127,.071,IRON)
        block(.032,-.032,sill+.649,.265,.077,.029,STEEL)
        for u in (-.118,.154):
            rod((u,.004,sill+.405),(u*.6,-.019,sill+.165),.049,'#1f2e3b')
        rod((-.176,-.033,sill+.15),(.233,-.033,sill+.149),.022,BRASS)
    # Headlamp fittings and route plates on the two distinct vestibules.
    lamp,h,bracket,k = (-.104,.85,-.55,2.848) if long_bench else (.049,1.114,-.549,3.073)
    if not detail:
        k=3.39
    for r,v,c in ((.142,-.104,IRON),(.114,-.135,BRASS),(.072,-.149,'#ddd6bd')):
        cyl(pt(lamp,.041,h),pt(lamp,v,h),r,c,n=16)
    for u in (bracket-.146,bracket+.146):
        rod((u,.571,top+.195),(u,.571,k+.211),.017,IRON)
    block(bracket,.55,k,.471,.096,.512,BRASS)
    block(bracket,.496,k,.424,.036,.466,IRON)
    if detail or route=="20": text(route,pt(bracket,.463,k),.326,IVORY,width=.392)
    # Bowed catcher below the apron. The nearer car carries a folded guard.
    frame=[(-.04,.681),(-.28,.257),(-.45,.153),(-1.068,.052)]
    if long_bench:
        frame=[(-.032,.627),(-.185,.206),(-.31,.109),(-.41,.636)]
    guard = .84 if long_bench else 1.071
    for u in (-guard,guard):
        rod((u,.255,1.343),(u,-.182,.291),.019,STEEL)
    for i in range(13 if detail else 7):
        u=-guard+2*guard*i/(12 if detail else 6)
        for (v,z),(v2,z2) in zip(frame,frame[1:]):
            rod((u,v,z),(u,v2,z2),.024 if abs(u)>guard-.01 else .014,STEEL)
    for (v,z),(v2,z2) in zip(frame,frame[1:]):
        rod((-guard,v,z),(guard,v,z),.021,STEEL)
        rod((-guard,(v+v2)/2,(z+z2)/2),(guard,(v+v2)/2,(z+z2)/2),.011,STEEL)
    v,z=frame[-1]
    rod((-guard,v,z),(guard,v,z),.024,STEEL)
    pivot=length*.47
    block(0,pivot,3.308,.38,.63,.14,IRON)
    rod((-.222,pivot,3.414),(.222,pivot,3.414),.085,STEEL)
    rod((0,pivot,3.42),(0,pivot+4.79,5.695),.018,STEEL)
    for side in (-1,1):
        rod((side*.12,pivot-.52,3.304),(side*.034,pivot+.788,3.793),.023,STEEL)
    cyl(pt(-.046,pivot+4.79,5.685),pt(.046,pivot+4.79,5.685),.065,IRON,n=10)
    rod((0,pivot+4.76,5.64),(0,length+.12,1.56),.008,STEEL)
