from pathlib import Path
from pypdf import PdfReader,PdfWriter
from PIL import Image,ImageDraw
import json,subprocess
manifest=json.loads(Path('tmp/pdfs/manifest.json').read_text(encoding='utf-8'))
w=PdfWriter()
for item in manifest:
 r=PdfReader(item['file'])
 for page in r.pages:w.add_page(page)
 w.add_outline_item(item['name'],len(w.pages)-len(r.pages))
w.add_metadata({'/Title':'박채원 UI/UX 포트폴리오','/Author':'박채원'})
w.compress_identical_objects(remove_identicals=True,remove_orphans=True)
out=Path('output/pdf/박채원_포트폴리오.pdf');w.write(out)
print('Pages:',len(w.pages),'Size MB:',round(out.stat().st_size/1024/1024,1))
poppler=r'C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\dependencies\native\poppler\Library\bin\pdftoppm.exe'
subprocess.run([poppler,'-scale-to','500','-png',str(out),'tmp/pdfs/review'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
files=sorted(Path('tmp/pdfs').glob('review-*.png'));sheet=Image.new('RGB',(1000,((len(files)+3)//4)*210),'#ddd');d=ImageDraw.Draw(sheet)
for i,file in enumerate(files):
 im=Image.open(file);im.thumbnail((240,180));x=(i%4)*250+(250-im.width)//2;y=(i//4)*210+20;sheet.paste(im,(x,y));d.text(((i%4)*250+8,(i//4)*210+4),str(i+1),fill='black')
sheet.save('tmp/pdfs/review-sheet.jpg')
