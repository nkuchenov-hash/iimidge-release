"""Pixel-based outfit color gate. AI locates material patches; Python measures them."""
from __future__ import annotations

import math
from statistics import median
from PIL import Image, ImageCms

COLOR_GATE_VERSION = 2
# Provisional engineering thresholds, not a calibrated physical color standard.
PASS_DE = 12.0
REVIEW_DE = 18.0
PASS_DL = 10.0
PASS_DC = 9.0

COLOR_LOCATOR_PROMPT = (
    "Locate matching diffuse material midtone patches for every selected garment in its numbered "
    "reference image and in the final outfit image. Return three matched pairs of small rectangular "
    "patches of the same material/color, on separate visible areas where possible. Coordinates are "
    "integers 0..1000 relative to the ENTIRE respective image, x0,y0,x1,y1. Exclude skin, background, "
    "hardware, seams, logos, bright reflections, deep shadows, transparent edges and overlapping garments. "
    "For patterned garments match the same color region; never select a different color to make it match. "
    "If insufficient visible material exists return uncertain with no guessed patches. Independently "
    "describe any visible hue, lightness or saturation mismatch. Do not invent measurements, "
    "do not assume darker material is caused by lighting. A substantial visible change or uncertainty "
    "must be marked fail or uncertain. Use actual pixels, not item names."
)

def locator_schema(ids):
    box = {"type":"array","items":{"type":"integer"}}
    pair = {"type":"object","properties":{"source":box,"render":box},
            "required":["source","render"],"additionalProperties":False}
    item = {"type":"object","properties":{
        "id":{"type":"string","enum":ids},
        "status":{"type":"string","enum":["pass","fail","uncertain"]},
        "patches":{"type":"array","items":pair},
        "observation":{"type":"string"}},
        "required":["id","status","patches","observation"],"additionalProperties":False}
    return {"type":"object","properties":{"items":{"type":"array","items":item}},
            "required":["items"],"additionalProperties":False}

def _srgb_to_lab(rgb):
    def linear(v):
        v=v/255.0
        return v/12.92 if v<=0.04045 else ((v+0.055)/1.055)**2.4
    r,g,b=map(linear,rgb)
    x=(0.4124564*r+0.3575761*g+0.1804375*b)/0.95047
    y=0.2126729*r+0.7151522*g+0.0721750*b
    z=(0.0193339*r+0.1191920*g+0.9503041*b)/1.08883
    def f(t):
        return t**(1/3) if t>216/24389 else (24389/27*t+16)/116
    fx,fy,fz=map(f,(x,y,z))
    return (116*fy-16,500*(fx-fy),200*(fy-fz))

def _read_rgba(path):
    import io
    with Image.open(path) as im:
        rgba=im.convert("RGBA")
        profile=im.info.get("icc_profile")
        if profile:
            rgb=ImageCms.profileToProfile(rgba.convert("RGB"),ImageCms.ImageCmsProfile(io.BytesIO(profile)),
                                         ImageCms.createProfile("sRGB"),outputMode="RGB")
            rgb.putalpha(rgba.getchannel("A"))
            return rgb
        return rgba

def _patch(im, box):
    if not isinstance(box,list) or len(box)!=4 or any(type(v) is not int or not 0<=v<=1000 for v in box):
        raise ValueError("Invalid normalized patch")
    x0,y0,x1,y1=box
    if not (x0<x1 and y0<y1) or (x1-x0)*(y1-y0)>40000:
        raise ValueError("Patch must be a small material region")
    bounds=(round(x0*im.width/1000),round(y0*im.height/1000),
            round(x1*im.width/1000),round(y1*im.height/1000))
    crop=im.crop(bounds)
    if min(crop.size)<6 or crop.width*crop.height<64:
        raise ValueError("Patch has insufficient pixels")
    pixels=list(crop.getdata())
    opaque=[p[:3] for p in pixels if p[3]>=245]
    if len(opaque)<0.98*len(pixels):
        raise ValueError("Patch includes transparent edges")
    lab=[_srgb_to_lab(p) for p in opaque]
    # Median is robust to small fibers, minor highlights and individual pixels.
    center=tuple(median(p[i] for p in lab) for i in range(3))
    spread=median(math.dist(p,center) for p in lab)
    if spread>10:
        raise ValueError("Patch contains mixed colors or excessive shading")
    return center

def _separate(boxes):
    for i,a in enumerate(boxes):
        for b in boxes[:i]:
            if min(a[2],b[2])>max(a[0],b[0]) and min(a[3],b[3])>max(a[1],b[1]):
                return False
    return True

def _classify_patches(patches):
    """Robust consensus; preserve hue and reject large or systematic material changes."""
    de = [p["delta_e76"] for p in patches]
    dl = [p["delta_l"] for p in patches]
    dc = [p["delta_chroma"] for p in patches]
    dab = [math.dist(p["source_lab"][1:], p["render_lab"][1:]) for p in patches]
    ordinary = [e <= PASS_DE and l <= PASS_DL and c <= PASS_DC and ab <= PASS_DC
                for e,l,c,ab in zip(de,dl,dc,dab)]
    if median(de) > REVIEW_DE:
        return "fail", "substantial_median_color_difference"
    if all(ordinary):
        return "pass", "all_patches"
    # A single local fold or shadow must not veto an otherwise consistent material.
    if (sum(ordinary) >= 2 and max(de) <= 15 and max(dl) <= 15
            and max(dc) <= PASS_DC and max(dab) <= PASS_DC):
        return "pass", "bounded_local_lightness_variation"
    # Near-neutral or same-hue material can have a small consistent exposure shift.
    # This is deliberately bounded, not an unrestricted lighting correction.
    if (max(de) <= PASS_DE and max(dl) <= 12 and max(dab) <= 4
            and max(dc) <= 4):
        return "pass", "bounded_same_chromaticity_lightness_variation"
    return "review", "color_difference_requires_review"

def evaluate_colors(locator, ids, reference_paths, render_path):
    rows=locator.get("items") or []
    if len(rows)!=len(ids) or set(r.get("id") for r in rows)!=set(ids) or len(reference_paths)!=len(ids):
        return {"version":COLOR_GATE_VERSION,"passed":False,"items":[],"reasons":["Missing or duplicate garment color evidence"]}
    target=_read_rgba(render_path)
    output=[]
    reasons=[]
    for garment_id,path in zip(ids,reference_paths):
        row=next(r for r in rows if r["id"]==garment_id)
        result={"id":garment_id,"observation":row.get("observation",""),"patches":[]}
        try:
            if row.get("status")!="pass":
                raise ValueError("Visual color review: "+str(row.get("status")))
            if not str(row.get("observation","")).strip():
                raise ValueError("Missing visual color observation")
            pairs=row.get("patches") or []
            if len(pairs)!=3:
                raise ValueError("Exactly three matched material patches required")
            source=_read_rgba(path)
            for pair in pairs:
                a=_patch(source,pair["source"])
                b=_patch(target,pair["render"])
                de=math.dist(a,b)
                dl=abs(a[0]-b[0])
                dc=abs(math.hypot(*a[1:])-math.hypot(*b[1:]))
                result["patches"].append({"source":pair["source"],"render":pair["render"],
                    "source_lab":[round(x,2) for x in a],"render_lab":[round(x,2) for x in b],
                    "delta_e76":round(de,2),"delta_l":round(dl,2),"delta_chroma":round(dc,2)})
            if not _separate([p["source"] for p in pairs]) or not _separate([p["render"] for p in pairs]):
                raise ValueError("Invalid measurement: material patches overlap; resample before color judgment")
            m=result["patches"]
            result["median_delta_e76"]=round(median(p["delta_e76"] for p in m),2)
            result["median_delta_l"]=round(median(p["delta_l"] for p in m),2)
            result["median_delta_ab"]=round(median(math.dist(p["source_lab"][1:],p["render_lab"][1:]) for p in m),2)
            result["status"],result["decision"]=_classify_patches(m)
        except (ValueError,KeyError,TypeError,OSError) as exc:
            result["status"]="review"
            result["reason"]=str(exc)
            result["decision"]="invalid_or_uncertain_evidence"
        if result["status"]!="pass":
            reasons.append(garment_id+": "+result.get("reason",result["status"]+" color difference"))
        output.append(result)
    return {"version":COLOR_GATE_VERSION,"passed":not reasons,"items":output,"reasons":reasons,
            "thresholds":{"pass_delta_e76":PASS_DE,"review_delta_e76":REVIEW_DE,"pass_delta_l":PASS_DL,"pass_delta_chroma":PASS_DC,"local_outlier_max_delta_e76":15,"local_outlier_max_delta_l":15,"same_chromaticity_max_delta_l":12,"same_chromaticity_max_delta_ab":4},
            "method":"sRGB D65 CIELAB, three separate opaque diffuse patches, robust consensus with bounded lightness variation; no unbounded lighting correction"}
