import React from 'react';
import { Home, Layers, Package, Store, User } from 'lucide-react';
import { SHOP_THEMES, ShopThemeId, getStoredShopThemeId } from '../../utils/shopTheme';

export type ShoppingTabType = 'home' | 'catalogue' | 'orders' | 'sell' | 'profile';

interface ShoppingBottomNavProps {
  activeTab: ShoppingTabType;
  onTabChange: (tab: ShoppingTabType) => void;
  ordersCount: number;
  themeId?: ShopThemeId;
}

export const ShoppingBottomNav: React.FC<ShoppingBottomNavProps> = ({
  activeTab,
  onTabChange,
  ordersCount,
  themeId = getStoredShopThemeId()
}) => {
  const currentTheme = SHOP_THEMES[themeId] || SHOP_THEMES.magenta;
  const tabs: {
    id: ShoppingTabType;
    label: string;
    tamilLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
    badgeColor?: string;
  }[] = [
    {
      id: 'home',
      label: 'Home',
      tamilLabel: 'முகப்பு',
      icon: Home
    },
    {
      id: 'catalogue',
      label: 'Category',
      tamilLabel: 'கேட்டலாக்',
      icon: Layers
    },
    {
      id: 'orders',
      label: 'Order',
      tamilLabel: 'ஆர்டர்கள்',
      icon: Package,
      badge: ordersCount > 0 ? ordersCount : undefined,
      badgeColor: 'bg-[#E6007E] text-white'
    },
    {
      id: 'profile',
      label: 'Profile',
      tamilLabel: 'சுயவிவரம்',
      icon: User
    }
  ];

  return (
    <nav
      id="shopping-bottom-navbar"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-2xl py-1.5 px-2 md:px-6 max-w-7xl mx-auto"
      aria-label="Shopping navigation"
    >
      <div className="flex items-center justify-around max-w-md mx-auto sm:max-w-2xl">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              id={`nav-tab-${tab.id}`}
              onClick={() => onTabChange(tab.id)}
              className={`relative flex flex-col items-center justify-center py-1 px-2.5 sm:px-4 rounded-xl transition-all cursor-pointer select-none ${
                isActive
                  ? `${currentTheme.accentText} font-black scale-105`
                  : 'text-slate-500 hover:text-slate-800 font-semibold hover:bg-slate-50'
              }`}
            >
              <div className="relative">
                <Icon
                  className={`w-5 h-5 transition-transform ${
                    isActive ? 'stroke-[2.5px] -translate-y-0.5' : 'stroke-2'
                  }`}
                />
                {tab.badge !== undefined && (
                  <span
                    className={`absolute -top-1.5 -right-2.5 px-1.5 py-0.2 rounded-full text-[9px] font-black uppercase shadow-xs ${tab.badgeColor}`}
                  >
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="text-[11px] leading-tight mt-0.5 tracking-tight font-bold">
                {tab.label}
              </span>
              <span className="text-[9px] text-slate-400 font-medium hidden sm:inline leading-none">
                {tab.tamilLabel}
              </span>
              {isActive && (
                <span className={`w-1.5 h-1.5 rounded-full ${currentTheme.cartBadge} mt-0.5 animate-pulse`} />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
