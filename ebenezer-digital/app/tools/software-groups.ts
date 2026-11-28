import { TOOL_CATEGORY_GROUPS, type ToolGroupId } from "./taxonomy";
import { TOOLS, type Tool } from "./data";

/** Public category pages on tools.ebenezerdigital.com/category/{id}. */
export const SOFTWARE_GROUP_META: Record<ToolGroupId, { title: string; h1: string; blurb: string }> = {
  ai: { title: "Best AI Tools for Writing, Coding, Images & Voice", h1: "AI tools", blurb: "Assistants for writing, research, coding, images, video and voice. What each is good at, what it costs and when to skip it." },
  business: { title: "Best Business Software — CRM, GST Billing, Payments & WhatsApp", h1: "Business software", blurb: "CRM, GST invoicing, accounting, payments, WhatsApp messaging and team tools for small businesses, with India-first picks." },
  development: { title: "Best Web Hosting & Developer Platforms", h1: "Hosting and developer tools", blurb: "Shared and managed hosting, cloud servers, databases, deployment and security tools, from first website to production app." },
  design: { title: "Best Design, Video & Website Builder Tools", h1: "Design and website tools", blurb: "Graphic design, logo makers, video, prototyping and no-code website builders." },
  marketing: { title: "Best SEO, Email & Social Media Marketing Tools", h1: "Marketing tools", blurb: "SEO suites, email marketing, social scheduling and analytics for growing an audience." },
};

export function toolsInGroup(id: string): Tool[] {
  const g = TOOL_CATEGORY_GROUPS.find((x) => x.id === id);
  if (!g) return [];
  return TOOLS.filter((t) => g.categories.includes(t.category)).sort((a, b) => Number(Boolean(b.highlighted)) - Number(Boolean(a.highlighted)) || b.rating - a.rating);
}

export { TOOL_CATEGORY_GROUPS };
