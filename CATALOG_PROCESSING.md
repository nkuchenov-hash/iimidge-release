# Catalog photo processing v1.0

## Permanent source library
Wardrobe > Uploaded retains ALL original photos and stable IDs, including processed ones.
Show original image, processing status and link to catalog item. Separate total/processed/pending counts.
Processing never deletes, hides, overwrites or replaces a source. Deleting a catalog item preserves its original.
Explicit deletion is separate; protect original while a linked catalog item exists.
Keep derivative versions and provenance separate.

## Generation contract
Edit the supplied original, never substitute a generic or similar product. Produce premium realistic studio ecommerce photography of exactly the same item. Preserve actual silhouette, proportions, color, visible material, pattern, stitching, logos, hardware, number of parts and wear. Remove room, person, hanger and background, including interior gaps. Correct white balance, uneven lighting and perspective conservatively. Improve clarity without hallucinating detail. Use soft even studio lighting and natural volume. Clothing upright on an invisible mannequin; footwear actual pair if evidenced; bags and accessories standalone product photography in source-supported frontal or three-quarter view. Center the complete item with comfortable consistent margins. No text, props, invented details or heavy cast shadows. Output high-resolution transparent foreground for outfit compositing; catalog UI displays it on uniform light gray. If source evidence is ambiguous, preserve only supported details.

## Verification contract
Compare image 1 original and image 2 derived asset. Approve only if exact same item is evidenced: silhouette, proportions, color, material appearance, pattern, seams, logos, hardware, count and wear agree. Reject invented details, missing parts, clipped edges, background remnants, artifacts, blur, poor light or uncertain identity. Result must be complete, naturally posed and premium catalog quality. Any uncertainty means reject and request review or better source. Return approved=true and empty reasons only if every criterion passes.

Generate at high quality, 1024 px or more; preserve high-resolution master separately from thumbnails.
Maintain consistent category-specific scale. Neutral light-gray display and subtle contact shadow where appropriate;
transparent foreground for composing outfits. No invented material, size or brand metadata.
A beautiful reconstruction of a similar item is not an approved photo. Manual polygon cutouts are not final-quality output.
The generated sneakers and bag examples are aesthetic references, not verified source-matched edits.

## Implementation
Browser retains processed original photos. Server uses the versioned prompt and vision comparison before setting
background_removed=true. Rejected/failed candidates do not become verified assets. Live provider integration
requires configured credentials. Server-backed upload library and native queue remain separate work.

## v1.1 — transparent reusable catalog asset
A studio photograph with an opaque backdrop is not a valid catalog asset. True RGBA transparency is required, including handle holes and other openings; no external shadows, painted backgrounds, fringe or clipping. Normalize the foreground bounding box (not the input canvas) to a transparent 1080 × 1440 (3:4) canvas, centered, proportional, occupying 84% of the limiting dimension; keep the remaining axis naturally proportioned. UI provides the single background, #f3f3f3, and any optional shadow separately. Check the same image on light and dark backgrounds and in the actual catalog. The two demo illustrations are normalized transparent WebP examples; they are not certified identity-preserving edits of the raw photos. Original and prior revisions remain stored separately.

## v1.2 — independent studio lighting in the catalog
- Keep the 1080 × 1440 RGBA master unchanged. No external/contact/cast shadow or backdrop in the file; intrinsic material shading is allowed.
- Wardrobe cards alone add procedural presentation shadows. Footwear and bags: a soft contact ellipse anchored to the detected lower alpha contour, plus a subtle silhouette shadow. Hanging garments and other categories: a diffuse silhouette shadow, no artificial floor. The foreground remains above the shadow and all transparent gaps remain transparent in the master.
- Compute normalized geometry once per asset/category from a small 108 × 144 alpha sample. Derive position and width from the lower foreground band, ignoring edge outliers; do not assume the item sits at the bottom of the card. Responsive scaling uses percentages, cached results; no animation, polling or per-frame image processing.
- If the alpha image is unavailable, opaque, or clipped, skip the effect rather than invent a ground plane. The rendering effect is never persisted into the asset.
- Uploaded originals, outfit composition, virtual try-on inputs and image export receive no catalog shadow. Outfit/try-on lighting belongs to the final scene. The demo studio images remain unverified reconstructions, not approved identity-preserving edits.

## v1.3 — optical presentation refinement
Use two soft shadow passes following the lower alpha contour, not a detached generic ellipse. Scale footwear optically to 91% of available width (limited by height and a 1.15x cap) and shift it slightly down. Bags retain 84% target width and natural proportions. A restrained continuous studio background gradient belongs to the UI only. Masters, original uploads and outfit assets are unchanged.

## v1.4 — clean neutral studio presentation
Replace heavy contour shadows and radial card gradients with a uniform neutral #f3f3f3 field and restrained neutral-gray contact occlusion. Ground-contact segments only: no outline or halo, no dark cast shadow. Shadow passes use 0.14/0.19 opacity with soft blur. Hanging garments use a very faint silhouette shadow. Do not modify the RGBA master, framing or source library. Prefer no shadow to visually dirty or detached shadows.

## Additional demo batch (0.6.16)
Four source-linked studio previews (T-shirt, striped shirt, cardigan, jeans) are normalized to 1080 × 1440 transparent WebP at 84% bounding-box fit, with the largest connected alpha component retained and detached specks removed. These are illustrative reconstructions, not verified source-matched edits: their original uploads remain in needs_review, not approved. No source bytes are changed. Demo migration is idempotent and preserves personal wardrobes.

## v1.5 — fidelity gate
Visual quality and identity fidelity are independent checks. The final normalized asset is compared to the original. Every identity and visual criterion must pass; uncertain/missing checks fail closed. Store status, rule version, method, per-criterion verdicts, reasons and review time. Server-owned review is bound to the exact original/processed URI pair, never accepted from arbitrary client JSON. Real AI recommendations and try-on require verified current-policy assets; manual identity confirmation requires all checklist items and a previously passed visual gate. Original files and review records are retained. The six demo images are unverified, labeled accordingly, and available only for explicit demo compositions. Wear history and storage remain available for unverified items; analytics distinguish verified vs unverified. A new asset or old policy requires review. Automated verification is evidence-based, not a guarantee of invisible details.
Server browser includes a manual side-by-side checklist for candidates whose visual checks passed. Source list is exposed by /garments/uploads; local demo remains isolated.

## v1.6 — pragmatic tolerance and automatic corrections
Up to two independently documented minor findings are allowed, only for negligible fold/drape, lighting, texture rendering, seam-position or studio-presentation differences. No waiver for changed pattern, hardware, number of pieces/details, invented details, missing source evidence, transparency, clipping, halo, sharpness or external shadows. A changed cut, actual hue or material is a blocking failure even within a minor-eligible criterion. The model's judgment is not measurement or a guarantee. A clean v1.5 all-pass review remains valid.
Generate, normalize, compare against original, feed blocking reasons and prior candidate back into the editor; at most three attempts (including initial). Stop early if source evidence is insufficient. Retain attempt records and candidate/master references; return the best reviewed draft if none pass, never call it verified. Explicit user feedback can initiate a new bounded cycle via POST /garments/{id}/reprocess. A failed correction preserves an already verified asset. Original is authoritative; feedback cannot authorize invented features. No live provider execution in the offline demo.

## Demo batch 0.6.19
Ten provisional source-linked studio reconstructions derived from a shared generation sheet. Output canvas 1080 x 1440, native foreground only 209–329 x 356–522 pixels, upscaled for display. Not compliant with native detail requirements; all remain needs_review, with explicit per-item limitations. No real verification or live server retry claimed. All source photos remain intact.

## Demo batch 0.6.20
One separate 1086 × 1448 generated image of gray lounge trousers, normalized to transparent 1080 × 1440 at 84% fit. Source-linked preview, not a verified identity review. Other generation responses were unrelated UI mockups and were rejected. Remaining original uploads unchanged.

## Demo batch 0.6.21
All remaining 14 originals are linked to wardrobe records: seven approximate manually traced source-pixel SVG cutouts (not normalized raster masters or studio renders), seven original-only cards for cropped/occluded photos. These fallback records are excluded from demo outfit selection, and none are verified. No missing detail is synthesized. Full v1.6 generation and review remains pending.

## Mandatory admission gate (0.6.22)
Only verified v1.6 items enter the active wardrobe. No demo or original-photo fallback; no upscaling small crops. Existing invalid cards and dependent looks are archived, original photographs returned to uploads. Server create/update reject unverified assets; retry upload runs the original through the entire process and creates a wardrobe record only on pass. Previous drafts are never treated as identity evidence.

## 0.6.23 — Individual re-review
Three previously individually generated full-resolution assets accepted after manual visible-image comparison and alpha/canvas/native-resolution checks. Each review is tied to exact source and output Git blob hashes and documents permitted minor differences. No automatic provider execution is claimed. Shared-sheet low-resolution assets and approximate masks remain excluded.

## 0.6.24
Black turtleneck regenerated individually, native alpha foreground 993 × 1406, no upscaling; normalized and manually compared against the original. Four accepted demo items total. The older shared-sheet turtleneck remains excluded.

## 0.6.25
Three individually generated garments accepted after comparison with originals and native alpha foreground normalization without upscaling. Seven accepted total. Other candidates rejected for visible differences; no automatic provider run claimed.

## 0.6.26
Individual white blouse generation normalized without upscaling; manual review. Eight admitted items total.

## 0.6.27
Individual red hoodie generation normalized without upscaling; manual review. Nine admitted items total.

## 0.6.28
Individual taupe beanie generated from restored source, normalized without upscaling and manually compared on light and dark backgrounds. Ten accepted items total.

## 0.6.29
Six separate full-resolution generated assets admitted after manual source-pair comparison, technical transparency/canvas/native-resolution checks and light/dark presentation review: striped shirt, beige cardigan, cream sweater, black trench, black trousers and slipdress. Sixteen accepted items total. Navy blazer not admitted: detailed ornament on generated buttons not verifiable from source. Provider-side reference binding is not independently verified. Existing accepted entries unchanged.

## 0.6.30
Earlier individual cream mitten-pair candidate normalized and manually compared; admitted with two documented minor presentation/texture findings. Seventeen accepted items total. Prior candidate rejections and three failed cap-generation attempts documented in browser catalog/review/batch-v30-rejections.json. Existing accepted entries unchanged. Provider reference binding not independently verified.

## Generation isolation and composition gate (v1.6 implementation clarification)
This section supersedes the earlier instruction to pass the prior candidate back to the editor. Each catalog edit request contains exactly one original photograph and the isolated generation prompt below. Retries use the original and textual correction findings only, never previous images, other products or catalog UI. The provider wrapper rejects zero or multiple references for catalog edits. A separate fail-closed vision check compares the raw generated image against the original before normalization (one evidenced product group, one view, no layout/text, no unrelated objects). Matching pairs/sets are allowed only if evidenced. Failed/uncertain/missing checks prevent normalization and admission, are recorded with raw master references and reasons, and count toward the existing three-attempt cap. After composition passes, deterministic normalization and all sixteen existing v1.6 checks remain mandatory; existing accepted records and policy version remain unchanged. Vision is probabilistic: this is an admission safeguard, not a guarantee that a generator cannot produce a collage. Offline ChatGPT manual generation is a separate path and cannot claim live provider validation.

### Isolated generation prompt

The sole canonical generation prompt is `CATALOG_PROMPT` in `backend/app/services/catalog_policy.py`. Do not reuse older embedded copies. Current text:

Edit ONLY the supplied original photograph. The original is the sole identity reference. Generate exactly ONE isolated product photograph of exactly the same item, in ONE view on a single canvas. For footwear or matching accessories, preserve the original pair or set only when evidenced by the source; never add a second item, duplicate, or alternative view. Preserve actual silhouette, cut, proportions, lengths, width, fit, color, visible material, fabric texture, pattern, stitching, seams, logos, hardware, number and placement of parts, and visible wear. Do not invent, remove, redesign, or replace details. Remove the room, person, hanger, props and background, including interior gaps. Correct white balance, uneven lighting and perspective conservatively without changing actual hue, material or geometry. Improve clarity without hallucinating detail. Use soft even studio lighting and natural volume. Clothing upright on an invisible mannequin; footwear, bags and accessories in a natural single product view. Camera angle, left/right viewing direction, pose, folds and arrangement may differ from the source; choose a clear studio view that preserves identity and does not invent hidden construction. Preserve handle and strap counts, cross-section (rounded tubular versus flat), thickness, curvature, length, attachment points, rings, clasps, zippers, pocket types and other important construction details. Never convert rounded tubular handles into flat straps or vice versa. Show the complete item with clean margins; never clip any part. Preserve open spaces, including between handles. Output a high-resolution photograph with an actual transparent RGBA alpha channel, not a painted white, gray, checkerboard or black background. Preserve intrinsic material shading; no external cast or contact shadows, fringe, halos or detached specks. No collage, grid, multiple views, additional objects, text, graphics, interface, labels, or decorative composition. If source evidence is ambiguous, preserve only supported details; never guess hidden construction.

## v1.6 clarification — visual likeness, not viewpoint matching (2026-12-01)
The target is approximately 95% visual likeness as a qualitative judgment, not a claimed numerical image-similarity measurement. Camera angle, left/right viewing direction, pose, natural fold/drape and arrangement alone are PASS when the same item's construction and identity remain evident. Compare intrinsic proportions rather than projected outlines. Permit small lighting-related shade/texture differences; retain all critical identity and technical gates, four composition checks, sixteen existing criteria and at most two residual minor findings. Never waive actual color/material/cut changes, added or missing important hardware, handles, straps, attachment points, pockets, closure types or distinctive design features. Example: a cap may face either direction; a bag with two handles must retain two handles and their attachment construction. Do not infer hidden hardware; request evidence if essential details are genuinely unknowable. For manual batch processing, prioritize the current item: review, identify concrete defect, refine the item-specific instructions, retry from the original, re-review and publish before selecting the next item. After the three-attempt technical cycle, an explicit corrective feedback or revised item-specific instruction can start a fresh bounded cycle on the same item. Persistent tool failure or insufficient source evidence must be recorded, not silently counted as accepted. Retain the current item across scheduled runs; no unlimited tight retry loop. Existing accepted records remain unchanged. No server/API deployment is required for the manual ChatGPT workflow.

## 0.6.31
Brown bag individually generated in a new corrective cycle with explicit two-handle and ring-attachment preservation, normalized and manually compared on light/dark fields. Two minor findings (projected handle length and lighting-related brown shade). Eighteen accepted items total. Viewpoint alone is not a failure; the ~95% likeness target is qualitative, not a measured similarity score. All 20 checks retained. No server/API run claimed.

## 0.6.32 — brown bag admission withdrawn
User identified a critical design mismatch: original has two rounded tubular handles, generated asset has flat straps. A handle's cross-section, thickness, silhouette, geometry, attachment and number are identity-critical. Approximate 95% likeness cannot waive a distinctive construction feature. Reject the exact v31 asset, return its source to pending, archive the invalid card in already persisted demo states, and retain original and rejected asset for audit. All other 17 accepted items remain unchanged. Current priority is to regenerate this same bag, preserving two rounded tubular handles, not flat straps.

## Manual ChatGPT generation transport diagnostic (2026-12-01)
Canonical generation instructions are CATALOG_PROMPT in backend/app/services/catalog_policy.py; the preceding copy mirrors the current implementation. The planning/reporting context is NOT a generation prompt. For each attempt open and verify exactly one original file against the release blob SHA, and request only one product photograph with the canonical prompt and item-specific visible construction details. Do not include batch goals, progress, dashboards, review labels, comparison images or other products in the image-generation request. Record the original SHA, requested reference identifier when available, returned generation ID, raw output SHA and objective review findings separately. An opened file or requested reference is not proof of provider-side reference consumption. The native ChatGPT tool does not expose a verifiable source receipt or executed prompt in observed responses. A control on the cap returned a multi-item QA dashboard about a bag with fabricated approval/progress instead of the requested cap: this is a transport/task-context failure before quality assessment, not an accepted asset. Do not retry unchanged calls indefinitely; diagnose the delivery stage and use a materially different available source-only invocation, then resume quality correction. Retain all admission criteria, existing records, originals and pending items; never weaken identity rules to compensate for transport failures. No external API or server deployment.

## Manual ChatGPT execution diagnosis — 2026-12-01
Before generation, inspect one original and write an item-specific identity checklist (construction, shape, distinctive hardware geometry and handedness, material, hue, count and placement). A generic category description is insufficient. Use one original and generation instructions only; never ask for a review, progress dashboard, comparison or batch layout inside an image request. Keep reporting separate. Treat an unrelated item, duplicate/group collage or infographic as an input/output routing failure (not a normal visual defect); do not feed such output back or attempt to repair it with product-detail corrections. A same-category result that changes a critical feature is instead an identity failure; correct the specific feature against the original. Record requested source, source Git SHA, raw generation identifier and raw SHA when available. A requested reference is not proof of actual model-side binding; absence of telemetry does not establish a root cause. Do not mark the transport as fixed until it is independently demonstrated. Repeated routing failures require a genuinely different available input route, not unchanged retries. After a bounded diagnostic cycle continue other pending sources if a different test is meaningful, preserving the failed item for later. All existing quality gates remain mandatory.

Example 22: original black loafers have a mirrored pair of slender gold bars with open C-shaped fittings on the inward sides, tan lining, low black soles and black smooth leather. Preserve the mirrored asymmetrical hardware, not two identical closed rings. This is a blocking construction criterion, not a viewpoint difference.

## 0.6.33
Admitted a previously individually generated black cap after manual re-review under viewpoint tolerance. Two minor findings: cool charcoal shade and slight brim-curvature presentation difference. Source and raw/normalized file SHA recorded. Source binding telemetry remains unconfirmed; no automated provider review claimed. Eighteen accepted items total; revoked bag remains pending.

## 0.6.34
Brown bag regenerated and manually admitted after comparing real source and normalized asset. User clarified that rings pass directly into the body, without added leather tabs, and handle overlap in a single view is allowed. Preserve attachment type, not just ring count. The current candidate has rounded tubular handles and no added tabs; hidden rear attachments are not independently established. Two minor findings: lighting-related shade and texture. All 20 checks retained. Nineteen accepted items. Revoked v31 asset stays revoked. Exact model-side source binding remains unavailable.

## 0.6.35 — distinguish lack of visibility from a proven construction mismatch
The first denim-jacket candidate was unnecessarily rejected because a lower side pocket opening was not clearly legible. User explicitly confirmed the first variant as ideal. Assess intrinsic identity using visible evidence: a secondary detail becoming less legible through pose, overlap or lighting is not proof of removal. Document negligible visibility differences under the relevant existing presentation/seam criterion; a demonstrably missing/added pocket, changed closure, hardware, cut or distinctive feature remains blocking. Do not invent hidden details or claim proof of hidden construction. Ambiguity about an essential identity feature still blocks admission. Two minor findings maximum and all four composition and sixteen quality checks remain mandatory. First denim jacket candidate manually re-reviewed, normalized and admitted; 20 accepted items. No live model reference binding claimed. Prior catalog entries unchanged.

## 0.6.36
Earlier individually generated navy blazer and olive puffer re-reviewed under the clarified secondary-detail visibility principle. The blazer retains two round gold buttons, notch lapels and pockets; their exact microscopic relief is not established by the original. The puffer retains hood, quilting, central zip and side pocket openings; hidden cuff finishing is not established. One documented minor appearance finding per item. Native RGBA normalized without upscaling, source/raw/master blob hashes recorded, light/dark visual comparison performed. Twenty-two accepted items. No live provider-side source binding or automated vision review claimed. Existing records unchanged.

## 0.6.37
Re-reviewed earlier individual khaki parka candidate: enlarged original shows six visible snaps, matching hood, drawstrings, chest zip, lower flap/zip pocket and side silhouette. One minor texture/presentation finding. Hidden far side not verified. Native RGBA normalized without upscaling; all 20 checks manually assessed, source/raw/master SHA recorded. Twenty-three accepted items. No live provider-side source binding claimed. Prior accepted items unchanged.

## 0.6.38
Earlier individually generated white sneakers candidate manually re-reviewed against actual source. Matching pair, toe-cap seams, panels, lacing, collar and sole. Fine side perforations visible in enlarged source, exact micro-pattern/count not established. Two minor findings: less pronounced toe wear and neutral-lighting shade. Native RGBA normalized without upscaling; source/raw/master SHA recorded. Twenty-four accepted items; no live provider-side source binding claimed. Prior accepted items unchanged.

## 0.6.39
Earlier individually generated brown leather jacket manually re-reviewed. Enlarged original confirms a visible cuff snap; matching collar, chest seam, zipper, welt pocket and hem construction. Hidden regions not independently established. One minor texture/presentation finding. Native RGBA normalized without upscaling; source/raw/master SHA recorded. Twenty-five accepted items; no live provider-side source binding claimed. Prior accepted items unchanged.
