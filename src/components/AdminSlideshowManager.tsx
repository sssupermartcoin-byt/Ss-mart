import React, { useState, useEffect } from 'react';
import { AdminSlideBanner, SlideshowConfig, BannerActionType } from '../types';
import {
  getSlideshowConfig,
  saveSlideshowConfig,
  toggleSlideshow,
  addOrUpdateSlide,
  deleteSlide,
  DEFAULT_SLIDES
} from '../utils/prizeEngine';
import {
  Sliders,
  Plus,
  Trash2,
  Edit2,
  Eye,
  EyeOff,
  Upload,
  Link,
  ExternalLink,
  Check,
  X,
  Sparkles,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon
} from 'lucide-react';

export const AdminSlideshowManager: React.FC = () => {
  const [config, setConfig] = useState<SlideshowConfig>(() => getSlideshowConfig());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSlide, setEditingSlide] = useState<AdminSlideBanner | null>(null);

  // Form state for creating/editing slide
  const [formData, setFormData] = useState<{
    id: string;
    title: string;
    subtitle: string;
    badgeText: string;
    discountText: string;
    imageUrl: string;
    actionType: BannerActionType;
    actionUrl: string;
    active: boolean;
    order: number;
  }>({
    id: '',
    title: '',
    subtitle: '',
    badgeText: '',
    discountText: '',
    imageUrl: '',
    actionType: 'scratch_and_win',
    actionUrl: '',
    active: true,
    order: 1
  });

  const [imageInputMode, setImageInputMode] = useState<'url' | 'upload'>('url');
  const [uploadPreview, setUploadPreview] = useState<string>('');

  const refreshConfig = () => {
    setConfig(getSlideshowConfig());
  };

  const handleToggleGlobal = () => {
    const updated = toggleSlideshow(!config.enabled);
    setConfig(updated);
    window.dispatchEvent(new CustomEvent('ss_slideshow_updated'));
  };

  const handleIntervalChange = (val: number) => {
    const updated: SlideshowConfig = { ...config, autoPlayInterval: val };
    saveSlideshowConfig(updated);
    setConfig(updated);
    window.dispatchEvent(new CustomEvent('ss_slideshow_updated'));
  };

  const handleOpenAddModal = (targetSlotOrder?: number) => {
    const nextOrder = targetSlotOrder !== undefined
      ? targetSlotOrder
      : config.slides.length > 0
        ? Math.max(...config.slides.map((s) => s.order)) + 1
        : 1;

    setFormData({
      id: `slide-${Date.now()}`,
      title: '',
      subtitle: '',
      badgeText: '',
      discountText: '',
      imageUrl: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=1200&q=80',
      actionType: 'scratch_and_win',
      actionUrl: '',
      active: true,
      order: nextOrder
    });
    setImageInputMode('url');
    setUploadPreview('');
    setEditingSlide(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (slide: AdminSlideBanner) => {
    setFormData({
      id: slide.id,
      title: slide.title || '',
      subtitle: slide.subtitle || '',
      badgeText: slide.badgeText || '',
      discountText: slide.discountText || '',
      imageUrl: slide.imageUrl,
      actionType: slide.actionType,
      actionUrl: slide.actionUrl || '',
      active: slide.active,
      order: slide.order
    });
    setImageInputMode('url');
    setUploadPreview(slide.imageUrl);
    setEditingSlide(slide);
    setIsModalOpen(true);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setFormData((prev) => ({ ...prev, imageUrl: result }));
        setUploadPreview(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSlide = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.imageUrl.trim()) {
      alert('Please provide an image URL or upload an image.');
      return;
    }

    const slideToSave: AdminSlideBanner = {
      id: formData.id,
      title: formData.title.trim(),
      subtitle: formData.subtitle.trim(),
      badgeText: formData.badgeText.trim() || undefined,
      discountText: formData.discountText.trim() || undefined,
      imageUrl: formData.imageUrl.trim(),
      actionType: formData.actionType,
      actionUrl: formData.actionUrl.trim() || undefined,
      active: formData.active,
      order: formData.order,
      createdAt: editingSlide ? editingSlide.createdAt : new Date().toISOString()
    };

    const updated = addOrUpdateSlide(slideToSave);
    setConfig(updated);
    window.dispatchEvent(new CustomEvent('ss_slideshow_updated'));
    setIsModalOpen(false);
  };

  const handleDeleteSlide = (id: string) => {
    if (confirm('Are you sure you want to delete this promotional banner?')) {
      const updated = deleteSlide(id);
      setConfig(updated);
    }
  };

  const handleToggleSlideActive = (slide: AdminSlideBanner) => {
    const updated = addOrUpdateSlide({ ...slide, active: !slide.active });
    setConfig(updated);
  };

  const handleMoveOrder = (slide: AdminSlideBanner, direction: 'up' | 'down') => {
    const slides = [...config.slides].sort((a, b) => a.order - b.order);
    const index = slides.findIndex((s) => s.id === slide.id);
    if (index < 0) return;

    if (direction === 'up' && index > 0) {
      const temp = slides[index].order;
      slides[index].order = slides[index - 1].order;
      slides[index - 1].order = temp;
    } else if (direction === 'down' && index < slides.length - 1) {
      const temp = slides[index].order;
      slides[index].order = slides[index + 1].order;
      slides[index + 1].order = temp;
    }

    slides.sort((a, b) => a.order - b.order);
    const newConfig: SlideshowConfig = { ...config, slides };
    saveSlideshowConfig(newConfig);
    setConfig(newConfig);
  };

  const handleResetDefaults = () => {
    if (confirm('Reset slideshow to default promotional banners?')) {
      const newConfig: SlideshowConfig = {
        enabled: true,
        autoPlayInterval: 4,
        slides: DEFAULT_SLIDES
      };
      saveSlideshowConfig(newConfig);
      setConfig(newConfig);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Global Toggle Settings */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-700">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Offer Panel Edit (ஆஃபர் பேனல் எடிட் - 3 Slideshow Manager)
              </h3>
              <p className="text-xs text-slate-500">
                Wallet ATM கார்டுக்கு மேலே தோன்றும் 3 ஆஃபர்களை இங்கே உடனே போஸ்ட் செய்யலாம் மற்றும் எடிட் செய்யலாம்.
              </p>
            </div>
          </div>
        </div>

        {/* Global Controls */}
        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          {/* Autoplay Interval */}
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-2xl">
            <span className="text-xs font-semibold text-slate-600">Slide Speed:</span>
            <select
              value={config.autoPlayInterval || 4}
              onChange={(e) => handleIntervalChange(Number(e.target.value))}
              className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
            >
              <option value={3}>3 Seconds</option>
              <option value={4}>4 Seconds</option>
              <option value={5}>5 Seconds</option>
              <option value={6}>6 Seconds</option>
              <option value={8}>8 Seconds</option>
            </select>
          </div>

          {/* Master On/Off Switch */}
          <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 px-4 py-2 rounded-2xl">
            <span className="text-xs font-bold text-slate-700">
              Offer Panel:
            </span>
            <button
              type="button"
              onClick={handleToggleGlobal}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                config.enabled ? 'bg-emerald-500' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  config.enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span className={`text-xs font-black uppercase ${config.enabled ? 'text-emerald-700' : 'text-slate-400'}`}>
              {config.enabled ? 'ON' : 'OFF'}
            </span>
          </div>

          {/* Add Slide Button */}
          <button
            type="button"
            onClick={() => handleOpenAddModal()}
            className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-md shadow-amber-500/20 transition-all flex items-center gap-2 cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Post New Offer (புது ஆஃபர்)</span>
          </button>
        </div>
      </div>

      {/* 3 SLIDESHOW OPTIONS SLOTS QUICK EDIT BAR */}
      <div className="bg-gradient-to-r from-purple-900 via-indigo-950 to-slate-900 rounded-3xl p-6 text-white shadow-xl border border-purple-500/30 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
              <h4 className="text-base font-black text-amber-200 uppercase tracking-wide">
                Wallet ATM Card Mela Offer Panel (3 Slideshow Options)
              </h4>
            </div>
            <p className="text-xs text-purple-200/80 mt-0.5">
              வாடிக்கையாளர் அக்கவுண்ட் பக்கத்தில் Wallet ATM கார்டுக்கு மேலே தோன்றும் 3 ஆஃபர்களை இங்கே உடனே போஸ்ட் & எடிட் செய்யலாம்.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleOpenAddModal()}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>புது ஆஃபர் போஸ்ட் செய்க (Post Offer)</span>
          </button>
        </div>

        {/* 3 Slots Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[0, 1, 2].map((slotIdx) => {
            const slide = config.slides[slotIdx];
            return (
              <div
                key={slotIdx}
                className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex flex-col justify-between gap-3 relative overflow-hidden group hover:border-amber-400/50 transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded-md border border-amber-400/30">
                      Option {slotIdx + 1} Slot
                    </span>
                    <span className={`text-[10px] font-bold ${slide?.active ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {slide?.active ? 'Active' : 'Empty / Inactive'}
                    </span>
                  </div>

                  {slide ? (
                    <div className="space-y-1.5">
                      <div className="h-20 w-full rounded-xl overflow-hidden bg-black/40 border border-white/10 relative">
                        <img
                          src={slide.imageUrl}
                          alt={slide.title || 'Slot'}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        {slide.discountText && (
                          <span className="absolute bottom-1 left-1 bg-amber-400 text-slate-950 text-[9px] font-black px-1.5 py-0.5 rounded shadow-xs">
                            {slide.discountText}
                          </span>
                        )}
                      </div>
                      <h5 className="text-xs font-bold text-white line-clamp-1">
                        {slide.title || 'Untitled Offer'}
                      </h5>
                      <p className="text-[11px] text-slate-300 line-clamp-1">
                        {slide.subtitle || 'No description'}
                      </p>
                    </div>
                  ) : (
                    <div className="h-28 flex flex-col items-center justify-center text-center p-3 border-2 border-dashed border-white/15 rounded-xl">
                      <ImageIcon className="w-6 h-6 text-slate-400 mb-1" />
                      <span className="text-[11px] text-slate-300 font-bold">Slot {slotIdx + 1} Empty</span>
                      <span className="text-[9px] text-slate-400">Click below to assign</span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (slide) {
                      handleOpenEditModal(slide);
                    } else {
                      handleOpenAddModal(slotIdx + 1);
                    }
                  }}
                  className="w-full py-2 rounded-xl bg-purple-600/80 hover:bg-purple-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>{slide ? `Edit Option ${slotIdx + 1}` : `Add Option ${slotIdx + 1}`}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Slide Cards List */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              Active Slides ({config.slides.filter((s) => s.active).length} of {config.slides.length})
            </h4>
            <p className="text-xs text-slate-500">
              Order determines the sequence in which banners rotate in the customer app.
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="text-xs text-slate-400 hover:text-slate-600 underline font-medium"
          >
            Reset Default Banners
          </button>
        </div>

        {config.slides.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <ImageIcon className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="text-xs font-bold text-slate-500">No slides added yet</p>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="mt-3 px-4 py-2 rounded-xl bg-purple-100 text-purple-700 font-bold text-xs hover:bg-purple-200"
            >
              Add First Slide
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {config.slides.map((slide, index) => (
              <div
                key={slide.id}
                className={`relative rounded-2xl border p-4 transition-all flex flex-col justify-between gap-4 ${
                  slide.active
                    ? 'border-slate-200 bg-white shadow-xs'
                    : 'border-slate-200 bg-slate-50/70 opacity-65'
                }`}
              >
                {/* Thumbnail Image and Details */}
                <div className="flex gap-3.5">
                  <div className="relative w-28 h-20 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                    <img
                      src={slide.imageUrl}
                      alt={slide.title || 'Slide'}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <span className="absolute top-1 left-1 bg-black/60 backdrop-blur-xs text-white text-[10px] font-mono font-bold px-1.5 py-0.5 rounded">
                      #{index + 1}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-1">
                      <h5 className="text-xs font-bold text-slate-900 line-clamp-1">
                        {slide.title || '(No Title)'}
                      </h5>
                    </div>

                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                      {slide.subtitle || '(No Subtitle)'}
                    </p>

                    {/* Action Click Target Badge */}
                    <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200">
                        <Sparkles className="w-3 h-3 text-purple-500" />
                        <span>
                          {slide.actionType === 'scratch_and_win' && 'Opens Scratch & Win'}
                          {slide.actionType === 'bill_to_points' && 'Opens Bill to Points'}
                          {slide.actionType === 'whatsapp' && 'Opens WhatsApp'}
                          {slide.actionType === 'external_url' && 'Opens Website Link'}
                          {slide.actionType === 'account_hub' && 'Opens Customer Wallet'}
                          {slide.actionType === 'none' && 'No Action'}
                        </span>
                      </span>

                      {slide.actionUrl && (
                        <span className="text-[10px] text-slate-400 font-mono truncate max-w-[140px]">
                          {slide.actionUrl}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Card Controls */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                  {/* Order Buttons */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMoveOrder(slide, 'up')}
                      disabled={index === 0}
                      className="p-1 rounded-lg hover:bg-slate-100 disabled:opacity-30 text-slate-500 cursor-pointer"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveOrder(slide, 'down')}
                      disabled={index === config.slides.length - 1}
                      className="p-1 rounded-lg hover:bg-slate-100 disabled:opacity-30 text-slate-500 cursor-pointer"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleSlideActive(slide)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer ${
                        slide.active
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                      title="Toggle visibility"
                    >
                      {slide.active ? (
                        <>
                          <Eye className="w-3 h-3" />
                          <span>Active</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3" />
                          <span>Hidden</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(slide)}
                      className="p-1.5 rounded-lg text-slate-600 hover:text-purple-600 hover:bg-purple-50 transition-colors"
                      title="Edit slide"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteSlide(slide.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Delete slide"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Slide Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl text-slate-900 border border-slate-100 flex flex-col max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-purple-50">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-purple-600 text-white flex items-center justify-center">
                  <ImageIcon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {editingSlide ? 'Edit Promotional Slide' : 'Add New Promotional Slide'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Set banner image, text, and click action
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveSlide} className="p-5 overflow-y-auto space-y-4 flex-1">
              {/* Quick 1-Click Offer Presets */}
              <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200/70 space-y-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-purple-900 block flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Quick 1-Click Offer Presets (விரைவு ஆஃபர்கள்):</span>
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setFormData((prev) => ({
                        ...prev,
                        title: 'SS Super Market மெகா ஸ்பெஷல் ஸ்கிராட்ச் & வின்!',
                        subtitle: 'ரூ.99 முதல் வாங்கும் அனைத்து பில்களுக்கும் தங்கம், குக்கர் & உறுதி பரிசுகள்!',
                        badgeText: '🎆 மெகா புத்தாண்டு ஆஃபர்',
                        discountText: '1 Bill = 1 Scratch',
                        actionType: 'scratch_and_win',
                        imageUrl: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=1200&q=80'
                      }));
                      setUploadPreview('https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=1200&q=80');
                    }}
                    className="px-2.5 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-black cursor-pointer shadow-xs active:scale-95"
                  >
                    🎆 Option 1: New Year Scratch
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFormData((prev) => ({
                        ...prev,
                        title: 'பில் தொகையை Loyalty Points-ஆக மாற்றுங்கள்!',
                        subtitle: 'ஒவ்வொரு பில்லுக்கும் வாலட் பாயிண்ட்டுகள் (1000 பாயிண்ட்ஸ் = ₹100 கேஷ்பேக்)!',
                        badgeText: '🪙 லாயல்டி கேஷ்பேக்',
                        discountText: '1000 Pts = ₹100',
                        actionType: 'bill_to_points',
                        imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80'
                      }));
                      setUploadPreview('https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80');
                    }}
                    className="px-2.5 py-1 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white text-[10px] font-black cursor-pointer shadow-xs active:scale-95"
                  >
                    🪙 Option 2: Bill to Points
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFormData((prev) => ({
                        ...prev,
                        title: 'SS Super Market ஆன்லைன் ஷாப்பிங் - sssmart.in',
                        subtitle: 'அனைத்து மளிகை பொருட்களும் 50% வரை தள்ளுபடியில் 2 மணி நேரத்தில் டெலிவரி!',
                        badgeText: '🛒 sssmart.in ஆன்லைன் கடை',
                        discountText: '50% வரை தள்ளுபடி',
                        actionType: 'shopping',
                        imageUrl: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=1200&q=80'
                      }));
                      setUploadPreview('https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=1200&q=80');
                    }}
                    className="px-2.5 py-1 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-[10px] font-black cursor-pointer shadow-xs active:scale-95"
                  >
                    🛒 Option 3: 50% Grocery Store
                  </button>
                </div>
              </div>

              {/* Title Input */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Offer Title / Headline (ஆஃபர் தலைப்பு):
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., SS Super Market மெகா சலுகைகள் & ஸ்கிராட்ச் கார்டு!"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium focus:outline-none focus:border-purple-500 focus:bg-white"
                />
              </div>

              {/* Subtitle Input */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Subtitle / Offer Details (விவரங்கள்):
                </label>
                <input
                  type="text"
                  value={formData.subtitle}
                  onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                  placeholder="e.g., ரூ.99 முதல் வாங்கும் அனைத்து பில்களுக்கும் உத்தரவாதப் பரிசுகள்!"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium focus:outline-none focus:border-purple-500 focus:bg-white"
                />
              </div>

              {/* Badge Text & Discount Text Row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Badge Tag (பேட்ஜ்):
                  </label>
                  <input
                    type="text"
                    value={formData.badgeText}
                    onChange={(e) => setFormData({ ...formData, badgeText: e.target.value })}
                    placeholder="e.g., 🎆 மெகா புத்தாண்டு ஆஃபர்"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold focus:outline-none focus:border-purple-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Discount Pill (தள்ளுபடி உரை):
                  </label>
                  <input
                    type="text"
                    value={formData.discountText}
                    onChange={(e) => setFormData({ ...formData, discountText: e.target.value })}
                    placeholder="e.g., 50% வரை தள்ளுபடி"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold focus:outline-none focus:border-purple-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* Image Input Options: Manual Entry OR Image Upload */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Banner Image Source:
                </label>
                <div className="flex items-center gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => setImageInputMode('url')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      imageInputMode === 'url'
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Manual Image URL
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageInputMode('upload')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      imageInputMode === 'upload'
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Upload Image File
                  </button>
                </div>

                {imageInputMode === 'url' ? (
                  <input
                    type="url"
                    value={formData.imageUrl}
                    onChange={(e) => {
                      setFormData({ ...formData, imageUrl: e.target.value });
                      setUploadPreview(e.target.value);
                    }}
                    placeholder="https://example.com/banner.jpg"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono focus:outline-none focus:border-purple-500 focus:bg-white"
                  />
                ) : (
                  <label className="flex flex-col items-center justify-center p-4 rounded-2xl border-2 border-dashed border-purple-300 bg-purple-50/50 hover:bg-purple-50 cursor-pointer transition-colors">
                    <Upload className="w-6 h-6 text-purple-600 mb-1" />
                    <span className="text-xs font-bold text-purple-800">Choose Image File</span>
                    <span className="text-[10px] text-slate-500">JPG, PNG, WebP supported</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                )}

                {/* Live Preview Box */}
                {uploadPreview && (
                  <div className="mt-3 relative h-28 w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                    <img
                      src={uploadPreview}
                      alt="Banner Preview"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <span className="absolute bottom-2 left-2 bg-black/70 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                      Live Preview
                    </span>
                  </div>
                )}
              </div>

              {/* Action Type Selection (What happens when customer clicks) */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  When Customer Clicks This Slide, Open:
                </label>
                <select
                  value={formData.actionType}
                  onChange={(e) =>
                    setFormData({ ...formData, actionType: e.target.value as BannerActionType })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-500 cursor-pointer"
                >
                  <option value="scratch_and_win">🎁 Scratch & Win Card Screen</option>
                  <option value="crorepati_game">🏆 Crorepati Quiz Game</option>
                  <option value="point_to_win">🔑 Point to Win (1-5 Boxes)</option>
                  <option value="bill_to_points">💰 Convert Bill to Loyalty Points</option>
                  <option value="external_url">🌐 Open Website / Store Link (Manual URL)</option>
                  <option value="whatsapp">💬 Open WhatsApp Support Chat</option>
                  <option value="account_hub">👤 Open Customer Wallet & History</option>
                  <option value="none">🚫 Display Only (No Click Action)</option>
                </select>
              </div>

              {/* Action Link Input (if external_url or whatsapp) */}
              {(formData.actionType === 'external_url' || formData.actionType === 'whatsapp') && (
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {formData.actionType === 'external_url' ? 'Target Website URL (Manual Entry):' : 'WhatsApp Phone Number:'}
                  </label>
                  <input
                    type="text"
                    value={formData.actionUrl}
                    onChange={(e) => setFormData({ ...formData, actionUrl: e.target.value })}
                    placeholder={
                      formData.actionType === 'external_url'
                        ? 'https://sssmart.in'
                        : '7299399199'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono focus:outline-none focus:border-purple-500 focus:bg-white"
                  />
                </div>
              )}

              {/* Active Toggle */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Show this slide in Customer App</span>
                  <span className="text-[11px] text-slate-500">Uncheck to hide without deleting</span>
                </div>
                <input
                  type="checkbox"
                  checked={formData.active}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 cursor-pointer"
                />
              </div>

              {/* Submit Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/20 transition-all cursor-pointer"
                >
                  {editingSlide ? 'Save Changes' : 'Create Slide'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
