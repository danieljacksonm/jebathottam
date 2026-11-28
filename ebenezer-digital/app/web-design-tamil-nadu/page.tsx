import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-url";
import { LocalPage } from "@/components/studio-services/LocalPage";

export const metadata: Metadata = pageMetadata({
  title: "Website Design & Development in Tamil Nadu | Ebenezer Digital",
  description:
    "Website design, e-commerce and custom software for businesses across Tamil Nadu — Madurai, Chennai, Coimbatore, Tiruchirappalli, Tirunelveli and more.",
  path: "/web-design-tamil-nadu",
});

export default function Page() {
  return (
    <LocalPage
      path="/web-design-tamil-nadu"
      kicker="Tamil Nadu"
      title="WEBSITES FOR TAMIL NADU BUSINESSES."
      intro="From our base in Madurai we design and build websites, online stores and business software for clients across Tamil Nadu. Projects run over phone, WhatsApp and video calls, with bilingual Tamil and English content where it helps your customers."
      area={{ type: "State", name: "Tamil Nadu" }}
      nearby={["Madurai", "Chennai", "Coimbatore", "Tiruchirappalli", "Salem", "Tirunelveli", "Thoothukudi", "Kodaikanal"]}
      points={[
        ["Tamil and English", "Proper Tamil pages with correct language tags, not machine-translated afterthoughts."],
        ["Works on every phone", "Light, fast pages that load on mobile data in towns and villages, not just city Wi-Fi."],
        ["GST-ready software", "Billing, invoices and stock tools built for how Indian shops actually work."],
        ["Remote, but close", "Clear written scope, preview links and WhatsApp updates through the whole project."],
      ]}
    />
  );
}
