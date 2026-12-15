"""Edit only the captured public demo. Read the story over the exact screen, not over the loading state."""
import os,sys,json,re,math,hashlib,subprocess as sp,wave,shutil
from pathlib import Path
os.environ['OMP_NUM_THREADS']='2'
from PIL import Image,ImageFont,ImageDraw
import numpy as np
from kokoro_onnx import Kokoro
import parselmouth as pm
kind=sys.argv[1]
work=Path('edit');work.mkdir()
guide=kind=='en'
labels={'6':'Assign an order','7':'Reorder stops','12':'Express Dispatch','8':'Roster','9':'Route Planning','10':'Report an exception','11':'Insight','5':'Start the day','13':'Assign during the guide','14':'When the map is unavailable','dispatcher-day':'A dispatcher’s day','order-management':'Order Management','run-sheets':'Run Sheets','order-status':'Order Status','roster':'Roster','route-planning':'Route Planning','insight':'Insight'}
chapters={'en':list(labels)[10:],'practice':['6','7','12','8','9','10','11','5'],'recovery':['13','14']}[kind]
name={'practice':'SenditGo-Workflows','recovery':'SenditGo-Assign','en':'SenditGo-Seven-Guides'}[kind]+'-EN.mp4'
lines=json.load(open('.github/guided-tour/tools/voice-en.json'))
k=Kokoro('kokoro.onnx','voices.bin')
w,h=(1440,790) if guide else (1680,900)
rate=24000
def run(cmd):return sp.check_output(cmd)
ff=['ffmpeg','-v','error','-nostdin','-y','-threads','2','-filter_threads','1']
def synth(txt):
    if not txt:return np.array([],dtype=np.float32)
    spoken=txt.replace('Wattlevale','Wattle Vale').replace('Kai Morgan','Kye Morgan').replace(' and Run Sheets',' and Run Sheets').replace('reorder','re-order').replace('Reorder','Re-order')
    a,sr=k.create(spoken,voice='bf_emma',speed=1.01,lang='en-gb')
    assert sr==rate and np.isfinite(a).all()
    nz=np.where(abs(a)>.004)[0]
    a=a[max(0,nz[0]-1100):nz[-1]+2200].copy()
    a*=min(.088/np.sqrt(np.mean(a*a)),.915/max(abs(a)))
    assert .4<len(a)/rate<18
    return a
def font(n,bold=False):
    return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else '')+'.ttf',n)
small=font(19,True)
main=font(26 if guide else 28)
def band(txt,chapter):
    bg=Image.new('RGB',(w,96),'#0A1D36')
    d=ImageDraw.Draw(bg)
    d.text((30,48),chapter,anchor='lm',font=small,fill='#88D5FF')
    d.line((313,21,313,75),fill='#345576',width=2)
    rows=['']
    for word in txt.split():
        if main.getlength((rows[-1]+' '+word).strip())>w-375:rows.append(word)
        else:rows[-1]=(rows[-1]+' '+word).strip()
    assert len(rows)<=2,txt
    for i,line in enumerate(rows):d.text((344,48+(i-(len(rows)-1)/2)*36),line,font=main,fill='white',anchor='lm')
    return bg
seq=[];ticks=0;events=[];ct=[];total=0
audio=wave.open('narration.wav','wb');audio.setparams((1,2,rate,0,'NONE','NONE'))
def add(p,bar,n,sound=None):
    global ticks
    img=Image.new('RGB',(w,h+96))
    with Image.open(p) as orig:
        assert orig.size==(w,h)
        img.paste(orig,(0,0))
    img.paste(bar,(0,h))
    dst=work/('%06d.jpg'%len(seq))
    img.save(dst,quality=94,subsampling=0)
    data=b'' if sound is None else np.rint(sound*32767).astype('<i2').tobytes()
    assert n*1920>=len(data)
    audio.writeframesraw(data+b'\0'*(n*1920-len(data)))
    ticks+=n
    while n>0:
        seg=min(n,20);seq.append((dst,seg));n-=seg
def timing(path,z):
    fn=path/'browser.webm'
    raw=run(ff+['-i',str(fn),'-vf','fps=10,scale=96:54:flags=area,format=gray','-f','rawvideo','-'])
    arr=np.frombuffer(raw,np.uint8).reshape(-1,54,96).astype(np.float32)
    score=[]
    for x in z:
        b=np.array(Image.open(path/(x['file']+'.jpg')).convert('L').resize((96,54),Image.Resampling.BOX))
        delta=np.abs(arr-b).mean(axis=(1,2))
        t=(x['t']+x['action'])/200-2
        score.append(delta+np.abs(np.arange(len(arr))-t)*.013)
    dp=np.asarray(score)
    if len(arr)<len(z):return [0]*len(z),[False]*len(z)
    for i in range(1,len(z)):
        dp[i,1:]+=np.minimum.accumulate(dp[i-1])[:-1];dp[i,0]=1e8
    ix=[int(np.argmin(dp[-1]))]
    for i in range(len(z)-2,-1,-1):ix.insert(0,int(np.argmin(dp[i,:ix[0]])))
    good=[bool(score[i][j]<3) for i,j in enumerate(ix)]
    run(ff+['-i',str(fn),'-vf','fps=10','-q:v','2','-threads','1','-start_number','0',str(path/'f%04d.jpg')])
    return ix,good
for key in chapters:
    folder=Path('captures')/(key if guide else 'task-'+key)
    z=json.load(open(folder/'steps.json'))
    texts=lines[key].splitlines()+([''] if guide else [])
    if key in ('13','14') and len(z)==len(texts)-1 and 'Assign' in str(z[0]['title']):texts=texts[1:]
    assert len(z)==len(texts),(key,len(z),len(texts),[x['title'] for x in z])
    if guide:assert all(x['cues'] for x in z[:-1])
    if key=='6':assert z[10]['label']=='receipt'
    ix,ok=timing(folder,z)
    print('CHAPTER',key,'screens',len(z),'time',ticks/25,'matched transitions',sum(ok),flush=True)
    ct.append((ticks,labels[key]))
    for i,(x,txt) in enumerate(zip(z,texts)):
        src=folder/(x['file']+'.jpg')
        a=synth(txt)
        if i and ok[i] and ok[i-1]:
            ids=list(range(ix[i-1]+1,ix[i]))
            if key=='6' and x['label']=='receipt':
                ids=ids[:5]+ids[-2:] if len(ids)>7 else ids
            elif len(ids)>3:ids=[ids[0],ids[len(ids)//2],ids[-1]]
            for idx in ids:add(folder/('f%04d.jpg'%idx),band('',labels[key]),2)
        if len(a):
            total+=len(txt.split())
            a=np.pad(a,(2880,0))
        duration=math.ceil(max(2 if not txt else 1.6,len(a)/rate+(.36 if guide else .23))*25)
        events.append((ticks,duration,src,len(a)))
        add(src,band(txt if txt else 'End of guide',labels[key]),duration,a)
    print('END',key,ticks/25,flush=True)
audio.close()
with open('frames.txt','w') as fp:
    fp.write('ffconcat version 1.0\n')
    for file,duration in seq:fp.write('file %s\nduration %.2f\n'%(file,duration/25))
    fp.write('file %s\n'%seq[-1][0])
with open('chapters.txt','w') as fp:
    fp.write(';FFMETADATA1\ntitle='+name[:-4]+'\n')
    for i,(t,title) in enumerate(ct):
        end=ct[i+1][0] if i+1<len(ct) else ticks
        fp.write(f'[CHAPTER]\nTIMEBASE=1/1000\nSTART={t*40}\nEND={end*40}\ntitle={title}\n')
run(ff+['-f','concat','-safe','0','-i','frames.txt','-i','chapters.txt','-i','narration.wav','-map','0:v','-map_metadata','1','-map_chapters','1','-map','2:a','-c:a','aac','-b:a','96k','-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast','-threads','3','-crf','18','-g','42','-bf','0','-fps_mode','vfr','-force_key_frames',','.join(str(t/25) for t,_ in ct),'-movflags','+faststart',name])
ts=np.asarray([float(v['pts_time']) for v in json.loads(run(['ffprobe','-v','error','-select_streams','v:0','-show_packets','-show_entries','packet=pts_time','-of','json',name]))['packets']])
frames=np.frombuffer(run(ff+['-xerror','-i',name,'-vf',f'crop={w}:{h}:0:0,scale=144:80:flags=area,format=gray','-fps_mode','passthrough','-f','rawvideo','-']),np.uint8).reshape(-1,80,144)
assert len(ts)==len(frames)
voice=np.frombuffer(run(ff+['-xerror','-i',name,'-vn','-ac','1','-ar','24000','-f','s16le','-']),np.int16)
with wave.open('narration.wav','rb') as f:original=np.frombuffer(f.readframes(f.getnframes()),np.int16)
err=[];cor=[]
for t,n,path,m in events:
    ix=np.argmin(abs(ts-t/25))
    assert abs(ts[ix]-t/25)<.003
    ref=np.asarray(Image.open(path).convert('L').resize((144,80),Image.Resampling.BOX)).astype(float)
    err.append(float(np.abs(frames[ix]-ref).mean()))
    if m:
        r=slice(t*960,t*960+m)
        cor.append(float(np.corrcoef(voice[r],original[r])[0,1]))
print('VERIFY',name,'states',len(err),'audio cues',len(cor),'worst picture error',max(err),'min audio correlation',min(cor),'duration',ticks/25,'words/min',round(total*60/(ticks/25)),'bytes',Path(name).stat().st_size,flush=True)
assert max(err)<3 and min(cor)>.97 and abs(len(voice)/rate-ticks/25)<.2
snd=pm.Sound('narration.wav')
f=snd.to_pitch(pitch_floor=75,pitch_ceiling=390).selected_array['frequency']
print('NARRATOR median pitch',round(np.median(f[f>0])), 'rms',round(snd.get_rms(),4),'sha256',hashlib.sha256(Path(name).read_bytes()).hexdigest())
