export interface BrandCircleInfo {
  id: string;
  name: string;
  tamilName: string;
  emblemEmoji: string;
  tagline: string;
  bgColor: string;
  textColor: string;
  ringColor: string;
}

export const GROCERY_BRANDS: BrandCircleInfo[] = [
  {
    id: 'all',
    name: 'All Brands',
    tamilName: 'அனைத்தும்',
    emblemEmoji: '🛍️',
    tagline: 'All Top Products',
    bgColor: 'bg-gradient-to-tr from-[#E6007E] to-rose-500',
    textColor: 'text-white',
    ringColor: 'ring-pink-400'
  },
  {
    id: 'Tata',
    name: 'Tata',
    tamilName: 'டாடா',
    emblemEmoji: '🏔️',
    tagline: 'Salt, Tea & Sampann',
    bgColor: 'bg-gradient-to-tr from-sky-800 to-blue-950',
    textColor: 'text-white',
    ringColor: 'ring-sky-400'
  },
  {
    id: 'Aashirvaad',
    name: 'Aashirvaad',
    tamilName: 'ஆசிர்வாத்',
    emblemEmoji: '🌾',
    tagline: 'Chakki Atta & Spices',
    bgColor: 'bg-gradient-to-tr from-amber-700 to-rose-900',
    textColor: 'text-white',
    ringColor: 'ring-rose-400'
  },
  {
    id: 'Aavin',
    name: 'Aavin',
    tamilName: 'ஆவின்',
    emblemEmoji: '🥛',
    tagline: 'Pure Ghee & Fresh Milk',
    bgColor: 'bg-gradient-to-tr from-blue-500 to-cyan-700',
    textColor: 'text-white',
    ringColor: 'ring-blue-400'
  },
  {
    id: 'Idhayam',
    name: 'Idhayam',
    tamilName: 'இதயம்',
    emblemEmoji: '🪔',
    tagline: 'Gingelly Sesame Oil',
    bgColor: 'bg-gradient-to-tr from-amber-500 to-amber-700',
    textColor: 'text-white',
    ringColor: 'ring-amber-400'
  },
  {
    id: 'Gold Winner',
    name: 'Gold Winner',
    tamilName: 'கோல்ட் வின்னர்',
    emblemEmoji: '🌻',
    tagline: 'Sunflower Cooking Oil',
    bgColor: 'bg-gradient-to-tr from-amber-400 to-yellow-600',
    textColor: 'text-slate-900',
    ringColor: 'ring-yellow-400'
  },
  {
    id: 'Aachi',
    name: 'Aachi',
    tamilName: 'ஆச்சி',
    emblemEmoji: '🌶️',
    tagline: 'Authentic Masala & Spices',
    bgColor: 'bg-gradient-to-tr from-red-600 to-rose-700',
    textColor: 'text-white',
    ringColor: 'ring-red-400'
  },
  {
    id: 'Anil Foods',
    name: 'Anil Foods',
    tamilName: 'அனில் புட்ஸ்',
    emblemEmoji: '🌾',
    tagline: 'Semiya & Rice Flour',
    bgColor: 'bg-gradient-to-tr from-orange-500 to-amber-600',
    textColor: 'text-white',
    ringColor: 'ring-orange-400'
  },
  {
    id: 'Milky Mist',
    name: 'Milky Mist',
    tamilName: 'மில்கி மிஸ்ட்',
    emblemEmoji: '🧀',
    tagline: 'Paneer, Butter & Curd',
    bgColor: 'bg-gradient-to-tr from-cyan-600 to-blue-700',
    textColor: 'text-white',
    ringColor: 'ring-cyan-400'
  },
  {
    id: 'Modern Foods',
    name: 'Modern Foods',
    tamilName: 'மாடர்ன்',
    emblemEmoji: '🍞',
    tagline: 'Fresh Bread & Bakery',
    bgColor: 'bg-gradient-to-tr from-amber-600 to-orange-800',
    textColor: 'text-white',
    ringColor: 'ring-amber-400'
  },
  {
    id: 'Cycle Pure',
    name: 'Cycle Pure',
    tamilName: 'சைக்கிள் பியூர்',
    emblemEmoji: '🕯️',
    tagline: 'Agarbatti & Camphor',
    bgColor: 'bg-gradient-to-tr from-purple-700 to-indigo-900',
    textColor: 'text-white',
    ringColor: 'ring-purple-400'
  },
  {
    id: 'Cothas Coffee',
    name: 'Cothas Coffee',
    tamilName: 'கோதாஸ் காபி',
    emblemEmoji: '☕',
    tagline: 'Traditional Filter Coffee',
    bgColor: 'bg-gradient-to-tr from-stone-800 to-amber-950',
    textColor: 'text-white',
    ringColor: 'ring-stone-400'
  },
  {
    id: 'Surf Excel',
    name: 'Surf Excel',
    tamilName: 'சர்ப் எக்செல்',
    emblemEmoji: '🌊',
    tagline: 'Quick Detergent & Liquid',
    bgColor: 'bg-gradient-to-tr from-blue-700 to-indigo-800',
    textColor: 'text-white',
    ringColor: 'ring-blue-400'
  },
  {
    id: 'Vim',
    name: 'Vim',
    tamilName: 'விம்',
    emblemEmoji: '🍋',
    tagline: 'Lemon Dishwash Gel',
    bgColor: 'bg-gradient-to-tr from-emerald-600 to-teal-700',
    textColor: 'text-white',
    ringColor: 'ring-emerald-400'
  },
  {
    id: 'Colgate',
    name: 'Colgate',
    tamilName: 'கோல்கேட்',
    emblemEmoji: '🪥',
    tagline: 'MaxFresh & Strong Teeth',
    bgColor: 'bg-gradient-to-tr from-rose-600 to-red-800',
    textColor: 'text-white',
    ringColor: 'ring-red-400'
  },
  {
    id: 'Medimix',
    name: 'Medimix',
    tamilName: 'மேடிமிக்ஸ்',
    emblemEmoji: '🌿',
    tagline: 'Ayurvedic 18 Herbs Soap',
    bgColor: 'bg-gradient-to-tr from-emerald-700 to-green-900',
    textColor: 'text-white',
    ringColor: 'ring-green-400'
  },
  {
    id: 'SS Royal Selection',
    name: 'SS Royal',
    tamilName: 'எஸ்எஸ் ராயல்',
    emblemEmoji: '👑',
    tagline: 'Ponni Rice & Royal Grains',
    bgColor: 'bg-gradient-to-tr from-fuchsia-600 to-purple-800',
    textColor: 'text-white',
    ringColor: 'ring-fuchsia-400'
  },
  {
    id: 'SS Farm Fresh',
    name: 'Farm Fresh',
    tamilName: 'பண்ணை காய்கறி',
    emblemEmoji: '🥦',
    tagline: 'Daily Fresh Vegetables',
    bgColor: 'bg-gradient-to-tr from-green-600 to-emerald-800',
    textColor: 'text-white',
    ringColor: 'ring-green-400'
  },
  {
    id: 'SS Divine Mart',
    name: 'SS Divine',
    tamilName: 'பூஜை பொருட்கள்',
    emblemEmoji: '🪔',
    tagline: 'Festival & Pooja Kits',
    bgColor: 'bg-gradient-to-tr from-amber-600 to-rose-700',
    textColor: 'text-white',
    ringColor: 'ring-amber-400'
  }
];
