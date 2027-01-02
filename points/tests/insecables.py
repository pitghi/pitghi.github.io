# Pose les espaces insécables françaises dans les textes des fichiers JS (chaînes et gabarits, jamais dans le code).
#   python3 points/tests/insecables.py points/saisie.js points/regles.js …     (jamais sur sw.js)
import re, sys
def fix(t): return re.sub(r'« ', '«\u00a0', re.sub(r' ([?!:;»])', '\u00a0\\1', t))
def run(s):
    out=[]; i=0; n=len(s); pile=['code']; prof=[0]; buf=''
    def vide():
        nonlocal buf
        if buf: out.append(fix(buf)); buf=''
    while i<n:
        m=pile[-1]; c=s[i]
        if m=='code':
            if s.startswith('//',i) and (i==0 or s[i-1] in ' \n\t;{}'):
                j=s.find('\n',i); j=n if j<0 else j; out.append(s[i:j]); i=j; continue
            if s.startswith('/*',i): j=s.index('*/',i)+2; out.append(s[i:j]); i=j; continue
            if c in '\'"`': pile.append(c); out.append(c); i+=1; continue
            if c=='{': prof[-1]+=1
            if c=='}':
                if prof[-1]==0 and len(pile)>1: pile.pop(); prof.pop(); out.append(c); i+=1; continue
                prof[-1]-=1
            out.append(c); i+=1
        else:
            if c=='\\': buf+=s[i:i+2]; i+=2; continue
            if c==m: vide(); pile.pop(); out.append(c); i+=1; continue
            if m=='`' and s.startswith('${',i): vide(); out.append('${'); pile.append('code'); prof.append(0); i+=2; continue
            buf+=c; i+=1
    vide(); assert pile==['code'],pile
    return ''.join(out)
for f in sys.argv[1:]:
    a=open(f).read(); b=run(a)
    if f.endswith('regles.js') or f.endswith('app.js'): b=b.replace('Flip 7','Flip\u00a07')
    if a!=b: open(f,'w').write(b)
    print(f.split('/')[-1], sum(x!=y for x,y in zip(a,b)), 'espaces')
