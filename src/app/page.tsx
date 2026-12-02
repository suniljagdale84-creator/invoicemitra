"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Item = { id: number; name: string; hsn: string; qty: number; rate: number };
type SavedDocument = { id: string; savedAt: string; doc: Doc };
type Doc = {
  kind: "Invoice" | "Quotation"; number: string; date: string; due: string;
  business: string; email: string; phone: string; address: string; gstin: string; businessState: string;
  customer: string; customerPhone: string; customerAddress: string; customerState: string;
  bankName: string; accountName: string; accountNumber: string; ifsc: string; upiId: string;
  tax: number; discount: number; items: Item[];
};
const STORAGE_KEY = "invoicemitra-draft";
const NUMBER_KEY = "invoicemitra-number-sequences";
const HISTORY_KEY = "invoicemitra-document-history";
const prefixFor = (kind:Doc["kind"]) => kind === "Invoice" ? "INV" : "QUO";
const readSequences = ():Record<string,number> => { try { return JSON.parse(localStorage.getItem(NUMBER_KEY) || '{"INV":1,"QUO":1}'); } catch { return {INV:1,QUO:1}; } };
const formatNumber = (kind:Doc["kind"],sequence:number) => prefixFor(kind)+"-"+String(sequence).padStart(3,"0");
const STATES = ["Andaman and Nicobar Islands","Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chandigarh","Chhattisgarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Goa","Gujarat","Haryana","Himachal Pradesh","Jammu and Kashmir","Jharkhand","Karnataka","Kerala","Ladakh","Lakshadweep","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Puducherry","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal"];
const fresh = (): Doc => ({
  kind: "Invoice", number: "INV-001", date: new Date().toISOString().slice(0,10), due: "",
  business: "", email: "", phone: "", address: "", gstin: "", businessState: "",
  customer: "", customerPhone: "", customerAddress: "", customerState: "",
  bankName: "", accountName: "", accountNumber: "", ifsc: "", upiId: "",
  tax: 0, discount: 0, items: [{id:1,name:"Service / Product",hsn:"",qty:1,rate:0}]
});
const money = (n:number) => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n);
const savedDocumentTotal = (doc:Doc) => { const subtotal=doc.items.reduce((sum,item)=>sum+Math.max(0,item.qty)*Math.max(0,item.rate),0); const taxable=Math.max(0,subtotal-Math.max(0,doc.discount)); return taxable + (doc.businessState && doc.customerState ? taxable*Math.max(0,doc.tax)/100 : 0); };
const belowTwenty = ["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
const tensWords = ["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
function underThousand(n:number):string {
  const parts:string[]=[];
  if(n>=100){parts.push(belowTwenty[Math.floor(n/100)]+" Hundred");n%=100;}
  if(n>=20){parts.push(tensWords[Math.floor(n/10)]);n%=10;}
  if(n>0) parts.push(belowTwenty[n]);
  return parts.join(" ");
}
function amountInWords(value:number):string {
  const rounded=Math.round(Math.max(0,value)*100)/100;
  let rupees=Math.floor(rounded), paise=Math.round((rounded-rupees)*100);
  if(paise===100){rupees+=1;paise=0;}
  if(rupees===0 && paise===0) return "Zero Rupees Only";
  const parts:string[]=[];
  const crore=Math.floor(rupees/10000000);rupees%=10000000;
  const lakh=Math.floor(rupees/100000);rupees%=100000;
  const thousand=Math.floor(rupees/1000);rupees%=1000;
  if(crore) parts.push(underThousand(crore)+" Crore");
  if(lakh) parts.push(underThousand(lakh)+" Lakh");
  if(thousand) parts.push(underThousand(thousand)+" Thousand");
  if(rupees) parts.push(underThousand(rupees));
  let result=parts.join(" ")+" Rupees";
  if(paise) result+=" and "+underThousand(paise)+" Paise";
  return result+" Only";
}

export default function Home() {
  const [doc,setDoc] = useState<Doc>(fresh);
  const [ready,setReady] = useState(false);
  const [history,setHistory] = useState<SavedDocument[]>([]);
  const [showHistory,setShowHistory] = useState(false);
  const backupInput = useRef<HTMLInputElement>(null);
  useEffect(()=>{ try { const saved=localStorage.getItem(STORAGE_KEY); if(saved) { const parsed=JSON.parse(saved); setDoc({...fresh(),...parsed,items:Array.isArray(parsed.items)?parsed.items.map((x:Partial<Item>)=>({hsn:"",...x})):fresh().items}); } const savedHistory=localStorage.getItem(HISTORY_KEY); if(savedHistory){const parsedHistory=JSON.parse(savedHistory);if(Array.isArray(parsedHistory))setHistory(parsedHistory);} } catch {} setReady(true); },[]);
  useEffect(()=>{ if(ready) localStorage.setItem(STORAGE_KEY,JSON.stringify(doc)); },[doc,ready]);
  const subtotal = useMemo(()=>doc.items.reduce((s,x)=>s+Math.max(0,x.qty)*Math.max(0,x.rate),0),[doc.items]);
  const taxable = Math.max(0,subtotal-Math.max(0,doc.discount));
  const statesSelected = Boolean(doc.businessState && doc.customerState);
  const gstType = statesSelected ? (doc.businessState===doc.customerState ? "intra" : "inter") : "unknown";
  const taxAmount = statesSelected ? taxable*Math.max(0,doc.tax)/100 : 0;
  const total = taxable+taxAmount;
  const set = <K extends keyof Doc>(key:K,value:Doc[K]) => setDoc(old=>({...old,[key]:value}));
  const field = (label:string,key:keyof Doc,type="text",placeholder="") => <label className="field">{label}<input type={type} placeholder={placeholder} value={String(doc[key] ?? "")} onChange={e=>set(key,(type==="number"?Number(e.target.value):e.target.value) as Doc[typeof key])}/></label>;
  const stateField = (label:string,key:"businessState"|"customerState") => <label className="field">{label}<select value={doc[key]} onChange={e=>set(key,e.target.value)}><option value="">Select state / UT</option>{STATES.map(s=><option key={s} value={s}>{s}</option>)}</select></label>;
  const add = () => set("items",[...doc.items,{id:Date.now(),name:"",hsn:"",qty:1,rate:0}]);
  const clear = () => { if(confirm("Start a new document? Current document will be saved to History if it contains details.")){ const hasDetails=Boolean(doc.business||doc.email||doc.phone||doc.address||doc.gstin||doc.businessState||doc.customer||doc.customerPhone||doc.customerAddress||doc.customerState||doc.bankName||doc.accountName||doc.accountNumber||doc.ifsc||doc.upiId||doc.discount>0||doc.tax>0||doc.items.some(x=>x.name!== "Service / Product"||x.hsn||x.qty!==1||x.rate>0)); if(hasDetails){const entry:SavedDocument={id:doc.kind+"-"+doc.number,savedAt:new Date().toISOString(),doc};const nextHistory=[entry,...history.filter(x=>x.id!==entry.id)].slice(0,100);setHistory(nextHistory);localStorage.setItem(HISTORY_KEY,JSON.stringify(nextHistory));} const sequences=readSequences(); const prefix=prefixFor(doc.kind); const match=doc.number.match(/-(\\d+)$/); const current=match?Number(match[1]):(sequences[prefix]||1); const next=Math.max(sequences[prefix]||1,current)+1; localStorage.setItem(NUMBER_KEY,JSON.stringify({...sequences,[prefix]:next})); const blank=fresh(); blank.kind=doc.kind; blank.number=formatNumber(doc.kind,next); localStorage.setItem(STORAGE_KEY,JSON.stringify(blank)); setDoc(blank); } };
  const hasBankDetails = Boolean(doc.bankName||doc.accountName||doc.accountNumber||doc.ifsc||doc.upiId);
  const openHistoryDocument = (entry:SavedDocument) => {setDoc(entry.doc);setShowHistory(false);};
  const deleteHistoryDocument = (entry:SavedDocument) => { if(confirm(`Delete ${entry.doc.kind} ${entry.doc.number} from history? This cannot be undone.`)){ const nextHistory=history.filter(x=>x.id!==entry.id); setHistory(nextHistory); localStorage.setItem(HISTORY_KEY,JSON.stringify(nextHistory)); } };
  const exportBackup = () => {
    const backup = { app: "InvoiceMitra", version: 1, exportedAt: new Date().toISOString(), history, sequences: readSequences() };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "invoicemitra-backup-" + new Date().toISOString().slice(0,10) + ".json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };
  const restoreBackup = async (file?:File) => {
    if (!file) return;
    try {
      const backup = JSON.parse(await file.text());
      if (backup?.app !== "InvoiceMitra" || backup?.version !== 1 || !Array.isArray(backup?.history) || !backup.history.every((entry:unknown) => {
        const x = entry as SavedDocument;
        return x && typeof x.id === "string" && x.doc && (x.doc.kind === "Invoice" || x.doc.kind === "Quotation") && typeof x.doc.number === "string" && Array.isArray(x.doc.items);
      })) throw new Error("Invalid backup");
      if (!confirm("Restore this backup? Its documents will be added to your current History. Existing documents will be kept.")) return;
      const combined = [...backup.history, ...history];
      const unique = Array.from(new Map(combined.map((entry:SavedDocument) => [entry.id, entry])).values()).slice(0,100);
      setHistory(unique);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(unique));
      const currentSequences = readSequences();
      const backupSequences = backup.sequences && typeof backup.sequences === "object" ? backup.sequences : {};
      const nextSequences = { ...currentSequences };
      for (const prefix of ["INV","QUO"]) {
        const numbers = unique.filter(x => prefixFor(x.doc.kind) === prefix).map(x => Number(x.doc.number.match(/-(\\d+)$/)?.[1] || 0));
        nextSequences[prefix] = Math.max(currentSequences[prefix] || 1, Number(backupSequences[prefix]) || 1, ...numbers.map(n => n + 1));
      }
      localStorage.setItem(NUMBER_KEY, JSON.stringify(nextSequences));
      alert("Backup restored. Your existing History was kept.");
    } catch {
      alert("This backup file is not valid or could not be read. Please select an InvoiceMitra JSON backup.");
    } finally {
      if (backupInput.current) backupInput.current.value = "";
    }
  };
  return <main className="wrap">
    <header className="bar"><div className="logo"><span>₹</span><div><b>InvoiceMitra</b><small>Simple billing for your business</small></div></div><div className="actions"><button className="light" onClick={clear}>New document</button><button className="light" onClick={()=>setShowHistory(v=>!v)}>Document history ({history.length})</button><button className="primary" onClick={()=>window.print()}>Print / Save PDF</button></div></header>
    <section className="hero"><div><p className="eyebrow">INVOICE & QUOTATION MAKER</p><h1>Professional bills, made simple.</h1><p className="muted">Create a clean invoice or quotation in minutes. Your draft saves in this browser.</p></div><span className="saved">● Saved on this device</span></section>
    {showHistory&&<section className="history-panel no-print"><div className="heading history-heading"><h2>Saved document history</h2><div className="history-tools"><button className="light" onClick={exportBackup} disabled={history.length===0}>Export backup</button><button className="light" onClick={()=>backupInput.current?.click()}>Restore backup</button><input ref={backupInput} className="backup-file" type="file" accept="application/json,.json" onChange={e=>restoreBackup(e.target.files?.[0])}/><button className="link" onClick={()=>setShowHistory(false)}>Close</button></div></div>{history.length===0?<p className="history-empty">No saved documents yet. Your completed document will appear here when you start a new one.</p>:<div className="history-list">{history.map(entry=><div className="history-row" key={entry.id}><div><b>{entry.doc.kind} · {entry.doc.number}</b><span>{entry.doc.customer||"No customer name"} · {entry.doc.date} · Total: {money(savedDocumentTotal(entry.doc))}</span></div><div className="history-actions"><button className="primary" onClick={()=>openHistoryDocument(entry)}>Open</button><button className="history-delete" onClick={()=>deleteHistoryDocument(entry)} aria-label={`Delete ${entry.doc.number} from history`}>Delete</button></div></div>)}</div>}<p className="note">History is stored only in this browser on this device. Clearing browser data may permanently remove it.</p></section>}
    <div className="layout"><section className="form no-print">
      <div className="heading"><h2>01 · Document details</h2><select value={doc.kind} onChange={e=>{const kind=e.target.value as Doc["kind"];const seq=readSequences()[prefixFor(kind)]||1;setDoc(old=>({...old,kind,number:formatNumber(kind,seq)}));}}><option>Invoice</option><option>Quotation</option></select></div>
      <div className="fields">{field("Document number","number")}{field("Date","date","date")}{field("Due date (optional)","due","date")}</div>
      <h2>02 · Your business</h2><div className="fields">{field("Business / your name","business","text","e.g. Shree Services")}{field("Business email","email","email","name@example.com")}{field("Phone","phone","tel","+91")}{field("Address","address")}{field("GSTIN (optional)","gstin")}{stateField("Business state / UT","businessState")}</div>
      <h2>03 · Bill to</h2><div className="fields">{field("Customer name","customer","text","Customer / company")}{field("Customer phone","customerPhone","tel")}{field("Customer address","customerAddress")}{stateField("Customer state / place of supply","customerState")}</div>
      <div className="heading"><h2>04 · Items / services</h2><button className="link" onClick={add}>+ Add item</button></div>
      {doc.items.map((item,i)=><div className="item" key={item.id}><label className="itemname">Item {i+1}<input value={item.name} onChange={e=>set("items",doc.items.map(x=>x.id===item.id?{...x,name:e.target.value}:x))}/></label><label>HSN/SAC<input value={item.hsn} onChange={e=>set("items",doc.items.map(x=>x.id===item.id?{...x,hsn:e.target.value}:x))}/></label><label>Qty<input type="number" min="0" step="0.01" value={item.qty} onChange={e=>set("items",doc.items.map(x=>x.id===item.id?{...x,qty:Number(e.target.value)}:x))}/></label><label>Rate ₹<input type="number" min="0" step="0.01" value={item.rate} onChange={e=>set("items",doc.items.map(x=>x.id===item.id?{...x,rate:Number(e.target.value)}:x))}/></label><button className="remove" aria-label="Remove item" onClick={()=>set("items",doc.items.filter(x=>x.id!==item.id))}>×</button></div>)}
      <h2>05 · Tax & discount</h2><div className="fields"><label className="field">GST rate<select value={doc.tax} onChange={e=>set("tax",Number(e.target.value))}><option value="0">No GST / Not applicable</option><option value="5">5%</option><option value="12">12%</option><option value="18">18%</option><option value="28">28%</option></select></label>{field("Discount (₹)","discount","number")}</div>
      <p className="note">GST type is estimated from the selected states: same state = CGST + SGST; different states = IGST. Actual place-of-supply rules, exemptions and registration status can change the treatment. Verify with a GST professional before issuing a tax invoice.</p>
      <h2>06 · Bank details (optional)</h2><div className="fields">{field("Account holder name","accountName")}{field("Bank name","bankName")}{field("Account number","accountNumber")}{field("IFSC code","ifsc")}{field("UPI ID","upiId","text","name@upi")}</div>
      <p className="note">Only enter bank details you want printed on the invoice. These details are saved in this browser on this device.</p>
    </section>
    <aside className="preview"><div className="previewbar no-print">LIVE PREVIEW <span>● Updates automatically</span></div><article className="paper">
      <div className="paperhead"><div><h2>{doc.business||"Your Business Name"}</h2><p>{doc.address||"Business address"}</p><p>{doc.phone}</p>{doc.email&&<p>{doc.email}</p>}{doc.businessState&&<p>{doc.businessState}</p>}{doc.gstin&&<p>GSTIN: {doc.gstin}</p>}</div><div className="doclabel"><b>{doc.kind.toUpperCase()}</b><span>{doc.number}</span></div></div>
      <hr/><div className="billto"><div><small>BILL TO</small><b>{doc.customer||"Customer name"}</b><p>{doc.customerAddress}</p><p>{doc.customerPhone}</p>{doc.customerState&&<p>{doc.customerState}</p>}</div><div className="dates"><small>DATE</small><b>{doc.date||"—"}</b>{doc.due&&<><small> DUE DATE</small><b>{doc.due}</b></>}</div></div>
      <table><thead><tr><th>DESCRIPTION</th><th>HSN/SAC</th><th>QTY</th><th>RATE</th><th>AMOUNT</th></tr></thead><tbody>{doc.items.map(x=><tr key={x.id}><td>{x.name||"—"}</td><td>{x.hsn||"—"}</td><td>{x.qty}</td><td>{money(x.rate)}</td><td>{money(x.qty*x.rate)}</td></tr>)}</tbody></table>
      <div className="totals"><div><span>Subtotal</span><b>{money(subtotal)}</b></div>{doc.discount>0&&<div><span>Discount</span><b>− {money(doc.discount)}</b></div>}{doc.tax>0&&(!statesSelected?<div><span>GST ({doc.tax}%)</span><b>Choose states</b></div>:gstType==="intra"?<><div><span>CGST ({doc.tax/2}%)</span><b>{money(taxAmount/2)}</b></div><div><span>SGST ({doc.tax/2}%)</span><b>{money(taxAmount/2)}</b></div></>:<div><span>IGST ({doc.tax}%)</span><b>{money(taxAmount)}</b></div>)}<div className="grand"><span>Total</span><b>{money(total)}</b></div></div>
      <div className="amount-words"><b>Amount in words:</b> {amountInWords(total)}</div>
      {hasBankDetails&&<div className="bank-details"><b>Bank / Payment Details</b>{doc.accountName&&<p>Account holder: {doc.accountName}</p>}{doc.bankName&&<p>Bank: {doc.bankName}</p>}{doc.accountNumber&&<p>Account number: {doc.accountNumber}</p>}{doc.ifsc&&<p>IFSC: {doc.ifsc}</p>}{doc.upiId&&<p>UPI ID: {doc.upiId}</p>}</div>}
      <div className="thanks"><b>Thank you for your business!</b><small>Generated with InvoiceMitra</small></div>
    </article><p className="hint no-print">Choose “Save as PDF” in the print dialog. A4 paper is recommended.</p></aside></div>
    <footer className="no-print">InvoiceMitra MVP · Drafts are stored only in this browser. Not for live customer records yet.</footer>
  </main>;
}
