import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lineTotal,invoiceTotal,nextNumber} from '../dist/calc.mjs';
test('official five-line sample, mixed GST and rupee rounding',()=>{
 const lines=[[2,585,5],[5,45,5],[3,162,5],[4,115,5],[1,41,18]].map(([qty,rate,gst])=>({qty,rate,gst}));
 const t=invoiceTotal({lines,round:true});
 assert.equal(t.basic,238200); assert.equal(t.tax,12443); assert.equal(t.total,250600); assert.equal(t.roundOff,-43);
 assert.equal(t.cgst+t.sgst,t.tax);
});
test('tax inclusive price and line discount',()=>{
 assert.deepEqual(lineTotal({qty:2,rate:118,discount:10,gst:18},true),{basic:23600,discount:2360,taxable:18000,tax:3240,net:21240});
});
test('taxed freight, interstate tax, payment and change',()=>{
 const t=invoiceTotal({lines:[{qty:1,rate:100,gst:18}],freight:10,chargeGst:18,interstate:true,paid:150});
 assert.equal(t.total,12980); assert.equal(t.igst,1980); assert.equal(t.cgst,0); assert.equal(t.change,2020); assert.equal(t.due,0);
});
test('free units are not billed; 100 percent discount',()=>{
 const t=invoiceTotal({lines:[{qty:12,free:1,rate:10,gst:5,discount:100}]});
 assert.equal(t.total,0);assert.equal(t.qty,12);assert.equal(t.free,1);
});
test('reject invalid financial input',()=>{
 for(const qty of [-1,0,Infinity,NaN])assert.throws(()=>lineTotal({qty,rate:10}));
 assert.throws(()=>lineTotal({qty:1,rate:10,discount:101}));
 assert.throws(()=>invoiceTotal({lines:[],freight:-5}));
});
test('numbering advances across gaps and ignores custom series',()=>{
 assert.equal(nextNumber([{number:'GT/001'},{number:'GT/035'},{number:'CUSTOM/999'}]),'GT/036');
});
test('GST summary groups and total splits reconcile at odd paise',()=>{
 const t=invoiceTotal({lines:[{qty:1,rate:.2,gst:5},{qty:1,rate:.25,gst:12}]});
 assert.equal(t.tax,4);assert.equal(t.cgst,1);assert.equal(t.sgst,3);
});
test('fractional quantities round line tax once',()=>{
 const t=lineTotal({qty:1.5,rate:99.90,gst:5});
 assert.equal(t.taxable,14985);assert.equal(t.tax,749);assert.equal(t.net,15734);
});
