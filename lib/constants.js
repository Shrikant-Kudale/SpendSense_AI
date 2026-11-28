export const CATEGORIES = [
  { name: 'Food & Dining', color: '#F97316', icon: '🍽️', kw: ['zomato', 'swiggy', 'restaurant', 'cafe', 'coffee', 'pizza', 'burger', 'lunch', 'dinner', 'breakfast', 'biryani', 'snack', 'chai', 'tea', 'dominos', 'mcdonald', 'starbucks', 'kfc', 'bakery', 'food', 'eats', 'dhaba'] },
  { name: 'Groceries', color: '#84CC16', icon: '🛒', kw: ['grocery', 'groceries', 'bigbasket', 'blinkit', 'zepto', 'dmart', 'instamart', 'vegetable', 'fruits', 'milk', 'supermarket', 'reliance fresh', 'more retail'] },
  { name: 'Transport', color: '#06B6D4', icon: '🚕', kw: ['uber', 'ola', 'rapido', 'metro', 'bus', 'petrol', 'diesel', 'fuel', 'cab', 'auto', 'fastag', 'parking', 'train', 'irctc', 'toll'] },
  { name: 'Shopping', color: '#EC4899', icon: '🛍️', kw: ['amazon', 'flipkart', 'myntra', 'ajio', 'nykaa', 'shopping', 'clothes', 'shoes', 'mall', 'meesho', 'decathlon', 'croma'] },
  { name: 'Bills & Utilities', color: '#EAB308', icon: '💡', kw: ['electricity', 'water bill', 'gas', 'broadband', 'wifi', 'recharge', 'jio', 'airtel', 'vodafone', 'vi ', 'bill', 'dth', 'mobile', 'bescom', 'mseb', 'postpaid'] },
  { name: 'Rent & Housing', color: '#8B5CF6', icon: '🏠', kw: ['rent', 'maintenance', 'society', 'landlord', 'housing', 'deposit', 'emi home'] },
  { name: 'Entertainment', color: '#F43F5E', icon: '🎬', kw: ['movie', 'bookmyshow', 'cinema', 'game', 'concert', 'pvr', 'inox', 'party', 'bowling'] },
  { name: 'Subscriptions', color: '#6366F1', icon: '🔁', kw: ['netflix', 'spotify', 'prime', 'hotstar', 'youtube', 'subscription', 'icloud', 'google one', 'chatgpt', 'notion', 'gym', 'membership'] },
  { name: 'Health', color: '#10B981', icon: '💊', kw: ['pharmacy', 'medicine', 'doctor', 'hospital', 'clinic', 'apollo', 'pharmeasy', 'medplus', 'lab', 'dental', 'insurance'] },
  { name: 'Education', color: '#0EA5E9', icon: '🎓', kw: ['tuition', 'course', 'udemy', 'coursera', 'books', 'fees', 'college', 'exam', 'stationery', 'school'] },
  { name: 'Travel', color: '#14B8A6', icon: '✈️', kw: ['flight', 'hotel', 'makemytrip', 'goibibo', 'airbnb', 'trip', 'resort', 'booking.com', 'holiday', 'indigo', 'oyo'] },
  { name: 'Investments', color: '#22C55E', icon: '📈', kw: ['sip', 'mutual fund', 'zerodha', 'groww', 'stocks', 'investment', 'ppf', 'nps', 'fd ', 'gold'] },
  { name: 'Family & Gifts', color: '#F59E0B', icon: '🎁', kw: ['gift', 'family', 'mom', 'dad', 'sister', 'brother', 'pocket money', 'donation', 'charity', 'wedding'] },
  { name: 'Salary', color: '#16A34A', icon: '💼', kw: ['salary', 'payroll', 'stipend', 'wages'], income: true },
  { name: 'Other Income', color: '#65A30D', icon: '💰', kw: ['refund', 'cashback', 'interest', 'dividend', 'freelance', 'bonus'], income: true },
  { name: 'Other', color: '#94A3B8', icon: '📦', kw: [] },
];
export const EXPENSE_CATEGORIES = CATEGORIES.filter((c) => !c.income).map((c) => c.name);
export const INCOME_CATEGORIES = CATEGORIES.filter((c) => c.income).map((c) => c.name);
export const catMeta = (name) => CATEGORIES.find((c) => c.name === name) || CATEGORIES[CATEGORIES.length - 1];
export const METHODS = ['UPI', 'Card', 'Cash', 'Bank transfer', 'Wallet', 'Other'];
export const CURRENCIES = [
  { code: 'INR', locale: 'en-IN', symbol: '₹' },
  { code: 'USD', locale: 'en-US', symbol: '$' },
  { code: 'EUR', locale: 'de-DE', symbol: '€' },
  { code: 'GBP', locale: 'en-GB', symbol: '£' },
  { code: 'AED', locale: 'en-AE', symbol: 'AED' },
  { code: 'SGD', locale: 'en-SG', symbol: 'S$' },
];
export const FREQUENCIES = ['daily', 'weekly', 'monthly', 'yearly'];

export function guessCategory(text = '', type = 'expense') {
  const t = ` ${String(text).toLowerCase()} `;
  const pool = CATEGORIES.filter((c) => (type === 'income' ? c.income : !c.income));
  let best = null;
  let bestLen = 0;
  for (const c of pool) for (const k of c.kw) if (t.includes(k) && k.length > bestLen) { best = c.name; bestLen = k.length; }
  return best || (type === 'income' ? 'Other Income' : 'Other');
}
