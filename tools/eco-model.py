import math
N=30
def n(w): return 8+2*w if w%5 else round((8+2*w)*0.6)
def hp(w): return 120*1.12**(w-1)
def dmg(w): return 12*1.08**(w-1)
def gk(w): return round(6*1.065**(w-1))
def xk(w): return round(12*1.09**(w-1))
def bonus(w): return 25+5*w
def X(L): return round(60*L**1.6)  # xp to next level
mult=lambda w: 2.5 if w%5==0 else 1
cum=0;xp=0;L=1;cg=0
print("w n hpE dmgE gold/kill wave_income cum_gold kill_xp L(no_buy)")
for w in range(1,N+1):
    inc=n(w)*gk(w)*(2 if w%5==0 else 1)+bonus(w)
    cum+=inc
    xp+=n(w)*xk(w)*(2 if w%5==0 else 1)
    while xp>=X(L): xp-=X(L);L+=1
    if w in(1,2,3,5,10,15,20,25,30): print(w,n(w),round(hp(w)*mult(w)),round(dmg(w)*mult(w)),gk(w),inc,cum,xk(w),L)
print([ (L,X(L)) for L in (1,5,10,15,20,25)])
print("sum xp to 25:",sum(X(l) for l in range(1,25)))
