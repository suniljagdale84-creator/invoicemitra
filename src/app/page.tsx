"use client";

import { useEffect, useMemo, useState } from "react";

type Item = { id: number; name: string; qty: number; rate: number };
type Doc = {
  kind: "Invoice" | "Quotation"; number: string; date: string; due: string;
  business: string; phone: string; address: string; gstin: string;
  customer: string; customerPhone: string; customerAddress: string;
  tax: number; discount: number; items: Item[];
};
const STORAGE_KEY = "invoicemitra-draft";
const fresh = (): Doc => ({
  kind: "Invoice", number: "INV-001", date: new Date().toISOString().slice(0,10), due: "",
  business: "", phone: "", address: "", gstin: "", customer: "", customerPhone: "",
  customerAddress: "", tax: 0, discount: 0, items: [{id:1,name:"Service / Product",qty:1,rate:0}]
});
const money = (n:number) => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n);

export default function Home() {
  const [doc,setDoc] = useState<Doc>(fresh);
  const [ready,setReady] = useState(false);
  useEffect(()=>{ try { const saved=localStorage.getItem(STORAGE_KEY); if(saved) setDoc(JSON.parse(saved)); } catch {} setReady(true); },[]);
  useEffect(()=>{ if(ready) localStorage.setItem(STORAGE_KEY,JSON.stringify(doc)); },[doc,ready]);
  const subtotal = useMemo(()=>doc.items.reduce((s,x)=>s+Math.max(0,x.qty)*Math.max(0,x.rate),0),[doc.items]);
  const taxable = Math.max(0,subtotal-Math.max(0,doc.discount));
  const taxAmount = taxable*Math.max(0,doc.tax)/100;
  const total = taxable+taxAmount;
  const set = <K extends keyof Doc>(key:K,value:Doc[K]) => setDoc(old=>({...old,[key]:value}));
  const field = (label:string,key:keyof Doc,type="text",placeholder="") => <label className="field">{label}<input type={type} placeholder={placeholder} value={String(doc[key] ?? "")} onChange={e=>set(key,(type==="number"?Number(e.target.value):e.target.value) as Doc[typeof key])}/></label>;
  const add = () => set("items",[...doc.items,{id:Date.now(),name:"",qty:1,rate:0}]);
  const clear = () => { if(confirm("Start a new document? Current draft will be cleared.")){localStorage.removeItem(STORAGE_KEY);setDoc(fresh());} };
  return <main className="wrap">
    <header className="bar"><div className="logo"><span>₹</span><div><b>InvoiceMitra</b><small>Simple billing for your business</small></div></div><div className="actions"><button className="light" onClick={clear}>New document</button><button className="primary" onClick={()=>window.print()}>Print / Save PDF</button></div></header>
    <section className="hero"><div><p className="eyebrow">INVOICE & QUOTATION MAKER</p><h1>Professional bills, made simple.</h1><p className="muted">Create a clean invoice or quotation in minutes. Your draft saves in this browser.</p></div><span className="saved">● Saved on this device</span></section>
    <div className="layout"><section className="form no-print">
      <div className="heading"><h2>01 · Document details</h2><select value={doc.kind} onChange={e=>set("kind",e.target.value as Doc["kind"])}><option>Invoice</option><option>Quotation</option></select></div>
      <div className="fields">{field("Document number","number")}{field("Date","date","date")}{field("Due date (optional)","due","date")}</div>
      <h2>02 · Your business</h2><div className="fields">{field("Business / your name","business","text","e.g. Shree Services")}{field("Phone","phone","tel","+91")}{field("Address","address")}{field("GSTIN (optional)","gstin")}</div>
      <h2>03 · Bill to</h2><div className="fields">{field("Customer name","customer","text","Customer / company")}{field("Customer phone","customerPhone","tel")}{field("Customer address","customerAddress")}</div>
      <div className="heading"><h2>04 · Items / services</h2><button className="link" onClick={add}>+ Add item</button></div>
      {doc.items.map((item,i)=><div className="item" key={item.id}><label className="itemname">Item {i+1}<input value={item.name} onChange={e=>set("items",doc.items.map(x=>x.id===item.id?{...x,name:e.target.value}:x))}/></label><label>Qty<input type="number" min="0" step="0.01" value={item.qty} onChange={e=>set("items",doc.items.map(x=>x.id===item.id?{...x,qty:Number(e.target.value)}:x))}/></label><label>Rate ₹<input type="number" min="0" step="0.01" value={item.rate} onChange={e=>set("items",doc.items.map(x=>x.id===item.id?{...x,rate:Number(e.target.value)}:x))}/></label><button className="remove" aria-label="Remove item" onClick={()=>set("items",doc.items.filter(x=>x.id!==item.id))}>×</button></div>)}
      <h2>05 · Tax & discount</h2><div className="fields"><label className="field">GST rate<select value={doc.tax} onChange={e=>set("tax",Number(e.target.value))}><option value="0">No GST / Not applicable</option><option value="5">5%</option><option value="12">12%</option><option value="18">18%</option><option value="28">28%</option></select></label>{field("Discount (₹)","discount","number")}</div>
      <p className="note">Prototype only: confirm the correct GST treatment for your supply and registration status before issuing a real invoice.</p>
    </section>
    <aside className="preview"><div className="previewbar no-print">LIVE PREVIEW <span>● Updates automatically</span></div><article className="paper">
      <div className="paperhead"><div><h2>{doc.business||"Your Business Name"}</h2><p>{doc.address||"Business address"}</p><p>{doc.phone}</p>{doc.gstin&&<p>GSTIN: {doc.gstin}</p>}</div><div className="doclabel"><b>{doc.kind.toUpperCase()}</b><span>{doc.number}</span></div></div>
      <hr/><div className="billto"><div><small>BILL TO</small><b>{doc.customer||"Customer name"}</b><p>{doc.customerAddress}</p><p>{doc.customerPhone}</p></div><div className="dates"><small>DATE</small><b>{doc.date||"—"}</b>{doc.due&&<><small> DUE DATE</small><b>{doc.due}</b></>}</div></div>
      <table><thead><tr><th>DESCRIPTION</th><th>QTY</th><th>RATE</th><th>AMOUNT</th></tr></thead><tbody>{doc.items.map(x=><tr key={x.id}><td>{x.name||"—"}</td><td>{x.qty}</td><td>{money(x.rate)}</td><td>{money(x.qty*x.rate)}</td></tr>)}</tbody></table>
      <div className="totals"><div><span>Subtotal</span><b>{money(subtotal)}</b></div>{doc.discount>0&&<div><span>Discount</span><b>− {money(doc.discount)}</b></div>}<div><span>GST ({doc.tax}%)</span><b>{money(taxAmount)}</b></div><div className="grand"><span>Total</span><b>{money(total)}</b></div></div>
      <div className="thanks"><b>Thank you for your business!</b><small>Generated with InvoiceMitra</small></div>
    </article><p className="hint no-print">Choose “Save as PDF” in the print dialog. A4 paper is recommended.</p></aside></div>
    <footer className="no-print">InvoiceMitra MVP · Drafts are stored only in this browser. Not for live customer records yet.</footer>
  </main>;
}
