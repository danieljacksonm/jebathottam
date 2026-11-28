import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Bot, Briefcase, Check, Code, ExternalLink, Megaphone, Palette, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { pageMetadata, TOOLS_URL } from "@/lib/site-url";
import { resolveToolImage } from "@/lib/affiliate/images";
import { AffiliateMedia } from "@/components/AffiliateMedia";
import { ToolsHeader } from "../../ToolsHeader";
import { domainFromUrl } from "../../SoftwareDirectory";
import { SOFTWARE_GROUP_META, TOOL_CATEGORY_GROUPS, toolsInGroup } from "../../software-groups";
import { VISIT_REL, visitUrl } from "../../affiliate-links";
import type { ToolGroupId } from "../../taxonomy";
import "../../_free/free-tools.css";

type Props = { params: { group: string } };

const GROUP_ICON: Record<string, LucideIcon> = { ai: Bot, business: Briefcase, development: Code, design: Palette, marketing: Megaphone };

export const dynamicParams = false;
export function generateStaticParams() {
  return TOOL_CATEGORY_GROUPS.map((g) => ({ group: g.id }));
}

export function generateMetadata({ params }: Props): Metadata {
  const m = SOFTWARE_GROUP_META[params.group as ToolGroupId];
  if (!m) return { robots: { index: false } };
  const n = toolsInGroup(params.group).length;
  const base = pageMetadata({ title: m.title, description: `${n} picks compared: ${m.blurb}`, path: `/tools/category/${params.group}` });
  return { ...base, title: { absolute: `${m.title} | Ebenezer Software Picks` } };
}

function priceLine(t: ReturnType<typeof toolsInGroup>[number]) {
  if (t.pricing.free) return t.pricing.freeLabel || "Free plan";
  return t.pricing.paidLabel || t.pricing.paid || "Paid";
}

export default function SoftwareCategoryPage({ params }: Props) {
  const id = params.group as ToolGroupId;
  const m = SOFTWARE_GROUP_META[id];
  if (!m) notFound();
  const items = toolsInGroup(id);
  const I = GROUP_ICON[id] || Briefcase;
  const url = `${TOOLS_URL}/category/${id}`;
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: m.title,
      url,
      mainEntity: { "@type": "ItemList", itemListElement: items.map((t, i) => ({ "@type": "ListItem", position: i + 1, url: `${TOOLS_URL}/${t.id}`, name: t.name })) },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Software picks", item: `${TOOLS_URL}/` },
        { "@type": "ListItem", position: 2, name: m.h1, item: url },
      ],
    },
  ];
  return (
    <div className="ft th" data-theme="light">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <ToolsHeader />
      <main className="ft-wrap">
        <nav className="ft-crumbs" aria-label="Breadcrumb"><span><Link href="/">Software picks</Link> / {m.h1}</span></nav>
        <header className="ft-hero ft-hero-cat">
          <span className="ft-hero-ic"><I width={22} height={22} strokeWidth={1.75} aria-hidden="true" /></span>
          <div>
            <h1>{m.h1}</h1>
            <p>{m.blurb} {items.length} products reviewed.</p>
          </div>
        </header>

        <section className="ft-sec" aria-labelledby="qc-h">
          <h2 id="qc-h">Quick comparison</h2>
          <div className="sw-tablewrap">
            <table className="sw-table">
              <thead><tr><th scope="col">Product</th><th scope="col">Best for</th><th scope="col">Free plan</th><th scope="col"><span className="sr-only">Links</span></th></tr></thead>
              <tbody>
                {items.map((t) => (
                  <tr key={t.id}>
                    <th scope="row"><Link href={`/${t.id}`}>{t.name}</Link><small>{t.category}</small></th>
                    <td>{t.bestFor}</td>
                    <td>{t.pricing.free ? <><Check width={14} height={14} aria-hidden="true" /> Yes</> : <span className="ft-muted">No</span>}</td>
                    <td><a href={visitUrl(t)} target="_blank" rel={VISIT_REL} className="ft-btn sm primary">Visit</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="ft-sec" aria-labelledby="rv-h">
          <h2 id="rv-h">Short reviews</h2>
          <ol className="sw-reviews">
            {items.map((t, i) => {
              const href = visitUrl(t);
              const ext = href.startsWith("http");
              return (
                <li key={t.id} className="sw-review" id={t.id}>
                  <div className="sw-review-head">
                    <AffiliateMedia image={resolveToolImage({ name: t.name, logoImg: t.logoImg, logo: t.logo, domain: t.domain || domainFromUrl(t.url) })} size="thumb" />
                    <div className="sw-main">
                      <div className="sw-name"><span className="sw-n">{i + 1}.</span><Link href={`/${t.id}`}>{t.name}</Link>{t.badge ? <span className="sw-badge">{t.badge}</span> : null}</div>
                      <p className="sw-tag">{t.tagline}</p>
                    </div>
                  </div>
                  <dl className="sw-facts">
                    <div><dt>Best for</dt><dd>{t.bestFor}</dd></div>
                    {t.whoShouldAvoid ? <div><dt>Skip it if</dt><dd>{t.whoShouldAvoid}</dd></div> : null}
                    <div><dt>Pricing</dt><dd>{priceLine(t)}</dd></div>
                  </dl>
                  <div className="sw-pc">
                    <ul aria-label="Pros">{t.pros.slice(0, 2).map((p) => <li key={p}><Check width={14} height={14} aria-hidden="true" />{p}</li>)}</ul>
                    <ul aria-label="Cons">{t.cons.slice(0, 2).map((c) => <li key={c}><X width={14} height={14} aria-hidden="true" />{c}</li>)}</ul>
                  </div>
                  <div className="sw-act">
                    <a href={href} target={ext ? "_blank" : undefined} rel={ext ? VISIT_REL : undefined} className="ft-btn sm primary">Visit {t.name} <ExternalLink width={13} height={13} aria-hidden="true" /></a>
                    <Link href={`/${t.id}`} className="ft-btn sm">Full review</Link>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <nav className="ft-sec ft-othercats" aria-label="Other categories">
          <h2>Other categories</h2>
          <ul>
            {TOOL_CATEGORY_GROUPS.filter((g) => g.id !== id).map((g) => {
              const GI = GROUP_ICON[g.id] || Briefcase;
              return <li key={g.id}><Link href={`/category/${g.id}`}><GI width={16} height={16} strokeWidth={1.75} aria-hidden="true" />{SOFTWARE_GROUP_META[g.id].h1}</Link></li>;
            })}
          </ul>
        </nav>
        <footer className="th-disclosure">
          <p>Some &ldquo;Visit&rdquo; buttons are affiliate links: we may earn a commission at no extra cost to you. Pricing changes often, so confirm on the official site. <Link href="/methodology">How we review</Link>.</p>
        </footer>
      </main>
    </div>
  );
}
