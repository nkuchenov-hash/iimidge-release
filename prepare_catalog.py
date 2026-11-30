import io,json,re,pathlib,collections
import requests
from PIL import Image,ImageOps,ImageDraw
from rembg import new_session,remove
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry
DATASET="chibifire/zenodo-second-hand-fashion-v3"
API="https://datasets-server.huggingface.co"
out=pathlib.Path("catalog");out.mkdir(exist_ok=True)
http=requests.Session()
http.mount("https://",HTTPAdapter(max_retries=Retry(total=2,backoff_factor=1,status_forcelist=[429,500,502,503,504])))
http.headers["User-Agent"]="IIMidgeCatalog/0.5.8 (licensed dataset demo)"
def get(url,**kwargs):
    r=http.get(url,timeout=60,**kwargs);r.raise_for_status();return r
splits=get(API+"/splits",params={"dataset":DATASET}).json()["splits"]
sp=next((x for x in splits if x["split"]=="train"),splits[0])
params={k:sp[k] for k in ("dataset","config","split")}
quotas={"Верх":18,"Низ":12,"Верхняя одежда":8,"Платье / комбинезон":6}
types=[
 (r"\b(t.shirt|tee|top|blouse|shirt|sweater|jumper|pullover|hoodie|sweatshirt|cardigan|polo|knitwear|tank)\b","Верх"),
 (r"\b(trousers|pants|jeans|skirt|shorts|leggings|chinos)\b","Низ"),
 (r"\b(coat|jacket|blazer|outerwear|parka|windbreaker|vest)\b","Верхняя одежда"),
 (r"\b(dress|jumpsuit|overall)\b","Платье / комбинезон")]
names={"t-shirt":"Футболка","shirt":"Рубашка","blouse":"Блуза","sweater":"Свитер","jumper":"Джемпер","cardigan":"Кардиган","hoodie":"Худи","sweatshirt":"Свитшот","top":"Топ","polo":"Поло","jeans":"Джинсы","trousers":"Брюки","pants":"Брюки","skirt":"Юбка","shorts":"Шорты","leggings":"Легинсы","coat":"Пальто","jacket":"Куртка","blazer":"Жакет","dress":"Платье","jumpsuit":"Комбинезон"}
colors={"black":("чёрный","#202020"),"white":("белый","#f1f1f1"),"grey":("серый","#888888"),"gray":("серый","#888888"),"blue":("синий","#405773"),"navy":("тёмно-синий","#26324a"),"beige":("бежевый","#b6a58f"),"brown":("коричневый","#674b39"),"green":("зелёный","#63735a"),"red":("красный","#a43f42"),"pink":("розовый","#c68f9e"),"yellow":("жёлтый","#c5a85e"),"purple":("фиолетовый","#74637e"),"orange":("оранжевый","#c57a46")}
found=[]; counts=collections.Counter(); pool=[]; seen=set()
for offset in range(0,800,100):
    try:
        payload=get(API+"/rows",params={**params,"offset":offset,"length":100}).json()
    except Exception as e:
        print("rows error",offset,e,flush=True);continue
    for row in payload.get("rows",[]):
        d=row["row"];kind=str(d.get("type") or "").lower();cat=str(d.get("category") or "").lower()
        if re.search(r"child|baby|underwear|bra|sock|swim|lingerie",kind+" "+cat):continue
        group=next((g for pat,g in types if re.search(pat,kind)),None)
        if not group:continue
        if d.get("holes") and str(d["holes"]).lower() not in ("no","none","0","false","not applicable","no holes"):continue
        img=d.get("image_front");src=img.get("src") if isinstance(img,dict) else None
        if not src or src in seen:continue
        seen.add(src);pool.append((d,kind,group,src))
    if len(pool)>180:break
print("candidates",len(pool),collections.Counter(x[2] for x in pool),flush=True)
if not pool:raise RuntimeError("No matching dataset photos")
session=new_session("birefnet-general-lite")
errors=[]; unique=collections.Counter()
for d,kind,group,src in pool:
    if counts[group]>=quotas[group] or unique[kind]>=7:continue
    try:
        im=ImageOps.exif_transpose(Image.open(io.BytesIO(get(src).content))).convert("RGB")
        im.thumbnail((1200,1200),Image.Resampling.LANCZOS)
        cut=remove(im,session=session).convert("RGBA");a=cut.getchannel("A")
        bbox=a.point(lambda p:255 if p>60 else 0).getbbox()
        if not bbox or a.getextrema()[0]>30:continue
        x1,y1,x2,y2=bbox
        if (x2-x1)*(y2-y1)<im.width*im.height*.07 or x1<2 or y1<2 or x2>im.width-2 or y2>im.height-2:continue
        cut=cut.crop(bbox);cut.thumbnail((560,720),Image.Resampling.LANCZOS)
        canvas=Image.new("RGBA",(640,800));canvas.alpha_composite(cut,((640-cut.width)//2,(800-cut.height)//2))
        gid="extended-"+str(d.get("garment_id",len(found)))
        if any(x["id"]==gid for x in found):continue
        raw=d.get("colors") or [];raw=raw if isinstance(raw,list) else [raw]
        color,hexcolor=next((colors[str(x).lower()] for x in raw if str(x).lower() in colors),("не указан","#888888"))
        title=next((v for k,v in names.items() if k==kind),{"Верх":"Верх","Низ":"Низ","Верхняя одежда":"Верхняя одежда","Платье / комбинезон":"Платье"}[group])
        canvas.save(out/(gid+".webp"),quality=89,method=4)
        found.append({"id":gid,"name":title,"category":group,"color":color,"hex":hexcolor,"type":kind,"season":str(d.get("season") or ""),"source":"https://doi.org/10.5281/zenodo.13788681","file":"catalog/"+gid+".webp"})
        counts[group]+=1;unique[kind]+=1
        print("processed",len(found),group,kind,flush=True)
        if all(counts[k]>=v for k,v in quotas.items()):break
    except Exception as e:errors.append(str(e));print("image failed",str(e)[:250],flush=True)
(out/"manifest.json").write_text(json.dumps(found,ensure_ascii=False,indent=2))
(out/"report.json").write_text(json.dumps({"count":len(found),"categories":dict(counts),"errors":errors[:20]},ensure_ascii=False,indent=2))
(out/"CREDITS.md").write_text("Garment photos: Farrukh Nauman, RISE Research Institutes of Sweden AB, Wargön Innovation AB, Myrorna AB. Clothing Dataset for Second-Hand Fashion, v3 (2024). https://doi.org/10.5281/zenodo.13788681 . CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ . Repack: https://huggingface.co/datasets/chibifire/zenodo-second-hand-fashion-v3 . Modifications: segmentation, crop, resizing and transparent WebP. No original comments, brand-label photos or personal data imported.\n")
if not found:raise RuntimeError("No accepted photos")
for start in range(0,len(found),20):
    group=found[start:start+20];sheet=Image.new("RGB",(1000,((len(group)+4)//5)*250),"#f3f3f3");draw=ImageDraw.Draw(sheet)
    for i,item in enumerate(group):
        im=Image.open(out/pathlib.Path(item["file"]).name);im.thumbnail((188,220));x=(i%5)*200;y=(i//5)*250
        sheet.paste(im,(x+(200-im.width)//2,y),im);draw.text((x+4,y+222),item["type"][:23],fill="#111")
    sheet.save(out/f"review-{start//20+1}.jpg",quality=90)
print("DONE",len(found),dict(counts),flush=True)
