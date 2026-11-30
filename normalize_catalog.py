from pathlib import Path
import json
from PIL import Image,ImageDraw
root=Path("catalog")
out=root/"upright";out.mkdir(exist_ok=True)
# Reviewed contact sheets: reject duplicate, stained, badly crumpled and partial images.
keep={4,8,14,15,17,30,31,35,36,39,41,42,45,46,47,50,52,53,54,89,90,91,96,141,142,156,158,160,161,173,175,176,188,207}
items=[x for x in json.loads((root/"manifest.json").read_text()) if int(x["id"].split("-")[-1]) in keep]
for x in items:
    im=Image.open(root/Path(x["file"]).name).convert("RGBA")
    bbox=im.getchannel("A").point(lambda p:255 if p>30 else 0).getbbox()
    im=im.crop(bbox).transpose(Image.Transpose.ROTATE_90)
    im.thumbnail((560,720),Image.Resampling.LANCZOS)
    canvas=Image.new("RGBA",(640,800))
    canvas.alpha_composite(im,((640-im.width)//2,(800-im.height)//2))
    canvas.save(out/(x["id"]+".webp"),quality=90,method=4)
    x["file"]="catalog/upright/"+x["id"]+".webp"
(out/"manifest.json").write_text(json.dumps(items,ensure_ascii=False,indent=2))
for start in range(0,len(items),20):
    group=items[start:start+20];sheet=Image.new("RGB",(1000,((len(group)+4)//5)*250),"#f3f3f3");draw=ImageDraw.Draw(sheet)
    for i,x in enumerate(group):
        im=Image.open(out/(x["id"]+".webp"));im.thumbnail((188,220));a=(i%5)*200;b=(i//5)*250
        sheet.paste(im,(a+(200-im.width)//2,b),im);draw.text((a+4,b+222),x["id"]+" "+x["type"],fill="#111")
    sheet.save(out/f"review-{start//20+1}.jpg",quality=90)
print(len(items))
