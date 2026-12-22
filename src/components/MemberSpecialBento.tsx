import React, { useState } from 'react';
import { MessageCircle, CheckCircle2, Send } from 'lucide-react';

export const MemberSpecialBento: React.FC = () => {
  const [phone, setPhone] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.trim().length < 10) return;
    setSubscribed(true);
    try {
      const existing = JSON.parse(localStorage.getItem('ss_whatsapp_subscribers') || '[]');
      existing.push({ phone: phone.trim(), date: new Date().toISOString() });
      localStorage.setItem('ss_whatsapp_subscribers', JSON.stringify(existing));
    } catch {
      // ignore
    }
  };

  return (
    <section className="bg-gradient-to-br from-fuchsia-950 via-slate-900 to-fuchsia-900 p-6 sm:p-8 rounded-[2rem] shadow-xl text-white flex flex-col justify-between border border-fuchsia-800/30">
      <div>
        <p className="text-xs font-bold text-fuchsia-300 uppercase tracking-widest mb-2">
          Member Special
        </p>
        <h3 className="text-xl font-black tracking-tight mb-2">
          More Rewards, More Savings!
        </h3>
        <p className="text-fuchsia-100/90 text-sm leading-relaxed mb-6">
          Join our WhatsApp community for exclusive daily deals, fresh stock arrivals, and flash sales in SS Super Market.
        </p>
      </div>

      {subscribed ? (
        <div className="flex items-center gap-3 bg-fuchsia-900/60 p-4 rounded-2xl border border-fuchsia-700 text-xs text-emerald-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="font-semibold">Subscribed! You will get weekly offer alerts on WhatsApp.</span>
        </div>
      ) : (
        <div className="space-y-3">
          <form onSubmit={handleSubmit} className="flex items-center gap-2 bg-fuchsia-900/50 p-2 rounded-2xl border border-fuchsia-700/60">
            <div className="w-9 h-9 bg-emerald-500 rounded-xl flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5 text-white" />
            </div>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
              placeholder="Enter WhatsApp No."
              className="bg-transparent text-sm text-white placeholder-fuchsia-300 focus:outline-none w-full px-2 font-medium"
            />
            <button
              type="submit"
              disabled={phone.length < 10}
              className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer"
            >
              Join
            </button>
          </form>
          <p className="text-[11px] text-fuchsia-300 px-1 flex items-center justify-between">
            <span>• Direct discounts on orders</span>
            <span>sssmart.in</span>
          </p>
        </div>
      )}
    </section>
  );
};
