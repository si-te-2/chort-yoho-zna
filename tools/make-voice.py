#!/usr/bin/env python3
"""Озвучка Чорта нейронним синтезатором Supertonic 3 (31 мова, є українська).
node tools/voice-list.mjs > v.tsv && python3 tools/make-voice.py v.tsv ТЕКА_МОДЕЛІ ТЕКА_supertonic/py [частина усього]
Модель: sherpa-onnx-supertonic-3-tts-int8 (реліз tts-models у k2-fsa/sherpa-onnx). Записує чисті wav у /tmp/voice."""
import sys,json,os,zlib,wave,numpy as np,onnxruntime as ort
lst,D,H=sys.argv[1:4]; part,tot=map(int,(sys.argv[4:6] or (0,1))); take=int(os.environ.get('TAKE',0)); out=f'/tmp/voice/{take}'; os.makedirs(out,exist_ok=True)
sys.path[:0]=[H,os.path.dirname(os.path.abspath(__file__))]; import helper as h; from speak import norm; from stress import accent
o=ort.SessionOptions(); o.intra_op_num_threads=1; S=[ort.InferenceSession(f'{D}/{n}.int8.onnx',o,providers=['CPUExecutionProvider']) for n in('duration_predictor','text_encoder','vector_estimator','vocoder')]
p=h.UnicodeProcessor.__new__(h.UnicodeProcessor); p.indexer=np.fromfile(D+'/unicode_indexer.bin',dtype=np.int32); tts=h.TextToSpeech(json.load(open(D+'/tts.json')),p,*S)
a=np.frombuffer(open(D+'/voice.bin','rb').read()[48:],np.float32); A,B=a[:128000].reshape(10,50,256),a[128000:].reshape(10,8,16)
# частка голосу M1 (дзвінкіший) поверх M2 (низький), темп
EMO=dict(read=(0,1.3),sly=(0,1.38),evil=(0,1.34),clap=(.35,1.4),shock=(.4,1.45),bored=(0,1.12),sad=(0,1.16),hell=(0,1.2),news=(.2,1.4))
rows=[l.rstrip('\n').split('\t') for l in open(lst,encoding='utf-8')][part::tot]
for k,e,t in rows:
    f=f'{out}/{k}.wav'
    if os.path.exists(f): continue
    m,sp=EMO[e]; m=m+(take*.12 if take else 0); st=h.Style(((1-m)*A[6]+m*A[5])[None].astype('f4'),((1-m)*B[6]+m*B[5])[None].astype('f4'))
    np.random.seed((zlib.crc32(k.encode())+take)%2**32); x,_=tts(accent(norm(t)),'uk',st,8 if not take else 12,sp*(1-.05*take),.12); x=np.clip(x[0],-1,1)
    w=wave.open(f+'~','wb'); w.setparams((1,2,tts.sample_rate,0,'NONE','')); w.writeframes((x*32767).astype('<i2').tobytes()); w.close(); os.rename(f+'~',f)
