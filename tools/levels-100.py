# Level curve check for spec 08: kill XP of balance v1.2, hero gets ~70% of a wave's XP, X(L) = 10 * L^1.2.
def n(w): v = 8 + 2 * w; return round(v * 0.6) if w % 5 == 0 else v
cum, tot = [], 0
for w in range(1, 31):
    e = 12 * 1.086 ** (w - 1) * (2 if w % 5 == 0 and w % 10 else 1)
    tot += n(w) * e + {10: 900, 20: 2500}.get(w, 0); cum.append(tot)
def level(xp, a=10, p=1.2):
    L = 1
    while L < 100 and xp >= a * L ** p: xp -= a * L ** p; L += 1
    return L
print('levels at waves 5..30:', [level(cum[w - 1] * 0.7) for w in (5, 10, 15, 20, 25, 30)])
