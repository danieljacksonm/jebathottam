/**
 * Cuelinks auto-link widget (channel/cid from NEXT_PUBLIC_CUELINKS_CID).
 * - Loaded with strategy="lazyOnload" (after window load / idle) so it does not affect LCP.
 * - Amazon guard: Amazon links stay on our own Associates tag (ebenezerdigit-21).
 *   Original Amazon hrefs are remembered and restored if the widget rewrites them
 *   (MutationObserver + capture-phase click guard).
 * Render only on Ebenezer-owned hosts (see app/layout.tsx, app/blog/layout.tsx).
 */
import Script from "next/script";

const AMAZON_GUARD = `(function(){
var AMZ=/(^|\\.)(amazon\\.(in|com)|amzn\\.(in|to))$/i,TAG="ebenezerdigit-21";
function isAmz(h){try{return AMZ.test(new URL(h,location.href).hostname)}catch(e){return false}}
function fix(a){var o=a.getAttribute("data-eb-amz");if(!o){var h=a.getAttribute("href");if(!h||!isAmz(h))return;try{var u=new URL(h,location.href);if(!/amzn\\./i.test(u.hostname))u.searchParams.set("tag",TAG);o=u.toString()}catch(e){o=h}a.setAttribute("data-eb-amz",o)}if(a.getAttribute("href")!==o)a.setAttribute("href",o)}
function scan(r){(r.querySelectorAll?r:document).querySelectorAll("a[href],a[data-eb-amz]").forEach(fix)}
scan(document);
new MutationObserver(function(ms){ms.forEach(function(m){if(m.type==="attributes"&&m.target.tagName==="A"&&m.target.hasAttribute("data-eb-amz"))fix(m.target);m.addedNodes&&m.addedNodes.forEach(function(n){if(n.nodeType===1){if(n.tagName==="A")fix(n);else scan(n)}})})}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["href"]});
["mousedown","touchstart","click","auxclick"].forEach(function(t){document.addEventListener(t,function(e){var a=e.target&&e.target.closest&&e.target.closest("a[data-eb-amz]");if(a)fix(a)},true)});
})();`;

export default function CuelinksWidget() {
  const cid = process.env.NEXT_PUBLIC_CUELINKS_CID;
  if (!cid) return null;
  return (
    <>
      <Script id="eb-amazon-guard" strategy="lazyOnload">{AMAZON_GUARD}</Script>
      <Script id="cuelinks-cid" strategy="lazyOnload">{`var cId = ${JSON.stringify(cid)};`}</Script>
      <Script id="cuelinks-js" src="https://cdn0.cuelinks.com/js/cuelinksv2.js" strategy="lazyOnload" />
    </>
  );
}
