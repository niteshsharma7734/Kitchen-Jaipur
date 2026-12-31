export const DEFAULT_CATEGORIES = ['All', 'Macaroni', 'Momos', 'Mains', 'Drinks', 'Fries', 'Dips'];

const NOTE_BOARD = 'Estimated price from the sample menu board.';
const NOTE_PROMO = 'Sample promotional price — update anytime in Admin.';
const NOTE_QUOTE = 'Ask the stall for today’s price.';

export const DEFAULT_MENU = [
  ['Tikka Macaroni', 399, 'Macaroni with a spiced tikka twist.', 1, '', NOTE_PROMO, 349, '/real/0.webp', true],
  ['Achari Macaroni', 349, 'A tangy, pickle-spiced take on macaroni.', 1, '', NOTE_BOARD, null, null, false],
  ['Malai Botti Macaroni', 549, 'Creamy malai botti meets macaroni.', 1, '', NOTE_PROMO, 399, '/real/2.webp', false],
  ['Fajita Macaroni', 449, 'A fajita-style macaroni bowl.', 1, '', NOTE_PROMO, null, '/real/3.webp', true],
  ['Chicken Chow Mein', 749, 'Stir-fried noodles with chicken.', 3, '', NOTE_PROMO, 499, '/real/4.webp', true],
  ['Chicken Fried Momos', 549, 'Six pieces with dip and chilli oil.', 2, '', 'Six-piece fried dumpling plate with dip.', null, '/real/5.webp', true],
  ['Red Sauce Macaroni', 449, 'Macaroni tossed in red sauce.', 1, '', NOTE_BOARD, null, null, false],
  ['White Sauce Macaroni', 449, 'A creamy white sauce pasta bowl.', 1, '', NOTE_BOARD, null, '/real/7.webp', false],
  ['Vegetable Macaroni', 249, 'Macaroni with mixed vegetables.', 1, '', NOTE_BOARD, null, null, false],
  ['Macaroni Salad', 299, 'The stall’s salad-style macaroni.', 1, '', NOTE_BOARD, null, null, false],
  ['Chicken Lasagna', 999, 'Layered pasta with a chicken filling.', 3, '', NOTE_BOARD, null, null, false],
  ['Vegetable Momos', 0, 'Vegetable dumplings. Ask if available today.', 2, '', NOTE_QUOTE, null, '/real/11.webp', false],
  ['Cold Drink · 500 ml', 69, 'Ask which flavours are available.', 4, '', NOTE_BOARD, null, null, false],
  ['Tandoori Macaroni', 0, 'Chicken and vegetables.', 1, '', NOTE_QUOTE, null, null, false],
  ['Chicken Spaghetti', 0, 'Chicken, vegetables and corn.', 3, '', NOTE_QUOTE, null, null, false],
  ['Alfredo Pasta', 0, 'Grilled chicken, cheese and mushrooms.', 3, '', NOTE_QUOTE, null, null, false],
  ['Plain Fries', 0, 'A side of plain fries.', 5, '', NOTE_QUOTE, null, null, false],
  ['Mayo Fries', 0, 'Fries topped with mayo.', 5, '', NOTE_QUOTE, null, null, false],
  ['Chilli Fries', 0, 'Fries with chilli.', 5, '', NOTE_QUOTE, null, null, false],
  ['AK’s Special Fries', 0, 'Ask about today’s toppings.', 5, '', NOTE_QUOTE, null, null, false],
  ['Honey Mustard Sauce', 0, 'Honey mustard dip.', 6, '', NOTE_QUOTE, null, null, false],
  ['Garlic Mayo Sauce', 0, 'Garlic mayonnaise dip.', 6, '', NOTE_QUOTE, null, null, false],
  ['Fire Sauce', 0, 'Ask about the spice level.', 6, '', NOTE_QUOTE, null, null, false],
  ['AK’s Special Sauce', 0, 'The stall’s house dip.', 6, '', NOTE_QUOTE, null, null, false],
  ['Cold Drink · Small', 59, 'Confirm size and flavour with the stall.', 4, '', NOTE_BOARD, null, '/real/24.webp', false],
].map(([name, price, desc, grpIdx, source, note, boardPrice, image, featured], id) => ({
  id,
  name,
  price,
  desc,
  group: DEFAULT_CATEGORIES[grpIdx],
  source,
  note,
  ...(boardPrice ? { boardPrice } : {}),
  ...(image ? { image } : {}),
  featured: Boolean(featured),
  unavailable: false,
  custom: false,
}));

// Blank video IDs by default (no personal social IDs) — add your own in Admin → Reels & Media
export const DEFAULT_REELS = [
  { id: '', title: 'At the stove', thumb: '/real/stall-clean.jpg' },
  { id: '', title: 'Macaroni & fries', thumb: '/real/meal.webp' },
  { id: '', title: 'Evening rush', thumb: '/real/evening-clean.jpg' },
  { id: '', title: 'Fried dumplings', thumb: '/real/5.webp' },
  { id: '', title: 'The printed menu', thumb: '/real/board.webp' },
  { id: '', title: 'Special combo', thumb: '/real/offer-clean.jpg' },
];

export const DEFAULT_POSTERS = [
  { dishId: 0, title: 'Tikka Macaroni', image: '/real/0.webp', url: '' },
  { dishId: 2, title: 'Malai Botti Macaroni', image: '/real/2.webp', url: '' },
  { dishId: 3, title: 'Fajita Macaroni', image: '/real/3.webp', url: '' },
  { dishId: 4, title: 'Chicken Chow Mein', image: '/real/4.webp', url: '' },
];

export const DEFAULT_SHORTS = [
  { id: '', title: 'Serving pasta', thumb: '/real/0.webp' },
  { id: '', title: 'At the stove', thumb: '/real/stall-clean.jpg' },
  { id: '', title: 'Night at the stall', thumb: '/real/evening-clean.jpg' },
  { id: '', title: 'In the pan', thumb: '/real/3.webp' },
  { id: '', title: 'Fresh momos', thumb: '/real/5.webp' },
  { id: '', title: 'Dinner shift', thumb: '/real/meal.webp' },
];

export const DEFAULT_RECIPES = [
  { id: '', title: 'Chicken Macaroni', duration: '18:35', thumb: '/real/0.webp', featured: true },
  { id: '', title: 'Malai Botti Bowl', duration: '9:24', thumb: '/real/2.webp', featured: false },
  { id: '', title: 'Fajita Macaroni', duration: '5:36', thumb: '/real/3.webp', featured: false },
  { id: '', title: 'Chicken Chow Mein', duration: '14:17', thumb: '/real/4.webp', featured: false },
  { id: '', title: 'Crispy Fried Momos', duration: '13:33', thumb: '/real/5.webp', featured: false },
  { id: '', title: 'White Sauce Pasta', duration: '8:20', thumb: '/real/7.webp', featured: false },
  { id: '', title: 'Mixed Dumpling Platter', duration: '10:25', thumb: '/real/11.webp', featured: false },
];

export const DEFAULT_SETTINGS = {
  brandName: 'AK’s Kitchen Jaipur',
  shortName: 'AK’s',
  subName: 'KITCHEN',
  heroTop: 'Pasta',
  heroHighlight: 'Momos',
  heroDescription: 'Visit the yellow cart in Jaipur for freshly made tikka macaroni, creamy pastas and crispy chicken momos.',
  addressLine1: 'Main Boulevard, Food Street',
  addressLine2: 'Gate A, Jaipur',
  shortLocation: 'Food Street · Jaipur',
  cityLabel: 'Jaipur · Yellow Cart',
  daysOpen: 'Thu – Tue',
  hoursOpen: 'Until 11 pm',
  closedDay: 'Wednesday',
  hoursNote: 'Confirm today’s opening time on WhatsApp before heading out.',
  phoneDisplay: '0000 0000000',
  phoneHref: '+000000000000',
  whatsappNumber: '000000000000',
  mapsUrl: '',
  instagram: '',
  facebook: '',
  tiktok: '',
  youtube: '',
  socialHandle: '@yourkitchen',
  cartPhoto: '/real/cart-clean.jpg',
  boardPhoto: '/real/board.webp',
  printedMenuPhoto: '/real/board.webp',
  statusBanner: '',
  storeStatus: 'open', // open | busy | closed
  heroIds: [3, 5, 0, 4],
  stallPickIds: [0, 5, 3, 4],
};

export const isDummyPhone = (num) => {
  const digits = String(num || '').replace(/\D/g, '');
  if (!digits) return true;
  if (/^0+$/.test(digits)) return true;
  if (/^0{4,}\d*$/.test(digits)) return true;
  if (/^(92)?0?300000000\d?$/.test(digits)) return true;
  return false;
};

export const formatPkr = (value) => (value ? 'Rs. ' + Number(value).toLocaleString('en-US') : 'Ask stall');
