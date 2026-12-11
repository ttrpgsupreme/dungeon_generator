"""Author the original, reusable ink atlas. Pillow is only needed to rebuild artwork.

All contours and motifs below are original. No external game assets are used.
Run: python scripts/draw-assets.py
"""
from PIL import Image, ImageDraw
from pathlib import Path
import math, random, json

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets' / 'ink'
OUT.mkdir(parents=True, exist_ok=True)
S = 3
INK = '#494435'
PAPER = '#ded2b3'
LIGHT = '#eee5ce'
MID = '#c3b595'

class Pen:
    def __init__(self, seed):
        self.rng = random.Random(seed)
        self.im = Image.new('RGBA', (256*S, 256*S))
        self.d = ImageDraw.Draw(self.im)
    def line(self, points, width=1.5, color=INK, wobble=.7):
        pts=[]
        for a,b in zip(points, points[1:]):
            n=max(2,int(math.dist(a,b)/9))
            for i in range(n):
                t=i/n
                pts.append(((a[0]+(b[0]-a[0])*t+self.rng.uniform(-wobble,wobble))*S,(a[1]+(b[1]-a[1])*t+self.rng.uniform(-wobble,wobble))*S))
        pts.append((points[-1][0]*S,points[-1][1]*S))
        self.d.line(pts, fill=color, width=max(1,int(width*S)), joint='curve')
    def poly(self, points, fill=PAPER, width=2):
        self.d.polygon([(x*S,y*S) for x,y in points],fill=fill)
        self.line(points+[points[0]],width)
    def oval(self, box, fill=PAPER, width=2):
        x,y,xx,yy=box
        pts=[((x+xx)/2+(xx-x)/2*math.cos(i*math.tau/44),(y+yy)/2+(yy-y)/2*math.sin(i*math.tau/44)) for i in range(44)]
        self.poly(pts,fill,width)
    def rect(self, box, fill=PAPER, width=2):
        x,y,xx,yy=box; self.poly([(x,y),(xx,y),(xx,yy),(x,yy)],fill,width)
    def hatch(self, box, spacing=8):
        x,y,xx,yy=box
        for a in range(int(x),int(xx),spacing):self.line([(a,y),(min(a+8,xx),yy)],.8)
    def grain(self,box,vertical=True):
        x,y,xx,yy=box
        if vertical:
            for a in range(int(x)+9,int(xx)-3,15):
                self.line([(a,y+4),(a-1,(y+yy)/2),(a+1,yy-4)],.75)
                self.line([(a+3,y+15),(a+4,y+30)],.55)
        else:
            for a in range(int(y)+9,int(yy)-3,15):self.line([(x+4,a),(xx-4,a+1)],.75)

def draw(kind,p,v):
    if kind=='table':
        for x,y in [(42,53),(186,53),(42,185),(186,185)]:p.rect((x,y,x+26,y+25),MID)
        p.poly([(37,50),(218,48),(221,206),(36,208)],LIGHT)
        p.grain((40,50,214,205));p.rect((49,61,206,194),None,.7)
        p.oval((140,91,180,130),MID);p.oval((145,96,175,125),LIGHT,.8)
        p.rect((70,135,109,173),PAPER,1);p.line([(75,146),(100,147)],.7);p.line([(75,153),(97,154)],.7)
    elif kind=='bed':
        p.rect((58,27,199,232),MID);p.rect((69,37,187,220),PAPER)
        p.rect((71,44,185,93),LIGHT);p.line([(79,53),(167,53),(176,66),(171,82),(83,83),(79,53)],.9)
        p.poly([(69,101),(185,99),(188,211),(70,213)],LIGHT)
        p.line([(76,112),(178,110)],2);p.line([(82,126),(91,179),(85,201)],.8)
        p.line([(172,126),(162,177),(170,199)],.8);p.hatch((70,208,186,218),10)
        for x in [60,190]:p.rect((x,23,x+9,39),LIGHT);p.rect((x,223,x+9,238),LIGHT)
    elif kind=='bookshelf':
        p.rect((43,40,216,210),MID);p.rect((51,47,207,201),PAPER)
        for y in [55,105,155]:
            x=57
            while x<197:
                w=p.rng.randint(9,20);h=p.rng.randint(28,38)
                p.rect((x,y+39-h,x+w,y+39),p.rng.choice([LIGHT,PAPER,MID]),1)
                p.line([(x+3,y+35-h),(x+w-3,y+35-h)],.65)
                x+=w+3
            p.rect((48,y+40,211,y+48),LIGHT,1)
        p.hatch((43,42,50,205))
    elif kind=='barrel':
        p.oval((43,35,216,223),MID);p.oval((51,42,208,213),PAPER)
        p.oval((63,54,196,203),LIGHT);p.grain((81,66,180,190))
        p.line([(97,60),(81,117),(88,169),(104,198)],1)
        p.line([(169,59),(183,120),(175,176),(160,198)],1)
        for a in range(0,360,45):
            x=129+78*math.cos(math.radians(a));y=128+85*math.sin(math.radians(a));p.oval((x-2,y-2,x+2,y+2),INK,.5)
    elif kind in ['crate','chest']:
        p.rect((42,46,218,211),PAPER);p.grain((45,48,214,207))
        if kind=='crate':
            p.poly([(45,52),(60,47),(214,194),(214,208),(199,209),(46,68)],MID)
            p.poly([(197,48),(214,51),(60,209),(44,203)],MID)
        else:
            for x in [69,178]:p.rect((x,48,x+13,209),MID);p.hatch((x,50,x+12,62),4)
            p.rect((107,114,150,147),MID);p.oval((123,122,134,133),INK,1);p.line([(129,132),(129,139)],2)
        for x,y in [(51,55),(209,55),(51,201),(209,201)]:p.oval((x-2,y-2,x+2,y+2),INK,1)
    elif kind=='altar':
        p.rect((28,57,228,203),MID);p.rect((37,48,219,193),PAPER);p.rect((47,40,210,182),LIGHT)
        p.hatch((30,192,227,201),9);p.rect((57,49,199,173),None,.7)
        p.poly([(91,61),(166,62),(170,173),(88,173)],PAPER,1)
        p.line([(128,75),(128,146)],2);p.line([(104,99),(151,99)],2)
        for x in [67,185]:p.oval((x-11,103,x+11,125),MID);p.oval((x-5,108,x+5,118),LIGHT,1)
    elif kind=='sarcophagus':
        p.poly([(70,24),(186,24),(207,50),(195,227),(62,227),(51,50)],MID)
        p.poly([(78,34),(180,34),(196,56),(185,214),(73,214),(62,56)],LIGHT)
        p.oval((106,48,153,91),PAPER)
        p.poly([(91,96),(164,96),(154,177),(145,200),(110,199),(100,175)],PAPER,1.3)
        p.line([(97,107),(128,133),(158,108)],1.5);p.line([(126,137),(125,192)],1)
        p.line([(80,43),(76,78),(84,90),(78,108)],1);p.hatch((65,218,192,226),8)
    elif kind in ['statue','throne']:
        p.rect((49,49,207,215),MID);p.rect((59,39,197,203),PAPER)
        p.hatch((51,205,207,214),8)
        if kind=='statue':
            p.poly([(112,52),(145,52),(169,94),(161,164),(179,188),(80,188),(96,161),(88,96)],LIGHT)
            p.oval((106,59,151,103),PAPER);p.line([(113,75),(145,75)],1);p.line([(126,98),(114,168),(128,182)],1)
            p.line([(144,102),(148,165),(138,181)],1);p.line([(95,111),(122,131),(153,113)],1.5)
        else:
            p.rect((75,51,181,89),LIGHT);p.rect((81,89,175,166),PAPER)
            p.rect((65,94,81,183),LIGHT);p.rect((175,94,191,183),LIGHT)
            p.poly([(81,166),(175,166),(184,189),(73,189)],LIGHT)
            p.line([(90,64),(128,78),(168,64)],1)
    elif kind=='pillar':
        p.rect((39,38,217,218),MID);p.rect((49,48,207,208),PAPER)
        p.oval((60,59,197,197),LIGHT);p.oval((71,70,186,186),PAPER)
        for a in range(0,360,30):
            r=math.radians(a);p.line([(128+57*math.cos(r),128+57*math.sin(r)),(128+66*math.cos(r),128+66*math.sin(r))],1)
        p.oval((86,85,172,171),LIGHT,1)
        p.line([(60,198),(70,178),(79,181)],1)
    elif kind=='forge':
        p.poly([(43,46),(210,46),(219,212),(39,212)],MID)
        for y in [49,79,109,139,169,199]:
            for x in range(42+(15 if y%2 else 0),211,40):p.rect((x,y,min(x+39,213),y+28),p.rng.choice([MID,PAPER,LIGHT]),1)
        p.poly([(73,88),(98,66),(160,67),(185,89),(185,180),(73,180)],INK)
        for x,y in [(100,120),(136,111),(156,140),(116,153)]:p.poly([(x,y-12),(x+10,y),(x,y+11),(x-9,y)],MID,1)
        p.rect((62,182,196,213),LIGHT);p.hatch((65,199,193,211),7)
    elif kind=='anvil':
        p.rect((57,54,204,210),MID);p.grain((60,57,201,207))
        p.poly([(71,72),(160,72),(183,100),(233,126),(181,139),(159,178),(75,178),(65,155),(78,128),(63,100)],PAPER)
        p.poly([(80,86),(153,86),(174,111),(207,125),(172,128),(147,164),(85,164)],LIGHT,1)
        p.rect((104,101,120,116),INK,1);p.hatch((77,177,156,188),7)
    elif kind=='fungi':
        for x,y,r in [(76,179,35),(177,173,36),(111,81,45),(169,86,28),(65,98,24),(124,159,49)]:
            p.oval((x-r,y-r,x+r,y+r),PAPER)
            p.oval((x-r+4,y-r+4,x+r-4,y+r-4),LIGHT,1)
            for a in range(0,360,30):
                t=math.radians(a);p.line([(x+7*math.cos(t),y+7*math.sin(t)),(x+(r-6)*math.cos(t),y+(r-6)*math.sin(t))],.7)
            p.oval((x-7,y-7,x+7,y+7),MID,1)
    elif kind=='rock':
        for x,y,r in [(76,165,43),(163,164,52),(123,86,62)]:
            pts=[(x+r*p.rng.uniform(.75,1)*math.cos(i*math.tau/7),y+r*p.rng.uniform(.7,1)*math.sin(i*math.tau/7)) for i in range(7)]
            p.poly(pts,PAPER);p.line([pts[0],(x-5,y-8),pts[3]],1);p.line([(x-5,y-8),pts[5]],1)
            p.line([(x+7,y+10),(x+18,y+19),(x+13,y+30)],.8)
    elif kind=='root':
        p.poly([(118,25),(142,25),(138,105),(185,126),(227,113),(233,125),(189,144),(145,132),(159,185),(196,217),(182,228),(140,195),(124,153),(99,189),(53,222),(42,210),(83,173),(108,129),(49,99),(24,61),(35,52),(64,89),(116,107)],PAPER)
        p.line([(129,31),(125,120),(146,187),(187,219)],1);p.line([(121,129),(87,179),(49,214)],1)
        p.line([(125,121),(184,136),(226,120)],1);p.line([(121,115),(59,95),(31,58)],1)
        for x,y in [(81,93),(165,130),(99,173)]:p.oval((x-13,y-17,x+12,y+8),LIGHT,1);p.line([(x,y-13),(x,y+4)],.7)
    elif kind=='skull':
        p.poly([(70,71),(91,43),(159,42),(189,70),(195,125),(167,166),(158,207),(102,208),(91,168),(65,136)],LIGHT)
        p.oval((81,88,120,129),INK,1);p.oval((140,88,180,128),INK,1)
        p.poly([(128,127),(117,150),(140,150)],INK,1)
        for x in range(103,159,11):p.rect((x,176,x+9,200),PAPER,1)
        p.line([(119,48),(125,65),(119,78)],1);p.line([(125,65),(143,71)],.8)
    elif kind=='wheel':
        p.rect((107,21,150,234),MID);p.grain((109,24,148,231))
        p.oval((41,40,217,216),PAPER);p.oval((54,53,204,203),(0,0,0,0),1)
        for a in range(0,360,45):
            t=math.radians(a);p.line([(128+12*math.cos(t),128+12*math.sin(t)),(128+77*math.cos(t),128+77*math.sin(t))],9,color=PAPER,wobble=.4)
            p.line([(128+15*math.cos(t),128+15*math.sin(t)),(128+75*math.cos(t),128+75*math.sin(t))],1,wobble=.4)
        p.oval((110,110,146,146),MID);p.oval((122,122,134,134),LIGHT,1)

KINDS=['table','bed','bookshelf','barrel','crate','chest','altar','sarcophagus','statue','pillar','forge','anvil','fungi','root','rock','skull','throne','wheel']
catalog=[]
for k in KINDS:
    for v in range(3):
        p=Pen(f'{k}-{v}');draw(k,p,v)
        # Slight authored contour variation, no external imagery or filters.
        p.im.resize((256,256),Image.Resampling.LANCZOS).save(OUT/f'{k}-{v}.png',optimize=True)
    catalog.append({'id':k,'category':'natural' if k in ['rock','root','fungi'] else 'furnishing','files':[f'assets/ink/{k}-{i}.png' for i in range(3)],'footprint':{'width':5,'height':5,'unit':'feet'},'tags':[k,'original','ink'],'blocksMovement':False,'blocksVision':False,'placement':{'mode':'clearance-aware','rotationStep':90,'clearance':5},'anchors':{'center':[.5,.5]}})
(ROOT/'assets'/'catalog.json').write_text(json.dumps({'version':1,'license':'See project LICENSE','assets':catalog},indent=2)+'\n')
print(f'Wrote {len(KINDS)*3} original transparent PNGs and asset metadata.')
