# Speed Plus Billing

Independent web recreation of the Speed Plus 9 sale billing workflow. The turquoise sale screen, party/date/terms fields, Items and Charges tabs, line grid and totals are based on public product screenshots. This is separately implemented source, not the original program.

Run `npm start` and open http://localhost:4173. No production dependencies or build are required. Deploy the `dist` directory as a static site. Use an HTTP server rather than opening `index.html` as a file because the app uses ES modules.

Features: cash/credit invoices, item and customer masters, editable lines, free quantities, discounts, inclusive/exclusive GST, CGST/SGST or IGST, taxed freight and packing, payments, rupee rounding, saved invoice editing/search, A4 preview and Print / Save PDF, CSV export, JSON backup and restore. Add your company information in Settings. “Load sample bill” reproduces the five-item public example with a rounded total of ₹2,506.00.

Records and the current draft are saved in localStorage on the current browser and origin. No server database, accounts, cross-device sync, stock ledger, GST portal / IRN submission or e-way bill integration is included. Export backups before moving browsers, clearing browser storage or restoring another workspace. The initial item catalog and customer are sample data. A saved invoice snapshots its items, customer and company details; later catalog changes do not rewrite that saved invoice.

Calculation policy: quantity × rate is rounded to paise, then line discount is rounded to paise. Inclusive mode extracts GST from the discounted line total; exclusive mode adds rounded GST. Charges use the same selected tax mode. CGST/SGST divide each GST-rate group's rounded tax with the odd paise assigned to SGST. Optional invoice rounding adjusts to the nearest rupee after tax. Free units are informational and not charged.

Validation: `npm ci`, then `npm run check` and `npm test`. Tests cover tax calculation, official example, fractional quantities, payment/change, GST split reconciliation, numbering, draft reload, save/edit, item snapshots, previews, printing markup, form validation and HTML escaping. DOM tests use Happy DOM and do not validate actual browser painting, responsive rendering or printer pagination. Browser visual QA was unavailable in this session.

Public references inspected:
- https://www.solversolutions.in/speed/billing.html
- https://www.solversolutions.in/speed/assets/shots/ss-5-4.webp
- https://www.solversolutions.in/speed/assets/shots/ss-5-1.webp

The user's exact reference URL/version was not provided; this targets the publicly documented Speed Plus 9 billing screen, with a web navigation bar and responsive layout.
