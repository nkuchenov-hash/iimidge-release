import json, hashlib, subprocess
from pathlib import Path
from outfit_color import evaluate_colors

root=Path("model-looks/color-review")
for path in sorted((root/"requests").glob("*.json")):
    request=json.loads(path.read_text())
    output=root/"reports"/path.name
    if output.exists():
        continue
    for p, sha in zip(request["reference_paths"],request["reference_blob_shas"]):
        actual=subprocess.check_output(["git","hash-object",p],text=True).strip()
        if sha!=actual:
            raise ValueError(f"Reference revision mismatch: {p}")
    candidate=Path(request["image_path"])
    if hashlib.sha256(candidate.read_bytes()).hexdigest()!=request["image_sha256"]:
        raise ValueError("Candidate checksum mismatch")
    result=evaluate_colors(request["locator"],request["reference_ids"],[Path(p) for p in request["reference_paths"]],candidate)
    result.update(job_id=request["job_id"],source_key=request["source_key"],image_sha256=request["image_sha256"])
    output.parent.mkdir(parents=True,exist_ok=True)
    output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
    print(json.dumps(result,ensure_ascii=False))
