import Link from "next/link";
import { SocialIconLinks } from "@/components/SocialIconLinks";
import { SITE_WHATSAPP_URL } from "@/lib/site-contact";

export function CatalogFooter() {
  return (
    <footer className="pf">
      <div className="c-page pf-grid">
        <div>
          <p className="pf-h">Ebenezer Products</p>
          <p className="pf-t">
            We shortlist phones and gadgets sold on Amazon.in, explain the trade-offs in plain language, and link you to the exact listing. No paid placements.
          </p>
          <SocialIconLinks className="mt-3 flex gap-3" linkClassName="text-inherit opacity-70 hover:opacity-100" />
        </div>
        <div>
          <p className="pf-h">Shop</p>
          <ul>
            <li><Link href="/smartphones">Mobiles by budget</Link></li>
            <li><Link href="/headphones">Wireless earbuds</Link></li>
            <li><Link href="/smartwatches">Smartwatches</Link></li>
            <li><Link href="/laptops">Laptops</Link></li>
            <li><Link href="/power-banks">Power banks</Link></li>
          </ul>
        </div>
        <div>
          <p className="pf-h">About</p>
          <ul>
            <li><a href="https://ebenezerdigital.com/about">About Ebenezer Digital</a></li>
            <li><a href="https://ebenezerdigital.com/contact">Contact</a></li>
            <li><Link href="/privacy">Privacy</Link></li>
            <li><Link href="/terms">Terms</Link></li>
          </ul>
        </div>
        <div>
          <p className="pf-h">Contact</p>
          <address className="pf-t not-italic">
            Ebenezer Digital Services<br />
            Madurai, Tamil Nadu, India<br />
            <a href="mailto:info@ebenezerdigital.com">info@ebenezerdigital.com</a><br />
            <a href="tel:+919894496560">+91 98944 96560</a><br />
            <a href={SITE_WHATSAPP_URL} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          </address>
        </div>
      </div>
      <div className="c-page pf-legal">
        <p>
          As an Amazon Associate, Ebenezer Digital earns from qualifying purchases. Prices and availability are set by Amazon and change often — the price you see on Amazon at checkout is the one that applies. Product images are supplied by Amazon and belong to their owners.
        </p>
        <p>© {new Date().getFullYear()} Ebenezer Digital Services, Madurai.</p>
      </div>
    </footer>
  );
}
