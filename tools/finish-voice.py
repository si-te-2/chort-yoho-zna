#!/usr/bin/env python3
"""Чистить записи й кодує у voice/*.mp3: обрізає тишу, вкорочує паузи, вирівнює гучність. Без «роботних» ефектів.
python3 tools/finish-voice.py v.tsv вибір.json   (вибір: {ключ: номер дубля}; ONLY=1 — список неповний, решту файлів не чіпати)"""
import os,sys,json,wave,subprocess,pathlib,numpy as np
from concurrent.futures import ThreadPoolExecutor
rows=[l.rstrip('\n').split('\t') for l in open(sys.argv[1],encoding='utf-8')]; ch=json.load(open(sys.argv[2])); out=pathlib.Path(__file__).resolve().parent.parent/'voice'; out.mkdir(exist_ok=True)
PAUSE=dict(bored=.42,sad=.38,hell=.36,read=.24,news=.2,clap=.17,shock=.15)
def tidy(x,sr,e):
    n=int(sr*.01); m=len(x)//n; r=np.sqrt((x[:m*n].reshape(m,n)**2).mean(1)); loud=r>max(.006,.035*np.percentile(r,95)); i=np.flatnonzero(loud)
    if not len(i): return x
    a,b=max(0,i[0]-3),min(m,i[-1]+9); lim=int(PAUSE.get(e,.2)*100); keep=np.zeros(m,bool); q=0
    for j in range(a,b):
        q=0 if loud[j] else q+1; keep[j]=q<=lim
    idx=np.flatnonzero(keep); seg=np.split(idx,np.flatnonzero(np.diff(idx)>1)+1); y=np.zeros(0); f=int(sr*.012)
    for s in seg:
        c=x[s[0]*n:(s[-1]+1)*n].copy(); w=np.linspace(0,1,f); c[:f]*=w; c[-f:]*=w[::-1]
        y=c if not len(y) else np.concatenate([y[:-f],y[-f:]+c[:f],c[f:]])
    act=y[np.abs(y)>.01]; return y*(.13/max(1e-4,np.sqrt((act**2).mean())))
FX=dict(evil='asetrate=42336,atempo=1.0417,aresample=44100,',hell='asetrate=39690,atempo=1.1111,aresample=44100,',bored='asetrate=42777,atempo=1.031,aresample=44100,')
def one(r):
    k,e,_=r; w=wave.open(f'/tmp/voice/{ch.get(k,0)}/{k}.wav'); sr=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),'<i2')/32768; y=tidy(x,sr,e)
    f=FX.get(e,'')+'highpass=f=70,equalizer=f=140:t=q:w=1:g=2.5,equalizer=f=3200:t=q:w=1.2:g=2,acompressor=threshold=-19dB:ratio=2.5:attack=8:release=120:makeup=1.7,'+('aecho=0.85:0.7:60|110|170:0.3|0.2|0.12,' if e=='hell' else 'aecho=0.95:0.9:19|31:0.07|0.05,')+'alimiter=limit=0.93:level=0,apad=pad_dur=0.06'
    return subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-af',f,'-ar','32000','-c:a','libmp3lame','-b:a','48k','-map_metadata','-1',str(out/f'{k}.mp3')],input=y.astype('<f4').tobytes()).returncode
keys={r[0] for r in rows}; [f.unlink() for f in out.glob('*.mp3') if f.stem not in keys and not os.environ.get('ONLY')]
with ThreadPoolExecutor(2) as ex: print(len(rows),'готово, помилок:',sum(ex.map(one,rows)))
