import React, { useState, useEffect, useMemo } from 'react';
import {
  AdminUser,
  StaffTaskType,
  StaffTaskSubmission,
  StaffAccountSummary,
  StaffProductUploadPayload
} from '../../types';
import {
  getStaffTaskSubmissions,
  submitStaffProductUpload,
  approveStaffSubmission,
  rejectStaffSubmission,
  batchApproveStaffSubmissions,
  getStaffAccountSummary,
  getAllStaffAccountsSummary,
  exportStaffEarningsToCSV,
  getTodayDateKey
} from '../../utils/staffTaskEngine';
import { generateTamilProductName, fetchTamilTranslation } from '../../utils/tamilTranslator';
import { compressImageFile } from '../../utils/imageCompressor';
import { generateAIProductFromImage } from '../../utils/aiProductGenerator';
import { getStoredProducts } from '../../utils/shopEngine';
import {
  CheckCircle2,
  Clock,
  XCircle,
  PlusCircle,
  Sparkles,
  Layers,
  Mic,
  PackagePlus,
  Coins,
  Wallet,
  TrendingUp,
  AlertTriangle,
  FileCheck,
  Search,
  Filter,
  Check,
  ArrowRight,
  ShieldCheck,
  Download,
  Info,
  ExternalLink,
  ChevronRight,
  DollarSign,
  Tag,
  Barcode,
  Image as ImageIcon,
  Building2,
  Calendar,
  UserCheck,
  HelpCircle,
  Award,
  RefreshCw,
  FolderPlus,
  Upload,
  Globe,
  Percent,
  Scale,
  Gift,
  CheckCheck,
  Loader2
} from 'lucide-react';

interface StaffTaskManagerProps {
  currentAdminUser: AdminUser | null;
  onNavigateTab?: (tab: string) => void;
}

const PRODUCT_CATEGORIES = [
  'Groceries & Staples',
  'Rice & Grains',
  'Dals & Pulses',
  'Spices & Masalas',
  'Oils & Ghee',
  'Snacks & Biscuits',
  'Tea, Coffee & Beverages',
  'Dairy & Bread',
  'Personal Care',
  'Household & Cleaning',
  'Baby Care',
  'Fruits & Vegetables'
];

const PRESET_IMAGE_TEMPLATES = [
  {
    name: 'Spices / Masala',
    url: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=500&auto=format&fit=crop&q=80'
  },
  {
    name: 'Rice / Grains',
    url: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&auto=format&fit=crop&q=80'
  },
  {
    name: 'Cooking Oil',
    url: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=500&auto=format&fit=crop&q=80'
  },
  {
    name: 'Dals & Pulses',
    url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=500&auto=format&fit=crop&q=80'
  },
  {
    name: 'Salt & Sugar',
    url: 'https://images.unsplash.com/photo-1518110925495-5fe2fda0442c?w=500&auto=format&fit=crop&q=80'
  },
  {
    name: 'Tea & Coffee',
    url: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=500&auto=format&fit=crop&q=80'
  },
  {
    name: 'Biscuits / Snacks',
    url: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=500&auto=format&fit=crop&q=80'
  },
  {
    name: 'Atta / Flours',
    url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=500&auto=format&fit=crop&q=80'
  },
  {
    name: 'Dairy / Ghee',
    url: 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=500&auto=format&fit=crop&q=80'
  },
  {
    name: 'Fresh Produce',
    url: 'https://images.unsplash.com/photo-1610348725531-843dff563e2c?w=500&auto=format&fit=crop&q=80'
  }
];

export const StaffTaskManager: React.FC<StaffTaskManagerProps> = ({
  currentAdminUser
}) => {
  // Navigation tabs
  const [mainTab, setMainTab] = useState<'tasks' | 'account' | 'admin_approvals'>('tasks');
  const [selectedTask, setSelectedTask] = useState<StaffTaskType>('products_uploading');

  // Submissions state
  const [submissions, setSubmissions] = useState<StaffTaskSubmission[]>(() =>
    getStaffTaskSubmissions()
  );

  // Active staff details
  const activeStaffId = currentAdminUser?.id || 'usr-staff-active';
  const activeStaffUsername = currentAdminUser?.username || 'staff_member';
  const activeStaffName = currentAdminUser?.fullName || 'Staff Team Member';
  const isSuperOrManager =
    !currentAdminUser ||
    currentAdminUser.isSuperAdmin ||
    currentAdminUser.role === 'super_admin' ||
    currentAdminUser.role === 'store_manager';

  // Real-time synchronization
  useEffect(() => {
    const handleChanged = () => {
      setSubmissions(getStaffTaskSubmissions());
    };
    window.addEventListener('ss_staff_tasks_changed', handleChanged);
    window.addEventListener('ss_staff_milestones_changed', handleChanged);
    return () => {
      window.removeEventListener('ss_staff_tasks_changed', handleChanged);
      window.removeEventListener('ss_staff_milestones_changed', handleChanged);
    };
  }, []);

  // Category state with custom category adding option
  const [categories, setCategories] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('ss_custom_product_categories');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return Array.from(new Set([...PRODUCT_CATEGORIES, ...parsed]));
        }
      }
    } catch {}
    return PRODUCT_CATEGORIES;
  });
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Google / Web Product Image Search states
  const [isSearchingImages, setIsSearchingImages] = useState(false);
  const [searchedImages, setSearchedImages] = useState<
    Array<{ title: string; url: string; source: string; badge?: string }>
  >([]);
  const [customImageSearchKeyword, setCustomImageSearchKeyword] = useState('');
  const [imageSearchNotice, setImageSearchNotice] = useState<string | null>(null);
  const [hasUserSelectedCustomImage, setHasUserSelectedCustomImage] = useState(false);

  // Form State for "Add Product"
  const [formData, setFormData] = useState<StaffProductUploadPayload>({
    name: '',
    tamilName: '',
    category: 'Groceries & Staples',
    brand: 'SS Super Market',
    mrp: 100,
    sellingPrice: 89,
    unit: '1 Kg',
    netWeight: '1 Kg',
    stock: 50,
    offersDetails: '',
    barcode: '',
    imageUrl: PRESET_IMAGE_TEMPLATES[0].url,
    description: ''
  });

  const [formSuccessMessage, setFormSuccessMessage] = useState<string | null>(null);
  const [formErrorMessage, setFormErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompressingImage, setIsCompressingImage] = useState(false);
  const [isTranslatingTamil, setIsTranslatingTamil] = useState(false);
  const [tamilNameManuallyEdited, setTamilNameManuallyEdited] = useState(false);

  // Search Google / Web images for a product query
  const searchProductImages = async (query: string, autoSelectFirst: boolean = false) => {
    const q = query.trim();
    if (!q || q.length < 2) return;
    setIsSearchingImages(true);
    setImageSearchNotice('Google தேடலில் தயாரிப்பு புகைப்படம் தேடப்படுகிறது...');
    try {
      const res = await fetch(`/api/products/search-images?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        const results = Array.isArray(data.results) ? data.results : [];
        setSearchedImages(results);
        if (results.length > 0) {
          setImageSearchNotice(`✅ ${results.length} Google தயாரிப்பு புகைப்படங்கள் கிடைத்துள்ளன!`);
          if (autoSelectFirst) {
            setFormData((prev) => ({ ...prev, imageUrl: results[0].url }));
          }
        } else {
          setImageSearchNotice('புகைப்படங்கள் கிடைக்கவில்லை. கீழே கொடுக்கப்பட்டுள்ள படங்களை தேர்ந்தெடுக்கவும்.');
        }
      }
    } catch (err) {
      console.warn('Image search error:', err);
    } finally {
      setIsSearchingImages(false);
    }
  };

  // Debounce auto-search Google images when English name is typed
  useEffect(() => {
    const trimmed = formData.name.trim();
    if (trimmed.length >= 3 && !hasUserSelectedCustomImage) {
      const timer = setTimeout(() => {
        searchProductImages(trimmed, true);
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [formData.name]);

  // Debounce auto-translation from English to accurate Tamil language
  useEffect(() => {
    const trimmed = formData.name.trim();
    if (trimmed.length >= 2 && !tamilNameManuallyEdited) {
      setIsTranslatingTamil(true);
      const timer = setTimeout(async () => {
        try {
          const accurateTamil = await fetchTamilTranslation(trimmed);
          if (accurateTamil) {
            setFormData((prev) => {
              if (prev.name.trim() === trimmed && !tamilNameManuallyEdited) {
                return { ...prev, tamilName: accurateTamil };
              }
              return prev;
            });
          }
        } finally {
          setIsTranslatingTamil(false);
        }
      }, 350);
      return () => clearTimeout(timer);
    } else if (!trimmed) {
      setFormData((prev) => ({ ...prev, tamilName: '' }));
      setIsTranslatingTamil(false);
    }
  }, [formData.name, tamilNameManuallyEdited]);

  // Handle adding new custom category
  const handleAddNewCategory = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanCat = newCategoryName.trim();
    if (!cleanCat) return;
    if (!categories.includes(cleanCat)) {
      const updated = [...categories, cleanCat];
      setCategories(updated);
      const customOnly = updated.filter((c) => !PRODUCT_CATEGORIES.includes(c));
      localStorage.setItem('ss_custom_product_categories', JSON.stringify(customOnly));
    }
    setFormData((prev) => ({ ...prev, category: cleanCat }));
    setNewCategoryName('');
    setShowAddCategoryModal(false);
  };

  // Handle local file upload (photo/camera) with AI auto-generation of product name & details
  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsCompressingImage(true);
      setImageSearchNotice('🤖 AI புகைப்படம் ஆய்வு செய்யப்பட்டு பெயர் உருவாக்கப்படுகிறது (AI Recognizing product)...');
      try {
        const compressed = await compressImageFile(file, 800, 0.75);
        const aiSuggestion = generateAIProductFromImage(file.name, compressed.dataUrl);

        setFormData((prev) => ({
          ...prev,
          imageUrl: compressed.dataUrl,
          name: prev.name.trim().length > 0 ? prev.name : aiSuggestion.name,
          tamilName: prev.tamilName.trim().length > 0 ? prev.tamilName : aiSuggestion.tamilName,
          category: prev.category ? prev.category : aiSuggestion.category,
          brand: prev.brand ? prev.brand : aiSuggestion.brand,
          mrp: prev.mrp > 0 ? prev.mrp : aiSuggestion.mrp,
          sellingPrice: prev.sellingPrice > 0 ? prev.sellingPrice : aiSuggestion.sellingPrice,
          stock: prev.stock > 0 ? prev.stock : aiSuggestion.stock,
          barcode: prev.barcode.trim().length > 0 ? prev.barcode : aiSuggestion.barcode,
          unit: prev.unit || aiSuggestion.unit,
          netWeight: prev.netWeight || aiSuggestion.netWeight,
          description: prev.description || aiSuggestion.description
        }));
        setHasUserSelectedCustomImage(true);
        setImageSearchNotice(`✨ AI தயாரிப்பு பெயர் உருவாக்கப்பட்டது: "${aiSuggestion.name}" (Tamil: ${aiSuggestion.tamilName})! MRP, Price, Stock & Barcode சரிபார்த்து "Post Product" கிளிக் செய்யவும்.`);
      } catch (err) {
        console.warn('Compression failed, using fallback reader:', err);
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            const dataUrl = reader.result as string;
            const aiSuggestion = generateAIProductFromImage(file.name, dataUrl);
            setFormData((prev) => ({
              ...prev,
              imageUrl: dataUrl,
              name: prev.name.trim().length > 0 ? prev.name : aiSuggestion.name,
              tamilName: prev.tamilName.trim().length > 0 ? prev.tamilName : aiSuggestion.tamilName,
              barcode: prev.barcode.trim().length > 0 ? prev.barcode : aiSuggestion.barcode
            }));
            setHasUserSelectedCustomImage(true);
            setImageSearchNotice(`✨ AI பெயர் உருவாக்கப்பட்டது: "${aiSuggestion.name}"!`);
          }
        };
        reader.readAsDataURL(file);
      } finally {
        setIsCompressingImage(false);
      }
    }
  };

  // Automatically generates accurate Tamil product name when English name is typed
  const handleEnglishNameChange = (val: string) => {
    const instantTamil = generateTamilProductName(val);
    setFormData((prev) => ({
      ...prev,
      name: val,
      tamilName: instantTamil
    }));
    setTamilNameManuallyEdited(false);
  };

  const handleRegenerateTamil = () => {
    if (formData.name.trim()) {
      const generated = generateTamilProductName(formData.name);
      setFormData((prev) => ({ ...prev, tamilName: generated }));
      setTamilNameManuallyEdited(false);
      setIsTranslatingTamil(true);
      fetchTamilTranslation(formData.name).then((accurate) => {
        if (accurate) {
          setFormData((prev) => ({ ...prev, tamilName: accurate }));
        }
      }).finally(() => {
        setIsTranslatingTamil(false);
      });
    }
  };

  const handleSearchAgain = (customQuery?: string) => {
    const q = (customQuery || customImageSearchKeyword || formData.name).trim();
    if (!q) return;
    setHasUserSelectedCustomImage(false);
    searchProductImages(q, true);
  };

  // Search & Filter in account history
  const [historyFilter, setHistoryFilter] = useState<'all' | 'approved' | 'pending' | 'rejected'>('all');
  const [historySearch, setHistorySearch] = useState('');

  // Admin approvals state
  const [adminSearch, setAdminSearch] = useState('');
  const [adminStaffFilter, setAdminStaffFilter] = useState<string>('all');
  const [adminSuccessNotice, setAdminSuccessNotice] = useState<string | null>(null);

  // Calculate my staff summary
  const myAccount = useMemo(() => {
    return getStaffAccountSummary(activeStaffId, activeStaffUsername, activeStaffName);
  }, [activeStaffId, activeStaffUsername, activeStaffName, submissions]);

  // Calculate all staff summaries for admin
  const allStaffSummaries = useMemo(() => {
    return getAllStaffAccountsSummary();
  }, [submissions]);

  // Filtered submissions for my account
  const mySubmissions = useMemo(() => {
    return submissions.filter(
      (s) =>
        s.staffId === activeStaffId ||
        s.staffUsername.toLowerCase() === activeStaffUsername.toLowerCase()
    );
  }, [submissions, activeStaffId, activeStaffUsername]);

  const filteredMySubmissions = useMemo(() => {
    return mySubmissions.filter((s) => {
      if (historyFilter === 'approved' && s.status !== 'approved') return false;
      if (historyFilter === 'pending' && s.status !== 'pending_approval') return false;
      if (historyFilter === 'rejected' && s.status !== 'rejected') return false;

      if (!historySearch.trim()) return true;
      const q = historySearch.toLowerCase();
      const pName = s.productData?.name.toLowerCase() || '';
      const tName = s.productData?.tamilName?.toLowerCase() || '';
      const cat = s.productData?.category.toLowerCase() || '';
      return pName.includes(q) || tName.includes(q) || cat.includes(q);
    });
  }, [mySubmissions, historyFilter, historySearch]);

  // Filtered submissions for Admin review
  const pendingForAdmin = useMemo(() => {
    return submissions.filter((s) => s.status === 'pending_approval');
  }, [submissions]);

  const filteredAdminSubmissions = useMemo(() => {
    return submissions.filter((s) => {
      if (adminStaffFilter !== 'all' && s.staffId !== adminStaffFilter && s.staffUsername !== adminStaffFilter) {
        return false;
      }
      if (!adminSearch.trim()) return true;
      const q = adminSearch.toLowerCase();
      const pName = s.productData?.name.toLowerCase() || '';
      const sName = s.staffName.toLowerCase();
      const sUser = s.staffUsername.toLowerCase();
      return pName.includes(q) || sName.includes(q) || sUser.includes(q);
    });
  }, [submissions, adminStaffFilter, adminSearch]);

  // Handle Product Submission by Staff
  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSuccessMessage(null);
    setFormErrorMessage(null);

    const trimmedName = formData.name.trim();
    if (!trimmedName) {
      setFormErrorMessage('தயவுசெய்து பொருளின் ஆங்கிலப் பெயரை உள்ளிடவும் (Please provide a Product English Name).');
      return;
    }

    // Auto-correct prices if selling price was greater than MRP so submission never blocks
    let mrpVal = Number(formData.mrp) || 0;
    let priceVal = Number(formData.sellingPrice) || 0;
    if (priceVal <= 0 && mrpVal > 0) {
      priceVal = mrpVal;
    } else if (mrpVal <= 0 && priceVal > 0) {
      mrpVal = priceVal;
    } else if (priceVal <= 0 && mrpVal <= 0) {
      mrpVal = 100;
      priceVal = 89;
    }

    if (priceVal > mrpVal) {
      mrpVal = priceVal; // Auto-adjust MRP so submission never blocks
    }

    const netWeightVal = (formData.netWeight || formData.unit || '1 Pack').trim();
    const brandVal = (formData.brand || 'SS Super Market').trim();
    const categoryVal = (formData.category || 'Groceries & Staples').trim();
    const tamilVal = (formData.tamilName || generateTamilProductName(trimmedName)).trim();

    setIsSubmitting(true);
    try {
      const activeUser: AdminUser = currentAdminUser || {
        id: activeStaffId,
        username: activeStaffUsername,
        fullName: activeStaffName,
        password: '',
        role: 'billing_staff',
        permissions: ['tasks'],
        status: 'active',
        createdAt: new Date().toISOString()
      };

      const payloadToSubmit: StaffProductUploadPayload = {
        ...formData,
        name: trimmedName,
        tamilName: tamilVal,
        category: categoryVal,
        brand: brandVal,
        mrp: mrpVal,
        sellingPrice: priceVal,
        netWeight: netWeightVal,
        unit: netWeightVal,
        stock: Number(formData.stock) > 0 ? Number(formData.stock) : 50,
        imageUrl: formData.imageUrl?.trim() || PRESET_IMAGE_TEMPLATES[0].url
      };

      // 1. Submit to staff task engine & store catalog
      submitStaffProductUpload(activeUser, payloadToSubmit);

      // 2. Immediately refresh component submissions list from storage
      const refreshedSubmissions = getStaffTaskSubmissions();
      setSubmissions(refreshedSubmissions);

      // 3. Force instant window events for shopping view and staff dashboard
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('ss_staff_tasks_changed', { detail: refreshedSubmissions }));
        window.dispatchEvent(new CustomEvent('ss_shop_products_changed', { detail: getStoredProducts() }));
      }

      // 4. Instant confirmation: published live to e-commerce store permanently!
      setFormSuccessMessage(
        `🎉 Product "${trimmedName}" (${tamilVal}) நேரலையாக கடையில் சேர்க்கப்பட்டது! Admin approval தேவையில்லை - வாழ்நாள் முழுவதும் கடையில் நிரந்தரமாக இருக்கும். ₹2.00 ஊதியம் உங்கள் கணக்கில் உடனே வரவு வைக்கப்பட்டது!`
      );

      // Reset form fields with sane defaults for rapid addition
      setFormData({
        name: '',
        tamilName: '',
        category: categoryVal, // Keep last category for speed
        brand: brandVal,
        mrp: 100,
        sellingPrice: 89,
        unit: netWeightVal,
        netWeight: netWeightVal,
        stock: 50,
        offersDetails: '',
        barcode: '',
        imageUrl: PRESET_IMAGE_TEMPLATES[Math.floor(Math.random() * PRESET_IMAGE_TEMPLATES.length)].url,
        description: ''
      });
      setTamilNameManuallyEdited(false);
      setHasUserSelectedCustomImage(false);
      setSearchedImages([]);
      setImageSearchNotice(null);
    } catch (err: any) {
      console.error('Failed to submit product:', err);
      setFormErrorMessage('Product சேர்க்கப்படுவதில் தவறு: ' + (err?.message || 'மீண்டும் முயற்சிக்கவும்'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Admin Approval
  const handleApprove = (submissionId: string) => {
    const res = approveStaffSubmission(submissionId, currentAdminUser?.username || 'admin', true);
    if (res.success) {
      setSubmissions(getStaffTaskSubmissions());
      let msg = `✅ Product approved! ₹2.00 salary credited to ${res.submission?.staffName}. Product published to shop catalog.`;
      if (res.milestoneUnlocked) {
        msg += ` 🏆 150 Products Daily Milestone reached! ₹50.00 1-Day Salary Bonus credited!`;
      }
      setAdminSuccessNotice(msg);
      setTimeout(() => setAdminSuccessNotice(null), 5000);
    }
  };

  const handleReject = (submissionId: string) => {
    const reason = prompt('Enter rejection reason for staff feedback:', 'Product details incomplete or duplicate');
    if (reason === null) return; // Cancelled
    const success = rejectStaffSubmission(submissionId, reason, currentAdminUser?.username || 'admin');
    if (success) {
      setSubmissions(getStaffTaskSubmissions());
      setAdminSuccessNotice('Submission marked as rejected.');
      setTimeout(() => setAdminSuccessNotice(null), 3000);
    }
  };

  const handleBatchApprove = () => {
    const pendingIds = pendingForAdmin.map((s) => s.id);
    if (pendingIds.length === 0) return;
    if (confirm(`Approve all ${pendingIds.length} pending staff products and credit ₹2/item?`)) {
      const res = batchApproveStaffSubmissions(pendingIds, currentAdminUser?.username || 'admin');
      setSubmissions(getStaffTaskSubmissions());
      setAdminSuccessNotice(
        `🎉 Successfully approved ${res.approvedCount} products! ${res.milestonesAwarded > 0 ? `Awarded ${res.milestonesAwarded} Daily Milestone Bonuses (₹50 each)!` : ''}`
      );
      setTimeout(() => setAdminSuccessNotice(null), 5000);
    }
  };

  // Daily Milestone Progress (150 Products = ₹50 1-Day Salary Bonus)
  const todayProgressPercent = Math.min(100, Math.round((myAccount.todayApprovedCount / 150) * 100));
  const remainingForBonus = Math.max(0, 150 - myAccount.todayApprovedCount);

  return (
    <div className="space-y-6">
      {/* ======================================================== */}
      {/* TOP STAFF REWARD & EARNINGS BANNER STRIP               */}
      {/* ======================================================== */}
      <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-indigo-800 rounded-3xl p-5 sm:p-6 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        
        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-amber-100 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-amber-200 animate-spin" />
              <span>Staff Tasks &amp; Salary Portal (ஊழியர் பணிகள் &amp; வருமானம்)</span>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                {activeStaffName}
              </h2>
              <span className="text-xs font-mono font-bold bg-black/30 text-amber-200 px-2.5 py-0.5 rounded-full border border-amber-300/30">
                @{activeStaffUsername}
              </span>
              <span className="text-xs font-bold bg-emerald-500 text-white px-3 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Active Staff
              </span>
            </div>

            <p className="text-xs sm:text-sm text-amber-100/90 max-w-2xl leading-relaxed">
              Staff சேர்க்கும் பொருட்கள் எல்லாவற்றிற்கும் <span className="font-black text-white underline decoration-emerald-300">Admin Approval தேவையில்லை</span>! ஒருமுறை பதிவேற்றம் செய்தால் வாழ்நாள் முழுவதும் கடையில் நிரந்தரமாக இருக்கும். ஒவ்வொரு Product-க்கும் <span className="font-black text-white underline decoration-amber-300">₹2.00</span> உடனடி ஊதியம் உடனே கணக்கில் வரவு வைக்கப்படும்!
            </p>
          </div>

          {/* Quick Metrics Bento in Header */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="bg-black/30 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/15 text-right min-w-[130px]">
              <span className="text-[10px] uppercase font-bold text-amber-200 block">
                Total Salary Earned
              </span>
              <span className="text-2xl font-black text-white flex items-center justify-end gap-1">
                <span className="text-emerald-400">₹</span>
                {myAccount.totalApprovedEarnings.toFixed(2)}
              </span>
              <span className="text-[10px] text-amber-200/80 block mt-0.5">
                {myAccount.totalApproved} products approved
              </span>
            </div>

            <div className="bg-black/30 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/15 text-right min-w-[130px]">
              <span className="text-[10px] uppercase font-bold text-amber-200 block">
                Today&apos;s Earnings
              </span>
              <span className="text-2xl font-black text-amber-300 flex items-center justify-end gap-1">
                <span>₹</span>
                {myAccount.todayEarnings.toFixed(2)}
              </span>
              <span className="text-[10px] text-amber-200/80 block mt-0.5">
                {myAccount.todayApprovedCount} approved today
              </span>
            </div>
          </div>
        </div>

        {/* 1-DAY 150 PRODUCTS MILESTONE PROGRESS BAR */}
        <div className="mt-5 pt-4 border-t border-white/15">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs font-bold gap-1 mb-2">
            <span className="flex items-center gap-2 text-amber-100">
              <Award className="w-4 h-4 text-amber-300" />
              <span>1-Day 150 Products Milestone Goal (ரூ. 50 தினசரி போனஸ்)</span>
            </span>
            <span className="text-white bg-black/30 px-3 py-0.5 rounded-full border border-white/10">
              {myAccount.todayApprovedCount} / 150 Approved Products ({todayProgressPercent}%)
            </span>
          </div>

          <div className="w-full bg-black/40 rounded-full h-3.5 p-0.5 overflow-hidden border border-white/20">
            <div
              className="bg-gradient-to-r from-amber-300 via-amber-400 to-emerald-400 h-full rounded-full transition-all duration-500 relative"
              style={{ width: `${todayProgressPercent}%` }}
            >
              {todayProgressPercent > 15 && (
                <span className="absolute inset-0 flex items-center justify-end pr-2 text-[9px] font-black text-slate-900">
                  {todayProgressPercent}%
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-amber-200/90 mt-2">
            {myAccount.todayMilestoneUnlocked ? (
              <span className="text-emerald-300 font-black flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                🎉 வாழ்த்துகள்! 150 பொருட்கள் சாதனை முடிந்தது! ₹50.00 தினசரி போனஸ் உங்கள் கணக்கில் சேர்க்கப்பட்டுள்ளது!
              </span>
            ) : (
              <span>
                இன்னும் <strong className="text-white font-black">{remainingForBonus}</strong> பொருட்கள் சேர்த்தால் ₹50.00 தினசரி போனஸ் தானாக சேர்க்கப்படும்! (Task: ₹2 per product upload)
              </span>
            )}
            <span className="font-mono text-emerald-200 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
              <span>நேரடி ஒப்புதல்: {myAccount.totalApproved} பொருட்கள் நேரலை (Live)</span>
            </span>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* NAVIGATION TABS: TASKS | MY ACCOUNT | ADMIN APPROVALS     */}
      {/* ======================================================== */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          {/* Tab 1: Tasks */}
          <button
            type="button"
            onClick={() => setMainTab('tasks')}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              mainTab === 'tasks'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <PackagePlus className="w-4 h-4" />
            <span>Staff Tasks (பணிகள்)</span>
          </button>

          {/* Tab 2: My Account & Salary */}
          <button
            type="button"
            onClick={() => setMainTab('account')}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              mainTab === 'account'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Wallet className="w-4 h-4" />
            <span>My Account &amp; Earnings (எனது சம்பள கணக்கு)</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
              ₹{myAccount.totalApprovedEarnings}
            </span>
          </button>

          {/* Tab 3: Admin Review & Approvals (for Admin/Managers) */}
          {isSuperOrManager && (
            <button
              type="button"
              onClick={() => setMainTab('admin_approvals')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                mainTab === 'admin_approvals'
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              <span>Admin Approvals (ஒப்புதல் மையம்)</span>
              {pendingForAdmin.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-900 text-[10px] font-black animate-pulse">
                  {pendingForAdmin.length} New
                </span>
              )}
            </button>
          )}
        </div>

        {/* Quick CSV Export */}
        <button
          type="button"
          onClick={() => exportStaffEarningsToCSV(allStaffSummaries)}
          className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer border border-slate-200"
          title="Download Staff Salary Ledger CSV"
        >
          <Download className="w-3.5 h-3.5 text-slate-600" />
          <span>Export Salary CSV</span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: STAFF TASKS (3 OPTIONS)                           */}
      {/* ======================================================== */}
      {mainTab === 'tasks' && (
        <div className="space-y-6">
          {/* 3 TASK SELECTOR CARDS IN ONE ROW (SMALL SQUARE BOXES) */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wider">
                  Select Your Assigned Task (பணிகள் - 3 Options)
                </h3>
                <span className="text-[10px] bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded-full">
                  1 Row • 3 Tasks
                </span>
              </div>
              <span className="text-[11px] text-slate-500 hidden sm:inline">
                Click any square box to select task
              </span>
            </div>

            {/* ONE ROW GRID OF 3 SMALL SQUARE BOXES */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3.5">
              {/* Option 1: Layer Making (Square Box) */}
              <div
                onClick={() => setSelectedTask('layer_making')}
                className={`aspect-square sm:aspect-auto sm:min-h-[145px] p-2 sm:p-3.5 rounded-2xl sm:rounded-3xl border-2 transition-all cursor-pointer relative overflow-hidden flex flex-col items-center justify-center text-center select-none active:scale-95 ${
                  selectedTask === 'layer_making'
                    ? 'border-fuchsia-600 bg-fuchsia-50/70 shadow-md ring-2 ring-fuchsia-200'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                }`}
              >
                <span className="absolute top-1.5 sm:top-2 right-1.5 sm:right-2 text-[8px] sm:text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-200">
                  Full
                </span>

                <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-fuchsia-100 text-fuchsia-700 flex items-center justify-center font-bold mb-1 sm:mb-2 shrink-0">
                  <Layers className="w-4 h-4 sm:w-6 sm:h-6" />
                </div>

                <h4 className="text-[11px] sm:text-xs font-black text-slate-900 leading-tight">
                  1. Layer Making
                </h4>

                <span className="text-[8px] sm:text-[10px] font-bold text-rose-600 mt-1 flex items-center gap-0.5">
                  <AlertTriangle className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                  <span>நிரம்பியது</span>
                </span>
              </div>

              {/* Option 2: Products Uploading (ACTIVE Square Box) */}
              <div
                onClick={() => setSelectedTask('products_uploading')}
                className={`aspect-square sm:aspect-auto sm:min-h-[145px] p-2 sm:p-3.5 rounded-2xl sm:rounded-3xl border-2 transition-all cursor-pointer relative overflow-hidden flex flex-col items-center justify-center text-center select-none active:scale-95 ${
                  selectedTask === 'products_uploading'
                    ? 'border-amber-500 bg-gradient-to-b from-amber-50/90 to-amber-100/50 shadow-md ring-2 ring-amber-300'
                    : 'border-slate-200 bg-white hover:border-amber-300 hover:shadow-xs'
                }`}
              >
                <div className="absolute top-0 right-0 bg-gradient-to-l from-emerald-600 to-amber-500 text-white text-[8px] sm:text-[9px] font-black px-2 py-0.5 rounded-bl-lg shadow-2xs">
                  ₹2/ITEM
                </div>

                <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold mb-1 sm:mb-2 shrink-0">
                  <PackagePlus className="w-4 h-4 sm:w-6 sm:h-6" />
                </div>

                <h4 className="text-[11px] sm:text-xs font-black text-slate-900 leading-tight flex items-center justify-center gap-1">
                  <span>2. Product Upload</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping inline-block" />
                </h4>

                <span className="text-[8px] sm:text-[10px] font-black text-emerald-700 mt-1 flex items-center gap-0.5 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200/80">
                  <Coins className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-emerald-600" />
                  <span>₹2 + ₹50 Bonus</span>
                </span>
              </div>

              {/* Option 3: Voice Over (Square Box) */}
              <div
                onClick={() => setSelectedTask('voice_over')}
                className={`aspect-square sm:aspect-auto sm:min-h-[145px] p-2 sm:p-3.5 rounded-2xl sm:rounded-3xl border-2 transition-all cursor-pointer relative overflow-hidden flex flex-col items-center justify-center text-center select-none active:scale-95 ${
                  selectedTask === 'voice_over'
                    ? 'border-indigo-600 bg-indigo-50/70 shadow-md ring-2 ring-indigo-200'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                }`}
              >
                <span className="absolute top-1.5 sm:top-2 right-1.5 sm:right-2 text-[8px] sm:text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-200">
                  Full
                </span>

                <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold mb-1 sm:mb-2 shrink-0">
                  <Mic className="w-4 h-4 sm:w-6 sm:h-6" />
                </div>

                <h4 className="text-[11px] sm:text-xs font-black text-slate-900 leading-tight">
                  3. Voice Over
                </h4>

                <span className="text-[8px] sm:text-[10px] font-bold text-rose-600 mt-1 flex items-center gap-0.5">
                  <AlertTriangle className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                  <span>நிரம்பியது</span>
                </span>
              </div>
            </div>
          </div>

          {/* ======================================================== */}
          {/* TASK DETAILS VIEW: LAYER MAKING / PRODUCTS / VOICE OVER  */}
          {/* ======================================================== */}

          {/* 1. LAYER MAKING: "Maximum Staff Working" */}
          {selectedTask === 'layer_making' && (
            <div className="bg-white rounded-3xl border border-rose-200 p-8 shadow-sm text-center max-w-2xl mx-auto space-y-5 animate-in fade-in">
              <div className="w-20 h-20 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
                <Layers className="w-10 h-10" />
              </div>

              <div className="space-y-2">
                <span className="inline-block px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-black uppercase tracking-wider border border-rose-300">
                  🔴 Status: Maximum Staff Working
                </span>
                <h3 className="text-2xl font-black text-slate-900">
                  Maximum Staff Working (அதிகபட்ச ஊழியர்கள் பணிபுரிகின்றனர்)
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed max-w-lg mx-auto">
                  தற்போது இந்த <strong>Layer Making</strong> பிரிவில் அனைத்து பணியிடங்களும் நிரம்பி அதிகபட்ச பணியாளர்கள் பணிபுரிந்து வருகின்றனர்.
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  தயவுசெய்து <strong>&quot;Products Uploading&quot;</strong> பணிக்குச் சென்று பொருட்களை பதிவேற்றம் செய்து ஒவ்வொரு பொருளுக்கும் ₹2.00 சம்பளமும், 50 பொருட்களுக்கு ₹50.00 போனஸும் பெறுங்கள்!
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTask('products_uploading')}
                  className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-600 to-emerald-600 hover:from-amber-700 hover:to-emerald-700 text-white font-bold text-xs shadow-md transition-all inline-flex items-center gap-2 cursor-pointer active:scale-95"
                >
                  <PackagePlus className="w-4 h-4" />
                  <span>Switch to Products Uploading (₹2/Item + ₹50 Bonus) &rarr;</span>
                </button>
              </div>
            </div>
          )}

          {/* 3. VOICE OVER: "Maximum Staff Working" */}
          {selectedTask === 'voice_over' && (
            <div className="bg-white rounded-3xl border border-rose-200 p-8 shadow-sm text-center max-w-2xl mx-auto space-y-5 animate-in fade-in">
              <div className="w-20 h-20 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
                <Mic className="w-10 h-10" />
              </div>

              <div className="space-y-2">
                <span className="inline-block px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-black uppercase tracking-wider border border-rose-300">
                  🔴 Status: Maximum Staff Working
                </span>
                <h3 className="text-2xl font-black text-slate-900">
                  Maximum Staff Working (அதிகபட்ச ஊழியர்கள் பணிபுரிகின்றனர்)
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed max-w-lg mx-auto">
                  தற்போது இந்த <strong>Voice Over</strong> ஆடியோ பதிவேற்றப் பிரிவில் அதிகபட்ச பணியாளர்கள் பணிபுரிந்து வருகின்றனர்.
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  தயவுசெய்து <strong>&quot;Products Uploading&quot;</strong> பணிக்குச் சென்று பொருட்களை பதிவேற்றம் செய்து உடனடி ஊதியத்தைப் பெற்றுக்கொள்ளுங்கள்.
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTask('products_uploading')}
                  className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-600 to-emerald-600 hover:from-amber-700 hover:to-emerald-700 text-white font-bold text-xs shadow-md transition-all inline-flex items-center gap-2 cursor-pointer active:scale-95"
                >
                  <PackagePlus className="w-4 h-4" />
                  <span>Switch to Products Uploading (₹2/Item + ₹50 Bonus) &rarr;</span>
                </button>
              </div>
            </div>
          )}

          {/* 2. PRODUCTS UPLOADING / UPDATING: "Add Products Column" */}
          {selectedTask === 'products_uploading' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column (8 cols): Add Product Form */}
              <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-bold border border-emerald-200 mb-1">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Admin Approval தேவையில்லை • ₹2.00 உடனடி ஊதியம் • வாழ்நாள் முழுவதும் நேரலை</span>
                    </div>
                    <h3 className="text-lg font-black text-slate-900">
                      Add Product Column (நேரடிப் பொருட்கள் சேர்த்தல் படிவம்)
                    </h3>
                    <p className="text-xs text-slate-500">
                      பொருள் விவரங்களை உள்ளிட்டு Submit செய்யவும். Admin ஒப்புதல் தேவையின்றி உடனடியாக கடையில் நேரலையாகி (Live) வாழ்நாள் முழுவதும் நிலைத்திருக்கும்!
                    </p>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-2.5 text-right shrink-0">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Today&apos;s Score</span>
                    <span className="text-sm font-black text-slate-900">
                      {myAccount.todayApprovedCount} Approved / {myAccount.todaySubmittedCount} Total
                    </span>
                  </div>
                </div>

                {/* Alerts */}
                {formSuccessMessage && (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 flex items-start gap-3 animate-in fade-in">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p>{formSuccessMessage}</p>
                      <p className="text-[11px] text-emerald-700 font-medium">
                        You can continue entering the next product below!
                      </p>
                    </div>
                  </div>
                )}

                {formErrorMessage && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-900 flex items-center gap-3 animate-in fade-in">
                    <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                    <span>{formErrorMessage}</span>
                  </div>
                )}

                {/* The Form */}
                <form onSubmit={handleSubmitProduct} className="space-y-6">
                  {/* 1. TITLE IN ENGLISH, TITLE IN TAMIL & GOOGLE IMAGE PREVIEW WITH SEARCH AGAIN */}
                  <div className="bg-slate-50/80 p-4 sm:p-6 rounded-3xl border border-slate-200/90 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200/70 pb-2.5">
                      <span className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                        <Tag className="w-4 h-4 text-amber-600" />
                        <span>Product Titles &amp; Image (பொருள் பெயர் &amp; புகைப்படம்)</span>
                      </span>
                      <span className="text-[10px] text-amber-800 font-bold bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-amber-600 animate-pulse" />
                        <span>Auto Tamil &amp; Google Image Search</span>
                      </span>
                    </div>

                    {/* ROW 1: Title in English */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
                        <span>Title in English (ஆங்கிலப் பெயர்) *</span>
                        <span className="text-[10px] text-slate-400 font-medium">Type in English to auto-convert to Tamil &amp; search Google</span>
                      </label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => handleEnglishNameChange(e.target.value)}
                        placeholder="e.g. Tata Salt 1kg, Aachi Chilli Powder, Amul Butter 500g, Fresh Red Onion 1kg"
                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none bg-white shadow-2xs text-slate-900"
                        required
                      />
                    </div>

                    {/* ROW 2: Title in Tamil (kilaa tamil) */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <span>Title in Tamil (தானியங்கி தமிழ்ப் பெயர்) *</span>
                          {isTranslatingTamil ? (
                            <span className="text-[9px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 flex items-center gap-1 animate-pulse">
                              <Loader2 className="w-2.5 h-2.5 animate-spin text-amber-600" />
                              <span>தானியங்கி மொழிபெயர்ப்பு...</span>
                            </span>
                          ) : formData.tamilName ? (
                            <span className="text-[9px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              தானியங்கி (Auto Tamil) ✓
                            </span>
                          ) : null}
                        </label>
                        <button
                          type="button"
                          onClick={handleRegenerateTamil}
                          className="text-[10px] text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 hover:underline cursor-pointer"
                          title="Click to regenerate Tamil name from English title"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>தானியங்கி தமிழ் (Regenerate)</span>
                        </button>
                      </div>
                      <input
                        type="text"
                        value={formData.tamilName}
                        onChange={(e) => {
                          setTamilNameManuallyEdited(true);
                          setFormData({ ...formData, tamilName: e.target.value });
                        }}
                        placeholder="e.g. டாடா உப்பு 1 கிலோ"
                        className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none bg-emerald-50/30 shadow-2xs text-slate-900"
                      />
                    </div>

                    {/* ROW 3: Image Preview & Search Again right beside it (athuku killa image preview irukanum pakathulaa search again irukanum) */}
                    <div className="pt-3 border-t border-slate-200/80 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <ImageIcon className="w-4 h-4 text-amber-600" />
                          <span>Product Image Preview (தயாரிப்பு புகைப்படம்)</span>
                        </span>
                        {isSearchingImages ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-100/80 px-2.5 py-0.5 rounded-full animate-pulse">
                            <Loader2 className="w-3 h-3 animate-spin text-amber-600" />
                            <span>Searching Google Images...</span>
                          </span>
                        ) : imageSearchNotice ? (
                          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                            {imageSearchNotice}
                          </span>
                        ) : null}
                      </div>

                      {/* Side-by-side: Image Preview on Left, Search Again + Controls on Right */}
                      <div className="flex flex-col sm:flex-row gap-3.5 items-stretch">
                        {/* 1. Image Preview (killa image preview) */}
                        <div className="w-full sm:w-52 h-52 sm:h-auto rounded-2xl bg-white border-2 border-slate-200 overflow-hidden relative shadow-sm shrink-0 flex items-center justify-center group">
                          <img
                            src={formData.imageUrl || PRESET_IMAGE_TEMPLATES[0].url}
                            alt="Product Preview"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = PRESET_IMAGE_TEMPLATES[0].url;
                            }}
                          />
                          <div className="absolute top-2 left-2 bg-slate-900/80 backdrop-blur-xs text-white text-[9px] font-bold px-2 py-0.5 rounded-md">
                            {formData.category}
                          </div>
                          <div className="absolute bottom-2 inset-x-2 bg-slate-900/85 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-1 rounded-lg text-center truncate">
                            {formData.name || 'Google Match Preview'}
                          </div>
                        </div>

                        {/* 2. Beside it (pakathulaa): Search Again button & alternative Google matches */}
                        <div className="flex-1 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col justify-between space-y-3">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                                <Search className="w-3.5 h-3.5 text-amber-600" />
                                <span>Search Again on Google (மீண்டும் கூகுளில் தேட):</span>
                              </span>
                              <span className="text-[10px] text-slate-400 font-medium">Click Search Again to refresh</span>
                            </div>

                            {/* Keyword input & Search Again button */}
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={customImageSearchKeyword}
                                onChange={(e) => setCustomImageSearchKeyword(e.target.value)}
                                placeholder={formData.name || 'Type exact product name...'}
                                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none bg-slate-50/50"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleSearchAgain();
                                  }
                                }}
                              />
                              {/* Search Again Button (pakathulaa search again) */}
                              <button
                                type="button"
                                id="btn-search-again"
                                onClick={() => handleSearchAgain()}
                                disabled={isSearchingImages}
                                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 hover:from-amber-700 hover:to-orange-700 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-95 disabled:opacity-50 shrink-0"
                                title="Click to search Google again for product image"
                              >
                                <RefreshCw className={`w-3.5 h-3.5 ${isSearchingImages ? 'animate-spin' : ''}`} />
                                <span>Search Again (மீண்டும் தேடவும்)</span>
                              </button>
                            </div>
                          </div>

                          {/* Alternative Google matches thumbnails */}
                          {searchedImages.length > 0 && (
                            <div className="space-y-1">
                              <span className="text-[10px] font-bold text-slate-500 block">
                                Google Match Results (படத்தை மாற்ற கிளிக் செய்யவும்):
                              </span>
                              <div className="flex gap-2 overflow-x-auto pb-1 pt-0.5">
                                {searchedImages.map((img, idx) => {
                                  const isSelected = formData.imageUrl === img.url;
                                  return (
                                    <button
                                      key={idx}
                                      type="button"
                                      onClick={() => {
                                        setFormData((prev) => ({ ...prev, imageUrl: img.url }));
                                        setHasUserSelectedCustomImage(true);
                                      }}
                                      className={`relative w-14 h-14 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                                        isSelected
                                          ? 'border-amber-600 ring-2 ring-amber-400/50 scale-105'
                                          : 'border-slate-200 hover:border-slate-400 opacity-80 hover:opacity-100'
                                      }`}
                                      title={img.title}
                                    >
                                      <img src={img.url} alt="" className="w-full h-full object-cover" />
                                      {isSelected && (
                                        <div className="absolute inset-0 bg-amber-600/30 flex items-center justify-center">
                                          <span className="bg-amber-600 text-white rounded-full p-0.5">
                                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                                          </span>
                                        </div>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Extra options: Upload device file / direct URL */}
                          <div className="flex items-center gap-2 pt-2 border-t border-slate-100 flex-wrap">
                            <label className={`text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl border border-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs ${isCompressingImage ? 'opacity-60 pointer-events-none' : ''}`}>
                              {isCompressingImage ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
                              ) : (
                                <Upload className="w-3.5 h-3.5 text-slate-600" />
                              )}
                              <span>{isCompressingImage ? 'அளவிடப்படுகிறது...' : 'Upload File / கேமரா'}</span>
                              <input type="file" accept="image/*" onChange={handleImageFileUpload} className="hidden" disabled={isCompressingImage} />
                            </label>

                            <input
                              type="url"
                              value={formData.imageUrl}
                              onChange={(e) => {
                                setFormData({ ...formData, imageUrl: e.target.value });
                                setHasUserSelectedCustomImage(true);
                              }}
                              placeholder="Or paste direct image URL..."
                              className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-xl border border-slate-200 text-[11px] font-mono focus:ring-1 focus:ring-amber-500 focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2. NET WEIGHT */}
                  {/* "Net Wight : " */}
                  <div className="bg-slate-50/70 p-4 sm:p-5 rounded-3xl border border-slate-200/90 space-y-3">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 block border-b border-slate-200/60 pb-2">
                      Net Weight (அளவு / நிகர எடை)
                    </span>
                    <div>
                      <label className="text-xs font-bold text-slate-800 block mb-1.5 flex items-center gap-1.5">
                        <Scale className="w-3.5 h-3.5 text-amber-600" />
                        <span>Net Wight : (நிகர எடை / அளவு) *</span>
                      </label>
                      <input
                        type="text"
                        value={formData.netWeight || formData.unit}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            netWeight: e.target.value,
                            unit: e.target.value
                          })
                        }
                        placeholder="e.g. 500 g, 1 Kg, 250 ml, 1 Litre, 100 g"
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none bg-white shadow-2xs text-slate-900"
                        required
                      />
                      {/* Quick Net Weight Pills */}
                      <div className="flex flex-wrap gap-1 mt-2">
                        {['50 g', '100 g', '250 g', '500 g', '1 Kg', '2 Kg', '5 Kg', '200 ml', '500 ml', '1 Litre', '1 Pack', '1 Piece'].map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() =>
                              setFormData({
                                ...formData,
                                netWeight: w,
                                unit: w
                              })
                            }
                            className={`text-[9px] px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-colors ${
                              (formData.netWeight || formData.unit) === w
                                ? 'bg-amber-600 text-white font-bold shadow-xs'
                                : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 3. MRP & SELLING PRICE */}
                  {/* "Mrp : " and "Selling price : " */}
                  <div className="bg-slate-50/70 p-4 sm:p-5 rounded-3xl border border-slate-200/90 space-y-4">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 block border-b border-slate-200/60 pb-2.5">
                      Pricing (விலை விவரங்கள்)
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* MRP */}
                      <div>
                        <label className="text-xs font-bold text-slate-800 block mb-1.5">
                          Mrp : (அதிகபட்ச சில்லறை விலை ₹) *
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">
                            ₹
                          </span>
                          <input
                            type="number"
                            step="0.5"
                            min="1"
                            value={formData.mrp}
                            onChange={(e) =>
                              setFormData({ ...formData, mrp: parseFloat(e.target.value) || 0 })
                            }
                            className="w-full pl-8 pr-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-black focus:ring-2 focus:ring-amber-500 focus:outline-none bg-white shadow-2xs text-slate-900"
                            required
                          />
                        </div>
                      </div>

                      {/* Selling Price */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-bold text-slate-800">
                            Selling price : (விற்பனை விலை ₹) *
                          </label>
                          {formData.mrp > formData.sellingPrice && formData.sellingPrice > 0 && (
                            <span className="text-[10px] font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                              Save ₹{(formData.mrp - formData.sellingPrice).toFixed(0)} (
                              {Math.round(((formData.mrp - formData.sellingPrice) / formData.mrp) * 100)}% OFF)
                            </span>
                          )}
                        </div>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-emerald-600 text-xs">
                            ₹
                          </span>
                          <input
                            type="number"
                            step="0.5"
                            min="1"
                            value={formData.sellingPrice}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                sellingPrice: parseFloat(e.target.value) || 0
                              })
                            }
                            className="w-full pl-8 pr-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-black text-emerald-800 focus:ring-2 focus:ring-amber-500 focus:outline-none bg-white shadow-2xs"
                            required
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4. STOCK QTY */}
                  {/* "Stock qty : " */}
                  <div className="bg-slate-50/70 p-4 sm:p-5 rounded-3xl border border-slate-200/90 space-y-3">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 block border-b border-slate-200/60 pb-2">
                      Stock Quantity (இருப்பு எண்ணிக்கை)
                    </span>
                    <div>
                      <label className="text-xs font-bold text-slate-800 block mb-1.5 flex items-center gap-1.5">
                        <span>Stock qty : (பொருள் இருப்பு எண்ணிக்கை) *</span>
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={formData.stock}
                        onChange={(e) =>
                          setFormData({ ...formData, stock: parseInt(e.target.value) || 1 })
                        }
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none bg-white shadow-2xs text-slate-900"
                        required
                      />
                      {/* Quick Stock Pills */}
                      <div className="flex flex-wrap gap-1 mt-2">
                        {[10, 25, 50, 100, 200, 500].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setFormData({ ...formData, stock: s })}
                            className={`text-[9px] px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-colors ${
                              formData.stock === s
                                ? 'bg-amber-600 text-white font-bold shadow-xs'
                                : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {s} Qty
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 5. OFFERS DETAILS */}
                  {/* "Offers details: " */}
                  <div className="bg-slate-50/70 p-4 sm:p-5 rounded-3xl border border-slate-200/90 space-y-3">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 block border-b border-slate-200/60 pb-2">
                      Offers Details (சலுகை விவரங்கள்)
                    </span>
                    <div>
                      <label className="text-xs font-bold text-slate-800 block mb-1.5 flex items-center gap-1.5">
                        <Gift className="w-3.5 h-3.5 text-fuchsia-600" />
                        <span>Offers details: (சலுகை விவரங்கள் - விருப்பம்)</span>
                      </label>
                      <input
                        type="text"
                        value={formData.offersDetails || ''}
                        onChange={(e) => setFormData({ ...formData, offersDetails: e.target.value })}
                        placeholder="e.g. Buy 1 Get 1 Free, Flat 20% OFF, Save ₹15, Combo Offer"
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none bg-white shadow-2xs text-slate-900"
                      />
                      {/* Quick Offer Chips */}
                      <div className="flex flex-wrap gap-1 mt-2">
                        {[
                          'Buy 1 Get 1 Free',
                          'Flat 10% OFF',
                          'Flat 20% OFF',
                          'Save ₹10',
                          'Save ₹25',
                          'Festival Special Offer',
                          'Special Combo Deal',
                          'Free 100g Extra'
                        ].map((o) => (
                          <button
                            key={o}
                            type="button"
                            onClick={() => setFormData({ ...formData, offersDetails: o })}
                            className={`text-[9px] px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-colors ${
                              formData.offersDetails === o
                                ? 'bg-fuchsia-700 text-white font-bold shadow-xs'
                                : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {o}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 6. BRAND */}
                  {/* "Brand : " */}
                  <div className="bg-slate-50/70 p-4 sm:p-5 rounded-3xl border border-slate-200/90 space-y-3">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 block border-b border-slate-200/60 pb-2">
                      Brand (பிராண்ட் / தயாரிப்பாளர்)
                    </span>
                    <div>
                      <label className="text-xs font-bold text-slate-800 block mb-1.5 flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5 text-amber-600" />
                        <span>Brand : (பிராண்ட் / நிறுவனம்) *</span>
                      </label>
                      <input
                        type="text"
                        value={formData.brand}
                        onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                        placeholder="e.g. Tata, Aachi, Fortune, Amul, SS Super Market"
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none bg-white shadow-2xs text-slate-900"
                        required
                      />
                      {/* Quick Brand Chips */}
                      <div className="flex flex-wrap gap-1 mt-2">
                        {['Tata', 'Aachi', 'Fortune', 'Amul', 'Britannia', 'SS Super Market', 'Sakthi', 'Anil', 'Colgate'].map((b) => (
                          <button
                            key={b}
                            type="button"
                            onClick={() => setFormData({ ...formData, brand: b })}
                            className={`text-[9px] px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-colors ${
                              formData.brand === b
                                ? 'bg-amber-600 text-white shadow-xs'
                                : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {b}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 7. CATEGORY (CATEGORY ADD OPTIONS IRUKANUM) */}
                  {/* "Category (category add options irukanum)" */}
                  <div className="bg-slate-50/70 p-4 sm:p-5 rounded-3xl border border-slate-200/90 space-y-4">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 block border-b border-slate-200/60 pb-2">
                      Category (பிரிவு மற்றும் புதிய பிரிவு சேர்க்கும் வசதி)
                    </span>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-slate-800 block">
                          Category : (பிரிவு) *
                        </label>
                        <button
                          type="button"
                          id="btn-add-category"
                          onClick={() => setShowAddCategoryModal(!showAddCategoryModal)}
                          className="text-[11px] font-black text-amber-800 hover:text-amber-900 bg-amber-100/90 hover:bg-amber-200 px-3 py-1 rounded-xl border border-amber-300 flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                        >
                          <FolderPlus className="w-3.5 h-3.5 text-amber-700" />
                          <span>+ Add Category (+ புதிய பிரிவு சேர்க்க)</span>
                        </button>
                      </div>

                      <select
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none bg-white shadow-2xs text-slate-900"
                        required
                      >
                        {categories.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>

                      {/* Inline Add Category Form */}
                      {showAddCategoryModal && (
                        <div className="mt-3 p-3.5 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-100 rounded-2xl border border-amber-300 space-y-2 animate-fadeIn shadow-xs">
                          <span className="text-xs font-black text-amber-950 block">
                            Add New Category (புதிய பிரிவின் பெயரை உள்ளிடவும்):
                          </span>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={newCategoryName}
                              onChange={(e) => setNewCategoryName(e.target.value)}
                              placeholder="e.g. Organic Millets, Pooja Items, Frozen..."
                              className="flex-1 px-3 py-2 rounded-xl border border-amber-300 text-xs bg-white font-medium focus:outline-none focus:ring-2 focus:ring-amber-500 text-slate-900 shadow-2xs"
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddNewCategory();
                                }
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => handleAddNewCategory()}
                              className="px-4 py-2 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white rounded-xl text-xs font-black cursor-pointer transition-all shadow-xs"
                            >
                              Save Category
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowAddCategoryModal(false)}
                              className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold cursor-pointer border border-slate-200"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 6. OPTIONAL BARCODE & DESCRIPTION */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1.5 flex items-center gap-1.5">
                        <Barcode className="w-3.5 h-3.5 text-slate-500" />
                        <span>Barcode / EAN (பார்-கோடு - விருப்பம்)</span>
                      </label>
                      <input
                        type="text"
                        value={formData.barcode}
                        onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                        placeholder="Scan or enter 13-digit barcode e.g. 8901234567890"
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none bg-white"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1.5">
                        Description / Details (பொருள் குறிப்பு)
                      </label>
                      <input
                        type="text"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="e.g. 100% pure quality grocery from SS Super Market..."
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none bg-white"
                      />
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isSubmitting || isCompressingImage}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-600 via-orange-600 to-emerald-700 hover:from-amber-700 hover:to-emerald-800 text-white font-black text-sm shadow-xl shadow-amber-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>பொருளை நேரலையாக பதிவேற்றுகிறது (Uploading Live)...</span>
                      </>
                    ) : isCompressingImage ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>புகைப்படம் தயாராகிறது (Optimizing Image)...</span>
                      </>
                    ) : (
                      <>
                        <PlusCircle className="w-5 h-5" />
                        <span>நேரடியாக கடையில் பதிவேற்றவும் (Direct Instant Live Upload + ₹2.00)</span>
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* Right Column (4 cols): Live Preview & Recent Uploads */}
              <div className="lg:col-span-4 space-y-5">
                {/* Live Preview Card */}
                <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Live Store Card Preview
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                      ₹2.00 / Item
                    </span>
                  </div>

                  <div className="border border-slate-100 rounded-2xl overflow-hidden bg-white shadow-sm">
                    <div className="h-40 w-full bg-slate-100 relative overflow-hidden">
                      <img
                        src={formData.imageUrl || PRESET_IMAGE_TEMPLATES[0].url}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = PRESET_IMAGE_TEMPLATES[0].url;
                        }}
                      />
                      <span className="absolute top-2 left-2 bg-amber-500 text-slate-900 text-[10px] font-black px-2 py-0.5 rounded-md shadow-xs">
                        {formData.category}
                      </span>
                      {formData.offersDetails && (
                        <span className="absolute top-2 right-2 bg-fuchsia-600 text-white text-[9px] font-black px-2 py-0.5 rounded-md shadow-xs animate-pulse">
                          {formData.offersDetails}
                        </span>
                      )}
                    </div>

                    <div className="p-3.5 space-y-2">
                      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                        {formData.brand || 'SS Super Market'}
                      </p>
                      <h4 className="text-xs font-bold text-slate-900 line-clamp-1">
                        {formData.name || 'Sample Product Name'}
                      </h4>
                      {formData.tamilName && (
                        <p className="text-[11px] font-medium text-amber-900 line-clamp-1">
                          {formData.tamilName}
                        </p>
                      )}

                      <div className="flex items-baseline justify-between pt-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-base font-black text-slate-900">
                            ₹{formData.sellingPrice || 89}
                          </span>
                          {formData.mrp > formData.sellingPrice && (
                            <span className="text-xs text-slate-400 line-through">
                              ₹{formData.mrp}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          {formData.netWeight || formData.unit || '1 Pack'}
                        </span>
                      </div>

                      <div className="text-[10px] font-medium text-slate-500 flex items-center justify-between pt-1 border-t border-slate-100">
                        <span>Stock: <strong className="text-slate-800">{formData.stock}</strong> in store</span>
                        <span className="text-emerald-600 font-bold">In Stock 🟢</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recent Uploads by this Staff */}
                <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                      My Recent Uploads ({mySubmissions.length})
                    </h4>
                    <button
                      type="button"
                      onClick={() => setMainTab('account')}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-700"
                    >
                      View All &rarr;
                    </button>
                  </div>

                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {mySubmissions.length === 0 ? (
                      <p className="text-xs text-slate-400 py-6 text-center">No products uploaded yet</p>
                    ) : (
                      mySubmissions.slice(0, 5).map((sub) => (
                        <div
                          key={sub.id}
                          className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={sub.productData?.imageUrl || PRESET_IMAGE_TEMPLATES[0].url}
                              alt=""
                              className="w-9 h-9 rounded-lg object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 truncate">
                                {sub.productData?.name || 'Product'}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                {new Date(sub.submittedAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            {sub.status === 'approved' && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                <Check className="w-3 h-3" />
                                <span>+₹2 Added</span>
                              </span>
                            )}
                            {sub.status === 'pending_approval' && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                                <Clock className="w-3 h-3" />
                                <span>Pending</span>
                              </span>
                            )}
                            {sub.status === 'rejected' && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                                <XCircle className="w-3 h-3" />
                                <span>Rejected</span>
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: MY ACCOUNT & SALARY EARNINGS                     */}
      {/* ======================================================== */}
      {mainTab === 'account' && (
        <div className="space-y-6">
          {/* Account Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Total Salary Earned */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between bg-gradient-to-br from-white to-emerald-50/40">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                  Total Approved Salary
                </span>
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  ₹
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-3xl font-black text-slate-900">
                  ₹{myAccount.totalApprovedEarnings.toFixed(2)}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {myAccount.totalApproved} products approved × ₹2 + bonuses
                </p>
              </div>
            </div>

            {/* Card 2: Today's Earnings */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between bg-gradient-to-br from-white to-amber-50/40">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  Today&apos;s Earnings
                </span>
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-3xl font-black text-amber-900">
                  ₹{myAccount.todayEarnings.toFixed(2)}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {myAccount.todayApprovedCount} products approved today
                </p>
              </div>
            </div>

            {/* Card 3: Pending Admin Review */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between bg-gradient-to-br from-white to-indigo-50/40">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-800">
                  Pending Admin Review
                </span>
                <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-2">
                  <h3 className="text-3xl font-black text-indigo-900">{myAccount.totalPending}</h3>
                  <span className="text-xs font-bold text-indigo-700">items</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  ₹{myAccount.pendingAmount.toFixed(2)} awaiting approval
                </p>
              </div>
            </div>

            {/* Card 4: Daily 50 Bonus Status */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between bg-gradient-to-br from-white to-purple-50/40">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[11px] font-bold uppercase tracking-wider text-purple-800">
                  Daily 150 Bonus
                </span>
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-2">
                  <h3 className="text-2xl font-black text-purple-900">
                    {myAccount.todayMilestoneUnlocked ? '₹50 Credited' : `${myAccount.todayApprovedCount}/150`}
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {myAccount.todayMilestoneUnlocked
                    ? '1-Day Milestone Achieved 🎉 (+₹50)'
                    : `${remainingForBonus} more for ₹50 bonus`}
                </p>
              </div>
            </div>
          </div>

          {/* Account Submissions Ledger Table */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-base font-black text-slate-900">
                  My Task Earnings Ledger (பணி வாரியான வருமானப் பட்டியல்)
                </h4>
                <p className="text-xs text-slate-500">
                  All your product uploads and earned salary credits with timestamps.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500">Filter:</span>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  {(['all', 'approved', 'pending', 'rejected'] as const).map((flt) => (
                    <button
                      key={flt}
                      type="button"
                      onClick={() => setHistoryFilter(flt)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all capitalize cursor-pointer ${
                        historyFilter === flt ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      {flt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search by product name or category..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            {/* Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Product / Task Details</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Selling Price</th>
                    <th className="px-4 py-3">Date &amp; Time</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Earned Salary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMySubmissions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        <PackagePlus className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                        <p className="text-xs font-semibold">No submissions found matching filter</p>
                      </td>
                    </tr>
                  ) : (
                    filteredMySubmissions.map((sub) => (
                      <tr key={sub.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={sub.productData?.imageUrl || PRESET_IMAGE_TEMPLATES[0].url}
                              alt=""
                              className="w-9 h-9 rounded-xl object-cover border border-slate-200 shrink-0"
                            />
                            <div>
                              <p className="font-bold text-slate-900">{sub.productData?.name}</p>
                              {sub.productData?.tamilName && (
                                <p className="text-[11px] text-amber-900 font-medium">
                                  {sub.productData.tamilName}
                                </p>
                              )}
                              <p className="text-[10px] text-slate-400 font-mono">{sub.id}</p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 font-medium text-slate-700">
                          {sub.productData?.category || 'Grocery'}
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="font-bold text-slate-900">
                            ₹{sub.productData?.sellingPrice}
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            MRP: ₹{sub.productData?.mrp}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-slate-600">
                          {new Date(sub.submittedAt).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </td>

                        <td className="px-4 py-3.5">
                          {sub.status === 'approved' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Approved</span>
                            </span>
                          )}
                          {sub.status === 'pending_approval' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              <Clock className="w-3 h-3" />
                              <span>Pending Review</span>
                            </span>
                          )}
                          {sub.status === 'rejected' && (
                            <div>
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                <XCircle className="w-3 h-3" />
                                <span>Rejected</span>
                              </span>
                              {sub.rejectionReason && (
                                <p className="text-[10px] text-rose-600 mt-0.5 font-medium">
                                  {sub.rejectionReason}
                                </p>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-right font-mono font-bold">
                          {sub.status === 'approved' ? (
                            <span className="text-emerald-700 text-sm font-black">+₹2.00</span>
                          ) : sub.status === 'pending_approval' ? (
                            <span className="text-slate-400 text-xs">₹2.00 (Pending)</span>
                          ) : (
                            <span className="text-rose-500 text-xs">₹0.00</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: ADMIN APPROVALS & STAFF SALARY MANAGEMENT         */}
      {/* ======================================================== */}
      {mainTab === 'admin_approvals' && isSuperOrManager && (
        <div className="space-y-6">
          {/* Admin Success Notice */}
          {adminSuccessNotice && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center gap-3 animate-in fade-in">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{adminSuccessNotice}</span>
            </div>
          )}

          {/* Pending Tasks Review Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h4 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <span>Pending Staff Submissions Review</span>
                  <span className="text-xs font-bold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">
                    {pendingForAdmin.length} Pending
                  </span>
                </h4>
                <p className="text-xs text-slate-500">
                  Review staff uploads, approve (+₹2 credit per item &amp; auto-publish to store), or reject.
                </p>
              </div>

              {pendingForAdmin.length > 0 && (
                <button
                  type="button"
                  onClick={handleBatchApprove}
                  className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve All {pendingForAdmin.length} Pending Now</span>
                </button>
              )}
            </div>

            {/* Filter / Search Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  placeholder="Search by product title or staff name..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500">Staff:</span>
                <select
                  value={adminStaffFilter}
                  onChange={(e) => setAdminStaffFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-slate-900 focus:outline-none bg-white"
                >
                  <option value="all">All Staff Members</option>
                  {allStaffSummaries.map((s) => (
                    <option key={s.staffId} value={s.staffId}>
                      {s.staffName} (@{s.staffUsername})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Grid of Submissions for Review */}
            <div className="space-y-3">
              {filteredAdminSubmissions.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <PackagePlus className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-xs font-semibold">No submissions found</p>
                </div>
              ) : (
                filteredAdminSubmissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={sub.productData?.imageUrl || PRESET_IMAGE_TEMPLATES[0].url}
                        alt=""
                        className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shrink-0"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h5 className="text-xs font-black text-slate-900">
                            {sub.productData?.name}
                          </h5>
                          {sub.productData?.tamilName && (
                            <span className="text-[11px] font-bold text-amber-900 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                              {sub.productData.tamilName}
                            </span>
                          )}
                          <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-semibold">
                            {sub.productData?.category}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-slate-600 flex-wrap">
                          <span>
                            Price: <strong>₹{sub.productData?.sellingPrice}</strong> (MRP: ₹{sub.productData?.mrp})
                          </span>
                          <span>•</span>
                          <span>Unit: {sub.productData?.unit}</span>
                          <span>•</span>
                          <span>Stock: {sub.productData?.stock}</span>
                          {sub.productData?.barcode && (
                            <>
                              <span>•</span>
                              <span className="font-mono text-[10px]">Barcode: {sub.productData.barcode}</span>
                            </>
                          )}
                        </div>

                        <p className="text-[11px] text-slate-400">
                          Submitted by <strong className="text-slate-700 font-semibold">{sub.staffName}</strong> (@{sub.staffUsername}) on{' '}
                          {new Date(sub.submittedAt).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                      {sub.status === 'pending_approval' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleApprove(sub.id)}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve (+₹2 Credit)</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleReject(sub.id)}
                            className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 transition-colors cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </>
                      ) : sub.status === 'approved' ? (
                        <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 font-bold text-xs border border-emerald-200 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Approved (+₹2.00 Paid)</span>
                        </span>
                      ) : (
                        <span className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-800 font-bold text-xs border border-rose-200">
                          Rejected ({sub.rejectionReason || 'Declined'})
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* All Staff Salaries Overview */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-base font-black text-slate-900">
                  Staff Remuneration &amp; Salary Ledger (ஊழியர் ஊதிய கணக்கு)
                </h4>
                <p className="text-xs text-slate-500">
                  Consolidated staff accounts, total approved products, daily milestone bonuses, and payable balance.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Staff Member</th>
                    <th className="px-4 py-3">Approved Products</th>
                    <th className="px-4 py-3">Per Product Salary (₹2)</th>
                    <th className="px-4 py-3">Daily 50 Bonuses (₹50)</th>
                    <th className="px-4 py-3">Total Earned (₹)</th>
                    <th className="px-4 py-3">Pending Items</th>
                    <th className="px-4 py-3 text-right">Today&apos;s Earnings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allStaffSummaries.map((staff) => (
                    <tr key={staff.staffId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-slate-900">{staff.staffName}</p>
                        <p className="text-[10px] text-slate-400 font-mono">@{staff.staffUsername}</p>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-900">{staff.totalApproved}</td>
                      <td className="px-4 py-3.5 text-slate-700">₹{staff.totalApproved * 2}</td>
                      <td className="px-4 py-3.5 text-purple-700 font-bold">
                        ₹{staff.totalApprovedEarnings - staff.totalApproved * 2}
                      </td>
                      <td className="px-4 py-3.5 font-black text-emerald-700 text-sm">
                        ₹{staff.totalApprovedEarnings.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 text-amber-700 font-bold">
                        {staff.totalPending} ({`₹${staff.pendingAmount}`})
                      </td>
                      <td className="px-4 py-3.5 text-right font-black text-slate-900">
                        ₹{staff.todayEarnings.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
