from math import cos, sin, pi
from kit import box, cyl, ball, mesh, text, group


RUBBER = '#242328'
DARK = '#1d2528'
GLASS = '#223945'
CHROME = '#c4c5b9'
CREAM = '#f4e6bf'


class Car:
    def __init__(self, x, y, direction=1, scale=(1, 1, 1), steer=0):
        self.x = x
        self.y = y
        self.w, self.l, self.h = scale
        self.steer = steer
        self.forward = direction*cos(steer)
        self.side = direction*sin(steer)

    def p(self, x, y, z):
        return (self.x + x*self.w*self.forward + y*self.l*self.side,
                self.y + y*self.l*self.forward - x*self.w*self.side, z*self.h)

    def block(self, x, y, z, w, l, h, color):
        box(self.p(x, y, z), (w*self.w, l*self.l, h*self.h), color,
            rot=(0, 0, -self.steer) if self.steer else 0)

    def rod(self, a, b, r, color, n=8):
        cyl(self.p(*a), self.p(*b), r*self.h, color, n=n)

    def oval(self, xyz, radii, color, n=10):
        a, b, d = radii
        ball(self.p(*xyz), (a*self.w, b*self.l, d*self.h), color, n=n)

    def panel(self, points, color):
        mesh([self.p(*v) for v in points], [tuple(range(len(points)))], color)

    def shell(self, stations, color):
        # Each cross section rounds the shoulders but keeps the doors nearly vertical.
        side = [(0, 0), (.86, 0), (.96, .06), (.995, .2), (1, .63),
                (.98, .8), (.93, .9), (.82, .96), (.59, .99), (0, 1)]
        profile = side + [(-x, z) for x, z in side[-2:0:-1]]
        vertices = [self.p(x*w, y, b+(t-b)*z)
                    for y, w, b, t in stations for x, z in profile]
        n = len(profile)
        faces = [tuple(range(n)), tuple(reversed(range(len(vertices)-n, len(vertices))))]
        for i in range(0, len(vertices)-n, n):
            for j in range(n):
                a, b = i+j, i+(j+1)%n
                faces.append((a, a+n, b+n, b))
        mesh(vertices, faces, color)

    def plate(self, y, z):
        self.block(0, y, z, .345, .025, .155, '#d1dad8')
        for i in range(7):
            self.block((i-3)*.04, y-.016, z, .023, .009, .071, '#455b68')


def touring(x, y, paint, roof, detail=True, scale=(.88, 1, 1), steer=0,
            hood=.712, rise=0):
    c = Car(x, y, scale=scale, steer=steer)
    brass = '#867459'
    c.block(0, 1.95, .43, 1.18, 3.52, .16, DARK)
    c.shell([(.22, .35, .53, 1.21), (.65, .425, .52, 1.25),
             (1.31, .55, .52, 1.31), (1.47, .68, .5, 1.27)], paint)
    c.shell([(1.34, .63, .48, 1.21), (1.66, .72, .48, 1.18),
             (3.28, .735, .49, 1.22), (3.6, .68, .5, 1.2), (3.71, .54, .6, 1.19)], paint)
    c.rod((0, .24, 1.20), (0, .24, 1.29), .047, brass)
    c.rod((0, .245, 1.26), (0, 1.32, 1.31), .012, CHROME)
    c.block(0, .195, .86, .72, .07, .72, brass)
    c.block(0, .15, .86, .655, .04, .654, '#15191a')
    if detail:
        for i in range(-7, 8):
            c.rod((i*.04, .126, .55), (i*.04, .126, 1.17), .006, '#646052')
    c.oval((0, .114, 1.115), (.065, .015, .036), brass)
    for bar in (.335, .429):
        c.block(0, .046, bar, 1.51, .054, .043, '#b0a997')
        for s in (-1, 1):
            c.rod((s*.748, .046, bar), (s*.845, .138, bar), .022, CHROME)
            c.rod((s*.562, .059, bar), (s*.562, .358, .477), .029, DARK)
    c.plate(.01, .48)
    for axle in (.665, 3.2):
        c.rod((-.8, axle, .4), (.8, axle, .4), .056, DARK)
        for s in (-1, 1):
            c.rod((s*.68, axle, .4), (s*.81, axle, .4), .403, RUBBER, 20)
            c.rod((s*.806, axle, .4), (s*.821, axle, .4), .314, '#ada48a', 20)
            c.rod((s*.82, axle, .4), (s*.826, axle, .4), .28, DARK, 20)
            if detail:
                for i in range(12):
                    a = i*pi/6
                    c.rod((s*.837, axle, .4), (s*.831, axle+.29*cos(a), .4+.29*sin(a)),
                          .018, '#846748', 6)
            c.rod((s*.82, axle, .4), (s*.874, axle, .4), .087, brass, 12)
            lip = []
            for i in range(15):
                a = pi*(.08+.84*i/14)
                fy = axle-.605*cos(a)
                fz = .365+.536*sin(a)
                lip.extend([c.p(s*xx, fy, fz+dz) for xx, dz in
                            [(.55, -.02), (.75, 0), (.88, -.019), (.89, -.084)]])
            faces = [(a, a+1, a+5, a+4) for a in range(56) if a%4 != 3]
            mesh(lip, faces, paint)
    if roof:
        c.block(0, 3.59, 1.55, 1.33, .065, .9, roof)
        c.block(0, 3.55, 1.64, .83, .02, .31, GLASS)
        c.shell([(1.17, hood-.045, 1.981, 2.015),
                 (1.27, hood, 1.956, 2.051),
                 (1.92, hood+.011, 1.98, 2.069+rise*.3),
                 (2.76, hood+.018, 2.00, 2.085+rise*.66),
                 (3.44, hood+.015, 1.98, 2.101+rise),
                 (3.676, hood-.038, 1.932, 2.032+rise)], roof)
        c.rod((-hood+.02, 1.17, 1.979), (hood-.02, 1.17, 1.979), .021, '#544a3f')
    else:
        for z in (1.23, 1.31, 1.39):
            c.oval((0, 3.32, z), (.799, .386, .087), '#ac9475')
        c.rod((-.68, 1.411, 1.96), (.68, 1.411, 1.96), .034, '#dbd6c3')
    c.block(0, 1.414, 1.603, 1.308, .018, .677, '#2f3739')
    c.block(0, 1.399, 1.67, 1.345, .02, .026, brass)
    c.block(0, 1.398, 1.302, 1.36, .035, .035, brass)
    c.block(0, 2.28, 1.23, 1.245, .16, .49, '#5e4433')
    for s in (-1, 1):
        c.block(s*.755, 1.937, .418, .296, 1.71, .094, '#343031')
        c.block(s*.885, 1.937, .416, .026, 1.71, .05, '#aea590')
        c.rod((s*.667, 1.411, 1.216), (s*.667, 1.411, 2.02), .032, brass)
        if roof:
            c.rod((s*.69, 2.182, 1.184), (s*hood, 2.348, 2.01), .035, DARK)
            c.rod((s*.698, 3.48, 1.2), (s*hood, 3.14, 2.01), .042, DARK)
            c.rod((s*.698, 3.48, 1.2), (s*hood, 3.64, 1.99), .031, DARK)
        c.rod((s*.65, 1.411, 1.971), (s*.56, 1.411, 1.515), .016, '#aa9b7c')
        c.rod((s*.669, 1.37, 1.46), (s*.806, 1.31, 1.725), .016, DARK)
        c.rod((s*.806, 1.31, 1.725), (s*.806, 1.257, 1.725), .061, '#858279')
        c.rod((s*.675, 1.25, 1.115), (s*.724, 3.445, 1.133), .014, brass)
        c.rod((s*.54, .374, .711), (s*.52, .318, 1.033), .023, DARK)
        c.oval((s*.515, .336, 1.046), (.146, .17, .146), '#2d3534')
        c.rod((s*.515, .265, 1.046), (s*.515, .17, 1.046), .146, brass, 16)
        c.rod((s*.515, .168, 1.046), (s*.515, .153, 1.046), .116, CREAM, 16)
        c.rod((s*.641, 1.273, 1.196), (s*.641, 1.273, 1.36), .07, brass)
        c.block(s*.641, 1.21, 1.278, .108, .029, .102, CREAM)
        if detail:
            for j in range(6):
                yy = .735+j*.064
                xx = s*(.446+j*.012)
                c.rod((xx, yy, .777), (xx, yy-.023, 1.064), .013, DARK)
            for yy in (1.76, 2.63):
                c.block(s*.731, yy, 1.022, .035, .12, .027, brass)
            c.oval((s*.344, 2.046, 1.5), (.157, .119, .229), '#4d4336')
            c.oval((s*.344, 2.015, 1.774), (.092, .088, .12), '#bf8c64')
            c.oval((s*.344, 2.005, 1.86), (.149, .16, .046), '#463b32')


def modern(x, y, paint, kind='sedan', direction=1):
    c = Car(x, y, direction)
    taxi, van = kind == 'taxi', kind == 'van'
    total = 5.23 if van else 4.51
    rear = total-.916
    c.block(0, total/2, .223, 1.484, total-.71, .21, DARK)
    c.shell([(0, .56, .185, .596), (.066, .754, .155, .647),
             (.218, .851, .165, .736), (.516, .888, .187, .823),
             (.92, .916, .178, .903), (1.229, .915, .164, .948),
             (2.38, .9, .152, .979), (rear, .922, .154, 1.024),
             (total-.371, .906, .179, .989), (total-.085, .84, .217, .914),
             (total, .591, .234, .838)], paint)
    car_top = 2.28 if van else 1.49 if taxi else 1.442
    roof_start = 1.62 if van else 2.043
    roof_end = total-.17 if van else 3.028 if taxi else 2.923
    c.shell([(1.044, .754, .824, .918), (1.333, .8, .804, 1.033),
             (roof_start, .766, .841, car_top-.043), ((roof_start+roof_end)/2, .79, .84, car_top),
             (roof_end, .78, .845, car_top-.028), (total-.123 if van else 3.97, .801, .902, 1.056)],
            GLASS)
    c.shell([(roof_start-.09, .66, car_top-.096, car_top-.062),
             (roof_start+.111, .738, car_top-.052, car_top+.012),
             ((roof_start+roof_end)/2, .734, car_top-.01, car_top+.047),
             (roof_end-.045, .733, car_top-.047, car_top+.009),
             (roof_end+.093, .705, car_top-.099, car_top-.046)], paint)
    for s in (-1, 1):
        for axle in (.817, rear):
            c.rod((s*.682, axle, .315), (s*.936, axle, .315), .322, RUBBER, 24)
            c.rod((s*.928, axle, .315), (s*.943, axle, .315), .222, CHROME, 20)
            c.rod((s*.943, axle, .315), (s*.949, axle, .315), .194, '#43484a', 16)
            for i in range(5):
                a = i*2*pi/5
                c.rod((s*.95, axle, .315), (s*.95, axle+.187*cos(a), .315+.187*sin(a)),
                      .037, CHROME)
            c.rod((s*.952, axle, .315), (s*.975, axle, .315), .064, '#bcbeb6')
        c.rod((s*.78, 1.212, .866), (s*.682, roof_start, car_top-.086), .047, paint)
        c.rod((s*.79, 2.553, .906), (s*.711, 2.558, car_top-.05), .045, DARK)
        c.rod((s*.799, 1.226, .88), (s*.817, total-.555, .931), .017, CHROME)
        if van:
            c.block(s*.778, 3.79, 1.536, .146, 2.55, 1.437, paint)
            c.block(s*.814, 2.554, 1.495, .033, .023, 1.309, DARK)
        else:
            c.panel([(s*.723, roof_end-.13, car_top-.056),
                     (s*.67, roof_end+.156, car_top-.064),
                     (s*.84, 4.038, .962), (s*.805, 3.551, .94)], paint)
            c.rod((s*.697, roof_end, car_top-.074), (s*.804, 3.93, 1.0), .056, paint)
        c.rod((s*.789, 1.476, .93), (s*.998, 1.435, 1.046), .032, DARK)
        c.oval((s*1.011, 1.442, 1.054), (.126, .11, .077), paint)
        c.oval((s*1.011, 1.506, 1.054), (.105, .049, .058), '#495d62')
        c.block(s*.904, 2.267, .749, .027, .175, .032, CHROME)
        c.block(s*.906, 3.218, .789, .035, .16, .038, CHROME)
        c.block(s*.909, 2.537, .528, .015, .012, .625, '#444747')
        c.block(s*.9, 2.129, .207, .038, 2.16, .046, '#454645')
        c.panel([(s*.348, -.015, .599), (s*.727, .016, .668), (s*.867, .392, .758),
                 (s*.824, .088, .544), (s*.639, .014, .511)], '#b8d2d4')
        c.oval((s*.663, .021, .594), (.136, .058, .061), '#ebf4e6')
        c.oval((s*.791, .092, .569), (.061, .041, .042), '#e89b39')
        c.oval((s*.749, total-.077, .717), (.147, .128, .106), '#bd2e24')
        c.rod((s*.748, .038, .26), (s*.743, .033, .413), .025, '#656e75')
    c.panel([(-.569, -.025, .175), (.569, -.025, .175),
             (.407, -.025, .453), (-.407, -.025, .453)], DARK)
    for j in range(4):
        c.block(0, -.032, .224+j*.058, .982-.062*j, .014, .013, '#677278')
    c.block(0, -.018, .557, .791, .016, .058, '#394350')
    c.oval((0, -.046, .562), (.072, .025, .049), CHROME)
    c.plate(-.049, .336)
    if taxi:
        c.block(0, 2.452, 1.562, .651, .246, .052, '#544733')
        c.block(0, 2.45, 1.674, .597, .205, .19, '#fff3ba')
        text('TAXI', c.p(0, 2.337, 1.676), .148, DARK, face='S', width=.512)
        for s in (-1, 1):
            for i in range(21):
                c.block(s*.914, 1.424+i*.082, .795+.064*(i%2), .022, .082, .064, '#2d2b20')
            text('YELLOW', c.p(s*.922, 1.92, .586), .135, DARK, face='W' if s<0 else 'E', width=.712)
    if van:
        for s in (-1, 1):
            c.oval((s*.328, 1.297, 2.175), (.261, .051, .233), '#394955')
