/** Suggest a category name from what the user typed. Simple keyword rules — always editable by the user. */
const RULES = [
  ['Food', ['lunch', 'dinner', 'breakfast', 'snack', 'canteen', 'mess', 'cafe', 'coffee', 'tea', 'swiggy', 'zomato', 'pizza', 'burger', 'biryani', 'maggi', 'grocery', 'groceries', 'juice', 'restaurant', 'food', 'chai', 'blinkit', 'zepto', 'bigbasket']],
  ['Travel', ['uber', 'ola', 'rapido', 'auto', 'bus', 'metro', 'train', 'irctc', 'flight', 'cab', 'taxi', 'petrol', 'fuel', 'ticket', 'travel', 'bike']],
  ['Education', ['book', 'books', 'course', 'tuition', 'exam', 'fees', 'stationery', 'notes', 'xerox', 'photocopy', 'print', 'udemy', 'coursera', 'college', 'lab']],
  ['Shopping', ['amazon', 'flipkart', 'myntra', 'shirt', 'shoes', 'clothes', 'jeans', 'dress', 'shopping', 'mall', 'meesho', 'headphones', 'gift']],
  ['Entertainment', ['movie', 'cinema', 'netflix', 'game', 'gaming', 'concert', 'party', 'outing', 'pvr', 'bookmyshow', 'trip']],
  ['Subscriptions', ['subscription', 'spotify', 'prime', 'hotstar', 'youtube premium', 'icloud', 'chatgpt', 'membership']],
  ['Bills', ['recharge', 'electricity', 'wifi', 'internet', 'broadband', 'phone bill', 'bill', 'jio', 'airtel', 'vi ']],
  ['Hostel', ['hostel', 'rent', 'laundry', 'room', 'pg ', 'deposit']],
  ['Health', ['medicine', 'doctor', 'pharmacy', 'medical', 'hospital', 'clinic', 'gym', 'dentist', 'apollo']],
];

export function suggestCategoryName(text) {
  const t = ` ${String(text || '').toLowerCase()} `;
  if (t.trim().length < 3) return null;
  for (const [name, words] of RULES) if (words.some((w) => t.includes(w.length <= 3 ? ` ${w} ` : w))) return name;
  return null;
}
