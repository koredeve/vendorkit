"use client";
import { useState, useEffect } from "react";

type Reply = { tone: string; reply: string };
type Item  = { desc: string; qty: number; price: number };
type Tab   = "reply" | "receipt";

const BUSINESS_TYPES = [
  "Fashion & Clothing", "Food & Catering", "Electronics & Gadgets",
  "Beauty & Cosmetics", "Groceries & Foodstuff", "Furniture & Home",
  "Phone Accessories", "General Merchandise", "Services & Freelance", "Other",
];
const PAYMENT_METHODS = ["Bank Transfer", "Cash", "POS", "Part Payment", "Crypto"];

const TONE_COLOR: Record<string, string> = { Professional:"#1e40af", Friendly:"#15803d", Quick:"#92400e" };
const TONE_BG:    Record<string, string> = { Professional:"#eff6ff", Friendly:"#f0fdf4", Quick:"#fffbeb" };

const TODAY = new Date().toISOString().split("T")[0];
const fmt   = (n: number) => "₦" + n.toLocaleString();
const pad   = (n: number) => String(n).padStart(4, "0");

function emptyItem(): Item { return { desc: "", qty: 1, price: 0 }; }

const inputCls = "w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-green-400 bg-white text-gray-900";
const labelCls = "block text-xs font-semibold text-gray-500 mb-1 mt-3 uppercase tracking-wide";

export default function Home() {
  const [tab, setTab] = useState<Tab>("reply");

  // ── Reply state ──
  const [bizType, setBizType]     = useState(BUSINESS_TYPES[0]);
  const [message, setMessage]     = useState("");
  const [replies, setReplies]     = useState<Reply[]>([]);
  const [loading, setLoading]     = useState(false);
  const [genError, setGenError]   = useState("");
  const [copied, setCopied]       = useState<number | null>(null);

  // ── Receipt state ──
  const [bizName, setBizName]     = useState("");
  const [bizPhone, setBizPhone]   = useState("");
  const [bizAddr, setBizAddr]     = useState("");
  const [custName, setCustName]   = useState("");
  const [date, setDate]           = useState(TODAY);
  const [items, setItems]         = useState<Item[]>([emptyItem()]);
  const [payMethod, setPayMethod] = useState(PAYMENT_METHODS[0]);
  const [discount, setDiscount]   = useState(0);
  const [notes, setNotes]         = useState("");
  const [receiptNum, setReceiptNum] = useState(1);
  const [waCopied, setWaCopied]   = useState(false);
  const [printError, setPrintError] = useState("");

  // Load persisted business info and receipt counter from localStorage
  useEffect(() => {
    const biz = localStorage.getItem("vk_biz");
    if (biz) { const b = JSON.parse(biz); setBizName(b.name||""); setBizPhone(b.phone||""); setBizAddr(b.addr||""); }
    const num = localStorage.getItem("vk_receipt_num");
    if (num) setReceiptNum(parseInt(num));
  }, []);

  // Persist business info when it changes
  useEffect(() => {
    if (bizName || bizPhone || bizAddr) {
      localStorage.setItem("vk_biz", JSON.stringify({ name: bizName, phone: bizPhone, addr: bizAddr }));
    }
  }, [bizName, bizPhone, bizAddr]);

  // ── Calculations ──
  const filledItems = items.filter(i => i.desc.trim());
  const subtotal    = filledItems.reduce((s, i) => s + i.qty * i.price, 0);
  const total       = Math.max(0, subtotal - discount);

  // ── Reply generator ──
  async function generateReplies() {
    if (!message.trim()) return;
    setLoading(true); setGenError(""); setReplies([]);
    try {
      const res  = await fetch("/api/reply", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessType: bizType, message }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setReplies(data.replies);
    } catch (e: unknown) {
      setGenError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally { setLoading(false); }
  }

  function copyReply(text: string, idx: number) {
    navigator.clipboard.writeText(text);
    setCopied(idx);
    setTimeout(() => setCopied(null), 2000);
  }

  // ── Receipt helpers ──
  function updateItem(idx: number, field: keyof Item, val: string | number) {
    setItems(prev => prev.map((it, i) => i === idx ? { ...it, [field]: val } : it));
  }
  function addItem()         { setItems(p => [...p, emptyItem()]); }
  function removeItem(i: number) { setItems(p => p.filter((_, j) => j !== i)); }

  function newReceipt() {
    setCustName(""); setDate(TODAY); setItems([emptyItem()]);
    setPayMethod(PAYMENT_METHODS[0]); setDiscount(0); setNotes("");
    setPrintError("");
  }

  function receiptAsText(): string {
    return [
      `🧾 *RECEIPT — ${bizName}*`,
      bizPhone  ? `📞 ${bizPhone}` : "",
      bizAddr   ? `📍 ${bizAddr}`  : "",
      `────────────────`,
      `👤 Customer: ${custName}`,
      `📅 Date: ${date}   |   Ref: #${pad(receiptNum)}`,
      `────────────────`,
      ...filledItems.map(i => `• ${i.qty}x ${i.desc}\n  ${fmt(i.qty * i.price)}`),
      `────────────────`,
      discount > 0 ? `Subtotal: ${fmt(subtotal)}` : "",
      discount > 0 ? `Discount: -${fmt(discount)}` : "",
      `💰 *TOTAL: ${fmt(total)}*`,
      `💳 Payment: ${payMethod}`,
      notes ? `📝 ${notes}` : "",
      ``,
      `Thank you for your patronage! 🙏`,
    ].filter(l => l !== undefined && l !== null && !(l === "" && !notes)).join("\n");
  }

  function copyAsWhatsApp() {
    navigator.clipboard.writeText(receiptAsText());
    setWaCopied(true);
    setTimeout(() => setWaCopied(false), 2500);
  }

  function shareWhatsApp() {
    window.open(`https://wa.me/?text=${encodeURIComponent(receiptAsText())}`, "_blank");
  }

  function printReceipt() {
    if (!bizName.trim() || !custName.trim()) {
      setPrintError("Please fill in Business Name and Customer Name before printing.");
      return;
    }
    if (filledItems.length === 0) {
      setPrintError("Please add at least one item.");
      return;
    }
    setPrintError("");
    const next = receiptNum + 1;
    localStorage.setItem("vk_receipt_num", String(next));
    setReceiptNum(next);
    window.print();
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f0fdf4", fontFamily: "'Segoe UI', Arial, sans-serif" }}>

      {/* ── Header ── */}
      <div className="no-print" style={{ background: "linear-gradient(135deg,#14532d,#16a34a)", padding: "20px 24px 0" }}>
        <div style={{ maxWidth: 740, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 2 }}>
            <span style={{ fontSize: 26 }}>🛒</span>
            <span style={{ fontSize: 21, fontWeight: 800, color: "#fff", letterSpacing: -0.5 }}>VendorKit</span>
          </div>
          <p style={{ color: "#bbf7d0", fontSize: 12, marginBottom: 18 }}>WhatsApp business tools — AI replies & instant receipts</p>
          <div style={{ display: "flex", gap: 4 }}>
            {(["reply", "receipt"] as Tab[]).map(t => (
              <button key={t} onClick={() => setTab(t)} style={{
                padding: "9px 22px", borderRadius: "8px 8px 0 0", border: "none", cursor: "pointer",
                fontWeight: 600, fontSize: 13,
                background: tab === t ? "#fff" : "rgba(255,255,255,0.15)",
                color: tab === t ? "#15803d" : "#fff", transition: "all .2s",
              }}>
                {t === "reply" ? "💬 Reply Generator" : "🧾 Receipt Generator"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 740, margin: "0 auto", padding: "24px 16px 80px" }}>

        {/* ════════════════════════════════════
            REPLY TAB
        ════════════════════════════════════ */}
        {tab === "reply" && (
          <div className="no-print" style={{ display: "flex", flexDirection: "column", gap: 14 }}>

            <div style={{ background: "#fff", borderRadius: 12, padding: 20, boxShadow: "0 1px 4px rgba(0,0,0,.06)" }}>
              <label className={labelCls} style={{ marginTop: 0 }}>Business Type</label>
              <select value={bizType} onChange={e => setBizType(e.target.value)}
                style={{ width: "100%", border: "1px solid #d1fae5", borderRadius: 8, padding: "8px 12px", fontSize: 13, outline: "none", background: "#f0fdf4", color: "#111" }}>
                {BUSINESS_TYPES.map(b => <option key={b}>{b}</option>)}
              </select>

              <label className={labelCls}>Customer&apos;s WhatsApp Message</label>
              <textarea value={message} onChange={e => setMessage(e.target.value)}
                placeholder="Paste what the customer sent you..."
                rows={4}
                style={{ width: "100%", border: "1px solid #d1fae5", borderRadius: 8, padding: "10px 12px", fontSize: 13, outline: "none", resize: "vertical", fontFamily: "inherit", boxSizing: "border-box" }}
              />
              <p style={{ fontSize: 11, color: "#9ca3af", textAlign: "right", marginTop: 2 }}>{message.length} chars</p>

              <button onClick={generateReplies} disabled={loading || !message.trim()} style={{
                marginTop: 8, width: "100%", padding: "11px 0", borderRadius: 8, border: "none",
                background: loading || !message.trim() ? "#d1fae5" : "linear-gradient(135deg,#16a34a,#15803d)",
                color: loading || !message.trim() ? "#6ee7b7" : "#fff",
                fontWeight: 700, fontSize: 14, cursor: loading || !message.trim() ? "not-allowed" : "pointer",
              }}>
                {loading ? "Generating…" : "✨ Generate 3 Replies"}
              </button>
              {genError && <p style={{ color: "#dc2626", fontSize: 12, marginTop: 8 }}>{genError}</p>}
            </div>

            {/* Empty state hint */}
            {replies.length === 0 && !loading && (
              <div style={{ textAlign: "center", padding: "30px 20px", color: "#9ca3af" }}>
                <p style={{ fontSize: 28, marginBottom: 8 }}>💬</p>
                <p style={{ fontSize: 13 }}>Paste a customer message above and click Generate — you&apos;ll get 3 ready-to-send replies instantly.</p>
              </div>
            )}

            {/* Reply cards */}
            {replies.map((r, i) => (
              <div key={i} style={{ background: TONE_BG[r.tone] ?? "#fff", borderRadius: 12, padding: 16, border: "1px solid", borderColor: TONE_BG[r.tone] ?? "#e5e7eb", boxShadow: "0 1px 4px rgba(0,0,0,.05)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <span style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1, color: TONE_COLOR[r.tone] ?? "#374151" }}>{r.tone}</span>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <span style={{ fontSize: 10, color: "#9ca3af" }}>{r.reply.length} chars</span>
                    <button onClick={() => copyReply(r.reply, i)} style={{
                      padding: "4px 12px", borderRadius: 6, border: "none", cursor: "pointer",
                      fontSize: 11, fontWeight: 600,
                      background: copied === i ? "#16a34a" : "#fff",
                      color: copied === i ? "#fff" : "#374151",
                      boxShadow: "0 1px 3px rgba(0,0,0,.1)", transition: "all .2s",
                    }}>
                      {copied === i ? "✓ Copied!" : "Copy"}
                    </button>
                  </div>
                </div>
                <p style={{ fontSize: 13, color: "#1f2937", lineHeight: 1.75, whiteSpace: "pre-wrap", margin: 0 }}>{r.reply}</p>
              </div>
            ))}
          </div>
        )}

        {/* ════════════════════════════════════
            RECEIPT TAB
        ════════════════════════════════════ */}
        {tab === "receipt" && (
          <>
            {/* Form */}
            <div className="no-print" style={{ background: "#fff", borderRadius: 12, padding: 20, boxShadow: "0 1px 4px rgba(0,0,0,.06)", marginBottom: 20 }}>

              {/* Business info */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <p style={{ fontWeight: 700, fontSize: 14, color: "#15803d", margin: 0 }}>Your Business Info</p>
                <span style={{ fontSize: 11, color: "#9ca3af" }}>Auto-saved</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label className={labelCls}>Business Name *</label>
                  <input className={inputCls} value={bizName} onChange={e => setBizName(e.target.value)} placeholder="e.g. Amaka Boutique" />
                </div>
                <div>
                  <label className={labelCls}>Phone / WhatsApp</label>
                  <input className={inputCls} value={bizPhone} onChange={e => setBizPhone(e.target.value)} placeholder="08012345678" />
                </div>
              </div>
              <label className={labelCls}>Address (optional)</label>
              <input className={inputCls} value={bizAddr} onChange={e => setBizAddr(e.target.value)} placeholder="e.g. 12 Adeniran St, Ibadan" />

              {/* Customer info */}
              <p style={{ fontWeight: 700, fontSize: 14, color: "#15803d", margin: "18px 0 0" }}>Customer & Order</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 100px", gap: 10 }}>
                <div>
                  <label className={labelCls}>Customer Name *</label>
                  <input className={inputCls} value={custName} onChange={e => setCustName(e.target.value)} placeholder="e.g. Mrs Bello" />
                </div>
                <div>
                  <label className={labelCls}>Date</label>
                  <input className={inputCls} type="date" value={date} onChange={e => setDate(e.target.value)} />
                </div>
                <div>
                  <label className={labelCls}>Receipt #</label>
                  <input className={inputCls} type="number" value={receiptNum} onChange={e => setReceiptNum(Number(e.target.value))} />
                </div>
              </div>

              {/* Items */}
              <p style={{ fontWeight: 700, fontSize: 14, color: "#15803d", margin: "18px 0 8px" }}>Items</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 54px 100px 28px", gap: "4px 6px", marginBottom: 4 }}>
                {["Description", "Qty", "Unit Price (₦)", ""].map(h => (
                  <span key={h} style={{ fontSize: 10, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", paddingLeft: 4 }}>{h}</span>
                ))}
              </div>
              {items.map((item, i) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 54px 100px 28px", gap: "4px 6px", marginBottom: 6 }}>
                  <input className={inputCls} value={item.desc} onChange={e => updateItem(i, "desc", e.target.value)} placeholder="Item name" />
                  <input className={inputCls} type="number" min={1} value={item.qty} onChange={e => updateItem(i, "qty", Math.max(1, Number(e.target.value)))} style={{ textAlign: "center" }} />
                  <input className={inputCls} type="number" min={0} value={item.price === 0 ? "" : item.price} onChange={e => updateItem(i, "price", Number(e.target.value))} placeholder="0" />
                  <button onClick={() => removeItem(i)} disabled={items.length === 1}
                    style={{ background: "#fee2e2", border: "none", borderRadius: 6, color: "#dc2626", cursor: items.length === 1 ? "not-allowed" : "pointer", fontWeight: 700, fontSize: 16, opacity: items.length === 1 ? 0.3 : 1 }}>×</button>
                </div>
              ))}
              <button onClick={addItem} style={{ fontSize: 12, color: "#16a34a", fontWeight: 600, background: "none", border: "1px dashed #86efac", borderRadius: 6, padding: "6px 14px", cursor: "pointer", marginTop: 4 }}>
                + Add Item
              </button>

              {/* Discount, payment, notes */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginTop: 16 }}>
                <div>
                  <label className={labelCls}>Discount (₦)</label>
                  <input className={inputCls} type="number" min={0} value={discount === 0 ? "" : discount} onChange={e => setDiscount(Number(e.target.value))} placeholder="0" />
                </div>
                <div>
                  <label className={labelCls}>Payment Method</label>
                  <select value={payMethod} onChange={e => setPayMethod(e.target.value)}
                    style={{ width: "100%", border: "1px solid #d1d5db", borderRadius: 8, padding: "8px 10px", fontSize: 13, outline: "none", background: "#fff", color: "#111" }}>
                    {PAYMENT_METHODS.map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Notes</label>
                  <input className={inputCls} value={notes} onChange={e => setNotes(e.target.value)} placeholder="e.g. Balance ₦2k pending" />
                </div>
              </div>

              {/* Totals summary */}
              <div style={{ background: "#f0fdf4", borderRadius: 8, padding: "10px 14px", marginTop: 14, fontSize: 13 }}>
                {discount > 0 && <div style={{ display: "flex", justifyContent: "space-between", color: "#374151", marginBottom: 4 }}><span>Subtotal</span><span>{fmt(subtotal)}</span></div>}
                {discount > 0 && <div style={{ display: "flex", justifyContent: "space-between", color: "#dc2626", marginBottom: 4 }}><span>Discount</span><span>−{fmt(discount)}</span></div>}
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 15, color: "#14532d" }}><span>TOTAL</span><span>{fmt(total)}</span></div>
              </div>

              {printError && <p style={{ color: "#dc2626", fontSize: 12, marginTop: 10 }}>{printError}</p>}

              {/* Action buttons */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 14 }}>
                <button onClick={newReceipt} style={{ padding: "9px 0", borderRadius: 8, border: "1px solid #d1d5db", background: "#fff", color: "#374151", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
                  🔄 New Receipt
                </button>
                <button onClick={copyAsWhatsApp} style={{ padding: "9px 0", borderRadius: 8, border: "none", background: waCopied ? "#16a34a" : "#25D366", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
                  {waCopied ? "✓ Copied!" : "📋 Copy Text"}
                </button>
                <button onClick={printReceipt} style={{ padding: "9px 0", borderRadius: 8, border: "none", background: "linear-gradient(135deg,#16a34a,#15803d)", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                  🖨️ Print / PDF
                </button>
              </div>

              {/* WhatsApp share (mobile) */}
              <button onClick={shareWhatsApp} style={{ marginTop: 8, width: "100%", padding: "9px 0", borderRadius: 8, border: "1px solid #25D366", background: "#fff", color: "#25D366", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
                📲 Share via WhatsApp
              </button>
            </div>

            {/* ── Receipt Preview (printed cleanly) ── */}
            <div className="receipt-card" style={{ background: "#fff", borderRadius: 12, padding: "28px 24px", boxShadow: "0 1px 8px rgba(0,0,0,.08)", border: "1px solid #d1fae5" }}>
              <div style={{ textAlign: "center", borderBottom: "2px dashed #d1fae5", paddingBottom: 16, marginBottom: 16 }}>
                <p style={{ fontSize: 20, fontWeight: 800, color: "#14532d", margin: 0 }}>{bizName || "Your Business Name"}</p>
                {bizPhone && <p style={{ fontSize: 12, color: "#6b7280", margin: "3px 0 0" }}>📞 {bizPhone}</p>}
                {bizAddr  && <p style={{ fontSize: 11, color: "#9ca3af", margin: "2px 0 0" }}>{bizAddr}</p>}
                <p style={{ fontSize: 11, color: "#9ca3af", marginTop: 8, letterSpacing: 2, textTransform: "uppercase" }}>Receipt</p>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#374151", marginBottom: 16 }}>
                <span><span style={{ color: "#9ca3af" }}>Customer: </span><strong>{custName || "Customer Name"}</strong></span>
                <span><span style={{ color: "#9ca3af" }}>Ref: </span><strong>#{pad(receiptNum)}</strong></span>
                <span><span style={{ color: "#9ca3af" }}>Date: </span><strong>{date}</strong></span>
              </div>

              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 16 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #d1fae5" }}>
                    {["Item","Qty","Unit Price","Total"].map(h => (
                      <th key={h} style={{ padding: "6px 4px", textAlign: h === "Item" ? "left" : "right", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: .5 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filledItems.length > 0 ? filledItems.map((item, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid #f0fdf4" }}>
                      <td style={{ padding: "7px 4px", color: "#111" }}>{item.desc}</td>
                      <td style={{ padding: "7px 4px", textAlign: "right", color: "#374151" }}>{item.qty}</td>
                      <td style={{ padding: "7px 4px", textAlign: "right", color: "#374151" }}>{fmt(item.price)}</td>
                      <td style={{ padding: "7px 4px", textAlign: "right", fontWeight: 600 }}>{fmt(item.qty * item.price)}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan={4} style={{ padding: "14px 4px", color: "#9ca3af", textAlign: "center", fontSize: 12 }}>No items added yet</td></tr>
                  )}
                </tbody>
              </table>

              {/* Totals */}
              <div style={{ borderTop: "2px solid #14532d", paddingTop: 10 }}>
                {discount > 0 && (
                  <>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#6b7280", marginBottom: 4 }}>
                      <span>Subtotal</span><span>{fmt(subtotal)}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#dc2626", marginBottom: 6 }}>
                      <span>Discount</span><span>−{fmt(discount)}</span>
                    </div>
                  </>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: "#374151" }}>TOTAL</span>
                  <span style={{ fontSize: 22, fontWeight: 800, color: "#14532d" }}>{fmt(total)}</span>
                </div>
              </div>

              <div style={{ marginTop: 12, padding: "8px 12px", background: "#f0fdf4", borderRadius: 8, fontSize: 12, color: "#374151", display: "flex", gap: 16, flexWrap: "wrap" }}>
                <span><span style={{ color: "#9ca3af" }}>Payment: </span><strong>{payMethod}</strong></span>
                {notes && <span><span style={{ color: "#9ca3af" }}>Note: </span>{notes}</span>}
              </div>

              <p style={{ textAlign: "center", fontSize: 11, color: "#9ca3af", marginTop: 18, borderTop: "1px dashed #d1fae5", paddingTop: 14 }}>
                Thank you for your patronage! 🙏
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
