"""Render the four original instrumental loops. Optional: NumPy and ffmpeg."""
from pathlib import Path
import subprocess
import numpy as np

SR = 32000
out = Path("public/audio")
out.mkdir(parents=True, exist_ok=True)

def render(name, beat, root, bright, tune):
    chords=[[0,4,7,11],[-3,0,4,7],[-7,-3,0,4],[-5,-1,2,7]]
    length=beat*32+4
    track=np.zeros((int(length*SR),2),dtype=np.float64)
    def note(start,pitch,vol,pan,tail):
        n=int(tail*SR)
        t=np.arange(n)/SR
        f=440*2**((pitch-69)/12)
        e=(1-np.exp(-t*80))*np.exp(-t*3.7/tail)*(1-np.exp(-(tail-t)*9))
        w=np.sin(2*np.pi*f*t)+.25*np.sin(4*np.pi*f*t)*np.exp(-t*2)
        w+=bright*.13*np.sin(2*np.pi*f*3.01*t)*np.exp(-t*3)
        w+=.07*np.sin(2*np.pi*f*.999*t)
        s=int(start*SR); n=min(n,len(track)-s)
        if n>0: track[s:s+n]+=((w*e*vol)[:n])[:,None]*np.array([1-pan,pan])*1.4
    for bar in range(8):
        chord=chords[bar%4]
        note(bar*4*beat,root-24+chord[0],.11,.48,beat*4.8)
        for j,p in enumerate([0,2,1,3,2,1]):
            note((bar*4+j*2/3)*beat,root-12+chord[p],.075,.36+j*.044,2.3)
        for j,p in enumerate(tune[bar%len(tune)]):
            if p is not None: note((bar*4+j)*beat,root+p,.17,.43+(j%3)*.06,2.6)
    dry=track.copy()
    for dt,amp in [(.19,.16),(.31,.11),(.47,.075),(.69,.043),(.97,.029)]:
        delay=int(dt*SR); track[delay:]+=dry[:-delay,::-1]*amp
    track*=np.minimum(1,np.arange(len(track))/(SR*.65))[:,None]
    track*=np.minimum(1,np.arange(len(track))[::-1]/(SR*2.6))[:,None]
    samples=(np.tanh(track*2.1)*24500).astype("<i2")
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-f","s16le","-ac","2","-ar",str(SR),"-i","pipe:0","-codec:a","libmp3lame","-b:a","96k",str(out/(name+".mp3"))],input=samples.tobytes(),check=True)

render("moonlit-prelude",.91,72,1,[[7,None,4,2],[0,None,4,7],[9,7,None,4],[2,None,-1,2]])
render("velvet-petals",.82,70,.7,[[4,7,11,None],[9,None,4,0],[5,4,0,None],[2,None,7,2]])
render("by-candlelight",1.19,67,.12,[[4,None,None,2],[0,None,4,None],[5,None,4,None],[2,None,None,-1]])
render("birthday-waltz",.73,72,.92,[[0,0,2,0],[5,None,4,None],[0,0,2,0],[7,None,5,None],[0,0,12,9],[5,4,2,None],[10,10,9,5],[7,None,5,None]])
