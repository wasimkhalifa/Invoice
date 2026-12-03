export const money = value => Math.round((Number(value) + Number.EPSILON) * 100);
export function lineTotal(line, inclusive = false) {
  const qty = Number(line.qty), rate = Number(line.rate), discount = Number(line.discount || 0), gst = Number(line.gst || 0);
  if (![qty,rate,discount,gst].every(Number.isFinite) || qty <= 0 || qty > 1e7 || rate < 0 || rate > 1e8 || discount < 0 || discount > 100 || gst < 0 || gst > 100) throw new Error('Check quantity, rate, discount and GST.');
  const basic = money(qty * rate);
  if (!Number.isSafeInteger(basic)) throw new Error('Line amount is too large.');
  const discountAmt = Math.round(basic * discount / 100);
  const discounted = basic - discountAmt;
  const taxable = inclusive ? Math.round(discounted / (1 + gst/100)) : discounted;
  const tax = inclusive ? discounted - taxable : Math.round(taxable * gst / 100);
  return { basic, discount: discountAmt, taxable, tax, net: taxable + tax };
}
export function invoiceTotal(invoice) {
  const result = { basic:0, discount:0, taxable:0, tax:0, net:0, qty:0, free:0, charges:0, cgst:0, sgst:0, igst:0 };
  const taxGroups = new Map();
  const addTax = (gst,tax) => taxGroups.set(Number(gst || 0),(taxGroups.get(Number(gst || 0)) || 0)+tax);
  for (const line of invoice.lines) {
    const l = lineTotal(line, invoice.inclusive);
    for (const key of ['basic','discount','taxable','tax','net']) result[key] += l[key];
    addTax(line.gst,l.tax);
    result.qty += Number(line.qty); result.free += Number(line.free || 0);
  }
  for (const name of ['freight','packing']) {
    const rate = Number(invoice[name] || 0);
    if (!Number.isFinite(rate) || rate < 0) throw new Error('Charges cannot be negative.');
    if (rate) {
      const l = lineTotal({qty:1,rate,gst:invoice.chargeGst || 0},invoice.inclusive);
      result.taxable += l.taxable; result.tax += l.tax; result.net += l.net; result.charges += l.net;
      addTax(invoice.chargeGst,l.tax);
    }
  }
  if (invoice.interstate) result.igst = result.tax;
  else { result.cgst = [...taxGroups.values()].reduce((sum,tax)=>sum+Math.floor(tax/2),0); result.sgst = result.tax - result.cgst; }
  result.roundOff = invoice.round ? Math.round(result.net / 100)*100 - result.net : 0;
  result.total = result.net + result.roundOff;
  if (!['basic','discount','taxable','tax','total'].every(key=>Number.isSafeInteger(result[key]))) throw new Error('Invoice amount is too large.');
  const paid = Number(invoice.paid || 0);
  if (!Number.isFinite(paid) || paid < 0) throw new Error('Payment cannot be negative.');
  result.paid = money(paid);
  result.due = Math.max(0,result.total-result.paid);
  result.change = Math.max(0,result.paid-result.total);
  return result;
}
export const format = paise => new Intl.NumberFormat('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2}).format(paise/100);
export function nextNumber(invoices) {
  const used = new Set(invoices.map(i=>i.number.toUpperCase()));
  let n = 1;
  for(const i of invoices) { const m=/^GT\/(\d+)$/i.exec(i.number); if(m) n=Math.max(n,Number(m[1])+1); }
  while(used.has(`GT/${String(n).padStart(3,'0')}`)) n++;
  return `GT/${String(n).padStart(3,'0')}`;
}
