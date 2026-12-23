import numpy as np, json, collections
M='makehuman/'  # base.obj, targets and default rig from github.com/makehumancommunity/makehuman (CC0)
V=[];groups=collections.defaultdict(list);g=None
for l in open(M+'base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v': V.append([float(x) for x in p[1:4]])
    elif p[0]=='g': g=p[1]
    elif p[0]=='f': groups[g].append([int(x.split('/')[0])-1 for x in p[1:]])
V=np.array(V)
def tgt(n,w):
    for l in open(M+n+'.target'):
        p=l.split()
        if len(p)==4 and p[0]!='#': V[int(p[0])]+=w*np.array([float(x) for x in p[1:]])
tgt('universal-male-young-maxmuscle-averageweight',.72); tgt('universal-male-young-averagemuscle-averageweight',.28)
for e in('caucasian','asian','african'): tgt(e+'-male-young',1/3)
tgt('male-young-maxmuscle-averageweight-idealproportions',.8)
V*=.1  # decimetres to metres
sk=json.load(open(M+'default.mhskel')); W=json.load(open(M+'default_weights.mhw'))['weights']
J={k:V[v].mean(0) for k,v in sk['joints'].items()}
bones={b:dict(parent=v['parent'],head=J[v['head']].tolist(),tail=J[v['tail']].tolist()) for b,v in sk['bones'].items()}
order=[]; 
while len(order)<len(bones): order+= [b for b in bones if b not in order and (bones[b]['parent'] is None or bones[b]['parent'] in order)]
bi={b:i for i,b in enumerate(order)}
F=groups['body']; assert all(len(set(f))>=3 for f in F)
eyes=[f for k in('helper-l-eye','helper-r-eye') for f in groups[k]]
WM=np.zeros((len(V),len(order)),np.float32)
for b,l in W.items():
    for i,w in l: WM[i,bi[b]]+=w
def compact(F):
    u=np.unique([i for f in F for i in f]); m={a:i for i,a in enumerate(u)}; return u,[[m[i] for i in f] for f in F]
def subdiv(P,A,F):
    """One Catmull-Clark step. A = per-vertex attributes, interpolated the same way."""
    n=len(P); X=np.hstack([P,A]); E={}; ef=[]; 
    fp=np.array([X[f].mean(0) for f in F]); ev=[]
    vf=np.zeros_like(X); vfn=np.zeros(n); vm=np.zeros_like(X); vn=np.zeros(n)
    for fi,f in enumerate(F):
        for a,b in zip(f,f[1:]+f[:1]):
            k=(min(a,b),max(a,b))
            if k not in E: E[k]=len(ev); ev.append(k); ef.append([])
            ef[E[k]].append(fi)
        for a in f: vf[a]+=fp[fi]; vfn[a]+=1
    ep=np.empty((len(ev),X.shape[1])); bnd=np.zeros(n,bool); bs=np.zeros_like(X)
    for i,(a,b) in enumerate(ev):
        mid=(X[a]+X[b])/2
        if len(ef[i])==2: ep[i]=(mid*2+fp[ef[i][0]]+fp[ef[i][1]])/4
        else: ep[i]=mid; bnd[a]=bnd[b]=True; bs[a]+=mid; bs[b]+=mid
        vm[a]+=mid; vm[b]+=mid; vn[a]+=1; vn[b]+=1
    N=vn[:,None]; new=(vf/vfn[:,None]+2*vm/N+(N-3)*X)/N
    new[bnd]=(bs[bnd]+2*X[bnd])/4
    nf=[]; ne=n+len(ev)
    for fi,f in enumerate(F):
        for i,a in enumerate(f):
            p,q=f[i-1],f[(i+1)%len(f)]
            nf.append([a,n+E[(min(a,q),max(a,q))],ne+fi,n+E[(min(a,p),max(a,p))]])
    R=np.vstack([new,ep,fp]); return R[:,:3],R[:,3:],nf
def pack(name,F,sub):
    u,F2=compact(F); P=V[u]; A=WM[u]
    if A.sum()==0: A=np.zeros_like(A)
    if name=='eyes': A[:]=0; A[:,bi['head']]=1
    if sub: P,A,F2=subdiv(P,A,F2)
    A=np.maximum(A,0); top=np.argsort(-A,1)[:,:6]; w=np.take_along_axis(A,top,1); w/=w.sum(1,keepdims=True)
    P.astype('<f4').tofile(f'{O}{name}.pos'); np.array(F2,'<u4').tofile(f'{O}{name}.quad'); top.astype('u1').tofile(f'{O}{name}.bi'); w.astype('<f4').tofile(f'{O}{name}.bw')
    print(name,len(P),len(F2),P.min(0),P.max(0)); return P,A
O='/home/user/fig/'
P,A=pack('body',F,True); pack('eyes',eyes,False)
json.dump(dict(order=order,bones=bones,joints={k:v.tolist() for k,v in J.items() if 'finger' not in k and 'toe' not in k}),open(O+'rig.json','w'))
for b in 'root spine05 spine03 spine01 neck01 head clavicle.L shoulder01.L upperarm01.L lowerarm01.L wrist.L finger3-1.L finger5-1.L finger2-1.L finger1-1.L finger1-2.L upperleg01.L lowerleg01.L foot.L toe1-1.L'.split(): print(b,np.round(bones[b]['head'],3),np.round(bones[b]['tail'],3)) if b in bones else print('no',b)
