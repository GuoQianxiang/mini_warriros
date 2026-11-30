"""Bake rigged gait cycles and registered transitions from each unit's two painted poses."""
from pathlib import Path
import numpy as np
from PIL import Image

root=Path(__file__).resolve().parents[1]/'assets'/'troops'
import sys
if '--basic' in sys.argv:root=root/'basic'
size=128
yy,xx=np.mgrid[:size,:size].astype('float32')
nx=xx/size;ny=yy/size

def sample(im,x,y):
    x=np.clip(x,0,im.shape[1]-1.001);y=np.clip(y,0,im.shape[0]-1.001)
    i=x.astype(int);j=y.astype(int);a=x-i;b=y-j
    if im.ndim==3:a=a[...,None];b=b[...,None]
    return (1-b)*((1-a)*im[j,i]+a*im[j,i+1])+b*((1-a)*im[j+1,i]+a*im[j+1,i+1])

# Paired landmarks in the 128px source paintings. Rows follow TROOP_ORDER.
# Helmet, hands, tool tips, shoulders and feet stay connected through the swing.
anchors=[
 [(63,52,64,78),(32,90,28,87),(84,91,84,97),(116,56,120,109),(35,116,14,116),(73,116,65,116)],
 [(65,38,76,58),(52,84,51,81),(95,43,104,55),(81,113,91,114),(38,116,22,116),(75,116,76,116)],
 [(55,53,55,73),(31,84,24,96),(78,80,77,88),(122,21,121,86),(45,118,30,97),(38,116,15,118),(77,116,65,117)],
 [(60,43,67,64),(50,67,59,80),(120,26,121,101),(87,70,87,84),(31,117,11,114),(89,116,88,119),(30,42,40,58)],
 [(59,52,58,56),(55,73,46,73),(102,72,102,73),(77,17,75,20),(85,117,84,116),(120,64,120,69),(22,90,21,90)],
 [(61,51,61,55),(72,83,71,78),(122,74,121,64),(90,97,102,83),(41,116,49,116),(74,116,101,116)],
 [(62,52,55,58),(90,76,76,77),(123,64,101,62),(62,87,60,81),(32,116,24,116),(77,116,87,116)],
 [(63,50,54,76),(80,80,71,89),(104,25,109,77),(72,118,63,92),(28,116,17,118),(58,116,61,118)],
 [(63,32,60,39),(40,56,44,55),(79,10,76,23),(109,36,102,45),(92,77,92,79),(24,116,8,110),(96,116,109,118)],
 [(63,45,54,61),(89,73,83,77),(119,7,120,57),(80,119,48,93),(37,116,12,116),(75,116,73,117),(32,94,39,90)],
 [(77,55,66,74),(90,90,87,86),(122,111,120,85),(34,66,28,73),(32,117,15,117),(81,116,68,116)],
 [(74,35,85,68),(78,73,53,33),(50,80,31,43),(117,78,93,40),(30,116,21,116),(91,116,102,116)],
 [(56,28,65,42),(118,47,119,65),(22,75,11,79),(34,94,46,95),(37,114,27,117),(91,115,85,115)],
 [(91,49,81,66),(60,10,120,111),(43,81,89,96),(33,118,20,76),(27,40,41,50),(33,116,20,116),(91,116,76,116)],
 [(62,35,59,67),(91,85,87,87),(119,36,122,74),(20,98,19,80),(28,116,13,116),(70,116,61,117)],
 [(70,44,65,64),(104,101,108,77),(32,99,33,91),(29,116,16,116),(77,116,76,118)]
]

def pullback(pins,delta):
    # A regularized thin plate spline maps each in-between point back to its
    # position in its original pose, so a long sword rotates as a single blade.
    scale=128.
    points=np.vstack((pins,[[0,0],[127,0],[0,127],[127,127]]))/scale
    delta=np.vstack((delta,np.zeros((4,2))))
    def radial(d):
        rr=(d*d).sum(axis=-1)
        return rr*np.log(np.maximum(rr,1e-10))
    n=len(points)
    aff=np.column_stack((np.ones(n),points))
    radial_matrix=radial(points[:,None,:]-points[None,:,:])+np.eye(n)*.0005
    mat=np.block([[radial_matrix,aff],[aff.T,np.zeros((3,3))]])
    coef=np.linalg.solve(mat,np.vstack((delta,np.zeros((3,2)))))
    grid=np.dstack((xx,yy))/scale
    moves=radial(grid[:,:,None,:]-points)@coef[:n]+coef[n]+grid@coef[n+1:]
    return xx+moves[:,:,0],yy+moves[:,:,1]

def rgba(im):
    a=np.asarray(im.convert('RGBA'),dtype='float32')/255
    a[:,:,:3]*=a[:,:,3:4];return a
def painted(a):
    a=np.clip(a,0,1);rgb=a[:,:,:3]/np.maximum(a[:,:,3:4],.0001)
    return Image.fromarray(np.uint8(np.clip(np.dstack((rgb,a[:,:,3]))*255,0,255)))


import json
rig=json.loads((Path(__file__).with_name('rig-journey.json')).read_text())
for key,points in rig['basic' if '--basic' in sys.argv else 'elite'].items():
    x,y,a,b=points[0]
    anchors[int(key)]=points+[[x-7,y-5,a-7,b-5],[x+7,y-5,a+7,b-5],[x,y+8,a,b+8]]

for team in ('ally','enemy'):
    sheets=[Image.open(root/(team+'-'+kind+'.png')) for kind in ('ready','attack')]
    walk=Image.new('RGBA',(size*24,size*16));strike=Image.new('RGBA',(size*18,size*16))
    for k in range(16):
        x0=(k%4)*size;y0=(k//4)*size
        a,b=[rgba(im.crop((x0,y0,x0+size,y0+size))) for im in sheets]
        mounted=k in (3,8);dragon=k==12
        legs=np.clip((ny-(.61 if mounted else .68))/.28,0,1)
        foot_direction=np.tanh((nx-.53)*13) if not mounted else np.sin((nx-.18)*15)
        cloak=np.exp(-((nx-.21)/.24)**2-((ny-.49)/.27)**2)
        for f in range(24):
            t=f*np.pi/12;swing=np.sin(t)
            dx=legs*foot_direction*swing*(6.4 if mounted else 4.6)+np.sin(t-.82)*cloak*2.4
            dy=legs*np.maximum(0,-foot_direction*np.cos(t))*4.0-(1-legs)*abs(np.cos(t))*1.8
            if dragon:
                wing=np.clip((.56-ny)/.37,0,1)*np.clip((.72-nx)/.50,0,1)
                dx+=wing*swing*5;dy+=wing*np.cos(t)*9
            walk.paste(painted(sample(a,xx-dx,yy-dy)),(f*size,k*size))
        pins=np.array(anchors[k],dtype=float)
        p0,p1=pins[:,:2],pins[:,2:]
        for f in range(18):
            t=f/17
            if f==0:frame=a
            elif f==17:frame=b
            else:
                mid=p0+(p1-p0)*t
                aa=sample(a,*pullback(mid,p0-mid))
                bb=sample(b,*pullback(mid,p1-mid))
                frame=aa*(1-t)+bb*t
                # Keep antialiased outlines crisp when a garment changes shape.
                coverage=frame[:,:,3:4]
                sharp=coverage**2/(coverage**2+(1-coverage)**2+1e-9)
                frame[:,:,:3]*=sharp/np.maximum(coverage,.0001)
                frame[:,:,3:4]=sharp
            strike.paste(painted(frame),(f*size,k*size))
    for im,name in [(walk,'stride'),(strike,'strike')]:
        im.save(root/(team+'-'+name+'.webp'),quality=91,method=4)
    print(team,'16 units: 24 gait phases and 18 attack poses')
