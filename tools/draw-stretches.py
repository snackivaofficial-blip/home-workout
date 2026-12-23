"""Draws the stretch and elliptical pictures (img/s-*.svg) as line-art figures. Run from the repo root."""
import math, os
INK, HOT = '#231f20', '#d5342b'
TH, SH, UA, FA = 43, 41, 29, 27   # thigh, shin, upper arm, forearm

def pt(o, ang, d):  # angle in degrees, 0 = right, 90 = up
    return (o[0] + d*math.cos(math.radians(ang)), o[1] - d*math.sin(math.radians(ang)))

def ik(a, b, l1, l2, bend):
    dx, dy = b[0]-a[0], b[1]-a[1]
    d = max(abs(l1-l2)+.5, min(math.hypot(dx, dy), l1+l2-.3))
    base = math.atan2(dy, dx)
    k = math.acos((l1*l1 + d*d - l2*l2) / (2*l1*d)) * bend
    j = (a[0]+l1*math.cos(base+k), a[1]+l1*math.sin(base+k))
    return j, (a[0]+d*math.cos(base), a[1]+d*math.sin(base))

def cap(a, b, ra, rb):
    """Tapered limb: the hull of two circles."""
    d = math.hypot(b[0]-a[0], b[1]-a[1])
    if d <= abs(ra-rb)+.01:
        c, r = (a, ra) if ra > rb else (b, rb)
        return f'M{c[0]-r:.1f} {c[1]:.1f}a{r} {r} 0 1 0 {2*r} 0a{r} {r} 0 1 0 {-2*r} 0Z'
    t = math.atan2(b[1]-a[1], b[0]-a[0]); k = math.acos((ra-rb)/d)
    p = lambda c, r, s: f'{c[0]+r*math.cos(t+s*k):.1f} {c[1]+r*math.sin(t+s*k):.1f}'
    return (f'M{p(a,ra,1)}L{p(b,rb,1)}A{rb} {rb} 0 {int(k>math.pi/2)} 0 {p(b,rb,-1)}'
            f'L{p(a,ra,-1)}A{ra} {ra} 0 {int(k<math.pi/2)} 0 {p(a,ra,1)}Z')

class Fig:
    def __init__(s): s.o = []
    def part(s, *ds, fill='#fff'):
        d = ''.join(ds)
        s.o.append(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="3.4" stroke-linejoin="round"/><path d="{d}" fill="{fill}"/>')
    def line(s, d, w=1.5, c=INK): s.o.append(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>')
    def hot(s, a, b, w=6, t0=.2, t1=.8, off=0):
        dx, dy = b[0]-a[0], b[1]-a[1]; L = math.hypot(dx, dy) or 1
        nx, ny = -dy/L*off, dx/L*off
        s.o.append(f'<path d="M{a[0]+dx*t0+nx:.1f} {a[1]+dy*t0+ny:.1f}L{a[0]+dx*t1+nx:.1f} {a[1]+dy*t1+ny:.1f}" stroke="{HOT}" stroke-width="{w}" stroke-linecap="round" opacity=".85"/>')
    def leg(s, hip, foot, bend, toe=0, hot=None, shorts=True, footlen=13, knee=None):
        k, f = (knee, foot) if knee else ik(hip, foot, TH, SH, bend)
        t = pt(f, toe, footlen)
        s.part(cap(hip, k, 11.5, 7.5), cap(k, f, 7.8, 4.2), cap(f, t, 4.4, 3))
        if hot == 'quad': s.hot(hip, k, 6, .42, .88, -3*bend if bend else 0)
        if hot == 'ham': s.hot(hip, k, 6, .42, .88, 3*bend)
        if hot == 'calf': s.hot(k, f, 6, .15, .55, 0)
        if hot == 'inner': s.hot(hip, k, 6, .42, .88)
        if shorts:
            m = (hip[0]+(k[0]-hip[0])*.36, hip[1]+(k[1]-hip[1])*.36)
            s.part(cap(hip, m, 12.4, 11.2))
        return k, f
    def arm(s, sh, hand, bend, hot=None, elbow=None):
        e, h = (elbow, hand) if elbow else ik(sh, hand, UA, FA, bend)
        L = math.hypot(h[0]-e[0], h[1]-e[1]); t = (h[0]+(h[0]-e[0])/L*7, h[1]+(h[1]-e[1])/L*7)
        s.part(cap(sh, e, 7.8, 5.4), cap(e, h, 5.6, 3.6), cap(h, t, 3.9, 3.2))
        if hot == 'upper': s.hot(sh, e, 5.5, .15, .85)
        return e, h
    def torso(s, hip, sh, bow=0, hot=None, r=(12.5, 11, 13.5)):
        mx, my = (hip[0]+sh[0])/2, (hip[1]+sh[1])/2
        dx, dy = sh[0]-hip[0], sh[1]-hip[1]; L = math.hypot(dx, dy)
        n = (-dy/L, dx/L); mid = (mx+n[0]*bow, my+n[1]*bow)
        s.part(cap(hip, mid, r[0], r[1]), cap(mid, sh, r[1], r[2]))
        if hot is not None:
            o = lambda p: (p[0]+n[0]*hot, p[1]+n[1]*hot)
            a, m, b = o(hip), o(mid), o(sh)
            s.o.append(f'<path d="M{a[0]:.1f} {a[1]:.1f}Q{2*m[0]-(a[0]+b[0])/2:.1f} {2*m[1]-(a[1]+b[1])/2:.1f} {b[0]:.1f} {b[1]:.1f}" fill="none" stroke="{HOT}" stroke-width="6" stroke-linecap="round" opacity=".85"/>')
    def head(s, sh, ang, neck=17, hot=None):
        c = pt(sh, ang, neck+10)
        s.part(cap(sh, c, 6, 5.5))
        if hot is not None: s.hot(sh, c, 4.5, .38, .62, hot)
        s.o.append(f'<ellipse cx="{c[0]:.1f}" cy="{c[1]:.1f}" rx="12.5" ry="9.8" transform="rotate({-ang} {c[0]:.1f} {c[1]:.1f})" fill="#fff" stroke="{INK}" stroke-width="1.8"/>')
    def body_front(s, cx, shy, hipy, lean=0, legs=True, hot=None):
        """Front-facing trunk. Returns left/right shoulder and hip points."""
        a = math.radians(lean)
        r = lambda x, y: (cx + x*math.cos(a) + (hipy-y)*math.sin(a), hipy - (hipy-y)*math.cos(a) + x*math.sin(a))
        P = [r(-22, shy-1), r(-15, hipy-20), r(-14, hipy+4), r(14, hipy+4), r(15, hipy-20), r(22, shy-1), r(6, shy-9), r(-6, shy-9)]
        q = ['%.1f %.1f' % p for p in P]
        s.part(f'M{q[0]}Q{q[1]} {q[2]}L{q[3]}Q{q[4]} {q[5]}L{q[6]}L{q[7]}Z')
        c1, c2, c3 = r(0, shy+4), r(0, hipy-14), r(0, hipy-10)
        s.line(f'M{c1[0]:.1f} {c1[1]:.1f}L{c2[0]:.1f} {c2[1]:.1f}', 1)
        for sg in (-1, 1):
            u, v, w = r(sg*3, shy+18), r(sg*12, shy+21), r(sg*17, shy+13)
            s.line(f'M{u[0]:.1f} {u[1]:.1f}Q{v[0]:.1f} {v[1]:.1f} {w[0]:.1f} {w[1]:.1f}', 1.1)
        return r(-21, shy+3), r(21, shy+3), r(0, shy-6), r
    def floor(s, y, x0=12, x1=188): s.o.insert(0, f'<path d="M{x0} {y}H{x1}" stroke="{INK}" stroke-width="1.5" stroke-linecap="round"/>')
    def wall(s, x, y0, y1): s.o.insert(0, f'<path d="M{x} {y0}V{y1}M{x} {y0+8}l9 -8M{x} {y0+38}l9 -8M{x} {y0+68}l9 -8M{x} {y0+98}l9 -8M{x} {y0+128}l9 -8" stroke="{INK}" stroke-width="1.5" fill="none" stroke-linecap="round"/>')
    def save(s, name, w=200, h=200):
        open(f'img/s-{name}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">' + ''.join(s.o) + '</svg>')

def standing_front(f, cx=100, hot=None):
    for sg in (-1, 1): f.leg((cx+sg*8, 108), (cx+sg*13, 187), -sg*.02, toe=-60 if sg > 0 else -120, footlen=6)

# 1 chest opener: hands clasped behind (side view, facing right)
f = Fig(); f.floor(190); hip, sh = (98, 104), (99, 52)
f.arm((95, 54), (64, 88), .5); f.leg(hip, (92, 186), -.02); f.head(sh, 78); f.torso(hip, sh, 4, hot=None); f.leg(hip, (99, 186), -.02)
f.hot((110, 66), (109, 50), 6, 0, 1); f.arm((96, 54), (62, 90), .5); f.save('chest-opener')

# 2 standing quad stretch
f = Fig(); f.floor(190); f.wall(150, 20, 190); hip, sh = (92, 104), (94, 52)
f.arm((96, 55), (143, 62), -1); f.leg(hip, (95, 186), -.02); f.head(sh, 86); f.torso(hip, sh, 1)
f.leg((91, 105), (72, 118), -1, toe=115, hot='quad'); f.arm((93, 55), (70, 104), 1); f.save('quad')

# 3 standing side bend (front view)
f = Fig(); f.floor(190); standing_front(f); L, R, N, r = f.body_front(100, 58, 106, lean=20)
f.hot(r(-14, 100), r(-19, 66), 6, 0, 1)
f.head(N, 66, 12); f.arm(L, (134, 11), 1, elbow=(102, 24)); f.arm(R, (119, 105), 1, elbow=(148, 96)); f.save('side-bend')

# 4 overhead triceps (front view)
f = Fig(); f.floor(190); standing_front(f); L, R, N, r = f.body_front(100, 62, 108)
f.arm(R, (104, 50), -1, hot='upper', elbow=(125, 29)); f.head(N, 90, 10); f.arm(L, (113, 19), 1, elbow=(76, 32)); f.save('triceps')

# 5 seated hamstring reach (side view)
f = Fig(); f.floor(170); hip = (52, 156); sh = (92, 122)
f.arm((92, 124), (140, 146), -.4); f.leg(hip, (134, 160), .02, toe=80, hot=None); f.head(sh, 12); f.torso(hip, sh, -7, hot=None)
f.leg(hip, (136, 162), .02, toe=80, hot='ham'); f.arm((92, 125), (139, 148), -.5); f.save('seated-hamstring')

# 6a / 6b cat and cow
def allfours(bow, head, hot):
    f = Fig(); f.floor(170); hip, sh = (60, 112), (120, 110)
    f.arm((118, 114), (120, 160), .02); f.leg(hip, (24, 164), -1, toe=180, footlen=11); f.head(sh, head); f.torso(hip, sh, bow, hot=hot)
    f.leg(hip, (24, 164), -1, toe=180, footlen=11); f.arm((119, 114), (122, 160), .02); return f
allfours(-15, -58, -6).save('cat'); allfours(9, 42, 6).save('cow')

# 7 child's pose
f = Fig(); f.floor(170); hip, sh = (58, 138), (108, 146)
f.leg(hip, (56, 163), 1, toe=180, footlen=10, knee=(99, 157)); f.torso(hip, sh, -7, hot=-6)
f.leg(hip, (54, 163), 1, toe=180, footlen=10, knee=(97, 158)); f.arm((106, 149), (156, 163), -.4); f.head(sh, -14); f.save('childs-pose')

# 8 kneeling hip flexor
f = Fig(); f.floor(180); hip, sh = (90, 132), (92, 80)
f.arm((94, 83), (126, 126), 1); f.leg(hip, (33, 173), 0, toe=180, footlen=10, hot='inner', knee=(74, 170)); f.head(sh, 86); f.torso(hip, sh, 1)
f.leg(hip, (134, 175), -1, knee=(132, 135)); f.arm((91, 83), (124, 126), 1); f.save('hip-flexor')

# 9 cobra
f = Fig(); f.floor(170); hip, sh = (108, 156), (146, 118)
f.arm((144, 121), (158, 158), .3); f.leg(hip, (28, 162), .02, toe=180, footlen=10); f.head(sh, 72); f.torso(hip, sh, 9, hot=6)
f.leg(hip, (26, 163), .02, toe=180, footlen=10); f.arm((145, 121), (159, 159), .3); f.save('cobra')

# 10 cross-body shoulder (front view)
f = Fig(); f.floor(190); standing_front(f); L, R, N, r = f.body_front(100, 60, 107)
f.head(N, 90, 12); f.arm(L, (136, 76), -.05, hot='upper'); f.arm(R, (108, 66), -1, elbow=(126, 92)); f.save('cross-body')

# 11 calf stretch at wall
f = Fig(); f.floor(190); f.wall(166, 20, 190); hip, sh = (92, 112), (122, 70)
f.arm((123, 73), (159, 66), .6); f.leg(hip, (124, 186), -1); f.head(sh, 62); f.torso(hip, sh, 1)
f.leg(hip, (42, 183), .02, toe=-4, hot='calf'); f.arm((121, 74), (159, 74), .6); f.save('calf')

# 12 downward dog
f = Fig(); f.floor(180); hip, sh = (100, 98), (62, 132)
f.arm((61, 133), (25, 171), .05); f.leg(hip, (144, 170), .05, toe=190, footlen=12); f.head(sh, 238, 13); f.torso(hip, sh, 0)
f.leg(hip, (140, 171), .05, toe=190, footlen=12, hot='ham'); f.arm((62, 133), (27, 172), .05, hot=None); f.save('downward-dog')

# 13 knees to chest (lying)
f = Fig(); f.floor(170); hip, sh = (118, 154), (66, 156)
f.leg((118, 152), (124, 110), 1, toe=40, footlen=11); f.head(sh, 176); f.torso(hip, sh, 1, hot=-6)
f.leg((118, 152), (128, 112), 1, toe=40, footlen=11); f.arm((70, 153), (112, 116), 1); f.save('knees-to-chest')

# 14 butterfly (front, seated)
f = Fig(); f.floor(176); L, R, N, r = f.body_front(100, 86, 140)
for sg in (-1, 1):
    h, k, a = (100+sg*10, 146), (100+sg*56, 152), (100+sg*7, 166)
    f.part(cap(h, k, 11.5, 7.5), cap(k, a, 7.8, 5)); f.hot(h, k, 6, .42, .86)
    m = (h[0]+(k[0]-h[0])*.34, h[1]+(k[1]-h[1])*.34); f.part(cap(h, m, 11.8, 10.6))
f.head(N, 90, 12); f.arm(L, (94, 158), -.6); f.arm(R, (106, 158), .6); f.save('butterfly')

# 15 neck side tilt (front)
f = Fig(); f.floor(190); standing_front(f); L, R, N, r = f.body_front(100, 62, 108)
f.arm(L, (76, 116), .02); f.head(N, 60, 10, hot=-4.5); f.arm(R, (112, 21), -1, elbow=(144, 38)); f.save('neck')

# 16 standing forward fold
f = Fig(); f.floor(190); hip, sh = (86, 104), (118, 142)
f.leg(hip, (92, 186), -.12); f.arm((117, 143), (118, 180), .2); f.head(sh, -72, 12); f.torso(hip, sh, -8, hot=None)
f.leg(hip, (90, 186), -.12, hot='ham'); f.arm((116, 143), (113, 181), .2); f.save('forward-fold')

# 17 elliptical trainer, two halves of the stride
def elliptical(name, near, far, hn, hf):
    f = Fig(); f.floor(188); hip, sh = (86, 92), (92, 41)
    post = lambda a, b, w=5: f.o.append(f'<path d="M{a[0]} {a[1]}L{b[0]} {b[1]}" stroke="{INK}" stroke-width="{w}" stroke-linecap="round"/><path d="M{a[0]} {a[1]}L{b[0]} {b[1]}" stroke="#fff" stroke-width="{w-3}" stroke-linecap="round"/>')
    post((36, 184), (176, 184), 7); post((150, 182), (142, 66), 8); post((142, 66), (132, 58), 8)
    post((146, 118), hf, 5)                          # far handle
    post((far[0]-16, far[1]+7), (158, 152), 6); f.line(f'M{far[0]-8} {far[1]+5}h26', 5)
    f.arm((94, 44), hf, .6); f.leg(hip, far, -1); f.head(sh, 84); f.torso(hip, sh, 1)
    f.part(cap((158, 156), (158.1, 156), 19, 19)); f.part(cap((158, 156), (158.1, 156), 5, 5))
    post((near[0]-16, near[1]+7), (158, 160), 6); f.line(f'M{near[0]-8} {near[1]+5}h26', 5)
    f.leg(hip, near, -1); post((146, 118), hn, 5); f.arm((91, 44), hn, .6); f.save(name)
elliptical('elliptical-1', (108, 158), (62, 166), (118, 68), (134, 62))
elliptical('elliptical-2', (62, 166), (108, 158), (134, 62), (118, 68))
