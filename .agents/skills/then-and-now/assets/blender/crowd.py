from math import sin, cos, pi, radians
from random import Random

from kit import ball, beam, box, cyl, group, mesh

INK = '#252227'
BOOT = '#352826'
IVORY = '#fae6bc'
STRAW = '#d5af72'
NAVY = '#334056'
WOOL = '#64504a'
MOSS = '#556454'
WINE = '#892e37'
SILK = '#d1beb0'
TWEED = '#8d745d'
TEAL = '#286668'
CARAMEL = '#b06738'
DENIM = '#385876'
FELT = '#423736'
SKIN = ('#e6aa78', '#bb774e', '#f1b990', '#d3936a', '#874e37', '#f3c69a')
HAIR = ('#35241e', '#2b1b18', '#6e3e29', '#4a3025', '#c08851', '#b3a697')


def pedestrian(origin, heading, height, step, coat, bottom, style, hat, *,
               skin=0, hair=1, look=0, pose='', detail=True, lean=0):
    vintage = style in ('suit', 'dress', 'overcoat')
    skirt = style == 'dress'
    small = height < (.66 if vintage else .82)
    tone = SKIN[skin]
    locks = HAIR[hair]
    yaw = radians(heading)
    c, s = cos(yaw)*height, sin(yaw)*height
    x, y, z = origin
    n = 10 if detail else 6

    def p(a, b, h):
        return x + a*c - b*s + lean*h/1.744, y + a*s + b*c, z + h*height

    def oval(a, b, h, length, width, depth, color, count=8):
        ball(p(a,b,h), (length*height,width*height,depth*height), color, count if detail else 6)

    def profile(rows, color):
        verts = [p(dx + rx*cos(2*pi*i/n), ry*sin(2*pi*i/n), h)
                 for h, dx, rx, ry in rows for i in range(n)]
        faces = [tuple(reversed(range(n))), tuple(range(len(verts)-n, len(verts)))]
        for k in range(0, len(verts)-n, n):
            for i in range(n):
                j = (i+1) % n
                faces.append((k+i, k+j, k+n+j, k+n+i))
        mesh(verts, faces, color)

    def rod(a, b, r, color, end=None, sides=8):
        cyl(p(*a), p(*b), height*r, color, sides if detail else 6,
            r2=None if end is None else height*end)

    shoes = IVORY if pose in ('letter','ribbon') else BOOT if vintage else '#e9e1c8'
    for side in (-1,1):
        stride = side * step
        ankle = (stride, .092*side, .099)
        knee = (stride*.41 + .056, .089*side, .477)
        box(p(stride+.036,.092*side,.047), (.231*height,.105*height,.094*height), INK, yaw)
        if detail:
            oval(stride+.055,.092*side,.070,.088,.061,.047,shoes)
        shin = '#4a3531' if skirt else tone if style == 'shorts' else bottom
        rod(ankle, knee, .046 if skirt else .059, shin, .069)
        if not skirt:
            rod(knee,(0,.082*side,.915),.077,bottom,.102)
        elif detail:
            rod((stride,.092*side,.043),(stride*.9,.092*side,.158),.058,shoes,.054)
    if skirt:
        flare = .187 + .58*abs(step)
        profile([(.244,-.02,flare,.245), (.325,0,flare-.018,.239),
                 (.86,-.017,.153,.171), (1.035,0,.119,.133)], bottom)
        if detail:
            profile([(.266,-.02,flare+.002,.247),(.285,-.014,flare,.245)],coat)
            if pose in ('stripe','ribbon'):
                for i in range(14):
                    a = i*2*pi/14
                    rod((-.01+flare*cos(a),.246*sin(a),.318),
                        (-.017+.154*cos(a),.171*sin(a),.86),.010,
                        '#bc9e79' if pose=='stripe' else '#453238')
    hem = .643 if style == 'overcoat' else 1.007 if skirt else .849
    waist = .138 if skirt else .163
    profile([(hem,-.014,.156,.176), (1.04,0,.124,waist),
             (1.245,.024,.144,.187), (1.357,.018,.102,.209),
             (1.415,.025,.076,.079)], coat)
    rod((.024,0,1.347),(.049,0,1.545),.061,tone)
    if detail and vintage:
        if skirt:
            profile([(1.011,0,.146,.16),(1.062,0,.138,.152)],FELT)
        else:
            mesh([p(.113,-.094,1.397),p(.175,0,1.204),p(.113,.094,1.397)],
                 [(0,1,2)],IVORY)
            rod((.134,0,1.366),(.173,0,1.22),.018,WINE,.014)
        for level,dx in ((1.178,.157),(1.106,.143),(1.052,.133)):
            oval(dx,0,level,.013,.014,.014,STRAW if coat!=IVORY else WOOL,6)
        for side in (-1,1):
            rod((.112,.089*side,1.384),(.172,.008*side,1.217),.026,
                IVORY if skirt else FELT,.012)
    if pose in ('pack','push'):
        box(p(-.18,0,1.16),(.173*height,.305*height,.38*height),TEAL,yaw)
        oval(-.155,0,1.335,.115,.148,.077,TEAL)
        for side in (-1,1):
            rod((-.15,.115*side,1.33),(.104,.145*side,1.38),.024,BOOT)
            rod((.104,.145*side,1.38),(.133,.13*side,1.164),.021,BOOT)
    for side in (-1,1):
        swing = -step*side
        shoulder = (.018,.197*side,1.31)
        elbow = (.36*swing-.04,.234*side,1.054+.08*abs(step))
        hand = (.119+.77*swing,.216*side,.81+max(0,swing)*.28)
        if pose in ('parcel','ribbon') and side==1:
            hand = (.041,.264,1.098 if pose=='ribbon' else .86)
            drop = hand[2]-.86
            for a in (-.072,.072):
                rod(hand,(.04+a,.27,.76+drop),.012,BOOT)
            box(p(.04,.27,.619+drop),(.354*height,.166*height,.289*height),FELT,yaw)
            box(p(.04,.27,.748+drop),(.37*height,.176*height,.024*height),STRAW,yaw)
        if pose == 'parcel':
            rod((.04,.095*side,1.401),(.136,.16*side,1.265),.039,IVORY)
        if pose == 'letter':
            hand = (.245 if side==1 else .12,.09*side,1.08)
            if side==1:
                box(p(.303,.102,1.118),(.17*height,.168*height,.016*height),SILK,(0,.37,yaw))
        if pose == 'shawl':
            hand = (.211,.022*side,1.185)
            rod((.062,.097*side,1.398),(.163,.137*side,1.262),.044,SILK)
        if pose == 'push':
            elbow, hand = (.115,.231*side,1.037),(.397,.165*side,1.029)
        if pose == 'pocket':
            elbow, hand = (-.106,.234*side,1.082),(.067,.159*side,.937)
        if (pose in ('bag','phone') and side == -1) or (pose == 'book' and side == 1):
            elbow = (0,-.24,1.052)
            hand = (.21,.079*side,1.153 if pose!='phone' else 1.238)
            if pose == 'book':
                box(p(.175,.141,1.117),(.07*height,.21*height,.255*height),CARAMEL,yaw)
            if pose == 'phone':
                box(p(.24,-.079,1.262),(.022*height,.083*height,.153*height),INK,yaw)
        if pose == 'bag' and side == 1:
            hand = (.069,.261,.788)
            for a in (-.082,.082):
                rod(hand,(.07+a,.261,.674),.012,BOOT)
            box(p(.07,.265,.578),(.272*height,.102*height,.19*height),CARAMEL,yaw)
        rod(shoulder,elbow,.080,coat,.058)
        if detail:
            oval(*shoulder,.078,.08,.077,coat)
            oval(*elbow,.058,.057,.059,coat)
        rod(elbow,hand,.057,tone if style in ('tee','shorts') else coat,.043)
        oval(*hand,.045,.042,.060,tone)
    gaze = radians(look)
    def head(a,b,h):
        return .046+a*cos(gaze)-b*sin(gaze),a*sin(gaze)+b*cos(gaze),h
    oval(.046,0,1.563,.108,.108,.142,tone,12)
    oval(*head(-.016,0,1.627),.113,.111,.089,locks)
    oval(*head(-.072,0,1.564),.056,.092,.108,locks)
    if skirt or style == 'long':
        oval(*head(-.13,0,1.506),.064,.081,.076,locks)
    if detail:
        for side in (-1,1):
            oval(*head(.096,.042*side,1.576),.012,.012,.012,INK,6)
            oval(*head(-.008,.105*side,1.552),.021,.019,.032,tone,6)
        oval(*head(.108,0,1.544),.022,.018,.022,tone,6)
        rod(head(.096,-.024,1.5),head(.096,.024,1.5),.006,WOOL)
        if pose == 'beard':
            oval(*head(.059,0,1.465),.053,.078,.044,locks)
        if small:
            oval(*head(.003,.115,1.693),.068,.057,.05,WINE)
    if pose=='stripe':
        for j in (-.11,-.052,.052,.11):
            rod((-.10,j,1.345),(-.113,j,1.027),.011,STRAW)
    if hat:
        radius = .197 if skirt else .162 if vintage else .128
        rod((.04,0,1.635),(.04,0,1.654),radius,hat,sides=14)
        rod((.04,0,1.651),(.04,0,1.744),.119,hat,.104,14)
        if detail:
            rod((.04,0,1.655),(.04,0,1.684),.122,
                WINE if skirt else INK if hat in (STRAW,IVORY) else TWEED,.116,14)
            if skirt:
                oval(.019,-.121,1.696,.052,.039,.044,WINE)
