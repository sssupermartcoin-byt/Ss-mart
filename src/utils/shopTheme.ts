export type ShopThemeId = 'magenta' | 'emerald' | 'indigo' | 'amber' | 'dark';

export interface ShopTheme {
  id: ShopThemeId;
  name: string;
  tamilName: string;
  emoji: string;
  accentHex: string;
  badgeBg: string;
  primaryButton: string;
  primaryButtonHover: string;
  secondaryButton: string;
  headerBorder: string;
  heroGradient: string;
  heroBadge: string;
  heroButton: string;
  categoryActive: string;
  filterActive: string;
  topTabActive: string;
  cartBadge: string;
  cardHoverBorder: string;
  stepperActive: string;
  accentText: string;
  ringFocus: string;
}

export const SHOP_THEMES: Record<ShopThemeId, ShopTheme> = {
  magenta: {
    id: 'magenta',
    name: 'Vibrant Magenta',
    tamilName: 'ராயல் மஜெந்தா',
    emoji: '🌺',
    accentHex: '#C026D3',
    badgeBg: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200',
    primaryButton: 'bg-gradient-to-r from-fuchsia-600 via-pink-600 to-rose-600 text-white shadow-md shadow-fuchsia-500/20 active:scale-95',
    primaryButtonHover: 'hover:from-fuchsia-700 hover:via-pink-700 hover:to-rose-700',
    secondaryButton: 'bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-800 border border-fuchsia-200',
    headerBorder: 'border-fuchsia-100 hover:border-fuchsia-300',
    heroGradient: 'bg-gradient-to-r from-slate-950 via-[#45032d] to-slate-950 border border-fuchsia-800/40 text-white shadow-lg',
    heroBadge: 'bg-fuchsia-500/30 text-fuchsia-200 border border-fuchsia-400/40',
    heroButton: 'bg-gradient-to-r from-fuchsia-500 to-pink-500 hover:from-fuchsia-600 hover:to-pink-600 text-white shadow-sm',
    categoryActive: 'bg-gradient-to-r from-fuchsia-600 to-pink-600 border-fuchsia-600 text-white shadow-xs',
    filterActive: 'bg-fuchsia-50 border-fuchsia-500 text-fuchsia-700 font-black',
    topTabActive: 'bg-gradient-to-r from-fuchsia-600 via-pink-600 to-rose-600 text-white shadow-xs font-black',
    cartBadge: 'bg-fuchsia-600 text-white',
    cardHoverBorder: 'hover:border-fuchsia-400',
    stepperActive: 'bg-fuchsia-50 border-fuchsia-200 text-fuchsia-700',
    accentText: 'text-fuchsia-600',
    ringFocus: 'focus:border-fuchsia-500 focus:ring-fuchsia-500'
  },
  emerald: {
    id: 'emerald',
    name: 'Fresh Emerald Mart',
    tamilName: 'பசுமை அங்காடி',
    emoji: '🍃',
    accentHex: '#059669',
    badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    primaryButton: 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white shadow-md shadow-emerald-500/20 active:scale-95',
    primaryButtonHover: 'hover:from-emerald-700 hover:via-teal-700 hover:to-emerald-800',
    secondaryButton: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200',
    headerBorder: 'border-emerald-100 hover:border-emerald-300',
    heroGradient: 'bg-gradient-to-r from-slate-950 via-[#064e3b] to-slate-950 border border-emerald-800/40 text-white shadow-lg',
    heroBadge: 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/40',
    heroButton: 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-sm',
    categoryActive: 'bg-gradient-to-r from-emerald-600 to-teal-700 border-emerald-600 text-white shadow-xs',
    filterActive: 'bg-emerald-50 border-emerald-500 text-emerald-800 font-black',
    topTabActive: 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white shadow-xs font-black',
    cartBadge: 'bg-emerald-600 text-white',
    cardHoverBorder: 'hover:border-emerald-400',
    stepperActive: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    accentText: 'text-emerald-600',
    ringFocus: 'focus:border-emerald-500 focus:ring-emerald-500'
  },
  indigo: {
    id: 'indigo',
    name: 'Royal Indigo',
    tamilName: 'ராயல் இன்டிகோ',
    emoji: '👑',
    accentHex: '#4F46E5',
    badgeBg: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    primaryButton: 'bg-gradient-to-r from-indigo-600 via-blue-600 to-violet-700 text-white shadow-md shadow-indigo-500/20 active:scale-95',
    primaryButtonHover: 'hover:from-indigo-700 hover:via-blue-700 hover:to-violet-800',
    secondaryButton: 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200',
    headerBorder: 'border-indigo-100 hover:border-indigo-300',
    heroGradient: 'bg-gradient-to-r from-slate-950 via-[#1e1b4b] to-slate-950 border border-indigo-800/40 text-white shadow-lg',
    heroBadge: 'bg-indigo-500/30 text-indigo-200 border border-indigo-400/40',
    heroButton: 'bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-600 hover:to-violet-600 text-white shadow-sm',
    categoryActive: 'bg-gradient-to-r from-indigo-600 to-violet-700 border-indigo-600 text-white shadow-xs',
    filterActive: 'bg-indigo-50 border-indigo-500 text-indigo-700 font-black',
    topTabActive: 'bg-gradient-to-r from-indigo-600 via-blue-600 to-violet-700 text-white shadow-xs font-black',
    cartBadge: 'bg-indigo-600 text-white',
    cardHoverBorder: 'hover:border-indigo-400',
    stepperActive: 'bg-indigo-50 border-indigo-200 text-indigo-700',
    accentText: 'text-indigo-600',
    ringFocus: 'focus:border-indigo-500 focus:ring-indigo-500'
  },
  amber: {
    id: 'amber',
    name: 'Sunset Festive',
    tamilName: 'கோல்டன் சன்செட்',
    emoji: '🌅',
    accentHex: '#D97706',
    badgeBg: 'bg-amber-100 text-amber-900 border-amber-200',
    primaryButton: 'bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600 text-white shadow-md shadow-amber-500/20 active:scale-95',
    primaryButtonHover: 'hover:from-amber-700 hover:via-orange-700 hover:to-rose-700',
    secondaryButton: 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200',
    headerBorder: 'border-amber-100 hover:border-amber-300',
    heroGradient: 'bg-gradient-to-r from-slate-950 via-[#451a03] to-slate-950 border border-amber-800/40 text-white shadow-lg',
    heroBadge: 'bg-amber-500/30 text-amber-200 border border-amber-400/40',
    heroButton: 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-sm',
    categoryActive: 'bg-gradient-to-r from-amber-600 to-orange-600 border-amber-600 text-white shadow-xs',
    filterActive: 'bg-amber-50 border-amber-500 text-amber-800 font-black',
    topTabActive: 'bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600 text-white shadow-xs font-black',
    cartBadge: 'bg-amber-600 text-white',
    cardHoverBorder: 'hover:border-amber-400',
    stepperActive: 'bg-amber-50 border-amber-200 text-amber-900',
    accentText: 'text-amber-600',
    ringFocus: 'focus:border-amber-500 focus:ring-amber-500'
  },
  dark: {
    id: 'dark',
    name: 'Midnight Luxe',
    tamilName: 'டார்க் லக்ஷுரி',
    emoji: '🖤',
    accentHex: '#0F172A',
    badgeBg: 'bg-slate-100 text-slate-800 border-slate-300',
    primaryButton: 'bg-gradient-to-r from-slate-900 via-slate-800 to-slate-950 text-white shadow-md shadow-slate-900/20 active:scale-95',
    primaryButtonHover: 'hover:from-black hover:to-slate-900',
    secondaryButton: 'bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300',
    headerBorder: 'border-slate-200 hover:border-slate-400',
    heroGradient: 'bg-gradient-to-r from-black via-slate-900 to-black border border-slate-800 text-white shadow-lg',
    heroBadge: 'bg-slate-800 text-slate-200 border border-slate-700',
    heroButton: 'bg-white hover:bg-slate-100 text-slate-900 font-black shadow-sm',
    categoryActive: 'bg-slate-900 border-slate-900 text-white shadow-xs',
    filterActive: 'bg-slate-100 border-slate-700 text-slate-900 font-black',
    topTabActive: 'bg-slate-900 text-white shadow-xs font-black',
    cartBadge: 'bg-slate-900 text-white',
    cardHoverBorder: 'hover:border-slate-500',
    stepperActive: 'bg-slate-100 border-slate-300 text-slate-900',
    accentText: 'text-slate-900',
    ringFocus: 'focus:border-slate-700 focus:ring-slate-700'
  }
};

const THEME_STORAGE_KEY = 'ss_shop_theme_id';

export const getStoredShopThemeId = (): ShopThemeId => {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    if (val && val in SHOP_THEMES) {
      return val as ShopThemeId;
    }
  } catch {
    // ignore
  }
  return 'magenta'; // Default to the requested Magenta theme!
};

export const setStoredShopThemeId = (themeId: ShopThemeId): void => {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, themeId);
    window.dispatchEvent(new CustomEvent('ss_shop_theme_changed', { detail: themeId }));
  } catch {
    // ignore
  }
};
