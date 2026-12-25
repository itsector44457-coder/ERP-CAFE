# Café Aroma ERP

A complete browser-based **Hotel + Café + Room Rental ERP demo** built with HTML, CSS and vanilla JavaScript. No build step, framework or backend is required.

## Run the demo

From this folder:

```bash
python3 -m http.server 3000 --bind 0.0.0.0
```

Open `http://localhost:3000` in a browser. The app also works when the folder is served by any static web server.

## Included modules

- **Dashboard:** live occupancy, revenue charts, recent rentals, café orders, low-stock alerts and top-selling items.
- **Rooms & Rent:** multiple room categories, custom night rates, amenities, room status, room grid/table views and room details.
- **Bookings:** guest and room selection, date validation, overlap checks, advance payment, check-in, check-out and cancellation.
- **Café POS:** menu categories, vegetarian/non-vegetarian markers, cart quantities, GST calculation and order types (Dine-In, Takeaway, Room Service).
- **Orders / KOT:** kitchen order board with New → Preparing → Ready → Served workflow and printable KOTs.
- **Room Service Billing:** orders can be linked to an occupied room and its active booking, creating a linked invoice.
- **Guests:** profiles, ID details, contact information, loyalty points and booking history.
- **Inventory:** stock levels, minimum-stock alerts, suppliers, unit costs, stock value and automatic deduction when café orders are placed.
- **Staff & HR:** team directory, roles, shifts, salaries and daily attendance.
- **Billing:** room, room-service and custom invoices, discounts, tax, payments, balances and printable tax invoices.
- **Reports:** revenue trends, category performance, café sales, inventory value and payroll summary.
- **Settings:** hotel profile, room categories, menu categories, menu items, tax rate and demo-data tools.
- **Data tools:** CSV export, JSON backup, JSON import and one-click demo reset.

## Demo data

The first launch includes 18 rooms across 6 categories, 15 guests, sample bookings, café menu items, inventory, staff and orders. Changes are saved in the browser's `localStorage`, so the demo persists between visits on the same browser.

Use **Settings → Demo Data** to export a backup, import a backup or restore the original sample data.

> This is a front-end demonstration, not a production accounting or payment system. Replace sample GST, payment and business data before using it for real operations.

## Files

```text
index.html       Application layout and screens
css/style.css    Responsive UI and print styles
js/data.js       Realistic sample ERP data
js/app.js        Rendering, workflows, storage, billing and exports
```
