import math, random, subprocess
from PIL import Image, ImageDraw, ImageFont
import numpy as np
W,H=1280,720
fps=24
random.seed(83)
stars=[(random.randrange(W),random.randrange(H),random.randrange(45,200)) for _ in range(500)]
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def text(d,s,y,size,fill,face=font):
 f=ImageFont.truetype(face,size); d.text((W/2,y),s,font=f,fill=fill,anchor='mm')
p=subprocess.Popen(['ffmpeg','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-f','lavfi','-i','sine=frequency=55:sample_rate=48000','-af','volume=0.035,afade=t=in:d=2,afade=t=out:st=12:d=3','-t','15','-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-c:a','aac','-movflags','+faststart','media/Titan-World-Builder.mp4'],stdin=subprocess.PIPE)
yy,xx=np.mgrid[0:H,0:W]
for i in range(360):
 t=i/fps
 r=np.sqrt((xx-640)**2+(yy-330)**2)
 g=np.exp(-r/85)
 a=np.zeros((H,W,3),dtype=np.uint8)
 for j,(base,amp) in enumerate([(5,120),(10,65),(22,20)]): a[:,:,j]=np.clip(base+amp*g,0,255)
 im=Image.fromarray(a); d=ImageDraw.Draw(im)
 for x,y,b in stars: d.point((x,y),fill=(b,b,min(255,b+25)))
 for k in range(4):
  radius=100+k*75+(35*math.sin(min(1,max(0,(t-4)/5))*math.pi/2) if k==2 else 0)
  ry=radius*.43
  d.ellipse((640-radius,330-ry,640+radius,330+ry),outline=(38,104,120),width=2)
  ang=t*(.8/(k+1)) + k*2.1
  x=640+radius*math.cos(ang); y=330+ry*math.sin(ang)
  pr=10+k*4
  for z in range(pr,0,-1):
   c=1-z/pr
   d.ellipse((x-z,y-z,x+z,y+z),fill=(int(30+90*c),int(90+100*c),int(115+110*c)))
 for z in range(42,0,-1):
  c=1-z/42; d.ellipse((640-z,330-z,640+z,330+z),fill=(255,int(145+105*c),int(35+180*c)))
 text(d,'TITAN ORIGINS',55,24,(235,174,91),bold)
 text(d,'WORLD BUILDER',105,42,(230,240,250),bold)
 msg='IMAGINE NEW ORBITS' if t<5 else 'CREATE ENTIRE WORLDS' if t<10 else "DON’T JUST EXPLORE. SHAPE IT."
 text(d,msg,610,32,(225,240,250),bold)
 text(d,'CONCEPT TEASER  /  IN DEVELOPMENT',665,17,(115,170,185))
 p.stdin.write(im.tobytes())
p.stdin.close()
assert p.wait()==0
