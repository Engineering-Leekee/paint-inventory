import { useState, useEffect } from "react";

// ── LOCAL STORAGE HELPERS ─────────────────────────────────────────────────────
function load(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

const T = {
  bg: "#0d0d0b",
  surface: "#141412",
  card: "#1b1b18",
  cardHi: "#222220",
  border: "#28271f",
  borderHi: "#3a3830",
  text: "#f2ede3",
  muted: "#7a7568",
  dim: "#3a3830",
  paint:    { base: "#e05c2a", soft: "#e05c2a15", mid: "#e05c2a30", light: "#f07a4a" },
  hardener: { base: "#3a9fd6", soft: "#3a9fd615", mid: "#3a9fd630", light: "#5ab8ec" },
  thinner:  { base: "#9b6fe0", soft: "#9b6fe015", mid: "#9b6fe030", light: "#b48ff5" },
  good:   { base: "#4db880", soft: "#4db88018" },
  warn:   { base: "#e8b42a", soft: "#e8b42a18" },
  danger: { base: "#e83a2a", soft: "#e83a2a18" },
};

const META = {
  paint:    { label: "Paint",    LABEL: "PAINT",    icon: "🎨", hint: "Base coat, topcoat, primer",   colorDef: "#e05c2a" },
  hardener: { label: "Hardener", LABEL: "HARDENER", icon: "⚗️",  hint: "Activator, curing agent",      colorDef: "#3a9fd6" },
  thinner:  { label: "Thinner",  LABEL: "THINNER",  icon: "💧", hint: "Reducer, solvent, retarder",    colorDef: "#9b6fe0" },
};

const UNITS = ["L","mL","gal","qt","kg","g","can","drum"];

function daysLeft(d) { return Math.ceil((new Date(d) - new Date()) / 86400000); }
function expStatus(days) {
  if (days < 0)    return "expired";
  if (days <= 30)  return "critical";
  if (days <= 90)  return "warning";
  return "good";
}
function sColor(s) {
  return { expired: T.danger, critical: T.danger, warning: T.warn, good: T.good }[s];
}
function sLabel(days) {
  if (days < 0)   return `EXPIRED`;
  if (days <= 30)  return `USE NOW`;
  if (days <= 90)  return `EXPIRING`;
  return `FRESH`;
}
function fmt(d) {
  return new Date(d).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"2-digit"});
}
function today() { return new Date().toISOString().split("T")[0]; }

const SEED = [
  { id:1,  kind:"paint",    name:"Ivory White",     brand:"Sherwin-W", color:"#f5f0e8", qty:4.0,  unit:"L", received:"2024-01-10", expiry:"2024-12-01" },
  { id:2,  kind:"paint",    name:"Ocean Blue",      brand:"Behr",      color:"#2e6fa3", qty:2.5,  unit:"L", received:"2024-03-15", expiry:"2025-04-20" },
  { id:3,  kind:"paint",    name:"Forest Green",    brand:"PPG",       color:"#3a6b45", qty:3.0,  unit:"L", received:"2024-06-01", expiry:"2025-03-18" },
  { id:4,  kind:"paint",    name:"Sunset Red",      brand:"Rust-O",    color:"#c0392b", qty:1.5,  unit:"L", received:"2023-11-20", expiry:"2025-03-25" },
  { id:5,  kind:"hardener", name:"HS Activator",    brand:"Sikkens",   color:"#b8d4e8", qty:0.5,  unit:"L", received:"2024-05-01", expiry:"2025-03-10" },
  { id:6,  kind:"hardener", name:"Fast Hardener",   brand:"PPG",       color:"#8ec6e0", qty:1.0,  unit:"L", received:"2024-08-20", expiry:"2026-08-20" },
  { id:7,  kind:"hardener", name:"Slow Cure",       brand:"Behr",      color:"#6ab0d0", qty:0.75, unit:"L", received:"2023-09-01", expiry:"2025-02-28" },
  { id:8,  kind:"thinner",  name:"Lacquer Thinner", brand:"Klean-S",   color:"#d8c8f0", qty:2.0,  unit:"L", received:"2024-02-10", expiry:"2027-02-10" },
  { id:9,  kind:"thinner",  name:"Urethane Reducer",brand:"Spies-H",   color:"#c0a8e8", qty:1.0,  unit:"L", received:"2024-07-05", expiry:"2025-04-01" },
  { id:10, kind:"thinner",  name:"Fast Reducer",    brand:"Sikkens",   color:"#b090d8", qty:0.5,  unit:"L", received:"2023-12-01", expiry:"2025-03-05" },
];

const EMPTY = (kind) => ({
  name:"", brand:"", color: META[kind].colorDef,
  qty:"", unit:"L", received: today(), expiry:""
});

// ─── Input helper ────────────────────────────────────────────────────────────
function Field({ label, children }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
      <label style={{ color:T.muted, fontSize:9, fontWeight:700, letterSpacing:"0.14em" }}>{label}</label>
      {children}
    </div>
  );
}
const inp = (accent) => ({
  background: T.bg,
  border: `1px solid ${T.borderHi}`,
  borderRadius: 5,
  padding: "8px 10px",
  color: T.text,
  fontSize: 12,
  outline: "none",
  fontFamily: "inherit",
  width: "100%",
});

// ─── Entry Form ───────────────────────────────────────────────────────────────
function EntryForm({ kind, onAdd }) {
  const accent = T[kind];
  const meta   = META[kind];
  const [f, setF] = useState(EMPTY(kind));
  const [err, setErr] = useState("");

  function set(k, v) { setF(p => ({ ...p, [k]: v })); setErr(""); }

  function submit() {
    if (!f.name.trim())   return setErr("Product name is required.");
    if (!f.qty || isNaN(parseFloat(f.qty))) return setErr("Enter a valid quantity.");
    if (!f.expiry)        return setErr("Expiry date is required.");
    onAdd({ ...f, qty: parseFloat(f.qty) });
    setF(EMPTY(kind));
    setErr("");
  }

  return (
    <div style={{
      background: T.cardHi,
      border: `1.5px solid ${accent.mid}`,
      borderRadius: 10,
      padding: "20px 22px",
      marginBottom: 22,
    }}>
      {/* Form header */}
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:18 }}>
        <div style={{
          background: accent.soft,
          border: `1px solid ${accent.mid}`,
          borderRadius: 6, padding:"6px 12px",
          color: accent.base, fontSize:11, fontWeight:700, letterSpacing:"0.1em",
        }}>
          {meta.icon} ADD {meta.LABEL}
        </div>
        <div style={{ color: T.muted, fontSize:11 }}>{meta.hint}</div>
      </div>

      {/* Row 1: name, brand, color swatch */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 52px", gap:12, marginBottom:12 }}>
        <Field label="PRODUCT NAME *">
          <input value={f.name} onChange={e=>set("name",e.target.value)}
            placeholder={`e.g. ${kind==="paint"?"Gloss White":kind==="hardener"?"Fast Activator":"Lacquer Reducer"}`}
            style={inp(accent)} />
        </Field>
        <Field label="BRAND / MANUFACTURER">
          <input value={f.brand} onChange={e=>set("brand",e.target.value)}
            placeholder="e.g. PPG, Sikkens, Behr"
            style={inp(accent)} />
        </Field>
        <Field label="COLOR">
          <input type="color" value={f.color} onChange={e=>set("color",e.target.value)}
            style={{ width:"100%", height:36, background:"none", border:`1px solid ${T.borderHi}`, borderRadius:5, cursor:"pointer", padding:2 }} />
        </Field>
      </div>

      {/* Row 2: qty, unit, received, expiry */}
      <div style={{ display:"grid", gridTemplateColumns:"90px 80px 1fr 1fr", gap:12, marginBottom:16 }}>
        <Field label="QUANTITY *">
          <input type="number" min="0" step="0.1" value={f.qty} onChange={e=>set("qty",e.target.value)}
            placeholder="0.0" style={inp(accent)} />
        </Field>
        <Field label="UNIT">
          <select value={f.unit} onChange={e=>set("unit",e.target.value)} style={{...inp(accent)}}>
            {UNITS.map(u=><option key={u}>{u}</option>)}
          </select>
        </Field>
        <Field label="DATE RECEIVED">
          <input type="date" value={f.received} onChange={e=>set("received",e.target.value)} style={inp(accent)} />
        </Field>
        <Field label="EXPIRY DATE *">
          <input type="date" value={f.expiry} onChange={e=>set("expiry",e.target.value)} style={{
            ...inp(accent),
            borderColor: err && !f.expiry ? T.danger.base : T.borderHi,
          }} />
        </Field>
      </div>

      {/* Error + Submit */}
      <div style={{ display:"flex", alignItems:"center", gap:12 }}>
        <button onClick={submit} style={{
          background: accent.base, color:"#fff", border:"none",
          padding:"9px 24px", borderRadius:6,
          fontSize:12, fontWeight:700, letterSpacing:"0.08em", cursor:"pointer",
        }}>
          + ADD TO INVENTORY
        </button>
        {err && <div style={{ color:T.danger.base, fontSize:11 }}>⚠ {err}</div>}
      </div>
    </div>
  );
}

// ─── Item Row ─────────────────────────────────────────────────────────────────
function ItemRow({ item, onUse, onOut }) {
  const days = daysLeft(item.expiry);
  const s    = expStatus(days);
  const sc   = sColor(s);
  const hot  = s === "expired" || s === "critical";

  return (
    <div style={{
      display:"grid",
      gridTemplateColumns:"28px 1fr 80px 96px 96px 110px 96px",
      alignItems:"center", gap:12,
      padding:"10px 14px", borderRadius:6, marginBottom:5,
      background: hot ? T.danger.soft : s==="warning" ? T.warn.soft : "transparent",
      borderLeft:`3px solid ${hot ? T.danger.base : s==="warning" ? T.warn.base : T.border}`,
      transition:"background 0.2s",
    }}>
      <div style={{ width:26,height:26,borderRadius:"50%",background:item.color||"#888",border:`2px solid ${T.border}`,flexShrink:0 }}/>
      <div>
        <div style={{ color:T.text, fontWeight:600, fontSize:13 }}>{item.name}</div>
        <div style={{ color:T.muted, fontSize:11 }}>{item.brand}</div>
      </div>
      <div style={{ color:T.muted,fontSize:12 }}>{item.qty} {item.unit}</div>
      <div style={{ color:T.muted,fontSize:11 }}>{fmt(item.received)}</div>
      <div style={{ color: hot?T.danger.base:s==="warning"?T.warn.base:T.muted, fontSize:11, fontWeight:hot?700:400 }}>
        {fmt(item.expiry)}
      </div>
      <div style={{ display:"flex",flexDirection:"column",gap:2 }}>
        <span style={{
          fontSize:9, fontWeight:800, letterSpacing:"0.1em",
          padding:"3px 7px", borderRadius:3, display:"inline-block",
          background:sc.soft, color:sc.base, border:`1px solid ${sc.base}33`,
        }}>{sLabel(days)}</span>
        <span style={{ color:T.muted,fontSize:9 }}>
          {days < 0 ? `${Math.abs(days)}d overdue` : `${days}d left`}
        </span>
      </div>
      <div style={{ display:"flex",gap:5 }}>
        <button onClick={()=>onUse(item.id)} style={{
          background:T.good.soft,color:T.good.base,border:`1px solid ${T.good.base}33`,
          borderRadius:4,padding:"4px 9px",fontSize:10,fontWeight:700,cursor:"pointer",
        }}>USE</button>
        {s !== "good" && (
          <button onClick={()=>onOut(item.id)} style={{
            background:T.danger.soft,color:T.danger.base,border:`1px solid ${T.danger.base}33`,
            borderRadius:4,padding:"4px 9px",fontSize:10,fontWeight:700,cursor:"pointer",
          }}>OUT</button>
        )}
      </div>
    </div>
  );
}

// ─── Category Panel ───────────────────────────────────────────────────────────
function CategoryPanel({ kind, items, onAdd, onUse, onOut }) {
  const accent  = T[kind];
  const meta    = META[kind];
  const [sort, setSort]     = useState("expiry");
  const [filter, setFilter] = useState("all");

  const list = items
    .filter(i => filter === "all" || expStatus(daysLeft(i.expiry)) === filter)
    .sort((a,b) => {
      if (sort === "expiry")   return new Date(a.expiry)   - new Date(b.expiry);
      if (sort === "received") return new Date(a.received) - new Date(b.received);
      return a.name.localeCompare(b.name);
    });

  const counts = {
    total:    items.length,
    totalQty: items.reduce((s,i) => s+i.qty, 0).toFixed(1),
    expired:  items.filter(i=>expStatus(daysLeft(i.expiry))==="expired").length,
    critical: items.filter(i=>expStatus(daysLeft(i.expiry))==="critical").length,
    warning:  items.filter(i=>expStatus(daysLeft(i.expiry))==="warning").length,
    unit:     items[0]?.unit || "L",
  };

  return (
    <div>
      {/* ── Stats strip ── */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10, marginBottom:20 }}>
        {[
          { label:"IN STOCK",   val:counts.total,    sub:`${counts.totalQty} ${counts.unit} total`, c:T.text },
          { label:"EXPIRED",    val:counts.expired,  sub:"Remove now",       c:T.danger.base },
          { label:"USE NOW",    val:counts.critical, sub:"≤30 days",         c:T.danger.base },
          { label:"EXPIRING",   val:counts.warning,  sub:"31–90 days",       c:T.warn.base },
        ].map(s=>(
          <div key={s.label} style={{ background:T.card,border:`1px solid ${T.border}`,borderRadius:7,padding:"13px 16px" }}>
            <div style={{ color:T.muted,fontSize:9,letterSpacing:"0.13em",marginBottom:5 }}>{s.label}</div>
            <div style={{ color:s.c,fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:26,lineHeight:1 }}>{s.val}</div>
            <div style={{ color:T.dim,fontSize:10,marginTop:3 }}>{s.sub}</div>
          </div>
        ))}
      </div>

      {/* ── Entry form ── */}
      <EntryForm kind={kind} onAdd={item => onAdd({ ...item, kind, id: Date.now() })} />

      {/* ── Filter + Sort ── */}
      <div style={{ display:"flex", gap:8, marginBottom:12, alignItems:"center", flexWrap:"wrap" }}>
        <span style={{ color:T.muted,fontSize:9,letterSpacing:"0.12em" }}>FILTER</span>
        {["all","expired","critical","warning","good"].map(f=>(
          <button key={f} onClick={()=>setFilter(f)} style={{
            background: filter===f ? accent.base : "none",
            color: filter===f ? "#fff" : T.muted,
            border:`1px solid ${filter===f?accent.base:T.border}`,
            padding:"3px 10px",borderRadius:4,fontSize:9,fontWeight:700,
            cursor:"pointer",letterSpacing:"0.08em",textTransform:"uppercase",
          }}>{f}</button>
        ))}
        <span style={{ marginLeft:"auto",color:T.muted,fontSize:9,letterSpacing:"0.12em" }}>SORT</span>
        {["expiry","received","name"].map(s=>(
          <button key={s} onClick={()=>setSort(s)} style={{
            background: sort===s ? accent.soft : "none",
            color: sort===s ? accent.base : T.muted,
            border:`1px solid ${sort===s?accent.mid:T.border}`,
            padding:"3px 9px",borderRadius:4,fontSize:9,cursor:"pointer",textTransform:"uppercase",
          }}>{s}</button>
        ))}
      </div>

      {/* ── Table header ── */}
      <div style={{ display:"grid",gridTemplateColumns:"28px 1fr 80px 96px 96px 110px 96px",gap:12,padding:"3px 14px",marginBottom:6 }}>
        {["","ITEM","QTY","RECEIVED","EXPIRY","STATUS","ACTION"].map(h=>(
          <div key={h} style={{ color:T.dim,fontSize:9,fontWeight:700,letterSpacing:"0.14em" }}>{h}</div>
        ))}
      </div>

      {/* ── Rows ── */}
      {list.length === 0
        ? <div style={{ textAlign:"center",color:T.dim,padding:"32px 0",fontSize:12 }}>
            No {meta.label.toLowerCase()} items match this filter.
          </div>
        : list.map(item => <ItemRow key={item.id} item={item} onUse={onUse} onOut={onOut} />)
      }
    </div>
  );
}

// ─── APP ROOT ─────────────────────────────────────────────────────────────────
export default function App() {
  const [items,  setItems]  = useState(() => load("cf_items",  SEED));
  const [kicked, setKicked] = useState(() => load("cf_kicked", []));
  const [tab,    setTab]    = useState("paint");
  const [toast,  setToast]  = useState(null);
  const [showLog,setShowLog]= useState(false);

  // Auto-save whenever data changes
  useEffect(() => { save("cf_items",  items);  }, [items]);
  useEffect(() => { save("cf_kicked", kicked); }, [kicked]);

  function notify(msg, type="info") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2600);
  }
  function doAdd(item)  { setItems(p=>[...p,item]); notify(`"${item.name}" added ✓`,"good"); }
  function doUse(id)    {
    const it = items.find(i=>i.id===id);
    setItems(p=>p.filter(i=>i.id!==id));
    notify(`"${it.name}" marked as used ✓`,"good");
  }
  function doOut(id)    {
    const it = items.find(i=>i.id===id);
    setItems(p=>p.filter(i=>i.id!==id));
    setKicked(p=>[{...it,kickedAt:new Date().toISOString()},...p]);
    notify(`"${it.name}" removed from inventory`,"warn");
  }

  // global counts
  const allItems = items;
  const gExpired  = allItems.filter(i=>expStatus(daysLeft(i.expiry))==="expired").length;
  const gCritical = allItems.filter(i=>expStatus(daysLeft(i.expiry))==="critical").length;
  const gWarning  = allItems.filter(i=>expStatus(daysLeft(i.expiry))==="warning").length;

  const urgentOf = (k) => items.filter(i=>i.kind===k && ["expired","critical"].includes(expStatus(daysLeft(i.expiry)))).length;

  return (
    <div style={{ minHeight:"100vh", background:T.bg, fontFamily:"'DM Mono','Courier New',monospace", color:T.text }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Syne:wght@700;800;900&display=swap" rel="stylesheet"/>
      <style>{`
        *{box-sizing:border-box;}
        input,select{color-scheme:dark;font-family:inherit;}
        button:hover{opacity:0.82;}
        @keyframes pop{from{transform:translateY(-10px);opacity:0}to{transform:translateY(0);opacity:1}}
      `}</style>

      {/* TOAST */}
      {toast && (
        <div style={{
          position:"fixed",top:18,right:18,zIndex:9999,
          animation:"pop 0.22s ease",
          background: toast.type==="good"?T.good.base:toast.type==="warn"?T.warn.base:T[tab].base,
          color:"#000",padding:"10px 18px",borderRadius:6,
          fontWeight:700,fontSize:12,letterSpacing:"0.06em",
          boxShadow:"0 6px 28px #0009",
        }}>{toast.msg}</div>
      )}

      {/* HEADER */}
      <div style={{ background:T.surface,borderBottom:`1px solid ${T.border}`,padding:"16px 30px",display:"flex",justifyContent:"space-between",alignItems:"center" }}>
        <div>
          <div style={{ fontFamily:"'Syne',sans-serif",fontWeight:900,fontSize:22,letterSpacing:"-0.02em" }}>
            <span style={{ color:T[tab].base }}>COAT</span><span style={{ color:T.text }}>FLOWLEEKEE</span>
          </div>
          <div style={{ color:T.muted,fontSize:9,letterSpacing:"0.2em",marginTop:1 }}>PAINT · HARDENER · THINNER — EXPIRY MANAGER created by affandi&faisal2026</div>
        </div>

        {/* global alerts */}
        <div style={{ display:"flex",gap:10,alignItems:"center",flexWrap:"wrap" }}>
          {gExpired>0  && <span style={{ background:T.danger.soft,color:T.danger.base,border:`1px solid ${T.danger.base}33`,padding:"4px 10px",borderRadius:4,fontSize:10,fontWeight:700 }}>⚠ {gExpired} EXPIRED</span>}
          {gCritical>0 && <span style={{ background:T.danger.soft,color:T.danger.base,border:`1px solid ${T.danger.base}33`,padding:"4px 10px",borderRadius:4,fontSize:10,fontWeight:700 }}>🔴 {gCritical} USE NOW</span>}
          {gWarning>0  && <span style={{ background:T.warn.soft,  color:T.warn.base,  border:`1px solid ${T.warn.base}33`,  padding:"4px 10px",borderRadius:4,fontSize:10,fontWeight:700 }}>🟡 {gWarning} EXPIRING</span>}
          <button onClick={()=>setShowLog(v=>!v)} style={{
            background:"none",color:T.muted,border:`1px solid ${T.border}`,
            padding:"6px 14px",borderRadius:5,fontSize:10,fontWeight:700,cursor:"pointer",letterSpacing:"0.08em",
          }}>
            📋 LOG {kicked.length>0?`(${kicked.length})`:""}
          </button>
          <button onClick={()=>{ if(window.confirm("Clear ALL inventory data? This cannot be undone.")){setItems([]);setKicked([]);notify("All data cleared","warn");}}} style={{
            background:"none",color:T.danger.base,border:`1px solid ${T.danger.base}44`,
            padding:"6px 14px",borderRadius:5,fontSize:10,fontWeight:700,cursor:"pointer",letterSpacing:"0.08em",
          }}>🗑 CLEAR ALL</button>
        </div>
      </div>

      {/* REMOVED LOG DRAWER */}
      {showLog && (
        <div style={{ background:T.surface,borderBottom:`1px solid ${T.border}`,padding:"16px 30px" }}>
          <div style={{ color:T.muted,fontSize:9,letterSpacing:"0.18em",marginBottom:12 }}>REMOVED / KICKED OUT LOG</div>
          {kicked.length===0
            ? <div style={{ color:T.dim,fontSize:12 }}>Nothing removed yet.</div>
            : kicked.map((k,i)=>(
              <div key={i} style={{ display:"flex",alignItems:"center",gap:12,padding:"7px 0",borderBottom:`1px solid ${T.border}22`,opacity:0.5 }}>
                <span>{META[k.kind]?.icon}</span>
                <div style={{ width:16,height:16,borderRadius:"50%",background:k.color||"#888",border:`1px solid ${T.border}` }}/>
                <span style={{ flex:1,fontSize:11,color:T.muted }}><s>{k.name}</s></span>
                <span style={{ fontSize:10,color:T.dim }}>{META[k.kind]?.LABEL}</span>
                <span style={{ fontSize:10,color:T.dim }}>{k.qty}{k.unit}</span>
                <span style={{ fontSize:10,color:T.dim }}>Exp: {fmt(k.expiry)}</span>
                <span style={{ fontSize:10,color:T.dim }}>Removed: {fmt(k.kickedAt)}</span>
              </div>
            ))
          }
        </div>
      )}

      <div style={{ padding:"22px 30px" }}>

        {/* CATEGORY TABS */}
        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:28 }}>
          {["paint","hardener","thinner"].map(k=>{
            const m = T[k];
            const meta = META[k];
            const active = tab===k;
            const urg = urgentOf(k);
            return (
              <button key={k} onClick={()=>setTab(k)} style={{
                padding:"16px 14px",borderRadius:9,cursor:"pointer",
                background: active ? m.soft : "transparent",
                border:`2px solid ${active?m.base:T.border}`,
                color: active ? m.base : T.muted,
                transition:"all 0.18s",position:"relative",
              }}>
                <div style={{ fontSize:24 }}>{meta.icon}</div>
                <div style={{ fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:14,marginTop:5,letterSpacing:"0.06em" }}>
                  {meta.LABEL}
                </div>
                <div style={{ fontSize:10,color:active?m.light:T.dim,marginTop:2 }}>
                  {items.filter(i=>i.kind===k).length} items · {items.filter(i=>i.kind===k).reduce((s,i)=>s+i.qty,0).toFixed(1)} L
                </div>
                {urg>0 && (
                  <div style={{
                    position:"absolute",top:8,right:8,
                    background:T.danger.base,color:"#fff",
                    borderRadius:"50%",width:20,height:20,
                    fontSize:10,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",
                  }}>{urg}</div>
                )}
              </button>
            );
          })}
        </div>

        {/* CATEGORY PANEL */}
        <CategoryPanel
          key={tab}
          kind={tab}
          items={items.filter(i=>i.kind===tab)}
          onAdd={doAdd}
          onUse={doUse}
          onOut={doOut}
        />

      </div>
    </div>
  );
}
