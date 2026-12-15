import subprocess as sp, re, os, json, pathlib, hashlib, urllib.parse as up
from pathlib import Path
import numpy as np, parselmouth as pm
def get(url,file):
    return sp.run(['curl','--proto','=https','--proto-redir','=https','-fsSL','--max-time','45','--max-filesize','60000000',url,'-o',file]).returncode==0
site='https://senditgo.com.au/'
if get(site,'site.html'):
    html=Path('site.html').read_text()
    print('Homepage title:',re.findall('<title>(.*?)</title>',html)[:1])
    assets=re.findall(r'(?:src|href)="([^"]+\.js[^"]*)"',html)
    for asset in sorted(assets,key=lambda x:'FleetImpact' not in x)[:6]:
        u=up.urljoin(site,asset)
        if up.urlparse(u).hostname not in ['senditgo.com.au','www.senditgo.com.au']:continue
        if get(u,'script.js'):
            s=Path('script.js').read_text()
            if 'fleet-road-review' in s:
                print('Player',u, 'matches film path:',True,'caption path:', 'fleet-ec2e9557' in s)
                break
for host in [site,'https://melissa-frontend-holieninnovation.github.io/tms-official-web-preview/']:
    if get(host+'sam-loops/walkthrough-v2/fleet-road-review-720.mp4','ref.mp4') and sp.run(['ffmpeg','-v','error','-y','-i','ref.mp4','-vn','-ar','16000','-ac','1','ref.wav']).returncode==0:
        snd=pm.Sound('ref.wav')
        f=snd.to_pitch(pitch_floor=75,pitch_ceiling=390).selected_array['frequency']
        print('Audio source',host, 'duration',round(snd.duration,2),'pitch 10/50/90 Hz',np.round(np.percentile(f[f>0],[10,50,90])),'rms',round(snd.get_rms(),4))
        if get(host+'sam-loops/fleet-ec2e9557-en.vtt','ref.vtt'):
            v=Path('ref.vtt').read_text()
            print('Caption timing count',v.count('-->'),'matches story', 'Wattlevale' in v,'sha256',hashlib.sha256(v.encode()).hexdigest())
        break
else:print('Audio reference unavailable')
