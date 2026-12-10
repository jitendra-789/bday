"""Regenerate the bespoke nightscapes. Optional tooling: Pillow and NumPy.
Usage: python scripts/make-scenery.py /path/to/2k_moon.jpg
Lunar albedo: Solar System Scope, CC BY 4.0. See CREDITS.md.
"""
import math
import random
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path("public/art")
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(1211)


def noise(w, h, cells):
    a = rng.integers(0, 256, (max(2, int(cells*h/w)), cells), dtype=np.uint8)
    return np.asarray(Image.fromarray(a).resize((w, h), Image.Resampling.BICUBIC)).astype(float)/255


def pine(d, x, base, h, c, seed):
    r = random.Random(seed)
    width = h*r.uniform(.13, .22)
    tx = x + r.uniform(-.025, .025)*h
    d.line((tx, base-h, x, base+1), fill=c, width=max(1, int(h*.011)))
    for k in range(3, 29):
        t = k/30
        y = base-h+h*t
        center = tx+(x-tx)*t
        for s in [-1, 1]:
            wing = width*t**.78*r.uniform(.75, 1.14)
            tip = (center+s*wing, y+h*.026)
            d.polygon([(center, y-h*.064), (center+s*.3*wing, y-h*.032),
                       (center+s*.45*wing, y-h*.034), (center+s*wing*.73, y+h*.006),
                       tip, (center+s*.72*wing, y+h*.020), (center+s*wing*.84, y+h*.035),
                       (center, y+h*.018)], fill=c)


def landscape(w, h, phone=False):
    y, x = np.mgrid[0:h, 0:w]
    X, Y = x/w, y/h
    mist = (noise(w, h, 7)*.54+noise(w,h,25)*.30+noise(w,h,81)*.13+noise(w,h,242)*.03)
    horizon = .806 if phone else .91
    halo = np.exp(-((X-.52)/.59)**2-((Y-horizon)/.29)**2)
    nebula = np.exp(-((Y-(.64-.46*X+.08*np.sin(X*7)))/.13)**2)*mist**2
    base = np.zeros((h,w,3),float)+([9,11,23] if phone else [8,10,20])
    base += halo[:,:,None]*np.array([28,26,39]) * (.5+mist[:,:,None]*.9)
    base += nebula[:,:,None]*np.array([28,20,35])
    base += rng.normal(0, .9, (h,w,1))
    sky = Image.fromarray(np.uint8(np.clip(base,0,255)))
    stars = ImageDraw.Draw(sky)
    r = random.Random(721 if phone else 222)
    for i in range(int(w*h/(640 if phone else 870))):
        sx,sy = r.uniform(0,w),r.uniform(0,h*.91)
        radius = r.choices([.45,.7,1,1.3,1.7],[.33,.40,.20,.06,.01])[0]
        k = r.uniform(.26,.9) * (1-.42*sy/h)
        c = tuple(int(v*k) for v in r.choice([(191,197,224),(232,215,180),(179,192,211)]))
        stars.ellipse((sx-radius,sy-radius,sx+radius,sy+radius),fill=c)
        if radius>1.5:
            stars.line((sx-4,sy,sx+4,sy),fill=tuple(int(v*.48) for v in c))
            stars.line((sx,sy-5,sx,sy+5),fill=tuple(int(v*.58) for v in c))
    # Fine-grained, self-shadowed mountain ridges; each successive ridge
    # has its own independent geological noise and atmospheric tint.
    levels = ([.616,.667,.696,.74] if phone else [.678,.73,.757,.80])
    for layer,level in enumerate(levels):
        xx = np.arange(w)/w
        ridge = .08*(1-np.abs(xx*2-1)) + .015*np.sin(xx*12+layer)
        for octave,strength in [(6,.086),(13,.03),(37,.014),(82,.005),(271,.003)]:
            ridge += np.interp(xx,np.linspace(0,1,octave),rng.random(octave)-.55)*strength
        ridge += (1-np.abs(xx*2-1))*(.055 if phone else .03)
        ridge = (ridge + level)*h
        shade = np.zeros((h,w))
        for step,weight in [(3,.16),(14,.28),(35,.35),(75,.21)]:
            slope = (np.roll(ridge,step)-ridge)/step
            shade += np.clip(slope,-.7,1.2)*weight
        depth = np.maximum(0,(y-ridge[None,:])/h)
        fine = (mist-.5)*8 + (noise(w,h,190)-.5)*4
        c = [[38,39,55],[31,34,47],[23,27,39],[16,21,30]][layer]
        a = np.asarray(sky).copy()
        rock = np.array(c)+ (np.exp(-depth*17)*(shade*11+fine))[:,:,None] + 3*depth[:,:,None]
        sel = y>=ridge[None,:]
        a[sel]=np.uint8(np.clip(rock[sel],0,255))
        sky=Image.fromarray(a)
        if layer>0:
            d=ImageDraw.Draw(sky)
            for j in range(w//3):
                sx=r.randrange(w)
                th=r.uniform(.003,.014)*h*(layer/3)
                pine(d,sx,ridge[sx]+2,th,tuple(c),10000+j)
    # A low, clear lake with broken gold light, not a flat gradient.
    a=np.asarray(sky).copy().astype(float)
    watertop=int(h*horizon)
    for yy in range(watertop,h):
        t=(yy-watertop)/(h-watertop)
        ref=np.maximum(0,watertop-1-int((yy-watertop)*.62))
        a[yy]=a[ref]*.62 + np.array([4,5,9])*(1-t)
        gl=np.exp(-((np.arange(w)/w-(.52+math.sin(yy*.25)*.008))/(.034+.14*t))**2)
        a[yy]+=gl[:,None]*np.array([26,21,12])*r.uniform(.18,1.08)
    sky=Image.fromarray(np.uint8(np.clip(a,0,255)))
    d=ImageDraw.Draw(sky)
    for j in range(2200 if phone else 1400):
        yy=r.uniform(watertop,h)
        t=(yy-watertop)/(h-watertop)
        sx=r.gauss(w*.52,w*(.038+.13*t))
        length=r.uniform(.0004,.018)*w*(.4+t*1.7)
        b=r.uniform(.13,.68)*np.exp(-abs(sx/w-.52)/(.035+.12*t))
        col=tuple(int(v*b+v2) for v,v2 in zip([147,119,76],[14,17,26]))
        d.line((sx,yy,sx+length,yy),fill=col,width=max(1,int(t*1.8)))
    # Detailed silhouette pines frame the lake on both shores.
    for layer in range(3):
        color=[(19,25,34),(13,18,26),(7,12,18)][layer]
        for side in [0,1]:
            count=190 if not phone else 100
            width=w*(.48-layer*.10)
            for j in range(count):
                dist=(j+r.random())/count
                sx=dist*width if side==0 else w-dist*width
                base=h*(horizon+layer*.023+.013*(1-dist)) + r.uniform(-2,2)
                ht=h*((.13+layer*.035)*(1-dist)**1.4+.005)*r.uniform(.66,1.18)
                if not phone:
                    ht*=1.18
                pine(d,sx,base,ht,color,j+side*220+layer*32)
                d.line((sx,base-1,sx,base+ht*.19),fill=color,width=max(1,int(w/count*.6)))
    # Low foreground, a sweeping shoreline rather than a hard edge.
    for side in [0,1]:
        pts=[]
        for i in range(80):
            t=i/79
            sx=w*(t*.38 if side==0 else 1-t*.31)
            yy=h*(.912+.09*t**.58)+r.uniform(-3,3)
            pts.append((sx,yy))
        d.polygon(pts+[(pts[-1][0],h),(pts[0][0],h)],fill=(7,11,17))
    if not phone:
        # Large shadow branches at the very edge create a layered print.
        pine(d,w*.015,h*.994,h*.34,(6,11,17),825)
        pine(d,w*.969,h*.989,h*.27,(7,12,18),908)
    sky.save(OUT/("lake-night.webp" if phone else "midnight-valley.webp"),"WEBP",quality=92,method=6)


def moons(texture):
    tex=np.asarray(Image.open(texture).convert("L")).astype(float)/255
    n=640
    y,x=np.mgrid[0:n,0:n]
    X=(x-n/2)/(n*.47)
    Y=(n/2-y)/(n*.47)
    R=X*X+Y*Y
    Z=np.sqrt(np.maximum(0,1-R))
    lon=np.arctan2(X,Z)
    lat=np.arcsin(np.clip(Y,-1,1))
    u=((lon/(2*np.pi)+.51)*tex.shape[1]).astype(int)%tex.shape[1]
    v=np.clip(((.5-lat/np.pi)*tex.shape[0]).astype(int),0,tex.shape[0]-1)
    surface=np.clip((tex[v,u]-.27)*1.2+.81,.41,1.13)
    for name,light in [("crescent",[-.80,-.34,-.494]),("full-moon",[-.18,.15,.973])]:
        lambert=np.maximum(0,light[0]*X+light[1]*Y+light[2]*Z)
        brightness=(lambert**.35)*surface
        rgb=np.clip(brightness[:,:,None]*np.array([285,245,181]),0,255)
        if name=="crescent":
            # Keep earthshine, without an artificial solid black disc.
            rgb=np.where((lambert<.001)[:,:,None],np.array([32,32,40])*surface[:,:,None],rgb)
        alpha=np.clip((1-np.sqrt(R))*300,0,1)*255
        if name=="crescent":
            alpha*=np.where(lambert>.001,1,.49)
        Image.fromarray(np.dstack((rgb,alpha)).astype(np.uint8)).resize((560,560),Image.Resampling.LANCZOS).save(OUT/f"{name}.webp",quality=96)


if __name__=="__main__":
    landscape(2200,1360)
    landscape(860,1864,True)
    moons(sys.argv[1])
