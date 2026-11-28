"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight, Share2 } from "lucide-react";
import { JournalNav } from "../components/JournalNav";
import { JournalProgress } from "../components/JournalProgress";
import { JournalTableOfContents, extractHeadings } from "../components/JournalTableOfContents";
import { CANONICAL_URLS } from "@/lib/ecosystem-urls";
import { journalHeroFallback } from "@/lib/journal-images";
import { formatDate, readingTime, type JournalPost } from "../lib";
import { STORE_PRODUCTS } from "@/app/products/data";
import { AskAiPanel } from "@/components/AskAiPanel";
import { SiteContactLinks } from "@/components/SiteContactLinks";
import { SiteLegalLinks } from "@/components/SiteLegalLinks";
import { ecosystemLinksForTopic } from "@/lib/internal-links";
import "../journal.css";

type RelatedLite = Pick<JournalPost, "id" | "title" | "slug" | "excerpt" | "coverImage" | "category" | "author" | "publishedAt">;

// Keep letters/marks of every script (Tamil, Hindi…) so localized headings get usable ids.
const HEADING_STRIP_RE = new RegExp("[^\\p{L}\\p{M}\\p{N}\\s-]", "gu");

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(HEADING_STRIP_RE, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
}

/** Inline markdown: [label](https://…) links and **bold**. Everything else stays plain text. */
function renderInline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)|\*\*([^*\n]{1,200})\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let n = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] && m[2]) {
      out.push(
        <a key={`${keyBase}-a${n++}`} href={m[2]} className="text-[var(--j-brand)] underline underline-offset-4 hover:opacity-80">
          {m[1]}
        </a>
      );
    } else if (m[3]) {
      out.push(
        <strong key={`${keyBase}-b${n++}`} className="font-semibold text-[var(--j-paper)]">
          {m[3]}
        </strong>
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function renderBlocks(content: string, images: string[], title: string) {
  const blocks = content.split(/\n\n+/).map((p) => p.trim()).filter(Boolean);
  // Use images starting from index 1 so index 0 is already used as hero cover
  const extras = images.slice(1);
  let img = 0;
  const nodes: ReactNode[] = [];

  blocks.forEach((para, i) => {
    if (para.startsWith("## ")) {
      const text = para.replace(/^##\s+/, "");
      nodes.push(
        <h2
          key={`h2-${i}`}
          id={slugifyHeading(text)}
          className="mt-14 scroll-mt-28 font-serif text-3xl text-[var(--j-paper)] sm:text-4xl"
        >
          {text}
        </h2>
      );
    } else if (para.startsWith("### ")) {
      const text = para.replace(/^###\s+/, "");
      nodes.push(
        <h3
          key={`h3-${i}`}
          id={slugifyHeading(text)}
          className="mt-10 scroll-mt-28 font-serif text-2xl text-[var(--j-paper)]"
        >
          {text}
        </h3>
      );
    } else if (para.startsWith("> ")) {
      // Blockquote — key insight callout
      nodes.push(
        <blockquote
          key={`bq-${i}`}
          className="my-6 border-l-4 border-[var(--j-brand)] bg-[rgba(16,185,129,0.07)] px-5 py-4 text-[var(--j-paper)]/90 italic"
        >
          {para.replace(/^>\s+/, "").replace(/\*\*/g, "")}
        </blockquote>
      );
    } else if (para.includes("✓ ")) {
      // Key takeaways checklist
      const lines = para.split("\n").filter(Boolean);
      nodes.push(
        <ul key={`kta-${i}`} className="my-4 space-y-2">
          {lines.map((line, li) => (
            <li key={li} className="flex items-start gap-2 text-[var(--j-paper)]/90">
              <span className="mt-1 shrink-0 text-[var(--j-brand)]">✓</span>
              <span>{line.replace(/^✓\s*/, "")}</span>
            </li>
          ))}
        </ul>
      );
    } else if (para.startsWith("**Myth:") || para.startsWith("**Truth:")) {
      nodes.push(
        <p key={`m-${i}`} className="whitespace-pre-line text-[var(--j-paper)]/90">
          {para.replace(/\*\*/g, "")}
        </p>
      );
    } else if (/^\d+\.\s/.test(para) && para.includes("\n")) {
      // Numbered list
      const lines = para.split("\n").filter(Boolean);
      nodes.push(
        <ol key={`ol-${i}`} className="my-4 list-decimal space-y-2 pl-5 text-[var(--j-muted)]">
          {lines.map((line, li) => (
            <li key={li}>{renderInline(line.replace(/^\d+\.\s*/, ""), `ol-${i}-${li}`)}</li>
          ))}
        </ol>
      );
    } else if (/^[-*]\s/.test(para) && para.split("\n").every((l) => /^[-*]\s/.test(l.trim()) || !l.trim())) {
      // Markdown bullet list
      const lines = para.split("\n").filter((l) => l.trim());
      nodes.push(
        <ul key={`ul-${i}`} className="my-4 list-disc space-y-2 pl-5 text-[var(--j-muted)]">
          {lines.map((line, li) => (
            <li key={li}>{renderInline(line.trim().replace(/^[-*]\s+/, ""), `ul-${i}-${li}`)}</li>
          ))}
        </ul>
      );
    } else if (para.startsWith("•") || para.startsWith("1.") && !para.includes("\n")) {
      nodes.push(
        <p key={`b-${i}`} className="whitespace-pre-line text-[var(--j-muted)]">
          {para}
        </p>
      );
    } else {
      nodes.push(
        <motion.p
          key={`p-${i}`}
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-8%" }}
          transition={{ duration: 0.45 }}
          className="whitespace-pre-line"
        >
          {renderInline(para, `p-${i}`)}
        </motion.p>
      );
    }

    // Insert a related image every 4 non-heading blocks
    const shouldInsert = extras[img] && !para.startsWith("#") && !para.startsWith(">") && (i + 1) % 4 === 0;
    if (shouldInsert) {
      const src = extras[img];
      img += 1;
      nodes.push(
        <figure key={`img-${img}-${i}`} className="my-12 overflow-hidden rounded-sm">
          <div className="relative aspect-[16/9] w-full bg-[#111]">
            <Image
              src={src}
              alt={`${title} — illustration ${img}`}
              fill
              className="object-cover object-center"
              sizes="(max-width: 768px) 100vw, 800px"
              quality={90}
            />
          </div>
          <figcaption className="mt-2 text-[11px] uppercase tracking-[0.18em] text-[var(--j-muted)]">
            Visual illustration for this section
          </figcaption>
        </figure>
      );
    }
  });

  return nodes;
}

export function ArticleView({
  slug,
  initialPost,
  initialRelated,
}: {
  slug: string;
  /** Server-rendered post (already localized) — lets crawlers see the full article in HTML. */
  initialPost?: JournalPost;
  initialRelated?: RelatedLite[];
}) {
  const [post, setPost] = useState<JournalPost | null>(initialPost ?? null);
  const [related, setRelated] = useState<RelatedLite[]>(initialRelated ?? []);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(!initialPost);
  const [stickyTitle, setStickyTitle] = useState(false);
  const { scrollYProgress } = useScroll();
  const heroScale = useTransform(scrollYProgress, [0, 0.2], [1, 1.08]);

  useEffect(() => {
    let alive = true;
    if (initialPost) {
      // Post came from the server; only the nav categories are fetched client-side.
      fetch("/api/content")
        .then((r) => r.json())
        .then((content) => {
          if (!alive) return;
          const list = (Array.isArray(content?.blogPosts) ? content.blogPosts : []) as JournalPost[];
          setCategories(
            Array.from(new Set(list.map((x) => x.category).filter((c): c is string => Boolean(c))))
          );
        })
        .catch(() => undefined);
      return () => {
        alive = false;
      };
    }
    Promise.all([
      fetch(`/api/blog/${encodeURIComponent(slug)}`).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/content").then((r) => r.json()).catch(() => ({ blogPosts: [] })),
    ])
      .then(([detail, content]) => {
        if (!alive) return;
        if (detail?.post) {
          const p = detail.post as JournalPost & { publishedAt?: string | Date };
          setPost({
            ...p,
            publishedAt:
              typeof p.publishedAt === "string"
                ? p.publishedAt
                : p.publishedAt
                  ? new Date(p.publishedAt).toISOString()
                  : undefined,
          });
          setRelated(Array.isArray(detail.related) ? detail.related : []);
        } else {
          setPost(null);
        }
        const list = (Array.isArray(content?.blogPosts) ? content.blogPosts : []) as JournalPost[];
        const cats: string[] = Array.from(
          new Set(list.map((x) => x.category).filter((c): c is string => Boolean(c)))
        );
        setCategories(cats);
      })
      .catch(() => {
        if (alive) setPost(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  useEffect(() => {
    const onScroll = () => setStickyTitle(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const gallery = useMemo(() => {
    const imgs = post?.gallery?.filter(Boolean) || [];
    if (imgs.length >= 5) return imgs.slice(0, 6);
    if (post?.coverImage) return [post.coverImage, ...imgs].slice(0, 6);
    return imgs;
  }, [post]);

  const products = useMemo(() => {
    const slugs = post?.promoteProducts || [];
    return slugs
      .map((s) => STORE_PRODUCTS.find((p) => p.slug === s))
      .filter(Boolean)
      .slice(0, 3);
  }, [post]);

  const minutes = readingTime(`${post?.title || ""} ${post?.excerpt || ""} ${post?.content || ""}`);

  const aiHref = useMemo(() => {
    const q = post?.aiPrompt || `Explain "${post?.title || ""}" simply for a Class 5 student in India.`;
    return `/ai?prefill=${encodeURIComponent(q)}`;
  }, [post]);

  const ecosystemLinks = useMemo(
    () =>
      ecosystemLinksForTopic(
        `${post?.title || ""} ${post?.category || ""} ${(post?.tags || []).join(" ")}`
      ),
    [post]
  );

  const share = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (navigator.share && post) {
      await navigator.share({ title: post.title, text: post.excerpt, url });
      return;
    }
    await navigator.clipboard?.writeText(url);
  };

  if (loading) {
    return (
      <div className="journal-root flex min-h-screen items-center justify-center text-[var(--j-muted)]">
        Loading story…
      </div>
    );
  }

  if (!post) {
    return (
      <div className="journal-root min-h-screen px-6 py-28">
        <h1 className="font-serif text-4xl">Story not found</h1>
        <Link href="/blog" className="mt-6 inline-block text-[var(--j-brand)]">
          ← Back to Journal
        </Link>
      </div>
    );
  }

  return (
    <div className="journal-root relative min-h-screen">
      <div className="journal-grain" />
      <JournalProgress />
      <JournalNav categories={categories} />

      <div
        className={`fixed left-0 right-0 top-[calc(4.25rem+2.6rem)] z-[65] border-b border-[var(--j-line)] bg-[rgba(7,11,16,0.85)] px-4 py-3 backdrop-blur-md transition sm:px-8 ${
          stickyTitle ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-2 opacity-0"
        }`}
      >
        <p className="truncate font-serif text-sm sm:text-base">{post.title}</p>
      </div>

      <article>
        <header className="px-4 pb-10 pt-[calc(7rem+2.6rem)] sm:px-8 lg:px-12">
          <nav aria-label="Breadcrumb" className="mb-6 text-[11px] uppercase tracking-[0.2em] text-[var(--j-muted)]">
            <Link href="/blog" className="hover:text-[var(--j-brand)]">
              Journal
            </Link>
            <span className="mx-2 opacity-40">/</span>
            <span>{post.category}</span>
          </nav>
          <p className="text-[11px] uppercase tracking-[0.35em] text-[var(--j-brand)]">{post.category}</p>
          <h1 className="mt-5 max-w-5xl font-serif text-4xl leading-[1.05] sm:text-6xl lg:text-7xl">
            {post.title}
          </h1>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-[11px] uppercase tracking-[0.22em] text-[var(--j-muted)]">
            <span>{post.author}</span>
            <span>{formatDate(post.publishedAt)}</span>
            <span>{minutes} min read</span>
            <button
              type="button"
              onClick={share}
              className="inline-flex items-center gap-2 text-[var(--j-brand)]"
              data-cursor="→"
            >
              <Share2 className="h-3.5 w-3.5" /> Share
            </button>
          </div>
        </header>

        <motion.div style={{ scale: heroScale }} className="relative mx-4 aspect-[21/9] overflow-hidden bg-[#111] sm:mx-8 lg:mx-12">
          <Image
            src={journalHeroFallback(post.coverImage)}
            alt={post.coverImage?.includes("/api/ai-images/") ? `${post.title} (AI illustration)` : post.title}
            fill
            priority
            className="object-cover object-center"
            sizes="100vw"
            quality={92}
          />
          {post.coverImage?.includes("/api/ai-images/") ? (
            <span className="absolute bottom-2 right-3 rounded bg-black/50 px-2 py-0.5 text-[10px] uppercase tracking-wide text-white/80">AI illustration</span>
          ) : null}
        </motion.div>

        <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
          <p className="font-serif text-2xl leading-relaxed text-[var(--j-paper)]/90">{post.excerpt}</p>

          <JournalTableOfContents content={post.content || post.excerpt} />

          <div className="mt-12 space-y-7 text-[1.05rem] leading-8 text-[var(--j-muted)]">
            {post.content ? renderBlocks(post.content, gallery, post.title) : null}
          </div>

          {gallery.length > 4 && (
            <section className="mt-16">
              <h2 className="font-serif text-3xl text-[var(--j-paper)]">More related pictures</h2>
              <p className="mt-2 text-sm text-[var(--j-muted)]">
                Related stock photos so you can see the idea, not only read it.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {gallery.map((src, i) => (
                  <div key={src + i} className={`relative overflow-hidden ${i === 0 ? "sm:col-span-2 aspect-[21/9]" : "aspect-[4/3]"}`}>
                    <Image
                      src={src}
                      alt={`${post.title} — visual ${i + 1}`}
                      fill
                      className="object-cover object-center"
                      sizes={i === 0 ? "100vw" : "50vw"}
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          <aside className="mt-16 border border-[var(--j-line)] bg-[rgba(16,185,129,0.06)] p-6 sm:p-8">
            <p className="text-[11px] uppercase tracking-[0.3em] text-[var(--j-brand)]">Know more with AI</p>
            <h2 className="mt-3 font-serif text-3xl text-[var(--j-paper)]">Still curious?</h2>
            <p className="mt-3 text-[var(--j-muted)]">
              This lesson is written for clear understanding. Ask Eben AI for more examples, Indian life stories, or harder words explained gently.
            </p>
            <div className="mt-6">
              <AskAiPanel
                mode="blog"
                title="Ask Eben AI about this lesson"
                placeholder="Explain this more simply…"
                context={`Title: ${post.title}\nExcerpt: ${post.excerpt}\n${(post.content || "").slice(0, 2500)}`}
                starters={[
                  "Explain this lesson in simpler English",
                  "Give 3 examples from Indian daily life",
                  "What should I learn next?",
                ]}
                fullPageHref={aiHref}
              />
            </div>
          </aside>

          {products.length > 0 && (
            <aside className="mt-10 border border-[var(--j-line)] p-6 sm:p-8">
              <p className="text-[11px] uppercase tracking-[0.3em] text-[var(--j-brand)]">Build next</p>
              <h2 className="mt-3 font-serif text-3xl text-[var(--j-paper)]">Tools that grow with learning</h2>
              <p className="mt-3 text-sm text-[var(--j-muted)]">
                Every lesson points you toward useful Ebenezer products — kits, playbooks, and SaaS.
              </p>
              <ul className="mt-6 space-y-4">
                {products.map((p) =>
                  p ? (
                    <li key={p.slug}>
                      <a href={CANONICAL_URLS.store} className="group flex items-start justify-between gap-4" data-cursor="SHOP">
                        <div>
                          <p className="font-serif text-xl text-[var(--j-paper)] group-hover:text-[var(--j-brand)]">{p.name}</p>
                          <p className="mt-1 text-sm text-[var(--j-muted)]">{p.tagline}</p>
                        </div>
                        <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[var(--j-brand)]" />
                      </a>
                    </li>
                  ) : null
                )}
              </ul>
              <a href={CANONICAL_URLS.store} className="mt-6 inline-block text-[11px] uppercase tracking-[0.22em] text-[var(--j-brand)]">
                Browse all products →
              </a>
            </aside>
          )}

          <div className="mt-16 flex flex-wrap gap-3">
            {(post.tags || []).map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-[var(--j-line)] px-3 py-1 text-[10px] uppercase tracking-[0.22em] text-[var(--j-muted)]"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </article>

      <section className="px-4 py-20 sm:px-8 lg:px-12">
        <h2 className="font-serif text-4xl sm:text-5xl">Related guides</h2>
        <p className="mt-3 max-w-2xl text-[var(--j-muted)]">
          More from Ebenezer Journal on similar topics.
        </p>
        {ecosystemLinks.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            {ecosystemLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-full border border-[var(--j-line)] px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-[var(--j-muted)] hover:border-[var(--j-brand)] hover:text-[var(--j-brand)]"
              >
                {link.label}
              </Link>
            ))}
          </div>
        )}
        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          {related.map((item) => (
            <Link
              key={item.id}
              href={`/blog/${item.slug}`}
              data-cursor="READ"
              className="group relative aspect-[3/4] overflow-hidden"
            >
              <Image
                src={journalHeroFallback(item.coverImage)}
                alt={item.title}
                fill
                className="object-cover transition duration-700 group-hover:scale-105"
                sizes="33vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--j-brand)]">{item.category}</p>
                <h3 className="mt-2 font-serif text-2xl leading-tight">{item.title}</h3>
                <span className="mt-4 inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.2em] text-[var(--j-paper)]">
                  Read <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <footer className="border-t border-[var(--j-line)] px-4 py-16 sm:px-8 lg:px-12">
        <h3 className="font-serif text-5xl sm:text-7xl">
          SEE YOU
          <br />
          IN THE NEXT STORY.
        </h3>
        <div className="mt-8 flex flex-wrap gap-6 text-sm text-[var(--j-muted)]">
          <Link href="/blog" className="hover:text-[var(--j-brand)]">
            All stories
          </Link>
          <a href={CANONICAL_URLS.ai} className="hover:text-[var(--j-brand)]">
            Eben AI
          </a>
          <a href={CANONICAL_URLS.store} className="hover:text-[var(--j-brand)]">
            Store
          </a>
          <a href="/api/blog/rss" className="hover:text-[var(--j-brand)]">
            RSS feed
          </a>
        </div>
        <SiteContactLinks
          className="mt-8 text-sm text-[var(--j-muted)]"
          linkClassName="hover:text-[var(--j-brand)]"
        />
        <SiteLegalLinks className="mt-4 text-xs text-[var(--j-muted)]" linkClassName="hover:text-[var(--j-brand)]" />
      </footer>
    </div>
  );
}
