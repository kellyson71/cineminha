"""Grava as falas dos pets com o Fish Audio S2 Pro (MLX, Mac com Apple Silicon).

Ambiente: mlx-audio, mlx-whisper, numpy, soundfile e ffmpeg.
  python tools/vozes-pets.py elenco TRABALHO [pet ...]   cria a voz de cada pet (sintética, sem clonar ninguém)
  python tools/vozes-pets.py falas TRABALHO [pet ...]    grava o que falta em TRABALHO/mp3
As falas e as emoções vêm de tools/falas-pets.txt. O Whisper confere as palavras; o que errar é regravado.
"""
import difflib, fcntl, gc, json, os, re, subprocess, sys, time, unicodedata
from pathlib import Path
import mlx.core as mx, mlx_whisper, numpy as np, soundfile as sf
from mlx_audio.tts.utils import load_model
from mlx_audio.utils import load_audio

AMOSTRA = "Ei, chega mais que eu quero te contar uma coisa. Eu tava aqui quietinho, olhando a partida, e do nada começou essa confusão toda. Rapaz, eu não perco isso por nada."
# direção da voz, tom (semitons) e efeito final
ELENCO = {
    "gato": ("[Brazilian Portuguese, elegant adult woman, bored, sarcastic, low energy]", 1.5, ""),
    "caramelo": ("[Brazilian Portuguese, teenage boy, very excited, warm, breathless]", 1, ""),
    "papagaio": ("[Brazilian Portuguese, shrill nasal cartoon parrot voice, loud, fast]", 3.5, ""),
    "pinguim": ("[Brazilian Portuguese, polite office worker man, tired, nasal]", 2.5, ""),
    "dragao": ("[Brazilian Portuguese, huge deep growling male voice, intense]", -3, "aecho=.8:.7:28:.12"),
    "fantasma": ("[Brazilian Portuguese, soft breathy whispering young man, eerie]", .5, "aecho=.8:.75:70|130:.28|.16"),
    "capivara": ("[Brazilian Portuguese, very calm slow deep relaxed man, meditation teacher]", -1, ""),
    "ovni": ("[Brazilian Portuguese, curious strange scientist man, precise diction]", 3, "tremolo=f=38:d=.35,aecho=.8:.7:14:.25"),
    "coruja": ("[Brazilian Portuguese, elderly woman, tired, sleepy, raspy]", 0, ""),
    "sapo": ("[Brazilian Portuguese, old countryside man, hoarse deep voice, playful]", -2, ""),
    "axolote": ("[Brazilian Portuguese, tiny cute cheerful girl cartoon voice, high pitched]", 2.5, ""),
    "robo": ("[Brazilian Portuguese, flat monotone male announcer, robotic]", -.5, "tremolo=f=52:d=.45,aecho=.8:.7:9:.35"),
}
LOTE = int(os.getenv("LOTE", 2))  # com 16 GB, mais que isso usa disco como memória
mx.set_cache_limit(512 * 1024 * 1024)
MODELO, META, VOLTAS = "mlx-community/fish-audio-s2-pro-8bit", .9, int(os.getenv("VOLTAS", 3))
RAIZ = Path(__file__).resolve().parent


def ler_falas():
    falas, pet = {}, None
    for linha in (RAIZ / "falas-pets.txt").read_text(encoding="utf-8").splitlines():
        if linha.startswith("== "): pet = linha[3:].strip(); falas[pet] = []
        elif linha.strip() and not linha.startswith("#"): falas[pet].append(linha.strip())
    return falas


def palavras(t):
    t = unicodedata.normalize("NFD", re.sub(r"\[.*?\]", " ", t).lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    troca = {"pra": "para", "pro": "para", "ta": "esta", "to": "estou", "tava": "estava", "oce": "voce"}
    return [troca.get(p, p) for p in re.findall(r"\w+", t)]


def conferir(texto, audio, sr, wav):
    pico = float(np.abs(audio).max()) or 1
    sf.write(wav, audio / pico * .9, sr)
    ouvido = mlx_whisper.transcribe(str(wav), path_or_hf_repo="mlx-community/whisper-large-v3-turbo", language="pt", condition_on_previous_text=False)["text"].strip()
    nota = difflib.SequenceMatcher(None, palavras(texto), palavras(ouvido), autojunk=False).ratio()
    ritmo = len(re.sub(r"\[.*?\]", "", texto)) / (len(audio) / sr)
    if not 4 <= ritmo <= 27: nota = min(nota, .5)
    return nota, ouvido


def tom(audio, sr):
    n, out = int(sr * .04), []
    for i in range(0, len(audio) - n, n):
        q = audio[i:i + n]
        if np.sqrt((q * q).mean()) < .02: continue
        q = q - q.mean(); c = np.correlate(q, q, "full")[n - 1:]; a, b = int(sr / 500), int(sr / 65); k = a + int(c[a:b].argmax())
        if c[k] > .45 * c[0]: out.append(sr / k)
    return float(np.median(out)) if out else 0


def lote(modelo, textos, temperatura, **k):
    saida = [None] * len(textos)
    for r in modelo.batch_generate(texts=textos, temperature=temperatura, top_p=.8, max_tokens=420, **k):
        saida[r.sequence_idx] = np.array(r.audio).reshape(-1)
    mx.clear_cache()
    return saida


def finalizar(audio, sr, pet, destino):
    _, semitons, extra = ELENCO[pet]
    p = 2 ** (semitons / 12)
    fx = ["silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.03", "areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.12,areverse",
          f"asetrate={int(sr * p)},aresample={sr},atempo={1 / p:.5f}", "highpass=f=70", extra, "loudnorm=I=-18:TP=-2:LRA=9"]
    tmp = destino.with_suffix(".tmp.mp3"); cru = destino.with_suffix(".tmp.wav")
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "pipe:0", "-af", ",".join(f for f in fx if f),
                    "-ar", "32000", "-ac", "1", str(cru)], input=audio.astype(np.float32).tobytes(), check=True)
    # codifica à parte: direto dos filtros, o libmp3lame às vezes recusa um quadro ("inadequate AVFrame plane padding")
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(cru), "-b:a", "64k", str(tmp)], check=True)
    cru.unlink()
    tmp.replace(destino)


def main():
    etapa, trabalho, pets = sys.argv[1], Path(sys.argv[2]), sys.argv[3:] or list(ELENCO)
    for d in ("elenco", "mp3", "bruto", "novo"): (trabalho / d).mkdir(parents=True, exist_ok=True)
    trava = os.path.expanduser(os.getenv("TRAVA", "~/projetos/clone-voz/.voz.lock"))
    if Path(trava).parent.exists(): fcntl.flock(open(trava, "a"), fcntl.LOCK_EX)  # um modelo de voz por vez na memória
    modelo = load_model(MODELO); sr = modelo.sample_rate
    wav = trabalho / "conferir.wav"
    if etapa == "elenco":
        for volta in range(VOLTAS):
            mx.random.seed(int(os.getenv("SEMENTE", 40)) + volta)
            for i in range(0, len(pets), LOTE):
                grupo = pets[i:i + LOTE]; t = time.time()
                for pet, a in zip(grupo, lote(modelo, [ELENCO[p][0] + " " + AMOSTRA for p in grupo], .8)):
                    nota, ouvido = conferir(AMOSTRA, a, sr, wav); sf.write(trabalho / f"elenco/{pet}-{volta}.wav", a, sr)
                    print(f"{pet}-{volta}\tnota={nota:.2f}\tf0={tom(a, sr):.0f}\t{len(a) / sr:.1f}s\t{ouvido[:60]}", flush=True)
                print(f"lote de {len(grupo)} em {time.time() - t:.0f}s", flush=True)
        return
    escolha = json.loads((trabalho / "elenco.json").read_text())
    registro = trabalho / "registro.json"; feito = json.loads(registro.read_text()) if registro.exists() else {}
    falas = ler_falas(); guarda = lambda: registro.write_text(json.dumps(feito, ensure_ascii=False, indent=1))
    preparar = modelo.prepare_reference_prompt
    bom = lambda k, f: feito.get(k, {}).get("texto") == f and feito[k].get("nota", 0) >= META
    # O modelo de voz e o Whisper não cabem juntos na memória com folga: grava uma volta inteira, troca, confere, e só o que errou volta.
    for volta in range(VOLTAS):
        falta = [(p, i) for p in pets for i, f in enumerate(falas[p]) if not bom(f"{p}-{i}", f)]
        if not falta: break
        print(f"volta {volta + 1}: {len(falta)} falas", flush=True)
        if modelo is None: modelo = load_model(MODELO); preparar = modelo.prepare_reference_prompt
        for pet in pets:
            ids = sorted((i for p, i in falta if p == pet and not (trabalho / f"novo/{p}-{i}.wav").exists()), key=lambda i: len(falas[pet][i]))
            if not ids: continue
            inicio = time.time()
            voz = preparar(load_audio(str(trabalho / f"elenco/{pet}-{escolha[pet]}.wav"), sample_rate=sr), AMOSTRA)
            mx.eval(voz[1]); modelo.prepare_reference_prompt = lambda a, t, voz=voz: voz
            for j in range(0, len(ids), LOTE):
                parte = ids[j:j + LOTE]; mx.random.seed(1000 * volta + j + 7 + int(os.getenv("SEMENTE", 0)))
                for i, a in zip(parte, lote(modelo, [falas[pet][i] for i in parte], [.75, .7, .8, .6][volta % 4])):
                    if a is not None and len(a) > sr * .5: sf.write(trabalho / f"novo/{pet}-{i}.wav", a, sr)
            print(f"{pet}: {len(ids)} em {time.time() - inicio:.0f}s", flush=True)
        modelo = None; preparar = None; gc.collect(); mx.clear_cache()
        for pet, i in falta:
            novo = trabalho / f"novo/{pet}-{i}.wav"
            if not novo.exists(): continue
            a, _ = sf.read(novo, dtype="float32"); k, f = f"{pet}-{i}", falas[pet][i]
            nota, ouvido = conferir(f, a, sr, wav)
            if feito.get(k, {}).get("texto") != f or nota > feito[k]["nota"]:
                finalizar(a, sr, pet, trabalho / f"mp3/{k}.mp3"); novo.replace(trabalho / f"bruto/{k}.wav")
                feito[k] = {"texto": f, "nota": round(nota, 2), "ouvido": ouvido, "s": round(len(a) / sr, 1)}; guarda()
            else: novo.unlink()
        mlx_whisper.transcribe.__globals__["ModelHolder"].model = None; gc.collect(); mx.clear_cache()
    print("prontas:", sum(bom(f"{p}-{i}", f) for p in pets for i, f in enumerate(falas[p])), "fracas:", [(k, v["nota"], v["ouvido"]) for k, v in feito.items() if v["nota"] < META], flush=True)


main()
