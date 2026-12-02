"""Generate only public synthetic catalog outfits, no personal data. Fail closed."""
import base64, hashlib, io, json, os, subprocess
from pathlib import Path
import requests
from PIL import Image

raise SystemExit("BLOCKED: legacy batch renderer lacks the current independent RGBA, identity and pair quality gates; use the strict server generation pipeline.")

ROOT=Path(__file__).resolve().parents[1]
os.chdir(ROOT)
plans=json.loads(subprocess.check_output(["node","scripts/outfit_plans.cjs"],text=True))
key=os.environ.get("OPENAI_API_KEY","")
if not key:
    print("BLOCKED: OPENAI_API_KEY is not configured in repository secrets. No renders generated.")
    raise SystemExit(0)
headers={"Authorization":"Bearer "+key}
image_model=os.environ.get("IIMIDGE_IMAGE_MODEL")
vision_model=os.environ.get("IIMIDGE_VISION_MODEL")
if not image_model or not vision_model:
    raise SystemExit('Set verified provider model IDs before paid generation')
batch=max(1,min(24,int(os.environ.get('IIMIDGE_BATCH_SIZE','6'))))
folder=ROOT/"model-looks"/"verified"
folder.mkdir(parents=True,exist_ok=True)
manifest=folder/"manifest.json"
try:
    previous=json.loads(manifest.read_text())
except (OSError,ValueError):
    previous=[]
def png(path):
    with Image.open(path) as im:
        im.thumbnail((1200,1600))
        out=io.BytesIO()
        im.convert("RGBA").save(out,"PNG")
        return out.getvalue()
def data_url(b):
    return "data:image/png;base64,"+base64.b64encode(b).decode()
approved=[r for r in previous if r.get('verified') is True and (ROOT/r['image_uri']).is_file()]
new_count=0
for plan in plans:
    signature=hashlib.sha256(plan["source_key"].encode()).hexdigest()[:24]
    old=next((x for x in previous if x.get("source_key")==plan["source_key"] and x.get("verified") is True and (ROOT/x["image_uri"]).is_file()),None)
    if old:
        continue
    if new_count >= batch:
        break
    new_count += 1
    refs=[png(ROOT/x["path"]) for x in plan["items"]]
    description="; ".join(f"{i+1}: {x['name']}" for i,x in enumerate(plan["items"]))
    prompt=("Create a single head-to-toe photorealistic studio photograph of an adult model wearing ALL and ONLY the provided wardrobe reference images. Match visible construction, color, cut, seams, logos, material appearance, hardware and proportions. No unselected garments, belts, jewelry, bags, shoes or accessories. Natural layering, neutral light grey studio. All reference inputs are garments. No collage, no text, no mockup. Selected references: "+description)
    for attempt in range(2):
        try:
            r=requests.post("https://api.openai.com/v1/images/edits",headers=headers,data={"model":image_model,"prompt":prompt,"size":"1024x1536","quality":"high","output_format":"png"},files=[("image[]",(f"ref-{i}.png",b,"image/png")) for i,b in enumerate(refs)],timeout=240)
            r.raise_for_status()
            image=base64.b64decode(r.json()["data"][0]["b64_json"],validate=True)
            with Image.open(io.BytesIO(image)) as im:
                im.load()
                if im.height<=im.width or im.height<1000:
                    raise ValueError("Invalid image dimensions")
            instruction=("The last image is a candidate outfit on a person. Compare every preceding reference to that candidate. Accept only if a single full-body adult model wears every selected garment, visible identifying features match, no added visible clothes or accessories, no collage. Reject if an identifiable garment is missing or substituted. Minor natural occlusion and small changes in existing hardware geometry are acceptable for a full-body outfit only, when the item remains recognizable and major hardware type, placement and color remain unchanged. Document any deviation. Major hardware additions or removals still fail. Return JSON with boolean passed and concise reason; if uncertain return false. References: "+description)
            v=requests.post("https://api.openai.com/v1/chat/completions",headers=headers,json={"model":vision_model,"messages":[{"role":"user","content":[{"type":"text","text":instruction}]+[{"type":"image_url","image_url":{"url":data_url(x)}} for x in refs+[image]]}],"response_format":{"type":"json_object"}},timeout=150)
            v.raise_for_status()
            verdict=json.loads(v.json()["choices"][0]["message"]["content"])
            if verdict.get("passed") is not True:
                print("REJECTED",plan["title"],str(verdict.get("reason",""))[:300])
                continue
            target=folder/(signature+".webp")
            with Image.open(io.BytesIO(image)) as im:
                im.convert("RGB").save(target,"WEBP",quality=90)
            approved.append({"title":plan["title"],"note":plan["note"],"policy_version":plan["policy_version"],"trend_ids":plan["trend_ids"],"review":{"method":"provider_visual_review","reason":str(verdict.get("reason",""))[:500]},"image_uri":target.relative_to(ROOT).as_posix(),"outfit_key":json.dumps(plan["ids"],ensure_ascii=False,separators=(",",":")),"source_key":plan["source_key"],"verified":True,"target":"model","demo":True})
            print("ACCEPTED",plan["title"])
            break
        except requests.HTTPError as e:
            print("Provider HTTP error",e.response.status_code,plan["title"])
            if e.response.status_code in (401,403,404,429):
                break
        except Exception as e:
            print("Generation or review failed",type(e).__name__,plan["title"])
manifest.write_text(json.dumps(approved,ensure_ascii=False,indent=2)+"\n")
print(f"Retained {len(approved)} verified renders; attempted {new_count} new plans")
if any(not any(r.get("source_key")==p["source_key"] for r in approved) for p in plans):
    print("Some outfits remain drafts; not claiming complete generation.")
