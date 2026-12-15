import os,sys,json,re
from pathlib import Path
os.environ['OMP_NUM_THREADS']='2'
import numpy as np,soundfile as sf
lang=sys.argv[1]
if lang=='en':
 from kokoro_onnx import Kokoro
 voice=Kokoro('kokoro.onnx','voices.bin')
 def speak(text):
  text=text.replace('Liam','Lee-am').replace('Auto-Assign','auto assign').replace('Saltbush','Salt bush')
  return voice.create(text,voice='bf_emma',speed=1.01,lang='en-gb')
else:
 import sherpa_onnx
 from opencc import OpenCC
 conv=OpenCC('t2s')
 d='vits-melo-tts-zh_en/'
 voice=sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
    vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=d+'model.onnx',lexicon=d+'lexicon.txt',tokens=d+'tokens.txt'),num_threads=3,debug=False),max_num_sentences=1))
 def speak(text):
  t=text.replace('24','二四').replace('25','二五')
  t=conv.convert(t.translate(str.maketrans('123459','一二三四五九'))).replace('计划','计划').replace('连恩','连恩')
  a=voice.generate(t,sid=0,speed=.94)
  return a.samples,a.sample_rate
data=json.loads(Path(__file__).with_name('dispatch-script.json').read_text())
for task,lines in data.items():
 for i,row in enumerate(lines):
  key=task+'-'+str(i)
  a,sr=speak(row[1 if lang=='en' else 2])
  a=np.array(a,dtype=np.float32)
  assert np.isfinite(a).all()
  nz=np.where(abs(a)>.004)[0];a=a[max(0,nz[0]-int(.06*sr)):nz[-1]+int(.125*sr)].copy()
  a*=min(.087/np.sqrt(np.mean(a*a)),.915/max(abs(a)))
  assert .45<len(a)/sr<20,(key,len(a),sr)
  sf.write('film/'+key+'.flac',a,sr)
  print(key,round(len(a)/sr,2))
