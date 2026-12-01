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

## v1.1
True RGBA transparency, no baked background or external shadow; clean holes, no halos or clipping. Normalize the subject bounding box into 1080 × 1440 at 84% of limiting dimension, centered and proportional. UI owns background #f3f3f3. Demo assets are unverified identity illustrations; originals retained.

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

## v1.6
Up to two documented negligible differences in presentation may pass. Critical identity and technical defects cannot pass. Server retries at most three times and accepts user correction requests; offline demo shows the limitation and does not fabricate review results. Existing fully verified v1.5 assets remain valid.

## Demo batch 0.6.19
Ten provisional source-linked studio reconstructions derived from a shared generation sheet. Output canvas 1080 x 1440, native foreground only 209–329 x 356–522 pixels, upscaled for display. Not compliant with native detail requirements; all remain needs_review, with explicit per-item limitations. No real verification or live server retry claimed. All source photos remain intact.

## Demo batch 0.6.20
One separate 1086 × 1448 generated image of gray lounge trousers, normalized to transparent 1080 × 1440 at 84% fit. Source-linked preview, not a verified identity review. Other generation responses were unrelated UI mockups and were rejected. Remaining original uploads unchanged.

## Demo batch 0.6.21
All remaining 14 originals are linked to wardrobe records: seven approximate manually traced source-pixel SVG cutouts (not normalized raster masters or studio renders), seven original-only cards for cropped/occluded photos. These fallback records are excluded from demo outfit selection, and none are verified. No missing detail is synthesized. Full v1.6 generation and review remains pending.

## Mandatory admission gate (0.6.22)
Only verified assets under the accepted catalog policy may enter wardrobe records or outfit inputs. No demo exceptions, no draft cards in wardrobe, no original-photo or manually traced fallback admission. Existing rejected cards are removed from active wardrobe, archived for recovery, and originals returned to the upload queue. No previous seed migrations run on a fresh install. All 31 original demo photos preserved; no verified claims.

Admission requires v1.6; old rule versions are not grandfathered. Original-photo and draft archives cannot feed wardrobe or looks.

## 0.6.23 — Individual re-review
Three previously individually generated full-resolution assets accepted after manual visible-image comparison and alpha/canvas/native-resolution checks. Each review is tied to exact source and output Git blob hashes and documents permitted minor differences. No automatic provider execution is claimed. Shared-sheet low-resolution assets and approximate masks remain excluded. See catalog/review/manual-review-v23.json.

## 0.6.24
Black turtleneck regenerated individually, native alpha foreground 993 × 1406, no upscaling; normalized and manually compared against the original. Four accepted demo items total. The older shared-sheet turtleneck remains excluded.

## 0.6.25
Three individually generated garments accepted after comparison with originals and native alpha foreground normalization without upscaling. Seven accepted total. Other candidates rejected for visible differences; no automatic provider run claimed.

## 0.6.26
Individual white blouse generation normalized without upscaling, alpha and visual comparison reviewed manually; eight admitted items. An unrelated UI generation was rejected, not included.

## 0.6.27
Individual red hoodie generation, normalized from 1077 × 1427 native foreground without upscaling; manual review. Nine admitted items total.

## 0.6.28
Individual taupe beanie generated from restored source, normalized without upscaling and manually compared on light and dark backgrounds. Ten accepted items total.

## 0.6.29
Six separate full-resolution generated assets admitted after manual source-pair comparison, technical transparency/canvas/native-resolution checks and light/dark presentation review: striped shirt, beige cardigan, cream sweater, black trench, black trousers and slipdress. Sixteen accepted items total. Navy blazer not admitted: detailed ornament on generated buttons not verifiable from source. Provider-side reference binding is not independently verified. Existing accepted entries unchanged.

## 0.6.30
Earlier individual cream mitten-pair candidate normalized and manually compared; admitted with two documented minor presentation/texture findings. Seventeen accepted items total. Prior candidate rejections and three failed cap-generation attempts documented in catalog/review/batch-v30-rejections.json. Existing accepted entries unchanged. Provider reference binding not independently verified.
