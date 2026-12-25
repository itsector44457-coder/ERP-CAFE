/* Café Aroma ERP — realistic demo seed data. All dates are relative to first launch. */
const ERP_DATA_VERSION = 1;

function createSeedData() {
  const isoOffset = (offset) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const isoMinutesAgo = (mins) => new Date(Date.now() - mins * 60000).toISOString();
  const year = new Date().getFullYear();

  const settings = {
    hotelName: 'Café Aroma — Hotel & Café',
    gstin: '23AAKCC1234F1Z5',
    phone: '+91 98765 43210',
    address: 'MG Road, Indore, MP 452001',
    tax: 12,
    currency: '₹ INR'
  };

  const roomCategories = [
    { id: 'std-single', name: 'Standard Single', emoji: '🛏️', price: 1200, color: 'linear-gradient(135deg,#dbeafe,#bfdbfe)', description: 'Comfortable single bed • 18 m²', amenities: ['Free WiFi', 'TV', 'Air Conditioning'] },
    { id: 'std-double', name: 'Standard Double', emoji: '🛌', price: 1800, color: 'linear-gradient(135deg,#dcfce7,#bbf7d0)', description: 'Double bed • 22 m²', amenities: ['Free WiFi', 'TV', 'AC', 'Room Service'] },
    { id: 'deluxe-king', name: 'Deluxe King', emoji: '🛋️', price: 2800, color: 'linear-gradient(135deg,#ffedd5,#fed7aa)', description: 'King bed • city view • 28 m²', amenities: ['King Bed', 'Free WiFi', 'TV', 'AC', 'Mini Bar'] },
    { id: 'executive', name: 'Executive Suite', emoji: '🏙️', price: 4500, color: 'linear-gradient(135deg,#f3e8ff,#e9d5ff)', description: 'Premium suite • lounge • 42 m²', amenities: ['Lounge', 'King Bed', 'Free WiFi', 'Mini Bar', 'Breakfast'] },
    { id: 'family', name: 'Family Suite', emoji: '👨‍👩‍👧‍👦', price: 3500, color: 'linear-gradient(135deg,#fef3c7,#fde68a)', description: 'Two rooms • family friendly • 45 m²', amenities: ['2 Bedrooms', 'Free WiFi', 'TV', 'AC', 'Breakfast'] },
    { id: 'villa', name: 'Private Villa', emoji: '🏡', price: 6500, color: 'linear-gradient(135deg,#fee2e2,#fecaca)', description: 'Private garden villa • 65 m²', amenities: ['Private Garden', 'King Bed', 'Free WiFi', 'Kitchen', 'Parking'] }
  ];

  const roomSpecs = [
    ['101', 'std-single', 'Occupied'], ['102', 'std-single', 'Occupied'], ['103', 'std-single', 'Reserved'], ['104', 'std-single', 'Cleaning'],
    ['201', 'std-double', 'Occupied'], ['202', 'std-double', 'Occupied'], ['203', 'std-double', 'Available'],
    ['301', 'deluxe-king', 'Occupied'], ['302', 'deluxe-king', 'Occupied'], ['303', 'deluxe-king', 'Occupied'], ['304', 'deluxe-king', 'Reserved'],
    ['401', 'executive', 'Occupied'], ['402', 'executive', 'Maintenance'],
    ['501', 'family', 'Occupied'], ['502', 'family', 'Available'],
    ['601', 'villa', 'Occupied'], ['602', 'villa', 'Occupied'], ['603', 'villa', 'Available']
  ];
  const rooms = roomSpecs.map((r, i) => {
    const cat = roomCategories.find(c => c.id === r[1]);
    return {
      id: `rm${i + 1}`, number: r[0], categoryId: r[1], status: r[2], price: cat.price,
      floor: Number(r[0][0]), beds: r[1] === 'std-single' ? '1 Single' : r[1] === 'villa' ? '1 King + Garden' : '1 King',
      amenities: [...cat.amenities], guestId: null, checkedIn: null, lastCleaned: isoOffset(-(i % 4)), notes: ''
    };
  });

  const guestSeed = [
    ['Aarav Sharma', '9876543201', 'aarav.sharma@example.in', 'Aadhaar', 'MH-IN-884201', 'Maharashtra'],
    ['Meera Patel', '9876543202', 'meera.patel@example.in', 'Passport', 'P7382910', 'Gujarat'],
    ['Rohan Verma', '9876543203', 'rohan.verma@example.in', 'Aadhaar', 'MP-IN-771203', 'Madhya Pradesh'],
    ['Sneha Kulkarni', '9876543204', 'sneha.k@example.in', 'Driving Licence', 'MH-14-992810', 'Maharashtra'],
    ['Arjun Singh', '9876543205', 'arjun.singh@example.in', 'Aadhaar', 'UP-IN-552019', 'Uttar Pradesh'],
    ['Priya Nair', '9876543206', 'priya.nair@example.in', 'Passport', 'K2918374', 'Kerala'],
    ['Vikram Rathore', '9876543207', 'vikram.r@example.in', 'Aadhaar', 'RJ-IN-309812', 'Rajasthan'],
    ['Ananya Iyer', '9876543208', 'ananya.iyer@example.in', 'Aadhaar', 'TN-IN-882910', 'Tamil Nadu'],
    ['Kabir Malhotra', '9876543209', 'kabir.m@example.in', 'Driving Licence', 'DL-08-772019', 'Delhi'],
    ['Ishita Joshi', '9876543210', 'ishita.joshi@example.in', 'Aadhaar', 'MH-IN-101929', 'Maharashtra'],
    ['Dev Chauhan', '9876543211', 'dev.chauhan@example.in', 'Passport', 'M8291047', 'Madhya Pradesh'],
    ['Nisha Agarwal', '9876543212', 'nisha.a@example.in', 'Aadhaar', 'MP-IN-667201', 'Madhya Pradesh'],
    ['Rahul Gupta', '9876543213', 'rahul.gupta@example.in', 'Driving Licence', 'MP-09-881920', 'Madhya Pradesh'],
    ['Tanvi Desai', '9876543214', 'tanvi.desai@example.in', 'Aadhaar', 'GJ-IN-209813', 'Gujarat'],
    ['Aditi Rao', '9876543215', 'aditi.rao@example.in', 'Passport', 'K7192834', 'Karnataka']
  ];
  const guests = guestSeed.map((g, i) => ({
    id: `g${i + 1}`, name: g[0], phone: g[1], email: g[2], idType: g[3], idNumber: g[4],
    address: `${g[5]}, India`, nationality: 'Indian', loyaltyPoints: 120 + i * 35, notes: '', createdAt: isoMinutesAgo(10000 - i * 100)
  }));

  const bookingSpecs = [
    ['g1', '101', 'CheckedIn', -1, 1, 1200, 2, 0],
    ['g2', '102', 'CheckedIn', 0, 2, 1200, 2, 500],
    ['g3', '201', 'CheckedIn', -2, 0, 1800, 2, 1800],
    ['g4', '202', 'CheckedIn', -1, 2, 1800, 2, 1000],
    ['g5', '301', 'CheckedIn', -1, 2, 2800, 2, 2800],
    ['g6', '302', 'CheckedIn', 0, 3, 2800, 2, 1500],
    ['g7', '303', 'CheckedIn', -3, 1, 2800, 3, 4500],
    ['g8', '401', 'CheckedIn', -2, 2, 4500, 2, 2000],
    ['g9', '501', 'CheckedIn', -1, 3, 3500, 4, 3500],
    ['g10', '601', 'CheckedIn', 0, 2, 6500, 4, 6500],
    ['g11', '602', 'CheckedIn', -4, 1, 6500, 2, 3000],
    ['g12', '103', 'Confirmed', 1, 3, 1200, 2, 500],
    ['g13', '304', 'Confirmed', 0, 2, 2800, 2, 1000],
    ['g14', '203', 'CheckedOut', -4, -1, 1800, 2, 3600],
    ['g15', '502', 'Cancelled', -2, 0, 3500, 2, 0]
  ];
  const bookings = [];
  const invoices = [];
  bookingSpecs.forEach((b, i) => {
    const guest = guests.find(g => g.id === b[0]);
    const room = rooms.find(r => r.number === b[1]);
    const nights = Math.max(1, b[4] - b[3]);
    const subtotal = nights * room.price;
    const tax = Math.round(subtotal * settings.tax / 100);
    const total = subtotal + tax;
    const id = `bk${i + 1}`;
    bookings.push({
      id, code: `BK-${year}-${String(i + 1).padStart(3, '0')}`, guestId: b[0], roomId: room.id,
      checkIn: isoOffset(b[3]), checkOut: isoOffset(b[4]), adults: b[6], status: b[2], rate: room.price,
      advance: b[5], notes: i % 3 === 0 ? 'Early check-in requested' : '', createdAt: isoMinutesAgo(8000 - i * 200)
    });
    if (b[2] !== 'Cancelled') {
      const paid = b[2] === 'CheckedOut' ? total : Math.min(b[5], total);
      invoices.push({
        id: `inv${i + 1}`, number: `INV-${year}-${String(i + 1).padStart(4, '0')}`, bookingId: id,
        guestId: b[0], roomId: room.id, roomNumber: room.number, type: 'Room', date: isoOffset(b[3]),
        dueDate: isoOffset(b[4]), items: [{ name: `Room ${room.number} • ${roomCategories.find(c => c.id === room.categoryId).name} (${nights} nights)`, qty: nights, rate: room.price }],
        subtotal, discount: 0, tax, total, paid, status: paid >= total ? 'Paid' : paid > 0 ? 'Partial' : 'Pending', notes: ''
      });
    }
    if (b[2] === 'CheckedIn') {
      room.guestId = b[0];
      room.checkedIn = isoOffset(b[3]);
    }
  });

  const menuCategories = [
    { id: 'coffee', name: 'Coffee', emoji: '☕' },
    { id: 'tea', name: 'Tea & Beverages', emoji: '🍵' },
    { id: 'snacks', name: 'Snacks & Wraps', emoji: '🥪' },
    { id: 'breakfast', name: 'Breakfast', emoji: '🍳' },
    { id: 'desserts', name: 'Desserts', emoji: '🍰' },
    { id: 'drinks', name: 'Cold Drinks', emoji: '🥤' }
  ];

  const inventory = [
    { id: 'in1', name: 'Coffee Beans', category: 'Beverages', stock: 8, minStock: 2, unit: 'kg', supplier: 'Cauvery Coffee Co.', cost: 650 },
    { id: 'in2', name: 'Milk', category: 'Dairy', stock: 12, minStock: 3, unit: 'litres', supplier: 'Amul Dairy', cost: 58 },
    { id: 'in3', name: 'Sugar', category: 'Dry Goods', stock: 20, minStock: 5, unit: 'kg', supplier: 'Local Wholesale', cost: 42 },
    { id: 'in4', name: 'Tea Leaves', category: 'Beverages', stock: 5, minStock: 1.5, unit: 'kg', supplier: 'Assam Tea Traders', cost: 380 },
    { id: 'in5', name: 'Bread', category: 'Bakery', stock: 8, minStock: 3, unit: 'loaves', supplier: 'Daily Bakery', cost: 45 },
    { id: 'in6', name: 'Eggs', category: 'Dairy', stock: 30, minStock: 12, unit: 'pieces', supplier: 'Indore Egg suppliers', cost: 7 },
    { id: 'in7', name: 'Butter', category: 'Dairy', stock: 1.2, minStock: 2, unit: 'kg', supplier: 'Amul Dairy', cost: 520 },
    { id: 'in8', name: 'Potatoes', category: 'Vegetables', stock: 15, minStock: 5, unit: 'kg', supplier: 'Mandsaur Farms', cost: 28 },
    { id: 'in9', name: 'Flour', category: 'Dry Goods', stock: 10, minStock: 3, unit: 'kg', supplier: 'Local Wholesale', cost: 38 },
    { id: 'in10', name: 'Chocolate', category: 'Desserts', stock: 6, minStock: 2, unit: 'kg', supplier: 'Cadbury Distributors', cost: 480 },
    { id: 'in11', name: 'Berries', category: 'Desserts', stock: 0.8, minStock: 1, unit: 'kg', supplier: 'Fresh Fruit Mart', cost: 420 },
    { id: 'in12', name: 'Paneer', category: 'Dairy', stock: 4, minStock: 2, unit: 'kg', supplier: 'Amul Dairy', cost: 320 },
    { id: 'in13', name: 'Water Bottles', category: 'Packaging', stock: 48, minStock: 12, unit: 'pieces', supplier: 'Bisleri Distributor', cost: 18 },
    { id: 'in14', name: 'Paper Cups', category: 'Packaging', stock: 24, minStock: 30, unit: 'pieces', supplier: 'PackWell Supplies', cost: 2.5 },
    { id: 'in15', name: 'Napkins', category: 'Packaging', stock: 35, minStock: 50, unit: 'pieces', supplier: 'PackWell Supplies', cost: 1.2 }
  ];

  const menuItems = [
    ['m1', 'Filter Coffee', '☕', 'coffee', 80, true, 'in1', 0.02, 98],
    ['m2', 'Cappuccino', '☕', 'coffee', 120, true, 'in1', 0.025, 92],
    ['m3', 'Cold Coffee', '🧋', 'coffee', 150, true, 'in2', 0.12, 85],
    ['m4', 'Espresso', '☕', 'coffee', 100, true, 'in1', 0.018, 76],
    ['m5', 'Masala Chai', '🫖', 'tea', 50, true, 'in4', 0.005, 110],
    ['m6', 'Green Tea', '🍵', 'tea', 70, true, 'in4', 0.004, 54],
    ['m7', 'Veg Sandwich', '🥪', 'snacks', 90, true, 'in5', 1, 88],
    ['m8', 'Paneer Wrap', '🌯', 'snacks', 140, true, 'in12', 0.12, 82],
    ['m9', 'Samosa (2 pc)', '🥟', 'snacks', 40, true, 'in8', 0.1, 120],
    ['m10', 'Masala Dosa', '🥞', 'breakfast', 120, true, 'in9', 0.15, 105],
    ['m11', 'Butter Toast', '🍞', 'breakfast', 70, true, 'in7', 0.05, 96],
    ['m12', 'Masala Omelette', '🍳', 'breakfast', 110, false, 'in6', 2, 78],
    ['m13', 'Aloo Paratha', '🫓', 'breakfast', 100, true, 'in8', 0.15, 72],
    ['m14', 'Chocolate Pastry', '🍫', 'desserts', 160, true, 'in10', 0.04, 91],
    ['m15', 'Berry Cheesecake', '🍰', 'desserts', 220, true, 'in11', 0.08, 68],
    ['m16', 'Mineral Water', '💧', 'drinks', 30, true, 'in13', 1, 145],
    ['m17', 'Fresh Lime Soda', '🍋', 'drinks', 90, true, 'in13', 1, 64],
    ['m18', 'Mango Shake', '🥤', 'drinks', 130, true, 'in2', 0.1, 59]
  ].map(m => ({
    id: m[0], name: m[1], emoji: m[2], categoryId: m[3], price: m[4], veg: m[5],
    inventoryId: m[6], inventoryQty: m[7], popularity: m[8], available: true
  }));

  const makeOrder = (id, type, table, customer, guestId, roomId, mins, status, items, paid) => {
    const orderItems = items.map(x => {
      const item = menuItems.find(mi => mi.id === x[0]);
      return { menuId: item.id, name: item.name, emoji: item.emoji, qty: x[1], rate: item.price };
    });
    const subtotal = orderItems.reduce((s, x) => s + x.qty * x.rate, 0);
    const tax = Math.round(subtotal * settings.tax / 100);
    return { id, code: `KOT-${String(id.slice(1)).padStart(3, '0')}`, type, table, customer, guestId, roomId, createdAt: isoMinutesAgo(mins), status, items: orderItems, subtotal, tax, total: subtotal + tax, paid };
  };
  const orders = [
    makeOrder('o1', 'Dine-In', 'T-04', 'Table 4', null, null, 18, 'Preparing', [['m2', 2], ['m7', 1]], false),
    makeOrder('o2', 'Room Service', '101', 'Aarav Sharma', 'g1', rooms.find(r => r.number === '101').id, 8, 'New', [['m5', 2], ['m11', 1]], false),
    makeOrder('o3', 'Takeaway', '—', 'Riya Kapoor', null, null, 35, 'Ready', [['m3', 1], ['m14', 1]], true),
    makeOrder('o4', 'Dine-In', 'T-07', 'Table 7', null, null, 5, 'New', [['m8', 2], ['m3', 1]], false),
    makeOrder('o5', 'Room Service', '301', 'Arjun Singh', 'g5', rooms.find(r => r.number === '301').id, 70, 'Served', [['m14', 1], ['m1', 2]], true),
    makeOrder('o6', 'Dine-In', 'T-02', 'Table 2', null, null, 130, 'Served', [['m10', 1], ['m5', 2]], true)
  ];

  const staff = [
    { id: 'st1', name: 'Arjun Mehta', role: 'General Manager', department: 'Management', phone: '9820011001', email: 'arjun@cafearoma.in', salary: 45000, shift: 'Morning', joiningDate: '2022-04-10', status: 'Active', attendance: isoOffset(0) },
    { id: 'st2', name: 'Kabir Khan', role: 'Head Chef', department: 'Kitchen', phone: '9820011002', email: 'kabir@cafearoma.in', salary: 32000, shift: 'Morning', joiningDate: '2023-01-15', status: 'Active', attendance: isoOffset(0) },
    { id: 'st3', name: 'Neha Verma', role: 'Senior Barista', department: 'Café', phone: '9820011003', email: 'neha@cafearoma.in', salary: 22000, shift: 'Evening', joiningDate: '2023-08-02', status: 'Active', attendance: '' },
    { id: 'st4', name: 'Ravi Kumar', role: 'Housekeeping Lead', department: 'Housekeeping', phone: '9820011004', email: 'ravi@cafearoma.in', salary: 18000, shift: 'Morning', joiningDate: '2022-11-20', status: 'Active', attendance: isoOffset(0) },
    { id: 'st5', name: 'Pooja Sharma', role: 'Receptionist', department: 'Front Office', phone: '9820011005', email: 'pooja@cafearoma.in', salary: 20000, shift: 'Evening', joiningDate: '2024-02-12', status: 'Active', attendance: '' },
    { id: 'st6', name: 'Sanjay Yadav', role: 'Security Guard', department: 'Security', phone: '9820011006', email: 'sanjay@cafearoma.in', salary: 16000, shift: 'Night', joiningDate: '2021-06-05', status: 'On Leave', attendance: '' }
  ];

  const revenueHistory = Array.from({ length: 30 }, (_, idx) => {
    const daysAgo = 29 - idx;
    return {
      date: isoOffset(-daysAgo),
      room: 14000 + ((idx * 7) % 9) * 1600 + (idx % 3) * 2200,
      cafe: 3200 + ((idx * 5) % 7) * 450 + (idx % 4) * 300
    };
  });

  return {
    version: ERP_DATA_VERSION,
    settings, roomCategories, menuCategories, rooms, guests, bookings, invoices,
    menuItems, inventory, staff, orders, revenueHistory,
    createdAt: new Date().toISOString()
  };
}
