import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-url";
import { LocalPage } from "@/components/studio-services/LocalPage";

export const metadata: Metadata = pageMetadata({
  title: "Web Design in Madurai | Ebenezer Digital Services",
  description:
    "Website design and development in Madurai: custom business websites, online stores, GST billing software and local SEO by Ebenezer Digital Services.",
  path: "/web-design-madurai",
});

export default function Page() {
  return (
    <LocalPage
      path="/web-design-madurai"
      kicker="Madurai · Tamil Nadu"
      title="WEB DESIGN IN MADURAI."
      intro="Ebenezer Digital Services is a Madurai web design and software studio. We design and build websites, online stores and billing software for local shops, clinics, schools, churches and service businesses."
      area={{ type: "City", name: "Madurai" }}
      nearby={["Dindigul", "Virudhunagar", "Sivaganga", "Theni", "Thoothukudi", "Tirunelveli"]}
      points={[
        ["Talk in Tamil", "Explain your business in Tamil or English, on a call or on WhatsApp."],
        ["Built for local customers", "Click-to-call, WhatsApp, Google Maps and Tamil pages, so people nearby can reach you in one tap."],
        ["One accountable team", "Design, development, hosting and support from the same people — no hand-offs."],
        ["You own it", "Domain, content and code are yours. We hand over logins and keep you independent."],
      ]}
    />
  );
}
