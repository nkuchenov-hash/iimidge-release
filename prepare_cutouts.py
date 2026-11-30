import io, json, pathlib
import requests
from PIL import Image, ImageOps, ImageDraw
from rembg import new_session, remove

photos=json.loads(pathlib.Path("photo_sources.json").read_text())
out=pathlib.Path("cutouts"); out.mkdir(exist_ok=True)
session=new_session("birefnet-general-lite")
sheet=Image.new("RGB",(960,840),"#f3f3f3")
draw=ImageDraw.Draw(sheet)
for i,(name,meta) in enumerate(photos.items()):
    res=requests.get(meta["url"],headers={"User-Agent":"IIMidgeCatalog/0.5.7 (catalog photo processing; contact via repository)"},timeout=45)
    res.raise_for_status()
    im=ImageOps.exif_transpose(Image.open(io.BytesIO(res.content))).convert("RGB")
    im.thumbnail((1400,1400),Image.Resampling.LANCZOS)
    cut=remove(im,session=session).convert("RGBA")
    a=cut.getchannel("A")
    bounds=a.point(lambda p:255 if p>30 else 0).getbbox()
    if not bounds or a.getextrema()[0]>30:
        raise RuntimeError(f"No valid transparent foreground: {name}")
    cut=cut.crop(bounds)
    cut.thumbnail((570,760),Image.Resampling.LANCZOS)
    canvas=Image.new("RGBA",(640,800))
    canvas.alpha_composite(cut,((640-cut.width)//2,(800-cut.height)//2))
    canvas.save(out/f"{name}.webp",quality=90,method=6)
    thumb=canvas.copy();thumb.thumbnail((224,245))
    x=(i%4)*240;y=(i//4)*280
    sheet.paste(thumb,(x+(240-thumb.width)//2,y),thumb)
    draw.text((x+10,y+249),name,fill="#111")
    print(name,canvas.size,bounds,flush=True)
sheet.save(out/"contact-sheet.jpg",quality=90)
