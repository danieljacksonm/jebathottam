import { generate, checkAiImagePolicy } from "../lib/ai-image";
(async () => {
  for (const [p, bad] of [["guide-header", "photo of an iPhone 15 on a desk"], ["product-photo", "abstract shapes"], ["article-illustration", "portrait of Narendra Modi"]] as const) {
    try { checkAiImagePolicy(p, bad); console.log("POLICY FAIL (allowed):", p, bad); } catch (e: any) { console.log("blocked ok:", e.message); }
  }
  const jobs = [
    ["journal-cybersecurity", "a small business protected by a layered shield of interlocking paper tiles, tiny abstract buildings and network lines behind it, one gap being sealed", { purpose: "article-illustration", width: 1600, height: 900, style: "paper-cut", alt: "Layered shield protecting a small business network — journal cybersecurity header" }],
    ["news-header", "monsoon rain clouds over an abstract map of southern India with flowing river lines and a calm data-chart horizon", { purpose: "news-illustration", width: 1600, height: 900, style: "editorial", alt: "Monsoon clouds over an abstract map of southern India — news header" }],
    ["social-card-bg", "abstract visual metaphor for: growing a local business online, soft rising geometric steps and seedlings", { purpose: "social-card-background", width: 1080, height: 1080, style: "abstract", alt: "Abstract rising steps background for a social card" }],
    ["guide-phones-under-15k", "an arrangement of generic unbranded rounded slabs, a coin stack in rupee-ochre tones, a simple scale balancing value and features", { purpose: "guide-header", width: 1600, height: 900, style: "isometric", alt: "Balancing value and features — best phones under ₹15k guide header" }],
  ] as const;
  for (const [name, prompt, o] of jobs) {
    const t = Date.now();
    try { const r = await generate(prompt, { ...(o as any), key: `sample:${name}` }); console.log(name, r.model, r.url, r.cached ? "cached" : "", `${Date.now() - t}ms`); }
    catch (e: any) { console.log(name, "ERR", e.message); }
  }
})();
