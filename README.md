# InvoiceMitra

Mobile-friendly invoice and quotation maker for Indian small businesses.

## MVP features
- Create invoices and quotations
- Business and customer details
- Add/remove line items with quantity and rate
- GST rate selection and discount calculation
- Live document preview
- Print or save as PDF
- Draft autosave in the current browser

## Run locally
1. Install Node.js LTS.
2. Open this repository folder in VS Code.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open http://localhost:3000.

## Important
This is an early prototype, not production-ready accounting software. Drafts are stored only in the browser/device. There is no login, cloud database, payment gateway, email or WhatsApp sending. GST configuration does not guarantee legal compliance; have the final invoice format reviewed against current GST requirements.

Do not store live customer data or deploy commercially until authentication, secure storage, backups, access control and security review are implemented.
