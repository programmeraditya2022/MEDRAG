import sys
import wave
import numpy as np
import time

sys.path.insert(0,"scripts")

from voice_models import ASR,CACHE
from faster_whisper import WhisperModel

model = WhisperModel(
    str(ASR),
    device="cpu",
    compute_type="int8",
    cpu_threads=4,
    local_files_only=True
)

configs = [
    (3,True,None),
    (5,True,None),
    (5,False,None),
    (8,False,None),
    (5,True,"दवा, गोली, खुराक, दवाई, स्वास्थ्य।")
]

for name in ["hi1","hi2","hi3"]:

    path = CACHE/"samples"/(name+".wav")

    with wave.open(str(path),"rb") as f:
        audio = np.frombuffer(
            f.readframes(f.getnframes()),
            dtype="<i2"
        ).astype(np.float32)/32768

    print("\nSAMPLE:",name)

    for beam,vad,prompt in configs:

        start=time.perf_counter()

        segments,_=model.transcribe(
            audio,
            language="hi",
            beam_size=beam,
            vad_filter=vad,
            initial_prompt=prompt,
            condition_on_previous_text=False,
            temperature=0
        )

        text=" ".join(s.text.strip() for s in segments)

        print(
            "Beam:",beam,
            "VAD:",vad,
            "Prompt:",bool(prompt),
            "Time:",round(time.perf_counter()-start,2),
            "Text:",text
        )
