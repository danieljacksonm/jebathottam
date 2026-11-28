import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { getJournalPostsForPage } from "@/lib/journal-list";
import BlogIndexClient from "./BlogIndexClient";
import { JournalHome } from "./components/JournalHome";
import { getJournalHomeData } from "./home-data";

export const revalidate = 300;

export default async function BlogIndexPage({
  searchParams,
}: {
  searchParams?: { cat?: string; q?: string };
}) {
  // Filtered views (?cat= / ?q=) keep the interactive archive; the front page is fully server-rendered.
  if (searchParams?.cat || searchParams?.q) {
    const { posts, categories } = await getJournalPostsForPage({ limit: 48 });
    return <BlogIndexClient initialPosts={posts} initialCategories={categories} />;
  }
  const locale = resolveRequestLocale();
  const data = await getJournalHomeData(locale);
  return <JournalHome data={data} locale={locale} />;
}
