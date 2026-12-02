'use strict';
const STYLE_POLICY={
  "version": "2.1.0",
  "updated": "2026-12-02",
  "status": "editorial heuristics; not validated by professional panel",
  "sources": {
    "fit": "https://fashionhistory.fitnyc.edu/dictionary/",
    "formality": "https://www.permanentstyle.com/2017/05/seven-levels-of-formality.html",
    "vogue": "https://www.vogue.com/article/fall-winter-2026-fashion-trends",
    "elle": "https://www.elle.com/fashion/shopping/a70408855/how-to-layering-clothes-tips/",
    "gq": "https://www.gq.com/story/ultimate-wardrobe-fall-winter-2026-edition",
    "bazaar": "https://www.harpersbazaar.com/fashion/fashion-week/a70735627/fall-2026-runway-trends/"
  },
  "rules": [
    {"id":"appearance.01","domain":"color","text":"Оценивать палитру портретной зоны с учётом подтверждённых оттенков волос, кожи и глаз. Цвет волос сам по себе не определяет цветотип.","kind":"heuristic","source_ids":[]},
    {"id":"appearance.02","domain":"color","text":"Мягкий, средний или выраженный контраст подбирается с учётом контраста внешности и предпочтения пользователя; это мягкая рекомендация, не запрет.","kind":"heuristic","source_ids":[]},
    {"id":"appearance.03","domain":"color","text":"Тёплые, холодные и нейтральные оттенки оцениваются отдельно; не выводить подтон кожи из волос или пола. Неизвестные свойства не штрафуются.","kind":"heuristic","source_ids":[]},
    {"id":"appearance.04","domain":"color","text":"При изменении цвета волос, референса или подтверждённой палитры пересчитывать рейтинг, не меняя состав сохранённых луков автоматически.","kind":"heuristic","source_ids":[]},
    {
      "id": "color.01",
      "domain": "color",
      "text": "Цветовая температура и насыщенность оцениваются отдельно; название цвета не гарантирует точное совпадение.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "color.02",
      "domain": "color",
      "text": "Монохром: вариации светлоты и фактуры вместо обязательного точного совпадения.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "color.03",
      "domain": "color",
      "text": "Родственные цвета создают плавный переход; контраст допустим, если поддержан нейтральной основой или повтором.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "color.04",
      "domain": "color",
      "text": "Не вводить абсолютные запреты на чёрный с коричневым или синим.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "color.05",
      "domain": "color",
      "text": "Учитывать распределение цвета по площади, а не только число оттенков.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "shape.01",
      "domain": "shape",
      "text": "Баланс объёма верха и низа, длины слоёв и визуального веса обуви.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "shape.02",
      "domain": "shape",
      "text": "Широкий верх и широкий низ допустимы при намеренном силуэте; не объявлять это ошибкой без примерки.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "shape.03",
      "domain": "shape",
      "text": "Сравнивать длину жакета с линией талии и подолом, учитывая фактическую посадку.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "shape.04",
      "domain": "shape",
      "text": "Не делать вывод о типе фигуры по имени, полу или одной фотографии.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "texture.01",
      "domain": "texture",
      "text": "Контраст гладкого и рельефного, матового и блестящего может создать глубину.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "texture.02",
      "domain": "texture",
      "text": "Не выдавать визуально похожую поверхность за подтверждённый состав ткани.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "texture.03",
      "domain": "texture",
      "text": "Сохранять физическую совместимость толщины слоёв и свободу движения.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "formality.01",
      "domain": "formality",
      "text": "Различать спортивный, повседневный, smart casual, деловой и вечерний контекст.",
      "kind": "heuristic",
      "source_ids": [
        "formality"
      ]
    },
    {
      "id": "formality.02",
      "domain": "formality",
      "text": "Формальность определяется всем комплектом, в особенности обувью и верхним слоем.",
      "kind": "heuristic",
      "source_ids": [
        "formality"
      ]
    },
    {
      "id": "formality.03",
      "domain": "formality",
      "text": "Смешивать формальность намеренно, но не подменять строгий дресс-код.",
      "kind": "heuristic",
      "source_ids": [
        "formality"
      ]
    },
    {
      "id": "formality.04",
      "domain": "formality",
      "text": "Black tie, white tie и униформу проверять отдельно; не заявлять соответствие без подтверждения.",
      "kind": "heuristic",
      "source_ids": [
        "formality"
      ]
    },
    {
      "id": "layer.01",
      "domain": "layer",
      "text": "Слой у тела, промежуточный и внешний слой должны иметь естественный порядок.",
      "kind": "heuristic",
      "source_ids": [
        "vogue",
        "elle",
        "gq"
      ]
    },
    {
      "id": "layer.02",
      "domain": "layer",
      "text": "Открытый кардиган требует базового верха; не добавлять невидимую вещь ради количества.",
      "kind": "heuristic",
      "source_ids": [
        "vogue",
        "elle",
        "gq"
      ]
    },
    {
      "id": "layer.03",
      "domain": "layer",
      "text": "Верхняя одежда должна вмещать предыдущие слои; неизвестную посадку отмечать.",
      "kind": "heuristic",
      "source_ids": [
        "vogue",
        "elle",
        "gq"
      ]
    },
    {
      "id": "layer.04",
      "domain": "layer",
      "text": "Учитывать помещение, улицу, температуру, ветер и осадки; отделять теплоизоляцию от эстетики.",
      "kind": "heuristic",
      "source_ids": [
        "vogue",
        "elle",
        "gq"
      ]
    },
    {
      "id": "pattern.01",
      "domain": "pattern",
      "text": "Один доминирующий рисунок проще сочетать; два допустимы при различии масштаба и общей палитре.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "pattern.02",
      "domain": "pattern",
      "text": "Не выводить наличие принта только из цвета.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "pattern.03",
      "domain": "pattern",
      "text": "Сохранять направление, масштаб и расположение рисунка при визуализации.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "accessory.01",
      "domain": "accessory",
      "text": "Сумка, обувь и аксессуары должны поддерживать назначение образа.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "accessory.02",
      "domain": "accessory",
      "text": "Не требовать совпадения металла или кожи во всех деталях.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "accessory.03",
      "domain": "accessory",
      "text": "Не добавлять ремень, украшения, очки и сумку, отсутствующие в выбранном комплекте.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "capsule.01",
      "domain": "capsule",
      "text": "Сначала использовать имеющиеся вещи и различать необходимый пробел от необязательного дополнения.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "capsule.02",
      "domain": "capsule",
      "text": "Пользу покупки измерять числом новых допустимых сочетаний на одинаковых условиях.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "capsule.03",
      "domain": "capsule",
      "text": "Различать дубли и вариации одного образа; не увеличивать число луков заменой одной мелочи.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "personal.01",
      "domain": "personal",
      "text": "Приоритет явных предпочтений, запретов, комфорта и контекста пользователя.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "personal.02",
      "domain": "personal",
      "text": "Избранное и история носки — слабые сигналы, а не запреты.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "personal.03",
      "domain": "personal",
      "text": "Оценки конкретных образов хранить отдельно от оценок вещей; не переносить неприязнь к одному образу на все его вещи.",
      "kind": "heuristic",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "trend.01",
      "domain": "trend",
      "text": "Тренд — сезонное наблюдение, не универсальный закон.",
      "kind": "heuristic",
      "source_ids": [
        "vogue",
        "elle",
        "gq"
      ]
    },
    {
      "id": "trend.02",
      "domain": "trend",
      "text": "Отделять редакционное свидетельство от маркетинговой статьи и простого совпадения слов в заголовке.",
      "kind": "heuristic",
      "source_ids": [
        "vogue",
        "elle",
        "gq"
      ]
    },
    {
      "id": "trend.03",
      "domain": "trend",
      "text": "Сопоставлять сезон, дату, несколько независимых издателей и применимость к гардеробу.",
      "kind": "heuristic",
      "source_ids": [
        "vogue",
        "elle",
        "gq"
      ]
    },
    {
      "id": "trend.04",
      "domain": "trend",
      "text": "Тренд не может отменять ограничения погоды, посадки и дресс-кода.",
      "kind": "heuristic",
      "source_ids": [
        "vogue",
        "elle",
        "gq"
      ]
    },
    {
      "id": "identity.01",
      "domain": "identity",
      "text": "Использовать только проверенные доступные вещи; фиксировать версии исходных фотографий.",
      "kind": "gate",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "identity.02",
      "domain": "identity",
      "text": "Проверять состав, цвет, силуэт, принты, характерные швы и фурнитуру каждого предмета.",
      "kind": "gate",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "identity.03",
      "domain": "identity",
      "text": "Рендер: один человек в полный рост, без коллажа, надписей и незаявленных предметов.",
      "kind": "gate",
      "source_ids": [
        "fit"
      ]
    },
    {
      "id": "identity.04",
      "domain": "identity",
      "text": "Отличать визуальную интерпретацию от точного измерения посадки; публиковать только после проверки.",
      "kind": "gate",
      "source_ids": [
        "fit"
      ]
    }
  ],
  "labels": {
    "color": "Цвет и палитра",
    "shape": "Силуэт и пропорции",
    "texture": "Материалы и фактуры",
    "formality": "Формальность и повод",
    "layer": "Слои и климат",
    "pattern": "Принты",
    "accessory": "Аксессуары",
    "capsule": "Капсула и покупки",
    "personal": "Персонализация",
    "trend": "Тренды",
    "identity": "Достоверность и визуализация"
  },
  "weights": {
    "color": 3,
    "formality": 2.4,
    "shape": 1.2,
    "texture": 0.65,
    "pattern": 0.8,
    "layer": 0.8,
    "weather": 3.5,
    "preference": 0.6,
    "trend": 0.45
  },
  "trend_seeds": [
    {
      "id": "fw26-layering",
      "title": "Осмысленная многослойность",
      "season": "2026-FW",
      "reviewed_at": "2026-12-02",
      "expires_at": "2027-03-01",
      "status": "editorial-reviewed",
      "sources": [
        "https://www.vogue.com/article/fall-winter-2026-fashion-trends",
        "https://www.elle.com/fashion/shopping/a70408855/how-to-layering-clothes-tips/",
        "https://www.gq.com/story/ultimate-wardrobe-fall-winter-2026-edition"
      ],
      "rule": "layering",
      "note": "Сочетание трикотажа и базовых слоёв; использовать только при подходящей посадке и погоде."
    },
    {
      "id": "fw26-tonal-light",
      "title": "Светлая тональная многослойность",
      "season": "2026-FW",
      "reviewed_at": "2026-12-02",
      "expires_at": "2027-03-01",
      "status": "editorial-reviewed",
      "sources": [
        "https://www.harpersbazaar.com/fashion/fashion-week/a70735627/fall-2026-runway-trends/",
        "https://www.elle.com/fashion/shopping/a70408855/how-to-layering-clothes-tips/"
      ],
      "rule": "light-tonal",
      "note": "Светлые нейтральные слои как осознанный приём, не требование."
    }
  ]
};
const STYLE_PRINCIPLES=Object.entries(STYLE_POLICY.labels).map(([id,label])=>[label,STYLE_POLICY.rules.filter(r=>r.domain===id).map(r=>r.text).join(' ')]);
const STYLE_SOURCES=Object.entries(STYLE_POLICY.sources);
function editorialSignals(snapshot,now){
 const terms=[["layering","Многослойность",/\blayer(?:ing|ed|s)?\b/i],["knitwear","Трикотаж",/\b(?:knitwear|sweaters?|cardigans?)\b/i],["tailoring","Костюмный крой",/\b(?:tailoring|tailored|blazers?)\b/i],["denim","Деним",/\b(?:denim|jeans)\b/i],["boots","Сапоги",/\bboots\b/i],["leather","Кожа",/\bleather\b/i],["color","Цветовые акценты",/\b(?:colorblocking|colourblocking|burgundy|purple|red)\b/i]];
 const allowed=new Set(["Vogue","GQ","FashionUnited"]);return terms.flatMap(([id,title,re])=>{const found=(snapshot?.articles||[]).filter(x=>allowed.has(x.source)&&typeof x.title==="string"&&re.test(x.title)&&Number.isFinite(Date.parse(x.published_at))&&Date.parse(x.published_at)<=now&&now-Date.parse(x.published_at)<=30*86400000);const publishers=[...new Set(found.map(x=>x.source))];return found.length?[{id,title,status:"headline-signal-unreviewed",publisher_count:publishers.length,sources:found.map(x=>({source:x.source,title:x.title,url:x.url,published_at:x.published_at})),weight:0}]:[]});
}
// Appearance is a low-weight editorial ranking feature; never an eligibility gate.
function appearancePaletteScore(items,appearance={}){
 const hair=appearance.hair_color||'',skin=appearance.skin_tone||'',eye=appearance.eye_color||'',tone=appearance.undertone||'',contrast=appearance.contrast||'balanced';
 const parse=x=>/^#[0-9a-f]{6}$/i.test(x||'')?[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)/255):null;
 const light=x=>{const c=parse(x);return c?.reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0)};
 const h=light(hair),s=light(skin),eyeLight=light(eye);
 const portrait=items.filter(x=>['top','dress','outer'].includes(x.slot)||x.slot==='access'&&/шапка|бини|шарф/.test(x.k));
 const visible=portrait.filter(x=>parse(x.a?.color_hex));
 if(!visible.length||h===undefined&&s===undefined&&eyeLight===undefined&&!['warm','cool'].includes(tone))return 0;
 const actual=h!==undefined&&s!==undefined?Math.abs(h-s):null;
 const target=contrast==='soft'?.24:contrast==='strong'?.67:actual!==null?Math.max(.25,Math.min(.67,actual)):.42;
 let score=0;
 for(const x of visible){
   const c=parse(x.a.color_hex),l=light(x.a.color_hex);
   const refs=[h,s,eyeLight].filter(Number.isFinite);
   if(refs.length){const diff=refs.reduce((n,r)=>n+Math.abs(l-r),0)/refs.length;score+=.6*(1-Math.abs(diff-target)*2)}
   const spread=Math.max(...c)-Math.min(...c);
   if(spread>.12&&['warm','cool'].includes(tone)){const warmth=c[0]-c[2];if(Math.abs(warmth)>.1)score+=(tone==='warm'?warmth>0:warmth<0)?.18:-.18;}
 }
 return Math.max(-.6,Math.min(.6,score/visible.length));
}
const REGISTRY_QUALITY={version:'registry-v1',min_score:3.4,min_color:0.6,min_formality:0.9};
function qualifiedOutfit(v){const b=v.breakdown;const intrinsic=b.color+b.formality+b.shape+b.texture+b.pattern+b.layer;return !v.missing.length&&b.weather>=-1&&b.color>=REGISTRY_QUALITY.min_color&&b.formality>=REGISTRY_QUALITY.min_formality&&intrinsic>=REGISTRY_QUALITY.min_score}
// Explicit reference likes are soft, reversible preferences, never implicit dislikes.
const TASTE_LABELS={'smart-casual':'Smart casual',casual:'Casual',minimal:'Минимализм',classic:'Классика',street:'Streetwear',sport:'Sport',outdoor:'Outdoor',resort:'Resort',utility:'Utility'};
function referenceTasteTags(value){const s=String(value||'').toLowerCase(),out=[];if(/smart[ -]?casual|смарт.?кэжуал/.test(s))out.push('smart-casual');else if(/casual|кэжуал|повседнев/.test(s))out.push('casual');for(const [k,re] of [['minimal',/минимал|minimal/],['classic',/классик|делов|classic/],['street',/streetwear|стритвир/],['sport',/sport|спорт/],['outdoor',/outdoor|поход/],['resort',/resort|курорт/],['utility',/utility/]])if(re.test(s))out.push(k);return out}
function learnedTaste(prefs){const counts={};for(const record of Object.values(prefs?.reference_likes||{})){if(!record||!Array.isArray(record.tags))continue;for(const k of new Set(record.tags))if(Object.hasOwn(TASTE_LABELS,k))counts[k]=(counts[k]||0)+1}return counts}
function referenceTasteBonus(prefs,tags){const counts=learnedTaste(prefs),keys=referenceTasteTags(tags.join(' '));return Math.min(.9,keys.reduce((sum,k)=>sum+Math.min(.45,(counts[k]||0)*.15),0))}

function expertPlans(gs,prefs,prompt,w,eligible,options={}){
 const norm=x=>String(x??"").toLowerCase().replace(/ё/g,"е"), q=norm(prompt),t=Number.isFinite(w?.feels_like_c)?w.feels_like_c:Number.isFinite(w?.temperature_c)?w.temperature_c:null, indoor=/в помещении|indoor/.test(q)&&!/на улице|outdoor/.test(q);
 const weights=STYLE_POLICY.weights,excluded=new Set(options.excluded_ids||[]),locked=new Set(options.locked_ids||[]),reject=new Set(options.rejected_keys||[]),fav=new Set(options.liked_keys||[]),key=items=>JSON.stringify(items.map(x=>x.g.id).sort());
 const list=gs.filter(g=>g.availability==="available"&&eligible(g)&&!excluded.has(g.id)).map(g=>{
 const a=g.profile||{},k=norm([a.subtype,g.name].join(" ")),c=norm(a.category),h=norm(a.primary_color), explicit=a.style_attributes||{};
 const slot=c==="верх"?"top":c==="низ"?"bottom":c.includes("платье")?"dress":c==="обувь"?"shoe":c==="верхняя одежда"?"outer":c==="сумка"?"bag":c.startsWith("аксессуар")?"access":"other";
 const family=/черн|black|графит/.test(h)?"black":/бел|молоч|крем|white/.test(h)?"light":/беж|кэмел|корич|brown|camel|taupe/.test(h)?"earth":/сер|gray|grey/.test(h)?"grey":/син|голуб|blue|navy/.test(h)?"blue":/хаки|олив|зелен|green/.test(h)?"green":/крас|борд|red/.test(h)?"red":"unknown";
 const f=/блейзер|жакет|блуз|лофер|платье-комбинац|тренч|пальто|широкие брюки/.test(k)?4:/худи|свитшот|кед|брюки на завяз|пуховик|парка|рюкзак|бейсбол/.test(k)?1:/рубаш|ботильон|сапог|водолаз|юбк|кардиган/.test(k)?3:Number(a.formality)||2;
 const knit=/кардиган|свитер|водолаз|бини|шарф|вареж/.test(k), volume=(explicit.volume&&explicit.volume!=='unknown'?explicit.volume:null)||(/широк|oversize|оверсайз|свитшот|худи|пуховик/.test(k)?"relaxed":/прямые|водолаз|футболк/.test(k)?"regular":"unknown");
 const surface=(explicit.surface&&explicit.surface!=='unknown'?explicit.surface:null)|| (knit?"knit":/деним|джинс/.test(k)?"denim":/кожан|ботильон|лофер|сапог/.test(k)?"leather-like":/платье-комбинац/.test(k)?"smooth":"unknown");
 return {g,a,k,slot,f,family,volume,surface,knit,pattern:(explicit.pattern&&explicit.pattern!=='unknown'?explicit.pattern:null)||(/полоск/.test(k)?"stripe":/клетк/.test(k)?"check":/принт|узор/.test(k)?"print":"unknown"),warm:explicit.warmth&&explicit.warmth!=='unknown'?['warm','insulated'].includes(explicit.warmth):/свитер|водолаз|свитшот|худи|кардиган|пуховик|парк|пальто|сапог|ботильон|ботин/.test(k),winter:/пуховик|парка/.test(k),blazer:/блейзер|жакет/.test(k),cardigan:/кардиган/.test(k)};
 });
 if([...locked].some(id=>!list.some(x=>x.g.id===id)))return [];
 const slot=s=>list.filter(x=>x.slot===s), tops=slot("top"),bottoms=slot("bottom"),dresses=slot("dress"),shoes=slot("shoe"),outers=slot("outer"),bags=slot("bag"),acc=slot("access"), neutral=new Set(["black","light","earth","grey"]);
 const modes=/black tie|white tie|смокинг|строгий дресс/.test(q)?[]:/офис|работ|семинар|встреч|делов/.test(q)?[["Smart casual",3.4],["Городская классика",3.8]]:/вечер|ресторан|ужин|театр|свадьб/.test(q)?[["Вечерний минимализм",4],["Элегантный casual",3.5]]:/прогул|спорт|выходн/.test(q)?[["Городской casual",1.8],["Расслабленный минимализм",2.4]]:[["Городской минимализм",2.7],["Smart casual",3.6],["Повседневный casual",1.6],["Элегантный образ",4],["Цветовой акцент",2.2],["Тональная палитра",2.7],["Фактурный casual",2.5],["Многослойный город",2.8]];
 if(!modes.length||!shoes.length||(!dresses.length&&(!tops.length||!bottoms.length)))return [];
 const pair=(a,b)=>a.family==="unknown"||b.family==="unknown"?0:a.family===b.family?1:neutral.has(a.family)&&neutral.has(b.family)?.8:neutral.has(a.family)||neutral.has(b.family)?.55:(a.family==="blue"&&b.family==="green"||b.family==="blue"&&a.family==="green")?.2:-.55;
 const outdoor=t!==null&&!indoor, climate=outdoor?(t<=0?"cold":t<10?"cool":t>=22?"hot":"mild"):"unknown";
 const activeTrends=(prefs?.trend_enabled===false?[]:STYLE_POLICY.trend_seeds).filter(x=>x.status==="editorial-reviewed"&&Date.parse(x.reviewed_at)<=Date.now()&&Date.parse(x.expires_at)>Date.now()&&new Set(x.sources.map(u=>u.split("/")[2])).size>=2);
 const knownPrefs=(prefs?.preferred_styles||[]).map(norm);
 const gaps=items=>{const m=[];if(outdoor&&t<10&&!items.some(x=>x.slot==="outer"&&!x.blazer))m.push({type:"Сезонная верхняя одежда",reason:"Нужен наружный слой для улицы.",color:"#777264"});if(outdoor&&t<=0&&!items.some(x=>x.winter))m.push({type:"Утеплённая верхняя одежда",reason:"Теплоизоляция при морозе не подтверждена.",color:"#55564a"});if(outdoor&&t<=0&&!items.some(x=>x.slot==="shoe"&&x.warm))m.push({type:"Утеплённая обувь",reason:"Пригодность обуви для мороза не подтверждена.",color:"#4c433b"});if(outdoor&&t<=5&&items.some(x=>x.slot==="dress"||/юбк/.test(x.k)))m.push({type:"Тёплый слой для ног",reason:"Защита ног от холода не подтверждена.",color:"#333333"});return m};
 function assess(items,title,target){
 const core=items.filter(x=>["top","bottom","dress","shoe","outer"].includes(x.slot)),families=new Set(core.map(x=>x.family).filter(x=>x!=="unknown")),accents=[...families].filter(x=>!neutral.has(x)),textures=new Set(core.map(x=>x.surface).filter(x=>x!=="unknown")),pat=items.filter(x=>!["unknown","solid","none"].includes(x.pattern));
 let sum=0,pairs=0;for(let i=0;i<items.length;i++)for(let j=0;j<i;j++){sum+=pair(items[i],items[j]);pairs++}
 const form=core.map(x=>x.f),volumeTop=core.find(x=>x.slot==="top"),volumeBottom=core.find(x=>x.slot==="bottom");
 const balanced=volumeTop&&volumeBottom&&volumeTop.volume!=="unknown"&&volumeBottom.volume!=="unknown"&&volumeTop.volume!==volumeBottom.volume;
 const missing=gaps(items),trend_ids=activeTrends.filter(x=>x.rule==="layering"?core.length>=4&&core.some(g=>g.knit):x.rule==="light-tonal"?core.length>=4&&core.every(g=>["light","earth"].includes(g.family)):false).map(x=>x.id);
 const color=weights.color*((pairs?sum/pairs:0)-Math.max(0,families.size-3)*.35);
 const formality=weights.formality*(1-core.reduce((n,x)=>n+Math.abs(x.f-target),0)/Math.max(1,core.length)/3);
 const shape=balanced?weights.shape*.5:0,texture=textures.size>=2?weights.texture:0,pattern=pat.length>1?-weights.pattern:pat.length===1?.2:0,layer=core.length>=4&&core.some(x=>x.slot==="outer"||x.cardigan)?weights.layer*.5:0;
 let weather=0;if(outdoor){for(const x of core){if(x.a.temperature_confirmed&&x.a.temperature_range&&(t<x.a.temperature_range.min_c||t>x.a.temperature_range.max_c))weather-=weights.weather;if(t<5&&x.slot==="top"&&!x.warm)weather-=1;if(t<=0&&x.slot==="shoe"&&!x.warm)weather-=2;if(t>=22&&x.warm)weather-=1;if(w.raining&&["shoe","outer"].includes(x.slot)&&!x.a.rain_suitable)weather-=1;if(w.wind_kph>25&&x.slot==="outer"&&x.a.wind_suitable===false)weather-=1}}weather-=missing.length*weights.weather;
 const preference=items.reduce((n,x)=>n+(x.g.favorite?.12:0)+((x.a.style_tags||[]).some(z=>knownPrefs.includes(norm(z)))?.12:0)+Math.min(.08,(x.g.days_idle||0)*.004),0)*weights.preference;
 const trend=Math.min(weights.trend,trend_ids.length*.22),special=title==="Цветовой акцент"?(accents.length===1?1.3:-1):title==="Тональная палитра"?(families.size<=2?1:-.7):title==="Фактурный casual"?textures.size*.15:title==="Многослойный город"?(core.length>=4?1:-.8):0;
 const appearance=appearancePaletteScore(items,options.appearance||{});
 const taste=referenceTasteBonus(prefs,[title,...items.flatMap(x=>x.a.style_tags||[])]);const score={color,formality,shape,texture,pattern,layer,weather,preference,trend,special,appearance,taste,feedback:fav.has(key(items))?1.5:0};
 return {score:Object.values(score).reduce((a,b)=>a+b,0),breakdown:score,missing,trend_ids,colors:[...new Set(items.map(x=>x.a.primary_color).filter(Boolean))],balanced,textures:[...textures],formalitySpread:Math.max(...form)-Math.min(...form)};
 }
 if(Array.isArray(options.exact_ids)){
 const ids=options.exact_ids,items=ids.map(id=>list.find(x=>x.g.id===id));if(ids.length<2||ids.length>8||new Set(ids).size!==ids.length||items.some(x=>!x))return [];
 const n=s=>items.filter(x=>x.slot===s).length;
 if(n("shoe")!==1||n("dress")>1||n("bottom")>1||n("dress")&&n("bottom")||!n("dress")&&(!n("top")||!n("bottom"))||n("bag")>1||items.filter(x=>x.slot==="outer"&&!x.blazer).length>1||items.filter(x=>x.slot==="top"&&!x.cardigan&&!/худи|свитер|свитшот/.test(x.k)).length>1)return [];
 const rows=modes.map(([title,target])=>({title,target,v:assess(items,title,target)})).sort((a,b)=>b.v.score-a.v.score);const best=rows[0];if(!best)return [];
 return [{title:best.title,garment_ids:[...ids],complete:!best.v.missing.length,missing:best.v.missing,score:best.v.score,score_breakdown:best.v.breakdown,quality_passed:qualifiedOutfit(best.v),quality_version:REGISTRY_QUALITY.version,policy_version:STYLE_POLICY.version,trend_ids:best.v.trend_ids,source:"exact-rule-assessment"}];
 }
 // Build bases from every eligible garment. Bound search by ranking intermediate bases, not by arbitrary per-category truncation.
 const base=[],requiredTop=tops.filter(x=>!x.cardigan);
 for(const a of requiredTop)for(const b of bottoms)for(const c of shoes)base.push([a,b,c]);
 for(const d of dresses)for(const sh of shoes)base.push([d,sh]);
 const candidates=new Map(),add=(items,title,target)=>{if(items.length>8||new Set(items.map(x=>x.g.id)).size!==items.length||[...locked].some(id=>!items.some(x=>x.g.id===id)))return;const k=key(items);if(reject.has(k))return;const v=assess(items,title,target);if(options.registry&&!qualifiedOutfit(v))return;const modeKey=options.registry?k:title+'|'+k;const old=candidates.get(modeKey);if(!old||v.score>old.v.score)candidates.set(modeKey,{items,title,target,v,k})};
 for(const [title,target] of modes){
 const requiredBase=[...locked].filter(id=>list.some(g=>g.g.id===id&&['top','bottom','dress','shoe'].includes(g.slot)&&!g.cardigan));const ordered=base.filter(items=>requiredBase.every(id=>items.some(g=>g.g.id===id))).map(items=>({items,s:assess(items,title,target).score})).sort((a,b)=>b.s-a.s);
 const beam=options.registry?ordered:ordered.slice(0,Math.max(300,Math.min(1500,(options.limit||24)*25)));
 for(const {items} of beam){
 const over=climate==="hot"?[]:outers.filter(x=>climate==="cold"?x.winter:climate==="cool"?!x.blazer:climate==="unknown"?!x.winter:true);
 const cardigans=tops.filter(x=>x.cardigan&&items.some(y=>y.slot==="top"&&/футболк|топ|блуз|рубаш/.test(y.k)));
 const variants=[items,...over.map(o=>[...items,o]),...cardigans.map(c=>[...items,c])];
 if(climate==="cold"||climate==="cool")for(const c of cardigans)for(const o of over)variants.push([...items,c,o]);
 for(const v of variants){
 let full=[...v];
 const best=arr=>arr.filter(x=>!full.includes(x)).map(x=>({x,s:full.reduce((n,y)=>n+pair(x,y),0)/full.length-Math.abs(x.f-target)*.16})).sort((a,b)=>b.s-a.s)[0];
 const lockedBag=bags.find(x=>locked.has(x.g.id));const bag=lockedBag?{x:lockedBag,s:1}:best(bags.filter(x=>target<3.3||x.f>=2));if(bag&&bag.s>.3)full.push(bag.x);
 if(outdoor&&t<8)for(const re of [/шапка|бини/,/шарф/,/перчат|вареж/]){const e=best(acc.filter(x=>re.test(x.k)));if(e&&e.s>.05&&full.length<8)full.push(e.x)}
 // Include both accessorized and plain plans when useful; diversity removes cosmetic-only differences.
 add(full,title,target);if(full.length!==v.length)add(v,title,target);for(const extra of acc.filter(x=>locked.has(x.g.id)&&!full.includes(x)))if(full.length<8)add([...full,extra],title,target);
 }
 }
 }
 const sorted=[...candidates.values()].sort((a,b)=>Number(!!a.v.missing.length)-Number(!!b.v.missing.length)||b.v.score-a.v.score||a.k.localeCompare(b.k)),picked=[],limit=Math.max(1,Math.min(60,options.limit||24)),coreIds=x=>x.items.filter(g=>["top","bottom","dress","shoe","outer"].includes(g.slot)).map(g=>g.g.id);
 const different=(a,b)=>{const x=coreIds(a),y=coreIds(b);return a.k!==b.k&&x.filter(id=>!y.includes(id)).length+y.filter(id=>!x.includes(id)).length>=2};
 const baseKey=c=>JSON.stringify(c.items.filter(x=>["top","bottom","dress"].includes(x.slot)&&!x.cardigan).map(x=>x.g.id).sort());
 const counts={},baseCounts={};
 function choose(c){picked.push(c);counts[c.title]=(counts[c.title]||0)+1;baseCounts[baseKey(c)]=(baseCounts[baseKey(c)]||0)+1}
 if(options.registry){const cores=new Set();for(const c of sorted){const signature=JSON.stringify(coreIds(c).sort());if(cores.has(signature))continue;cores.add(signature);picked.push(c)}}else{
 // First cover different styling directions, then fill by quality with a base repetition penalty.
 for(const [title] of modes){const c=sorted.find(c=>c.title===title&&(title!=='Цветовой акцент'||c.items.some(x=>x.family==='red'||x.family==='green'))&&!c.v.missing.length&&picked.every(x=>different(x,c))&&(baseCounts[baseKey(c)]||0)<2);if(c&&picked.length<limit)choose(c)}
 while(picked.length<limit){const available=sorted.filter(c=>picked.every(x=>different(x,c))&&(baseCounts[baseKey(c)]||0)<2);if(!available.length)break;available.sort((a,b)=>Number(!!a.v.missing.length)-Number(!!b.v.missing.length)||(b.v.score-(counts[b.title]||0)*.35-(baseCounts[baseKey(b)]||0)*.85)-(a.v.score-(counts[a.title]||0)*.35-(baseCounts[baseKey(a)]||0)*.85));choose(available[0])}
 if(picked.length<limit)for(const c of sorted){if(picked.every(x=>different(x,c))){choose(c);if(picked.length>=limit)break}}
 }
 return picked.map(c=>{const v=c.v,items=c.items;const palette=v.colors.length?"Палитра: "+v.colors.join(", ")+". ":"";const reasoning=(v.balanced?"Разный объём верха и низа поддерживает композицию. ":"")+(v.textures.length>=2?"Различающиеся по виду поверхности добавляют глубину. ":"")+(v.formalitySpread<=2?"Вещи близки по формальности. ":"Образ намеренно смешивает уровни формальности. ");return {title:c.title,garment_ids:items.map(x=>x.g.id),note:palette+reasoning+(v.missing.length?"Требуется дополнение: "+v.missing.map(x=>x.type).join(", ")+". ":"")+"Посадка и фактические материалы требуют подтверждения.",missing:v.missing,complete:!v.missing.length,source:"expert-rules-v2",quality_passed:qualifiedOutfit(v),quality_version:REGISTRY_QUALITY.version,score:Number(v.score.toFixed(3)),score_breakdown:v.breakdown,trend_ids:v.trend_ids,policy_version:STYLE_POLICY.version,attributes:items.map(x=>({id:x.g.id,slot:x.slot,color_family:x.family,volume:x.volume,surface:x.surface,formality:x.f,confidence:"heuristic; not measured"}))};});
}

function wardrobeCoverage(gs,eligible){const active=gs.filter(g=>g.availability==="available"&&eligible(g)),count=k=>active.filter(g=>String(g.profile?.category||"").toLowerCase()===k).length, dresses=active.filter(g=>String(g.profile?.category||"").toLowerCase().includes("платье")).length,top=count("верх"),bottom=count("низ"),shoe=count("обувь");const missing=[];if(!shoe)missing.push({type:"Обувь",reason:"Ни одной доступной проверенной пары.",required:true});if(!dresses&&!top)missing.push({type:"Базовый верх",reason:"Нет доступного верха или платья.",required:true});if(!dresses&&!bottom)missing.push({type:"Базовый низ",reason:"Нет доступного низа или платья.",required:true});return {available:active.length,top,bottom,dresses,shoe,raw_base_combinations:(top*bottom+dresses)*shoe,missing,warning:"Количество до проверки сочетаемости; не число удачных луков."}}
