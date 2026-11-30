# Tech Hub Systems (v7.0) - Storage Inventory, Collected Items, AI Promo Studio, Ledgers & QR Billing

## New Features in v7.0
1. **Storage Places & Shelf / Tray Inventory (`/storage-places`)**:
   - Create and organize physical storage locations (*Tray*, *Table*, *Rack*, *Cabinet*, *Shelf*, *Locker*) with codes, room notes, and photo attachments.
   - Track every item stored inside each place with quantities, serial/tag numbers, and notes.
2. **Customer Collected Items & Return Tracking (`/collected-items`)**:
   - Log customer devices/items collected for repair or inspection with receipt numbers, accessories checklist, issue notes, and assigned storage place.
   - Track return status and mark items as returned with return date and handover notes.
3. **AI Promo Video & Offer Card Studio (`/promo-studio`)**:
   - Generate promotional headlines, subheadlines, and WhatsApp captions using the built-in AI copy generator.
   - Render animated 5-second WebM promo videos directly in the browser canvas or upload existing MP4/WebM clips to the Promo Videos Gallery.
4. **Customer & Vendor Ledgers (`/customer-ledger`, `/vendor-ledger`)**:
   - Dedicated ledger views with balance summaries, installment/payment history (`PaymentTransactions`), and direct balance settlement.
5. **Universal Attachment Manager**:
   - Upload and preview photos, receipts, and documents across Product Types, Stock, Customers, Vendors, Purchases, Services, Future Works, Storage Places, and Collected Items.
6. **Core v6.x Suite Included**:
   - Light-Blue glassmorphism UI with Admin-only 5-theme switcher (`AppSettings` sheet).
   - Future Works scheduler (`/future-works`) with automated due/overdue notification bar, login reminder popup, inline reschedule, SMS/WhatsApp actions, and Close Work.
   - GPay / UPI QR Code payment generation in Purchase Entry, Purchase History, and Print GST & QR Receipt.

## One-Click Build & Run
- **Windows**: Double-click `build_and_run.bat` (or run `.\build_and_run.bat` in terminal).
- **Linux / macOS**: Run `chmod +x build_and_run.sh && ./build_and_run.sh`.

This automatically restores, builds, and starts both the **.NET 8 Backend** (`http://localhost:5000`) and the **Angular 17 Frontend** (`http://localhost:4200`).

## Manual Build & Run
### 1. Backend (.NET 8 Web API)
```bash
cd Backend_DotNetCore
dotnet restore TechHubApi.csproj
dotnet run --project TechHubApi.csproj --urls="http://localhost:5000"
```

### 2. Frontend (Angular 17)
```bash
cd Frontend_Angular
npm install
npm start
```
Open `http://localhost:4200` (`admin` / `admin123` or `staff` / `staff123`).
