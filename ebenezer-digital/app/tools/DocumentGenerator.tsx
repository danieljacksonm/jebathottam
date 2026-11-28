"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toIndianWords } from "./_free/impl/extra";
import { localISODate } from "./_free/ui";
import "./document-generator.css";

type Line = { name: string; qty: number; rate: number; tax: number };

type Props = {
  kind: "invoice" | "quotation" | "receipt" | "purchase_order";
  title: string;
  backHref?: string;
  /** Rendered inside the shared free-tool page (hero, FAQ, JSON-LD come from there). */
  embedded?: boolean;
};

export function DocumentGenerator({ kind, title, backHref = "/free-tools", embedded = false }: Props) {
  const [biz, setBiz] = useState("Your Shop Name");
  const [bizMeta, setBizMeta] = useState("City · GSTIN / Tax ID");
  const [client, setClient] = useState(
    kind === "receipt" ? "Walk-in customer" : kind === "purchase_order" ? "Supplier name" : "Customer name"
  );
  const [clientMeta, setClientMeta] = useState(
    kind === "purchase_order" ? "Supplier phone / address" : "Phone / address"
  );
  const [docNo, setDocNo] = useState(
    kind === "invoice"
      ? "INV-1001"
      : kind === "quotation"
        ? "QT-1001"
        : kind === "purchase_order"
          ? "PO-1001"
          : "RCP-1001"
  );
  const [date, setDate] = useState(localISODate);
  const [valid, setValid] = useState("");
  const [notes, setNotes] = useState(
    kind === "quotation"
      ? "Validity 7 days. 50% advance to confirm."
      : kind === "receipt"
        ? "Amount received. Thank you."
        : kind === "purchase_order"
          ? "Deliver within 7 days. Payment as per agreed terms."
          : "Thank you for your business."
  );
  const [lines, setLines] = useState<Line[]>([
    { name: kind === "purchase_order" ? "Stock item" : "Item / service", qty: 1, rate: 1000, tax: kind === "receipt" ? 0 : 18 },
  ]);
  const [paymentMode, setPaymentMode] = useState("Cash / UPI");
  const [inter, setInter] = useState(false);

  // Remember the seller's own details on this device only (never uploaded).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("ebz-docgen-biz") || "null");
      if (saved?.biz) setBiz(saved.biz);
      if (saved?.bizMeta) setBizMeta(saved.bizMeta);
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("ebz-docgen-biz", JSON.stringify({ biz, bizMeta }));
    } catch {
      /* ignore */
    }
  }, [biz, bizMeta]);

  const totals = useMemo(() => {
    let sub = 0;
    let tax = 0;
    for (const l of lines) {
      const line = (Number(l.qty) || 0) * (Number(l.rate) || 0);
      sub += line;
      tax += line * ((Number(l.tax) || 0) / 100);
    }
    return { sub, tax, grand: sub + tax };
  }, [lines]);

  const money = (n: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(n || 0);

  const setLine = (i: number, patch: Partial<Line>) => {
    setLines((prev) => prev.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));
  };

  const kicker =
    kind === "invoice"
      ? "INVOICE"
      : kind === "quotation"
        ? "QUOTATION"
        : kind === "purchase_order"
          ? "PURCHASE ORDER"
          : "RECEIPT";
  const numberLabel =
    kind === "invoice"
      ? "Invoice no."
      : kind === "quotation"
        ? "Quote no."
        : kind === "purchase_order"
          ? "PO no."
          : "Receipt no.";
  const partyLabel =
    kind === "receipt" ? "Received from" : kind === "purchase_order" ? "Supplier" : "Bill to";
  const partyField = kind === "purchase_order" ? "Supplier" : kind === "receipt" ? "Customer" : "Client";

  return (
    <div className={embedded ? "docgen embedded" : "docgen"}>
      <header className="docgen-bar">
        {embedded ? <span /> : <Link href={backHref}>← All free tools</Link>}
        {embedded ? null : <strong>{title}</strong>}
        <button type="button" onClick={() => window.print()}>
          Print / Save PDF
        </button>
      </header>

      <div className="docgen-grid">
        <form className="docgen-form" onSubmit={(e) => e.preventDefault()}>
          <label>
            Your business
            <input value={biz} onChange={(e) => setBiz(e.target.value)} />
          </label>
          <label>
            Business details
            <input value={bizMeta} onChange={(e) => setBizMeta(e.target.value)} />
          </label>
          <label>
            {partyField}
            <input value={client} onChange={(e) => setClient(e.target.value)} />
          </label>
          <label>
            {partyField} details
            <input value={clientMeta} onChange={(e) => setClientMeta(e.target.value)} />
          </label>
          <div className="docgen-row">
            <label>
              {numberLabel}
              <input value={docNo} onChange={(e) => setDocNo(e.target.value)} />
            </label>
            <label>
              Date
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
          </div>
          {(kind === "quotation" || kind === "purchase_order") && (
            <label>
              {kind === "purchase_order" ? "Needed by" : "Valid until"}
              <input type="date" value={valid} onChange={(e) => setValid(e.target.value)} />
            </label>
          )}
          {kind === "receipt" && (
            <label>
              Payment mode
              <input value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} placeholder="Cash / UPI / Card" />
            </label>
          )}
          <p className="docgen-k">Line items</p>
          <div className="docgen-line docgen-line-head" aria-hidden="true">
            <span>Item</span>
            <span>Qty</span>
            <span>Rate ₹</span>
            <span>Tax %</span>
            <span />
          </div>
          {lines.map((l, i) => (
            <div key={i} className="docgen-line">
              <input aria-label={`Item ${i + 1} name`} placeholder="Item" value={l.name} onChange={(e) => setLine(i, { name: e.target.value })} />
              <input aria-label={`Item ${i + 1} quantity`} type="number" min={0} inputMode="decimal" placeholder="Qty" value={Number.isNaN(l.qty) ? "" : l.qty} onChange={(e) => setLine(i, { qty: e.target.value === "" ? NaN : Number(e.target.value) })} />
              <input aria-label={`Item ${i + 1} rate`} type="number" min={0} inputMode="decimal" placeholder="Rate" value={Number.isNaN(l.rate) ? "" : l.rate} onChange={(e) => setLine(i, { rate: e.target.value === "" ? NaN : Number(e.target.value) })} />
              <input aria-label={`Item ${i + 1} tax percent`} type="number" min={0} inputMode="decimal" placeholder="Tax %" value={Number.isNaN(l.tax) ? "" : l.tax} onChange={(e) => setLine(i, { tax: e.target.value === "" ? NaN : Number(e.target.value) })} />
              <button
                type="button"
                className="docgen-x"
                aria-label={`Remove item ${i + 1}`}
                disabled={lines.length === 1}
                onClick={() => setLines((p) => p.filter((_, k) => k !== i))}
              >
                ✕
              </button>
            </div>
          ))}
          <button type="button" onClick={() => setLines((p) => [...p, { name: "", qty: 1, rate: 0, tax: 0 }])}>
            Add line
          </button>
          {kind !== "receipt" ? (
            <label className="docgen-check">
              <input type="checkbox" checked={inter} onChange={(e) => setInter(e.target.checked)} /> Inter-state supply (IGST instead of CGST + SGST)
            </label>
          ) : null}
          <label>
            Notes / terms
            <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
        </form>

        <article className="docgen-paper" id="print-area">
          <p className="docgen-kicker">{kicker}</p>
          <h2 className="docgen-biz">{biz}</h2>
          <p>{bizMeta}</p>
          <div className="docgen-meta">
            <div>
              <strong>{partyLabel}</strong>
              <p>{client}</p>
              <p>{clientMeta}</p>
            </div>
            <div>
              <p>No. {docNo}</p>
              <p>Date {date}</p>
              {(kind === "quotation" || kind === "purchase_order") && valid ? (
                <p>
                  {kind === "purchase_order" ? "Needed by" : "Valid until"} {valid}
                </p>
              ) : null}
              {kind === "receipt" ? <p>Paid via {paymentMode}</p> : null}
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Rate</th>
                <th>Tax</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => {
                const amt = (Number(l.qty) || 0) * (Number(l.rate) || 0);
                return (
                  <tr key={i}>
                    <td>{l.name || "—"}</td>
                    <td>{Number(l.qty) || 0}</td>
                    <td>{money(Number(l.rate) || 0)}</td>
                    <td>{Number(l.tax) || 0}%</td>
                    <td>{money(amt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="docgen-tot">
            <p>Subtotal {money(totals.sub)}</p>
            {totals.tax > 0 && kind !== "receipt" && !inter ? (
              <>
                <p>CGST {money(totals.tax / 2)}</p>
                <p>SGST {money(totals.tax / 2)}</p>
              </>
            ) : (
              <p>{totals.tax > 0 && kind !== "receipt" ? "IGST" : "Tax"} {money(totals.tax)}</p>
            )}
            <p>
              <strong>
                {kind === "receipt" ? "Amount received" : kind === "purchase_order" ? "Order total" : "Total"}{" "}
                {money(totals.grand)}
              </strong>
            </p>
          </div>
          <p className="docgen-words">
            Amount in words: Rupees {toIndianWords(Math.floor(Math.round(totals.grand * 100) / 100))}
            {Math.round(totals.grand * 100) % 100 ? ` and ${toIndianWords(Math.round(totals.grand * 100) % 100)} Paise` : ""} Only
          </p>
          <p className="docgen-notes">{notes}</p>
        </article>
      </div>
    </div>
  );
}
