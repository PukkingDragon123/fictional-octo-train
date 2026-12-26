"""empty and full, one over the other, and where each tube, the monitor, the lamp and the pockets are, in the picture's own pixels"""
import json, os, numpy as np
from PIL import Image
B=os.environ.get('OUT','/tmp/lifebars')+'/'; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','public','art','bars',''); J=json.load(open(B+'bars.json')); out={}
for s in ('0.75','1','1.5'):
    k=float(s); a=np.asarray(Image.open(f'{B}empty_{s}.png').convert('RGBA'),np.int32); b=np.asarray(Image.open(f'{B}full_{s}.png').convert('RGBA'),np.int32); h,w=a.shape[:2]; d=np.abs(a[...,:3]-b[...,:3]).sum(-1); T={}
    for n,x0,x1,y,r in J['tubes']:
        X0,X1=int(x0*k)+3,int(x1*k)+4; cy=(J['h']-y)*k+3; Y0,Y1=int(cy-r*k*1.35),int(cy+r*k*1.25); q=d[Y0:Y1,X0:X1]>45
        ys=np.where(q.mean(1)>.5)[0]; xs=np.where(q.mean(0)>.5)[0]; T[n]=[int(X0+xs[0]),int(Y0+ys[0]),int(xs[-1]-xs[0]+1),int(ys[-1]-ys[0]+1)]
    P=lambda x,y,ww,hh:[round(x*k)+3,round(y*k)+3,round(ww*k),round(hh*k)]
    # solid part of the picture
    al=np.where(a[...,3].any(1))[0]; ac=np.where(a[...,3].any(0))[0]
    out[s]=dict(w=w,h=h,box=[int(ac[0]),int(al[0]),int(ac[-1]-ac[0]+1),int(al[-1]-al[0]+1)],tubes=T,crt=P(25,47,66,38),lamp=[round(24*k)+3,round((J['h']-29)*k)+3],pocket=dict(mind=P(119,110,32,32),food=P(209,110,32,32),water=P(299,110,32,32)),wheel=P(376,70,26,30))
    S=np.concatenate([a,b],0).astype(np.uint8); Image.fromarray(S,'RGBA').quantize(200,method=Image.Quantize.FASTOCTREE).save(f'{O}bars{s}.png',optimize=True); print(s,w,h,out[s]['box'],T)
json.dump(out,open(O+'bars.json','w'),separators=(',',':'))
