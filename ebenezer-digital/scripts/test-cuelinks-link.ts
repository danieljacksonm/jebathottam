import { toAffiliateLink, flushCache } from "../lib/affiliate-links";
const src = process.argv[2] ?? "https://www.flipkart.com/apple-iphone-15-black-128-gb/p/itmbf14ef54f645d";
(async () => {
  const out = await toAffiliateLink(src);
  await flushCache();
  console.log(JSON.stringify({ converted: out !== src, domain: new URL(out).hostname }));
  const amz = await toAffiliateLink("https://www.amazon.in/dp/B0CHX1W1XY");
  console.log(JSON.stringify({ amazonTagged: new URL(amz).searchParams.get("tag") }));
})();
