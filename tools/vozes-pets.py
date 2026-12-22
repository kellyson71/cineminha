from piper_tts import PiperVoice,SynthesisConfig
import json,subprocess,os,sys
from pathlib import Path

# python tools/vozes-pets.py DIRETORIO_DOS_MODELOS [papagaio ...]
# piper-tts 1.9.2, Node e ffmpeg. Para cada voz pt_BR de rhasspy/piper-voices,
# salve o modelo e configuração como NOME.onnx e NOME.onnx.json.
root=Path(__file__).resolve().parents[1]
model_dir=Path(sys.argv[1])
out=str(root/'public/sounds/pets')+os.sep
perfis={'papagaio':('jeff',1.32,1.14),'gato':('faber',1.13,1.04),'caramelo':('cadu',1.07,1.12),'pinguim':('faber',1.24,1.14),'dragao':('jeff',.90,1.04),'fantasma':('cadu',1.19,.99),'capivara':('faber',.99,.96),'ovni':('jeff',1.09,1.05),'coruja':('cadu',.96,1.03),'sapo':('faber',.86,.98),'axolote':('cadu',1.42,1.12),'robo':('jeff',1.0,1.0)}
dados=json.loads(subprocess.check_output(['node','--input-type=module','-e',
 'import {falas} from "./public/core/falas-pets.js";import {cenasPet} from "./public/core/repertorio.js";for(const id in falas)for(const c of cenasPet)falas[id][c.indice]=c.linhas[id];console.log(JSON.stringify(falas))'],cwd=root))
modelos={}
for pet,(modelo,pitch,tempo) in perfis.items():
 if sys.argv[2:] and pet not in sys.argv[2:]:continue
 if modelo not in modelos:modelos[modelo]=PiperVoice.load(str(model_dir/(modelo+'.onnx')))
 v=modelos[modelo]
 for i,frase in enumerate(dados[pet]):
  if i<int(os.getenv("PRIMEIRA_FALA",0)):continue
  if i>=int(os.getenv("FIM_FALAS",len(dados[pet]))):break
  # As reticências separam a reação imediata do comentário que vem depois.
  partes=frase.replace('lag','lég').replace('ping ','píngue ').split('...')
  data=b''
  for j,parte in enumerate(partes):
   parte=parte.strip()
   if not parte:continue
   escala=.92 if parte.endswith('!') else 1.02 if j else .98
   config=SynthesisConfig(length_scale=escala,sentence_silence=0.12)
   chunks=list(v.synthesize(parte,syn_config=config))
   rate=chunks[0].sample_rate
   if j:data+=bytes(2*int(rate*.24))
   data+=b''.join(c.audio_int16_bytes for c in chunks)
  fx=f'asetrate={int(rate*pitch)},aresample=24000,atempo={tempo/pitch},highpass=f=90,tremolo=f=46:d={.43 if pet=="ovni" else .62 if pet=="robo" else .065},aecho=.85:.82:34:{.39 if pet=="fantasma" else .06},loudnorm=I=-18:TP=-2:LRA=7'
  subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','s16le','-ar',str(rate),'-ac','1','-i','pipe:0','-af',fx,'-ar','24000','-b:a','80k',out+pet+'-'+str(i)+'.tmp.mp3'],input=data,check=True)
  os.replace(out+pet+'-'+str(i)+'.tmp.mp3',out+pet+'-'+str(i)+'.mp3')
 print(pet,flush=True)
