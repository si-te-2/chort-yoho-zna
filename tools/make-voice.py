#!/usr/bin/env python3
"""Озвучка Чорта: RHVoice (голос Anatol, LGPL 2.1) + чортівські ефекти ffmpeg.
Запуск: node tools/voice-list.mjs > v.tsv && python3 tools/make-voice.py v.tsv ШЛЯХ_ДО_say
say — маленька програма над RHVoice: читає рядки «ключ, темп, висота, текст» і пише wav."""
import sys, re, subprocess, tempfile, pathlib
from concurrent.futures import ThreadPoolExecutor
lst, say = sys.argv[1], pathlib.Path(sys.argv[2]).resolve()
out = pathlib.Path(__file__).resolve().parent.parent / 'voice'; out.mkdir(exist_ok=True)
#        темп  висота форманти рик  відлуння
EMO = dict(read=(.98, .92, .94, .10, .10), sly=(.97, .90, .90, .20, .16), evil=(.95, .86, .84, .38, .26), clap=(1.03, 1.12, .95, .15, .18), shock=(1.10, 1.28, 1.03, .10, .14),
           bored=(.80, .78, .87, .22, .20), sad=(.86, .84, .90, .18, .22), hell=(.88, .78, .76, .55, .40))
SAY = {'S.T.A.L.K.E.R.': 'Сталкер', 'Carol of the Bells': 'керол оф зе белз', 'Kalush Orchestra': 'Калуш Оркестра', 'Minecraft': 'Майнкрафт', 'Roblox Studio': 'Роблокс Студіо', 'Roblox': 'Роблокс', 'Robux': 'Робукс', 'YouTube': 'Ютуб', 'print("Hello")': 'прінт гелоу', 'Luau': 'Луау', 'Lua': 'Луа',
       'Portal': 'Портал', 'Python': 'Пайтон', 'Microsoft': 'Майкрософт', 'Google': 'Гугл', 'Go_A': 'Го Ей', 'Ghibli': 'Джиблі', 'GSC': 'Джі-Ес-Сі', 'Ferrari': 'Феррарі', 'Lamborghini': 'Ламборгіні', 'Dogecoin': 'Доджкоїн', 'Audi': 'Ауді', 'AFK': 'афк', 'ABS': 'а-бе-ес', 'Linux': 'Лінукс', ' go ': ' гоу ',
       'XVI століття': 'шістнадцятого століття', 'XI столітті': 'одинадцятому столітті', 'ЮНЕСКО': 'Юнеско', 'УЄФА': 'Уєфа', 'ШІ': 'штучний інтелект', 'МЕОМ': 'Меом', 'АТБ': 'а-те-бе', 'ІМХО': 'імхо', 'ІКЕА': 'Ікеа', 'Wi-Fi': 'вайфай', 'R2-D2': 'ер два де два', '№': 'номер', '−': 'мінус ', '×': 'на '}
def norm(t):
    for a, b in SAY.items(): t = t.replace(a, b)
    t = re.sub(r'[«»"()]', ' ', t).replace('’', "'").replace('—', ', ').replace('…', '...')
    t = re.sub(r'(\d)-(й|го|му|х|ті)\b', r'\1 ', t)
    return re.sub(r'\s+', ' ', re.sub(r' ([,.!?])', r'\1', t)).strip()
rows = [l.rstrip('\n').split('\t') for l in open(lst, encoding='utf-8')]; todo = [r for r in rows if not (out / f'{r[0]}.mp3').exists()]
for f in out.glob('*.mp3'):
    if f.stem not in {r[0] for r in rows}: f.unlink()
with tempfile.TemporaryDirectory() as tmp:
    p = pathlib.Path(tmp, 'l.tsv'); p.write_text(''.join(f'{k}\t{EMO[e][0]}\t{EMO[e][1]}\t{norm(t)}\n' for k, e, t in todo), encoding='utf-8'); subprocess.run([say, p, tmp], check=True, cwd=say.parent)
    def fx(r):
        k, e, _ = r; _, _, f, g, ec = EMO[e]
        flt = (f'[0]aformat=sample_rates=24000,silenceremove=start_periods=1:start_threshold=-45dB,asetrate={int(24000*f)},atempo={1/f:.4f},aresample=24000,asplit[a][b];'
               f'[b]asetrate=12000,atempo=2.0,aresample=24000,lowpass=1500,tremolo=f=27:d=0.45,volume={g}[c];[a][c]amix=inputs=2:normalize=0,'
               f'highpass=f=85,equalizer=f=2600:t=q:w=1:g=3,aecho=0.9:0.85:{"23|41" if e != "hell" else "47|89|140"}:{f"{ec}|{ec*.6:.2f}" if e != "hell" else f"{ec}|{ec*.7:.2f}|{ec*.45:.2f}"},acompressor=threshold=-20dB:ratio=4:makeup=2.5,alimiter=limit=0.9,apad=pad_dur=0.08')
        return subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{tmp}/{k}.wav', '-filter_complex', flt, '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '32k', str(out / f'{k}.mp3')]).returncode
    with ThreadPoolExecutor(3) as ex: bad = sum(ex.map(fx, todo))
print(len(todo), 'записано, помилок:', bad)
