import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from 'happy-dom';
import * as math from '../dist/calc.mjs';
const source=(await readFile(new URL('../dist/app.js',import.meta.url),'utf8')).replace(/^import[^\n]+\n/,'const {lineTotal, invoiceTotal, format, nextNumber}=globalThis.__billingMath;\n');
const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
function boot(saved){
 const w=new Window({url:'http://localhost:4173',settings:{disableCSSFileLoading:true,disableJavaScriptFileLoading:true}});
 w.__billingMath=math;w.structuredClone=structuredClone;w.confirm=()=>true;w.print=()=>{w.printed=w.document.querySelector('#print-area').textContent;};
 w.document.write(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,''));
 if(saved)w.localStorage.setItem('speed-plus-workspace-v1',saved);
 w.eval(source);
 return {w,doc:w.document,click:a=>w.document.querySelector(`[data-action="${a}"]`).click(),data:()=>JSON.parse(w.localStorage.getItem('speed-plus-workspace-v1'))};
}
function input(ctx,selector,value,event='input'){const el=ctx.doc.querySelector(selector);/* Happy DOM's decimal-step remainder uses binary floating point; native browser step validation is outside these DOM tests. */if(el.type==='number'&&el.step==='0.01')el.step='any';el.value=value;el.dispatchEvent(new ctx.w.Event(event,{bubbles:true}));}
function submit(ctx,id){ctx.doc.querySelector(id).dispatchEvent(new ctx.w.Event('submit',{bubbles:true,cancelable:true}));}
test('sample invoice saves once, survives reload and prints matching total',async()=>{
 const c=boot();try{
 c.click('sample');assert.match(c.doc.querySelector('#totals').textContent,/2,506.00/);
 c.click('save');c.click('save');assert.equal(c.data().invoices.length,1);
 const saved=c.w.localStorage.getItem('speed-plus-workspace-v1');
 const restored=boot(saved);try{assert.equal(restored.doc.querySelector('#party').value,'Gupta Kirana Store');assert.equal(restored.doc.querySelectorAll('#line-rows tr').length,5);restored.click('preview');assert.match(restored.doc.querySelector('.paper').textContent,/2,506.00/);restored.click('do-print');assert.match(restored.w.printed,/2,506.00/);}finally{await restored.w.happyDOM.close();}
 c.click('new');assert.equal(c.doc.querySelector('#number').value,'GT/002');assert.equal(c.data().invoices.length,1);assert.equal(c.data().draft.lines.length,0);
 }finally{await c.w.happyDOM.close();}
});
test('item entry, tax modes, charges and payment update invoice',async()=>{
 const c=boot();try{
 input(c,'#item-name','Basmati Rice 5 Kg');assert.equal(c.doc.querySelector('#item-rate').value,'585');
 input(c,'#item-qty','2');submit(c,'#line-form');assert.equal(c.data().draft.lines.length,1);assert.match(c.doc.querySelector('#totals').textContent,/1,229.00/);
 input(c,'#inclusive','true','change');assert.equal(c.data().draft.inclusive,true);assert.match(c.doc.querySelector('#totals').textContent,/1,170.00/);
 input(c,'#inclusive','false','change');c.click('tab-charges');input(c,'#freight','100');input(c,'#chargeGst','18','change');input(c,'#paid','100');
 const t=math.invoiceTotal(c.data().draft);assert.equal(t.total,134700);assert.equal(t.due,124700);
 c.click('save');assert.equal(c.data().invoices.length,1);
 }finally{await c.w.happyDOM.close();}
});
test('saved invoice is a snapshot and edits update the same stable ID',async()=>{
 const c=boot();try{
 c.click('sample');c.click('save');const id=c.data().invoices[0].id;
 c.click('items');c.doc.querySelector('[data-edit-catalog="i1"]').click();input(c,'#master-rate','900');submit(c,'#item-form');
 assert.equal(c.data().invoices[0].lines[0].rate,585);
 c.click('bills');c.doc.querySelector(`[data-open="${id}"]`).click();input(c,'[data-line="0"][data-key="qty"]','3');c.click('save');
 assert.equal(c.data().invoices.length,1);assert.equal(c.data().invoices[0].id,id);assert.equal(c.data().invoices[0].lines[0].qty,3);
 }finally{await c.w.happyDOM.close();}
});
test('invalid visible quantity blocks save instead of saving the previous value',async()=>{
 const c=boot();try{c.click('sample');input(c,'[data-line="0"][data-key="qty"]','-1');c.click('save');assert.equal(c.data().invoices.length,0);assert.match(c.doc.querySelector('#toast').textContent,/Correct/);}finally{await c.w.happyDOM.close();}
});
test('customer and company forms, duplicate number prevention, safe HTML output',async()=>{
 const c=boot();try{
 c.click('company');input(c,'#company-name','Test & Co');submit(c,'#company-form');
 c.click('sample');c.click('customer-details');input(c,'#customer-name','<img src=x onerror=alert(1)>');input(c,'#customer-state','27','change');submit(c,'#customer-form');
 assert.equal(c.data().draft.interstate,true);c.click('save');assert.equal(c.data().invoices[0].company.name,'Test & Co');
 c.click('preview');assert.equal(c.doc.querySelectorAll('.paper img').length,0);assert.match(c.doc.querySelector('.paper').textContent,/<img/);c.click('close');
 c.click('new');c.click('sample');input(c,'#number','GT/001');c.click('save');assert.equal(c.data().invoices.length,1);assert.match(c.doc.querySelector('#toast').textContent,/already in use/);
 }finally{await c.w.happyDOM.close();}
});
