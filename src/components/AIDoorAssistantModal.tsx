import React, { useState, useEffect, useRef } from 'react';
import { CustomerAccount, Prize, RedeemedBill, AdminUser } from '../types';
import {
  getCurrentCustomer,
  setCurrentCustomer,
  createCustomerAccount,
  verifyCustomerLogin,
  getRandomPrizeForAmount,
  saveRedeemedBill,
  loadPointsToWallet,
  saveWhatsAppSubscriber,
  isBillAlreadyRedeemed,
  verifyScratchAttemptAllowed,
  recordScratchAttempt,
  getRedeemedBills
} from '../utils/prizeEngine';
import { shareWinningCardToWhatsAppStatus } from '../utils/whatsappStatusService';
import { compressImageFile } from '../utils/imageCompressor';
import { soundEffects } from '../utils/audioEffects';
import { VinayagarGiftReveal } from './VinayagarGiftReveal';
import { SSLogo } from './SSLogo';
import { generateAIProductFromImage, AIProductSuggestion } from '../utils/aiProductGenerator';
import { submitStaffProductUpload } from '../utils/staffTaskEngine';
import { getCurrentAdminUser } from '../utils/adminUsers';
import { authenticateStaffCloud } from '../utils/staffSyncEngine';
import { getStoredProducts } from '../utils/shopEngine';
import { answerLinkedAIQuery, getLinkedAppData } from '../utils/aiDataLinker';
import confetti from 'canvas-confetti';
import {
  Mic,
  MicOff,
  Send,
  X,
  Volume2,
  VolumeX,
  Sparkles,
  Ticket,
  UserPlus,
  Lock,
  Phone,
  User,
  Receipt,
  IndianRupee,
  Camera,
  Upload,
  CheckCircle2,
  AlertCircle,
  Share2,
  RefreshCw,
  Gift,
  Eye,
  MessageCircle,
  ShoppingBag,
  Coins,
  Star,
  ShieldCheck,
  PackagePlus,
  Wallet,
  Globe,
  Sliders,
  KeyRound,
  Barcode,
  ExternalLink,
  HelpCircle,
  Check
} from 'lucide-react';

interface AIDoorAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCustomer?: CustomerAccount | null;
  onOpenShopping?: () => void;
  onOpenScratch?: () => void;
  onOpenAdmin?: () => void;
  onOpenBillToPoints?: () => void;
  onOpenGoogleReview?: () => void;
  onOpenStaffWorkspace?: () => void;
}

export type AIOptionType =
  | 'overview'
  | 'account_open'
  | 'staff_accounts'
  | 'admin_account'
  | 'scratch_card'
  | 'bill_to_points'
  | 'google_review'
  | 'ecommers';

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
  actionCard?:
    | 'account_form'
    | 'staff_portal'
    | 'admin_portal'
    | 'bill_scratch_form'
    | 'scratch_card_canvas'
    | 'bill_to_points_card'
    | 'google_review_card'
    | 'ecommers_card'
    | 'status_shared';
}

export const AIDoorAssistantModal: React.FC<AIDoorAssistantModalProps> = ({
  isOpen,
  onClose,
  initialCustomer,
  onOpenShopping,
  onOpenScratch,
  onOpenAdmin,
  onOpenBillToPoints,
  onOpenGoogleReview,
  onOpenStaffWorkspace
}) => {
  const [customer, setCustomer] = useState<CustomerAccount | null>(() => initialCustomer || getCurrentCustomer());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [textInput, setTextInput] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceAvailable, setVoiceAvailable] = useState(true);

  // Active AI Option
  const [activeOption, setActiveOption] = useState<AIOptionType>('overview');

  // Option 1: Customer Account Open State (Mobile Number & Password)
  const [accPhone, setAccPhone] = useState(customer?.whatsappNumber || '');
  const [accPassword, setAccPassword] = useState('');
  const [accName, setAccName] = useState(customer?.name || '');
  const [accError, setAccError] = useState<string | null>(null);
  const [accSuccess, setAccSuccess] = useState<string | null>(null);

  // Option 2: Staff Accounts State (Money Earn & Product Upload)
  const [staffSubTab, setStaffSubTab] = useState<'upload' | 'wallet'>('upload');
  const [staffProductName, setStaffProductName] = useState('');
  const [staffProductTamilName, setStaffProductTamilName] = useState('');
  const [staffMrp, setStaffMrp] = useState<number>(100);
  const [staffSellingPrice, setStaffSellingPrice] = useState<number>(85);
  const [staffStock, setStaffStock] = useState<number>(50);
  const [staffBarcode, setStaffBarcode] = useState('');
  const [staffCategory, setStaffCategory] = useState('Groceries & Staples');
  const [staffImage, setStaffImage] = useState<string | null>(null);
  const [staffImageNotice, setStaffImageNotice] = useState<string | null>(null);
  const [isPostingProduct, setIsPostingProduct] = useState(false);
  const [productPostSuccess, setProductPostSuccess] = useState<string | null>(null);
  const [staffWalletBalance, setStaffWalletBalance] = useState<number>(() => {
    return Number(localStorage.getItem('ss_staff_ai_wallet_balance') || '350');
  });

  // Option 3: Admin Account State (Password & App Details Directory)
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('ss_ai_admin_verified') === 'true';
  });
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);

  // Option 4: Scratch Card State
  const [billNumber, setBillNumber] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billImage, setBillImage] = useState<string | null>(null);
  const [billImageName, setBillImageName] = useState<string | null>(null);
  const [scratchFormError, setScratchFormError] = useState<string | null>(null);
  const [activePrize, setActivePrize] = useState<Prize | null>(null);
  const [activeRedeemed, setActiveRedeemed] = useState<RedeemedBill | null>(null);
  const [scratchPercent, setScratchPercent] = useState(0);
  const [isCanvasScratched, setIsCanvasScratched] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Canvas Refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const strokeCountRef = useRef<number>(0);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<any>(null);

  const scrollToBottom = () => {
    setTimeout(() => {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  };

  const addAiMessage = (text: string, actionCard?: ChatMessage['actionCard']) => {
    const newMsg: ChatMessage = {
      id: `ai_${Date.now()}_${Math.random()}`,
      sender: 'ai',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      actionCard
    };
    setMessages((prev) => [...prev, newMsg]);
    speakTamil(text);
    scrollToBottom();
  };

  const addUserMessage = (text: string) => {
    const newMsg: ChatMessage = {
      id: `usr_${Date.now()}_${Math.random()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages((prev) => [...prev, newMsg]);
    scrollToBottom();
  };

  // Tamil Speech Synthesizer
  const speakTamil = (text: string) => {
    if (isMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      setIsSpeaking(true);

      const cleanVoiceText = text
        .replace(/[*#_~`]/g, '')
        .replace(/[\u{1F300}-\u{1F9FF}]/gu, '')
        .trim();

      const utterance = new SpeechSynthesisUtterance(cleanVoiceText);
      utterance.lang = 'ta-IN';
      utterance.rate = 0.95;
      utterance.pitch = 1.15;

      const voices = window.speechSynthesis.getVoices();
      const tamilVoice = voices.find(
        (v) => v.lang.includes('ta') || v.name.toLowerCase().includes('tamil')
      );
      if (tamilVoice) {
        utterance.voice = tamilVoice;
      }

      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
    }
  };

  // Speech Recognition (Tamil ta-IN)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceAvailable(false);
      return;
    }

    try {
      const recognizer = new SpeechRecognition();
      recognizer.continuous = false;
      recognizer.interimResults = false;
      recognizer.lang = 'ta-IN';

      recognizer.onstart = () => {
        setIsListening(true);
        try {
          soundEffects.playNotificationChime();
        } catch {}
      };

      recognizer.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          handleUserQuery(transcript);
        }
      };

      recognizer.onerror = () => {
        setIsListening(false);
      };

      recognizer.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognizer;
    } catch {
      setVoiceAvailable(false);
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
    };
  }, []);

  // Close AI Tab on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const toggleListening = () => {
    if (!recognitionRef.current) return;
    if (isListening) {
      try {
        recognitionRef.current.stop();
      } catch {}
      setIsListening(false);
    } else {
      try {
        window.speechSynthesis?.cancel();
        setIsSpeaking(false);
        recognitionRef.current.start();
      } catch {
        setIsListening(false);
      }
    }
  };

  // Initial welcome greeting on modal open
  useEffect(() => {
    if (isOpen) {
      const activeCust = initialCustomer || getCurrentCustomer();
      setCustomer(activeCust);

      const custName = activeCust?.name?.trim() ? activeCust.name.split(' ')[0] : 'பாஸ்';
      const welcomeTamil = activeCust
        ? `வணக்கம் ${custName} பாஸ்! welcome to sssmart.in AI! நான் உங்கள் அனன்யா. மேலே உள்ள 7 AI ஆப்ஷன்களில் நீங்கள் எதை விரும்புகிறீர்களோ அதை தேர்ந்தெடுக்கலாம்!`
        : `வணக்கம் பாஸ்! welcome to sssmart.in AI! நான் உங்கள் அனன்யா. நீங்கள் என்ன உதவி கேட்டாலும் செய்வேன். மேலே உள்ள 7 AI ஆப்ஷன்களில் ஒன்றை தேர்ந்தெடுக்கவும் அல்லது பேசவும்!`;

      setMessages([
        {
          id: 'welcome_1',
          sender: 'ai',
          text: welcomeTamil,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      speakTamil(welcomeTamil);
    } else {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  }, [isOpen]);

  // Select one of the 7 core AI options
  const handleSelectOption = (option: AIOptionType) => {
    setActiveOption(option);
    try {
      soundEffects.playNotificationChime();
    } catch {}

    switch (option) {
      case 'account_open':
        addUserMessage('1. Account open (கணக்கு தொடங்கு)');
        addAiMessage(
          'பாஸ்! வாடிக்கையாளர் கணக்கு தொடங்க உங்கள் 10 இலக்க மொபைல் எண் மற்றும் பாஸ்வேர்ட் கொடுங்கள். நான் உடனே உங்கள் கணக்கை திறந்து விடுகிறேன்!',
          'account_form'
        );
        break;

      case 'staff_accounts':
        addUserMessage('2. Staff accounts (பணியாளர் கணக்கு)');
        addAiMessage(
          'வணக்கம் பணியாளர் தோழரே! Staff Accounts-ல் இரண்டு முக்கிய வசதிகள் உள்ளன: 1. Staff Money Earn (வாலட் வருமானம்) மற்றும் 2. Product Upload (தயாரிப்பு பதிவேற்றம்). தயாரிப்பு போட்டோ போட்டதும் AI தானாக பெயர் உருவாக்கும்!',
          'staff_portal'
        );
        break;

      case 'admin_account':
        addUserMessage('3. Admin account (நிர்வாகி கணக்கு)');
        if (isAdminAuthenticated) {
          addAiMessage(
            'வணக்கம் அட்மின் பாஸ்! நீங்கள் அங்கீகரிக்கப்பட்டுவிட்டீர்கள். ஆப்-ல் உள்ள அனைத்து ஆப்ஷன்களின் முழு விவரங்களும் இதோ. என்ன கேட்டாலும் உடனடியாக சொல்கிறேன்!',
            'admin_portal'
          );
        } else {
          addAiMessage(
            'பாஸ்! அட்மின் கணக்கை அணுக தயவுசெய்து உங்கள் அட்மின் பாஸ்வேர்டை உள்ளிடவும். பாஸ்வேர்ட் கொடுத்ததும் ஆப்-ன் முழு விவரங்களும் வந்துவிடும்!',
            'admin_portal'
          );
        }
        break;

      case 'scratch_card':
        addUserMessage('4. Scratch card (ஸ்கிராட்ச் கார்டு)');
        addAiMessage(
          '🎆 புத்தாண்டு ஸ்பெஷல் ஸ்கிராட்ச் கார்டு தயார்! உங்கள் பில் எண், தொகை மற்றும் பில் போட்டோவை கொடுங்கள். கார்டை ஸ்கிராட்ச் செய்து பரிசு வென்றதும் தானாக WhatsApp Status ரெடி ஆகிவிடும்!',
          'bill_scratch_form'
        );
        break;

      case 'bill_to_points':
        addUserMessage('5. Bill to points (பில் பாயிண்ட்ஸ்)');
        addAiMessage(
          '💰 பில் டு பாயிண்ட்ஸ் திட்டம்! SS Super Market பில்லின் போட்டோவை பதிவேற்றி உடனே வாலட் பாயிண்ட்ஸ் பெறுங்கள். 1000 பாயிண்ட்ஸ் = ₹100 நேரடி கேஷ்பேக்!',
          'bill_to_points_card'
        );
        break;

      case 'google_review':
        addUserMessage('6. Google review (கூகிள் விமர்சனம்)');
        addAiMessage(
          '⭐ கூகிள் ரிவியூ ஸ்பெஷல் ரிவார்ட்! SS Super Market-க்கு 5-Star ரிவியூ கொடுத்து 50 போனஸ் வாலட் பாயிண்ட்டுகளை உடனே பெற்றுக் கொள்ளுங்கள்!',
          'google_review_card'
        );
        break;

      case 'ecommers':
        addUserMessage('7. Ecommers (ஆன்லைன் ஷாப்பிங்)');
        addAiMessage(
          '🛒 SS Super Market ஆன்லைன் ஸ்டோர் sssmart.in-ல் உங்களை வரவேற்கிறோம்! மளிகைப் பொருட்களை கார்ட்டில் சேர்த்து 2 மணி நேரத்தில் வீட்டிற்கே டெலிவரி பெறுங்கள்.',
          'ecommers_card'
        );
        break;

      default:
        setActiveOption('overview');
    }
  };

  // Natural Language & Query Processor
  const handleUserQuery = (query: string) => {
    const raw = query.trim();
    if (!raw) return;
    addUserMessage(raw);
    setTextInput('');

    const lower = raw.toLowerCase();

    // 0. Direct close command: "close", "close nu", "ai close", or "மூடு" closes the AI tab immediately
    // Requirement: "Ai tab la close nu kodutha ai tab close aganum"
    if (
      lower === 'close' ||
      lower === 'மூடு' ||
      lower === 'close ai' ||
      lower === 'exit' ||
      lower === 'மூடுக' ||
      lower === 'close pannu' ||
      lower === 'close pannunga' ||
      lower.includes('close nu') ||
      lower.includes('close tab') ||
      lower.includes('tab close') ||
      lower.includes('ai close') ||
      lower === 'close!'
    ) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      onClose();
      return;
    }

    // Direct Admin Access prompt in chat without exposing credentials

    // 1. Direct Option Selections (exact numbers or names)
    if (lower === '1' || lower === 'account open' || lower === 'கணக்கு தொடங்கு') {
      handleSelectOption('account_open');
      return;
    }
    if (lower === '2' || lower === 'staff accounts' || lower === 'பணியாளர் கணக்கு') {
      handleSelectOption('staff_accounts');
      return;
    }
    if (lower === '3' || lower === 'admin account' || lower === 'நிர்வாகி கணக்கு') {
      handleSelectOption('admin_account');
      return;
    }
    if (lower === '4' || lower === 'scratch card' || lower === 'ஸ்கிராட்ச் கார்டு') {
      handleSelectOption('scratch_card');
      return;
    }
    if (lower === '5' || lower === 'bill to points' || lower === 'பில் பாயிண்ட்ஸ்') {
      handleSelectOption('bill_to_points');
      return;
    }
    if (lower === '6' || lower === 'google review' || lower === 'கூகிள் விமர்சனம்') {
      handleSelectOption('google_review');
      return;
    }
    if (lower === '7' || lower === 'ecommers' || lower === 'ecommerce' || lower === 'ஆன்லைன் ஷாப்பிங்') {
      handleSelectOption('ecommers');
      return;
    }

    // 2. Real Linked App Data Query Resolver
    // Requirement: "Ai la vara data's ellamaa ithuvaraa staff and user admin customers dats ellamaa link aganum Vera edhum thevailathaa data's add aga kudathuu"
    // "Old data's ellamaa ai la use aganum"
    const linkedResult = answerLinkedAIQuery(raw, isAdminAuthenticated);
    addAiMessage(linkedResult.answer, linkedResult.actionCard as any);
  };

  // Option 1: Fast Customer Account Open
  const handleAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAccError(null);
    setAccSuccess(null);

    const clean = accPhone.replace(/[^0-9]/g, '').slice(-10);
    if (clean.length !== 10) {
      setAccError('சரியான 10 இலக்க வாட்ஸ்அப் மொபைல் எண்ணை உள்ளிடவும்.');
      return;
    }
    if (!accPassword.trim() || accPassword.trim().length < 3) {
      setAccError('பாஸ்வேர்ட் குறைந்தபட்சம் 3 எழுத்துக்கள் இருக்க வேண்டும்.');
      return;
    }

    const created = createCustomerAccount(clean, accPassword.trim(), accName.trim() || `Customer ${clean.slice(-4)}`);
    if (created.success && created.account) {
      setCustomer(created.account);
      setCurrentCustomer(created.account);
      try {
        soundEffects.playNotificationChime();
      } catch {}
      setAccSuccess(`🎉 வாழ்த்துக்கள்! வாடிக்கையாளர் கணக்கு வெற்றிகரமாக திறக்கப்பட்டது!`);
      addAiMessage(
        `சூப்பர் பாஸ்! மொபைல் எண் ${clean} உடன் உங்கள் கணக்கு திறக்கப்பட்டது! இப்போது நீங்கள் ஸ்கிராட்ச் கார்டு மற்றும் ஆஃபர்களை உடனடியாக பயன்படுத்தலாம்.`
      );
    } else {
      const log = verifyCustomerLogin(clean, accPassword.trim());
      if (log.success && log.account) {
        setCustomer(log.account);
        setCurrentCustomer(log.account);
        try {
          soundEffects.playNotificationChime();
        } catch {}
        setAccSuccess(`🎉 வாழ்த்துக்கள்! வெற்றிகரமாக உள்நுழைந்துவிட்டீர்கள்!`);
        addAiMessage(
          `வணக்கம் ${log.account.name || 'பாஸ்'}! நீங்கள் வெற்றிகரமாக உள்நுழைந்துவிட்டீர்கள்!`
        );
      } else {
        setAccError(created.error || 'கணக்கு திறக்க முடியவில்லை. விவரங்களை சரிபார்க்கவும்.');
      }
    }
  };

  // Option 2: Staff Image Upload with AI Name Generation
  const handleStaffImageUpload = async (file: File) => {
    setStaffImageNotice('🤖 AI புகைப்படம் ஆய்வு செய்யப்பட்டு பெயர் உருவாக்கப்படுகிறது...');
    try {
      const compressed = await compressImageFile(file, 800, 0.75);
      setStaffImage(compressed.dataUrl);

      // Call AI Product Recognition Engine
      const ai = generateAIProductFromImage(file.name, compressed.dataUrl);
      setStaffProductName(ai.name);
      setStaffProductTamilName(ai.tamilName);
      setStaffCategory(ai.category);
      setStaffMrp(ai.mrp);
      setStaffSellingPrice(ai.sellingPrice);
      setStaffStock(ai.stock);
      setStaffBarcode(ai.barcode);

      setStaffImageNotice(
        `✨ AI தயாரிப்பு பெயர் உருவாக்கப்பட்டது: "${ai.name}" (${ai.tamilName})! MRP, விலை, இருப்பு & பார்கோடு சரிபார்த்து "Post Product" கிளிக் செய்யவும்.`
      );
      try {
        soundEffects.playNotificationChime();
      } catch {}
    } catch {
      setStaffImageNotice('புகைப்படம் பதிவேற்றப்பட்டது. தயாரிப்பு பெயரை உள்ளிடவும்.');
    }
  };

  // Option 2: Post Product by Staff
  const handlePostStaffProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffProductName.trim()) {
      alert('தயவுசெய்து தயாரிப்பு பெயரை உள்ளிடவும்.');
      return;
    }

    setIsPostingProduct(true);
    setProductPostSuccess(null);

    try {
      const mockStaffUser: AdminUser = getCurrentAdminUser() || {
        id: 'staff-ai-1',
        username: 'staff_ai',
        password: 'staffpassword123',
        phone: customer?.whatsappNumber || '7299399199',
        fullName: 'Staff Team Member',
        role: 'billing_staff',
        status: 'active',
        permissions: ['ecommerce', 'pos', 'tasks'],
        createdAt: new Date().toISOString()
      };

      submitStaffProductUpload(mockStaffUser, {
        name: staffProductName.trim(),
        tamilName: staffProductTamilName.trim() || staffProductName.trim(),
        category: staffCategory,
        brand: 'SS Super Market',
        mrp: Number(staffMrp) || 100,
        sellingPrice: Number(staffSellingPrice) || 85,
        unit: '1 Pack',
        netWeight: '1 Pack',
        stock: Number(staffStock) || 50,
        offersDetails: 'Special Offer',
        barcode: staffBarcode.trim() || `890${Math.floor(100000000 + Math.random() * 900000000)}`,
        imageUrl: staffImage || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80',
        description: `${staffProductName} - Fresh grocery at SS Super Market.`
      });

      // Credit staff wallet: Rule: 1 product upload = ₹2 only! 150 products upload in 1 day = ₹50 bonus
      // Requirement: "task to one product to 2 Rs only 150 product upload panitaa 50rs bonus one day ku"
      const newBalance = staffWalletBalance + 2;
      setStaffWalletBalance(newBalance);
      localStorage.setItem('ss_staff_ai_wallet_balance', String(newBalance));

      confetti({ particleCount: 40, spread: 60, origin: { y: 0.6 } });
      try {
        soundEffects.playNotificationChime();
      } catch {}

      setProductPostSuccess(`✅ தயாரிப்பு "${staffProductName}" வெற்றிகரமாக ஸ்டோரில் போஸ்ட் செய்யப்பட்டது! உங்கள் வாலட்டில் ₹2 சேர்க்கப்பட்டது! (விதிமுறை: 1 தயாரிப்பு = ₹2 மட்டும் | 150 தயாரிப்புகள் = ₹50 போனஸ்).`);
      addAiMessage(
        `வெற்றிகரமாக போஸ்ட் செய்யப்பட்டது தோழரே! "${staffProductName}" ஆன்லைன் ஸ்டோர் sssmart.in-ல் உடனே சேர்க்கப்பட்டது. உங்கள் வாலட்டில் ₹2 சேர்க்கப்பட்டு புதிய இருப்பு ₹${newBalance}! (ஒரு நாளில் 150 பொருட்கள் பதிவேற்றினால் ₹50 போனஸ் கிடைக்கும்).`
      );
    } catch (err) {
      alert('தயாரிப்பு பதிவேற்றத்தில் பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.');
    } finally {
      setIsPostingProduct(false);
    }
  };

  // Option 3: Admin Password Verification (verified securely via backend)
  const handleAdminVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminAuthError(null);

    const input = adminPasswordInput.trim();
    if (!input) {
      setAdminAuthError('தயவுசெய்து அட்மின் கடவுச்சொல்லை உள்ளிடவும்.');
      return;
    }

    const res = await authenticateStaffCloud('admin', input);
    if (res.success && res.user && (res.user.isSuperAdmin || res.user.role === 'super_admin')) {
      setIsAdminAuthenticated(true);
      localStorage.setItem('ss_ai_admin_verified', 'true');
      try {
        soundEffects.playNotificationChime();
      } catch {}
      addAiMessage(
        '👑 அட்மின் பாஸ்வேர்ட் சரிபார்க்கப்பட்டது! வணக்கம் Master Admin! ஆப்-ல் உள்ள அனைத்து ஆப்ஷன்களின் விவரங்களும் இப்போது அணுகலாம்.',
        'admin_portal'
      );
    } else {
      setAdminAuthError('தவறான அட்மின் பாஸ்வேர்ட்! சரியான நிர்வாகி கடவுச்சொல்லை உள்ளிடவும்.');
    }
  };

  // Option 4: Generate Scratch Card
  const handleGenerateScratchCard = async (e: React.FormEvent) => {
    e.preventDefault();
    setScratchFormError(null);

    const cleanBill = billNumber.trim().toUpperCase();
    const numAmount = parseFloat(billAmount);

    if (!cleanBill || cleanBill.length < 2) {
      setScratchFormError('தயவுசெய்து சரியான பில் எண்ணை உள்ளிடவும்.');
      return;
    }
    if (isNaN(numAmount) || numAmount < 99) {
      setScratchFormError('மெகா பரிசு வெல்ல குறைந்தபட்ச பில் தொகை ₹99 ஆக இருக்க வேண்டும்.');
      return;
    }
    if (isBillAlreadyRedeemed(cleanBill)) {
      setScratchFormError(`பில் #${cleanBill} ஏற்கனவே பயன்படுத்தப்பட்டுவிட்டது! ஒரு பில் ஒரு முறை மட்டுமே.`);
      return;
    }

    const currentPhone = customer?.whatsappNumber || '7299399199';
    const limitCheck = await verifyScratchAttemptAllowed(currentPhone, cleanBill);
    if (!limitCheck.allowed) {
      setScratchFormError(limitCheck.error || 'இன்றைய தினசரி ஸ்கிராட்ச் வரம்பு முடிந்துவிட்டது.');
      return;
    }

    const prize = getRandomPrizeForAmount(numAmount);
    setActivePrize(prize);
    setIsCanvasScratched(false);
    setScratchPercent(0);
    strokeCountRef.current = 0;
    lastPointRef.current = null;

    recordScratchAttempt({
      identifier: currentPhone,
      billNumber: cleanBill,
      billAmount: numAmount,
      prizeId: prize.id
    }).catch(() => {});

    addAiMessage(
      `பாஸ்! பில் #${cleanBill} (தொகை: ₹${numAmount}) கார்டு தயாராகிவிட்டது! கார்டை விரலால் தேய்த்து பரிசை பாருங்கள்!`,
      'scratch_card_canvas'
    );
  };

  // Scratch Foil Canvas Handlers
  const initScratchCanvas = (canvas: HTMLCanvasElement | null) => {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#B45309');
    grad.addColorStop(0.3, '#F59E0B');
    grad.addColorStop(0.5, '#FDE68A');
    grad.addColorStop(0.8, '#D97706');
    grad.addColorStop(1, '#92400E');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🎆 SS SUPER MARKET 🎆', canvas.width / 2, 80);
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('NEW YEAR OFFER SCRATCH & WIN', canvas.width / 2, 110);
    ctx.font = 'normal 12px sans-serif';
    ctx.fillText('விரலால் தேய்த்து பரிசை வெல்லுங்கள்', canvas.width / 2, 150);
    ctx.restore();
  };

  useEffect(() => {
    if (activePrize && canvasRef.current) {
      initScratchCanvas(canvasRef.current);
    }
  }, [activePrize]);

  const scratchAtPoint = (x: number, y: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 32, 0, Math.PI * 2);
    ctx.fill();

    strokeCountRef.current += 1;
    if (strokeCountRef.current % 4 === 0) {
      calculateScratchPercentage();
    }
  };

  const calculateScratchPercentage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;
      let transparent = 0;
      const total = data.length / 4;
      for (let i = 3; i < data.length; i += 16) {
        if (data[i] < 128) transparent++;
      }
      const pct = Math.min(100, Math.round((transparent / (total / 4)) * 100));
      setScratchPercent(pct);
      if (pct > 40 && !isCanvasScratched) {
        handleFullReveal();
      }
    } catch {}
  };

  const handleFullReveal = () => {
    if (isCanvasScratched) return;
    setIsCanvasScratched(true);
    setScratchPercent(100);

    confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } });
    try {
      soundEffects.playConfettiFanfare();
    } catch {}

    const cleanBill = billNumber.trim().toUpperCase();
    const numAmount = parseFloat(billAmount);
    const redeemedRecord: RedeemedBill = {
      billNumber: cleanBill,
      billAmount: numAmount,
      redeemedAt: new Date().toISOString(),
      prize: activePrize!,
      claimed: false,
      customerPhone: customer?.whatsappNumber || '7299399199',
      customerName: customer?.name || 'Customer'
    };

    saveRedeemedBill(redeemedRecord);
    setActiveRedeemed(redeemedRecord);

    if (activePrize?.pointsReward && customer?.whatsappNumber) {
      loadPointsToWallet(customer.whatsappNumber, activePrize.pointsReward, `Scratch Prize: +${activePrize.pointsReward} SS Coins`);
    }

    addAiMessage(
      `🎉 வாழ்த்துக்கள் பாஸ்! நீங்கள் *${activePrize?.name}* வென்றுள்ளீர்கள்! பரிசை உறுதிப்படுத்த வாட்ஸ்அப் ஸ்டேட்டஸ் தயார் செய்யப்பட்டது!`
    );

    // Auto-trigger WhatsApp status with prize info & referral link
    setTimeout(() => {
      handleAutoWhatsAppStatus(redeemedRecord);
    }, 1200);
  };

  const handleAutoWhatsAppStatus = async (bill: RedeemedBill) => {
    setStatusMessage('📲 வாட்ஸ்அப் ஸ்டேட்டஸ் தயாராகிறது...');
    try {
      const res = await shareWinningCardToWhatsAppStatus(bill, bill.customerPhone);
      if (res.success) {
        setStatusMessage('✅ வாட்ஸ்அப் ஸ்டேட்டஸ் வெற்றிகரமாக இணைக்கப்பட்டது!');
      } else {
        setStatusMessage('ℹ️ ஸ்டேட்டஸ் உரை தயார். WhatsApp-ல் பகிரவும்.');
      }
    } catch {
      setStatusMessage('ஸ்டேட்டஸ் தயார் செய்யப்பட்டுள்ளது.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
          }
          onClose();
        }
      }}
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-fadeIn select-none text-slate-100"
    >
      <div className="relative w-full max-w-3xl bg-black border-2 border-pink-500/80 rounded-3xl sm:rounded-[2.5rem] shadow-[0_0_50px_rgba(236,72,153,0.35)] overflow-hidden flex flex-col h-[94vh] max-h-[860px] my-auto animate-scaleUp">
        {/* TOP HEADER: Branding, sssmart.in & Voice controls */}
        <div className="bg-gradient-to-r from-pink-900 via-stone-950 to-pink-950 p-4 sm:p-5 border-b-2 border-pink-500/50 flex items-center justify-between text-white shrink-0 shadow-lg gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <SSLogo size="xs" className="p-1 bg-white rounded-xl border border-pink-300 shadow-xs shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                <h2 className="text-sm sm:text-base font-black tracking-wide bg-gradient-to-r from-pink-300 via-rose-200 to-amber-200 bg-clip-text text-transparent truncate">
                  welcome to sssmart.in AI
                </h2>
                <a
                  href="https://sssmart.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 text-[10px] font-mono border border-pink-500/40 hover:bg-pink-500/30 transition-colors shrink-0"
                >
                  <Globe className="w-3 h-3 text-pink-400" />
                  <span>sssmart.in</span>
                </a>
              </div>
              <p className="text-[11px] text-pink-200/90 font-medium truncate">
                அனன்யா • நேரடி தமிழ் வாய்ஸ் அசிஸ்டண்ட் &amp; ஆப் மேனேஜர்
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                const next = !isMuted;
                setIsMuted(next);
                if (next && typeof window !== 'undefined') {
                  window.speechSynthesis?.cancel();
                  setIsSpeaking(false);
                }
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-pink-300 transition-colors cursor-pointer"
              title={isMuted ? 'Unmute Tamil voice' : 'Mute voice'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                }
                onClose();
              }}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 active:scale-95 text-white font-black text-xs flex items-center gap-1.5 shadow-md shadow-rose-900/40 border border-rose-400 cursor-pointer transition-all"
              title="Close AI Tab & Return to Main Screen"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
              <span>Close (மூடுக)</span>
            </button>
          </div>
        </div>

        {/* WHATSAPP HELPLINE STRIP FOR OFFER UPDATES */}
        <div className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 text-white text-xs font-bold flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-emerald-200 shrink-0" />
            <span className="text-[11px] sm:text-xs">
              WhatsApp for Offer Updates: <strong>72993 99199</strong>
            </span>
          </div>
          <a
            href="https://wa.me/917299399199?text=Hi%20SS%20Super%20Market,%20please%20send%20me%20daily%20special%20offers%20and%20scratch%20updates!"
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-0.5 rounded-lg bg-white text-emerald-800 text-[10px] font-black shrink-0 transition-colors shadow-2xs hover:bg-emerald-50"
          >
            Chat: 7299399199
          </a>
        </div>

        {/* THE 7 EXACT CORE AI OPTIONS BUTTONS BAR */}
        <div className="p-2.5 bg-stone-900 border-b border-pink-500/30 shrink-0 overflow-x-auto flex items-center gap-1.5 no-scrollbar">
          <button
            type="button"
            onClick={() => handleSelectOption('account_open')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
              activeOption === 'account_open'
                ? 'bg-gradient-to-r from-pink-500 to-rose-600 text-white shadow-md shadow-pink-500/30'
                : 'bg-stone-800 text-pink-200 hover:bg-stone-700 border border-pink-500/20'
            }`}
          >
            <User className="w-3.5 h-3.5 text-pink-400" />
            <span>1. Account open</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectOption('staff_accounts')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
              activeOption === 'staff_accounts'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/30'
                : 'bg-stone-800 text-emerald-200 hover:bg-stone-700 border border-emerald-500/20'
            }`}
          >
            <PackagePlus className="w-3.5 h-3.5 text-emerald-400" />
            <span>2. Staff accounts</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectOption('admin_account')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
              activeOption === 'admin_account'
                ? 'bg-gradient-to-r from-purple-500 to-indigo-600 text-white shadow-md shadow-purple-500/30'
                : 'bg-stone-800 text-purple-200 hover:bg-stone-700 border border-purple-500/20'
            }`}
          >
            <Lock className="w-3.5 h-3.5 text-purple-400" />
            <span>3. Admin account</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectOption('scratch_card')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
              activeOption === 'scratch_card'
                ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 shadow-md shadow-amber-500/30 font-black'
                : 'bg-stone-800 text-amber-200 hover:bg-stone-700 border border-amber-500/20'
            }`}
          >
            <Ticket className="w-3.5 h-3.5 text-amber-400" />
            <span>4. Scratch card</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectOption('bill_to_points')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
              activeOption === 'bill_to_points'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/30'
                : 'bg-stone-800 text-cyan-200 hover:bg-stone-700 border border-cyan-500/20'
            }`}
          >
            <Coins className="w-3.5 h-3.5 text-cyan-400" />
            <span>5. Bill to points</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectOption('google_review')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
              activeOption === 'google_review'
                ? 'bg-gradient-to-r from-yellow-500 to-amber-600 text-slate-950 shadow-md shadow-yellow-500/30'
                : 'bg-stone-800 text-yellow-200 hover:bg-stone-700 border border-yellow-500/20'
            }`}
          >
            <Star className="w-3.5 h-3.5 text-yellow-400" />
            <span>6. Google review</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectOption('ecommers')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
              activeOption === 'ecommers'
                ? 'bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/30'
                : 'bg-stone-800 text-rose-200 hover:bg-stone-700 border border-rose-500/20'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 text-rose-400" />
            <span>7. Ecommers</span>
          </button>

          {/* Dedicated Close Button in the Options Bar */}
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel();
              }
              onClose();
            }}
            className="px-3.5 py-1.5 rounded-xl text-xs font-black bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white flex items-center gap-1.5 shrink-0 shadow-md cursor-pointer ml-auto border border-rose-400/60 active:scale-95 transition-all"
            title="Close AI Tab (மூடுக) and Return to Main Screen"
          >
            <X className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Close (மூடு)</span>
          </button>
        </div>

        {/* CHAT MESSAGES & INTERACTIVE OPTION CARDS */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-stone-950/95 scroll-smooth">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} animate-fadeIn`}
            >
              <div
                className={`max-w-[90%] sm:max-w-[80%] rounded-3xl p-3.5 sm:p-4 text-xs sm:text-sm font-medium shadow-md leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white rounded-br-xs'
                    : 'bg-stone-900 border border-pink-500/40 text-pink-50 rounded-bl-xs shadow-pink-500/10'
                }`}
              >
                {msg.sender === 'ai' && (
                  <div className="flex items-center gap-1.5 text-[10px] text-pink-400 font-bold uppercase tracking-wider mb-1">
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    <span>Ananya AI</span>
                  </div>
                )}
                <p className="whitespace-pre-wrap">{msg.text}</p>
                <span className="block text-[9px] text-stone-400 text-right mt-1 font-mono">
                  {msg.timestamp}
                </span>
              </div>

              {/* CARD 1: ACCOUNT OPEN (Customer: Mobile Number & Password) */}
              {msg.actionCard === 'account_form' && (
                <div className="w-full max-w-md mt-3 p-4 sm:p-5 rounded-2xl bg-stone-900 border-2 border-pink-500/70 shadow-2xl text-left animate-scaleIn">
                  <div className="flex items-center justify-between pb-2 mb-3 border-b border-pink-500/30">
                    <div className="flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-pink-400" />
                      <span className="text-xs font-black text-pink-300 uppercase tracking-wide">
                        1. Account Open (Customer Login / Signup)
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-500/40">
                      Mobile + Password
                    </span>
                  </div>

                  <form onSubmit={handleAccountSubmit} className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        1. Mobile Number (வாட்ஸ்அப் எண்) *
                      </label>
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        value={accPhone}
                        onChange={(e) => setAccPhone(e.target.value)}
                        placeholder="10-digit Mobile Number"
                        className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-xs font-mono font-bold text-white focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        2. Password (ரகசிய பாஸ்வேர்ட்) *
                      </label>
                      <input
                        type="password"
                        required
                        value={accPassword}
                        onChange={(e) => setAccPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        3. Your Name (பெயர் - Optional)
                      </label>
                      <input
                        type="text"
                        value={accName}
                        onChange={(e) => setAccName(e.target.value)}
                        placeholder="e.g. Ramesh"
                        className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    {accError && <p className="text-[11px] text-rose-400 font-bold">{accError}</p>}
                    {accSuccess && <p className="text-[11px] text-emerald-400 font-bold">{accSuccess}</p>}

                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-black text-xs shadow-md shadow-pink-600/30 transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Account Open / Login (கணக்கு திறக்க)</span>
                    </button>
                  </form>
                </div>
              )}

              {/* CARD 2: STAFF ACCOUNTS (1. Staff Money Earn, 2. Product Upload) */}
              {msg.actionCard === 'staff_portal' && (
                <div className="w-full max-w-lg mt-3 p-4 sm:p-5 rounded-2xl bg-stone-900 border-2 border-emerald-500/70 shadow-2xl text-left animate-scaleIn">
                  <div className="flex items-center justify-between pb-2 mb-3 border-b border-emerald-500/30">
                    <div className="flex items-center gap-2">
                      <PackagePlus className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs font-black text-emerald-300 uppercase tracking-wide">
                        2. Staff Accounts Hub
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-300 bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-500/30">
                      Approved Staff
                    </span>
                  </div>

                  {/* Toggle between 1. Product Upload & 2. Staff Money Earn */}
                  <div className="grid grid-cols-2 gap-2 p-1 bg-stone-950 rounded-xl border border-stone-800 mb-4 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setStaffSubTab('upload')}
                      className={`py-2 px-3 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        staffSubTab === 'upload'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-stone-400 hover:text-white'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Product Upload (AI)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStaffSubTab('wallet')}
                      className={`py-2 px-3 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        staffSubTab === 'wallet'
                          ? 'bg-amber-500 text-slate-950 shadow-xs'
                          : 'text-stone-400 hover:text-white'
                      }`}
                    >
                      <Wallet className="w-3.5 h-3.5" />
                      <span>Staff Money Earn</span>
                    </button>
                  </div>

                  {staffSubTab === 'upload' ? (
                    /* PRODUCT UPLOAD SUB-TAB: Image upload -> AI Name generate -> MRP/Price/Stock/Barcode -> Post */
                    <form onSubmit={handlePostStaffProduct} className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center justify-between">
                          <span>1. Image Upload (போட்டோ அப்லோட்) *</span>
                          <span className="text-[10px] text-emerald-400">AI Auto-Detects Name</span>
                        </label>

                        <div
                          onClick={() => document.getElementById('ai-staff-product-file')?.click()}
                          className="border-2 border-dashed border-emerald-500/50 hover:border-emerald-400 rounded-xl p-3 bg-stone-950/80 flex items-center gap-3 cursor-pointer transition-colors"
                        >
                          <input
                            type="file"
                            id="ai-staff-product-file"
                            accept="image/*"
                            capture="environment"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                handleStaffImageUpload(e.target.files[0]);
                              }
                            }}
                            className="hidden"
                          />
                          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                            <Camera className="w-5 h-5" />
                          </div>
                          <div className="flex-1 truncate">
                            <p className="text-xs font-bold text-slate-200">
                              Click to select product image (Camera / Gallery)
                            </p>
                            <p className="text-[10px] text-stone-400">
                              Image upload ஆனதும் AI தானாக தயாரிப்பு பெயர் உருவாக்கும்
                            </p>
                          </div>
                        </div>

                        {staffImageNotice && (
                          <p className="text-[11px] text-emerald-400 font-bold mt-1.5 animate-fadeIn">
                            {staffImageNotice}
                          </p>
                        )}

                        {staffImage && (
                          <div className="mt-2 w-full h-24 rounded-xl overflow-hidden border border-emerald-500/40 relative">
                            <img src={staffImage} alt="Product preview" className="w-full h-full object-cover" />
                            <span className="absolute top-1 right-1 px-2 py-0.5 rounded-full bg-emerald-950/90 text-emerald-400 text-[10px] font-bold border border-emerald-500/40">
                              ✓ AI Recognized
                            </span>
                          </div>
                        )}
                      </div>

                      {/* AI Generated Product Name */}
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                          Product Name (AI Generated / தயாரிப்பு பெயர்)
                        </label>
                        <input
                          type="text"
                          required
                          value={staffProductName}
                          onChange={(e) => setStaffProductName(e.target.value)}
                          placeholder="AI generates on photo upload (e.g. Aashirvaad Atta 5kg)"
                          className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-emerald-400"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-300 mb-1">
                            MRP (₹)
                          </label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={staffMrp}
                            onChange={(e) => setStaffMrp(Number(e.target.value))}
                            className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-400"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-300 mb-1">
                            Offer Price (விற்பனை விலை ₹)
                          </label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={staffSellingPrice}
                            onChange={(e) => setStaffSellingPrice(Number(e.target.value))}
                            className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-400"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-300 mb-1">
                            Stock Qty (இருப்பு)
                          </label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={staffStock}
                            onChange={(e) => setStaffStock(Number(e.target.value))}
                            className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-400"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-300 mb-1">
                            Bar Code (பார்கோடு)
                          </label>
                          <input
                            type="text"
                            value={staffBarcode}
                            onChange={(e) => setStaffBarcode(e.target.value)}
                            placeholder="890..."
                            className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-400"
                          />
                        </div>
                      </div>

                      {productPostSuccess && (
                        <p className="text-[11px] text-emerald-400 font-bold animate-fadeIn">
                          {productPostSuccess}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={isPostingProduct}
                        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black text-xs shadow-md shadow-emerald-500/30 transition-all cursor-pointer flex items-center justify-center gap-2"
                      >
                        <PackagePlus className="w-4 h-4" />
                        <span>{isPostingProduct ? 'பதிவேற்றப்படுகிறது...' : 'Upload & Post Product (போஸ்ட் செய்க) →'}</span>
                      </button>
                    </form>
                  ) : (
                    /* STAFF MONEY EARN SUB-TAB */
                    <div className="space-y-3">
                      {/* REAL LINKED STAFF DATA & EARNINGS ACCORDING TO USER'S RULES:
                          - 1 product upload = ₹2 only
                          - 150 products in one day = ₹50 bonus
                          - Staff user and password kept completely intact
                      */}
                      <div className="p-4 rounded-xl bg-gradient-to-br from-amber-500/20 via-stone-950 to-stone-900 border border-amber-500/40 text-center">
                        <span className="text-[10px] text-amber-300 uppercase font-black tracking-wider block">
                          Staff Wallet & Task Earnings (பணியாளர் வருமானம்)
                        </span>
                        <div className="text-3xl font-black text-amber-300 my-1 font-mono">
                          ₹{staffWalletBalance.toLocaleString()}
                        </div>
                        <p className="text-[11px] text-amber-200/90 font-medium">
                          விதிமுறை: <strong>1 தயாரிப்பு பதிவேற்றம் = ₹2 மட்டும்</strong> | <strong>150 தயாரிப்புகள் = ₹50 போனஸ் (1 நாள்)</strong>
                        </p>
                      </div>

                      {/* Real Staff Accounts List with Usernames, Passwords & Earnings */}
                      <div className="bg-stone-950 p-3 rounded-xl border border-stone-800 space-y-2 text-xs">
                        <div className="flex items-center justify-between pb-1 border-b border-stone-800 text-[10px] text-stone-400 uppercase font-black tracking-wider">
                          <span>Staff User &amp; Credentials</span>
                          <span>Uploads / Earnings</span>
                        </div>
                        {getLinkedAppData().staff.staffList.map((st) => (
                          <div key={st.id} className="p-2 rounded-lg bg-stone-900/80 border border-stone-800/80 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-white text-[11px]">{st.fullName}</span>
                              <span className="font-mono font-black text-emerald-400">₹{st.totalEarned}</span>
                            </div>
                            <div className="flex items-center justify-between text-[10px] text-stone-400 font-mono">
                              <span>User: <strong className="text-pink-300">{st.username}</strong> | Pass: <strong className="text-amber-300">{st.password}</strong></span>
                              <span>{st.totalApproved} prods × ₹2 {st.milestoneBonus > 0 ? `+ ₹${st.milestoneBonus}` : ''}</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {onOpenStaffWorkspace && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenStaffWorkspace();
                          }}
                          className="w-full py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-white font-bold text-xs border border-stone-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open Full Staff Workspace &amp; Salary Tab</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* CARD 3: ADMIN ACCOUNT (Password Check & Full Options Directory) */}
              {msg.actionCard === 'admin_portal' && (
                <div className="w-full max-w-lg mt-3 p-4 sm:p-5 rounded-2xl bg-stone-900 border-2 border-purple-500/70 shadow-2xl text-left animate-scaleIn">
                  <div className="flex items-center justify-between pb-2 mb-3 border-b border-purple-500/30">
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4 text-purple-400" />
                      <span className="text-xs font-black text-purple-300 uppercase tracking-wide">
                        3. Admin Account &amp; Complete App Options Directory
                      </span>
                    </div>
                    {isAdminAuthenticated && (
                      <span className="text-[10px] font-black text-purple-300 bg-purple-950 px-2 py-0.5 rounded-full border border-purple-500/40">
                        👑 Verified Admin
                      </span>
                    )}
                  </div>

                  {!isAdminAuthenticated ? (
                    /* Admin Password Form */
                    <form onSubmit={handleAdminVerify} className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">
                          Admin Password (நிர்வாகி பாஸ்வேர்ட் உள்ளிடவும்) *
                        </label>
                        <input
                          type="password"
                          required
                          value={adminPasswordInput}
                          onChange={(e) => setAdminPasswordInput(e.target.value)}
                          placeholder="Enter Admin Password"
                          className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-purple-400"
                        />
                        <p className="text-[10px] text-stone-400 mt-1">
                          Admin password kodutha admin la ethu kettalum solanum app la enna enna options full details ketaudanaa varanum.
                        </p>
                      </div>

                      {adminAuthError && (
                        <p className="text-[11px] text-rose-400 font-bold">{adminAuthError}</p>
                      )}

                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-xs shadow-md shadow-purple-600/30 transition-all cursor-pointer flex items-center justify-center gap-2"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Verify Admin Password (உள்நுழைக) →</span>
                      </button>
                    </form>
                  ) : (
                    /* FULL APP OPTIONS DIRECTORY (app la enna enna options full details) */
                    <div className="space-y-3">
                      <div className="p-3 bg-purple-950/40 rounded-xl border border-purple-500/30 text-xs">
                        <strong className="text-purple-300 block mb-1">
                          👑 AI Admin Intelligence Active:
                        </strong>
                        <p className="text-slate-300 text-[11px] leading-relaxed">
                          நீங்கள் என்ன கேட்டாலும் (விற்பனை, ஸ்கிராட்ச் விதிகள், ஊழியர் விவரங்கள், ஆஃபர்கள்) AI உடனடியாக முழு விவரங்களை வழங்கும்!
                        </p>
                      </div>

                      <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                        <div className="p-2.5 bg-stone-950 rounded-xl border border-stone-800 text-xs">
                          <strong className="text-amber-400 block font-bold">1. Scratch &amp; Win Engine:</strong>
                          <span className="text-[11px] text-slate-400">
                            1 பில் = 1 ஸ்கிராட்ச் கார்டு • ₹99+ மளிகை பில்களுக்கு மட்டும் • தங்கம், ரொக்கம் &amp; பரிசு பொருட்கள் • Daily limit: 3/day.
                          </span>
                        </div>

                        <div className="p-2.5 bg-stone-950 rounded-xl border border-stone-800 text-xs">
                          <strong className="text-rose-400 block font-bold">2. New Year Mega Offer:</strong>
                          <span className="text-[11px] text-slate-400">
                            மெகா புத்தாண்டு பரிசு கார்டுகள், WhatsApp Referral Link தானாக பகிர்வு • sssmart.in ஆன்லைன் ஸ்டோர் விளம்பரம்.
                          </span>
                        </div>

                        <div className="p-2.5 bg-stone-950 rounded-xl border border-stone-800 text-xs">
                          <strong className="text-indigo-400 block font-bold">3. Push Notifications Hub:</strong>
                          <span className="text-[11px] text-slate-400">
                            சிறப்பு சலுகைகள் (Special Offers), வரவிருக்கும் விளம்பரங்கள் (Upcoming Promotions), புதிய பரிசுகள் (Newly Available Rewards).
                          </span>
                        </div>

                        <div className="p-2.5 bg-stone-950 rounded-xl border border-stone-800 text-xs">
                          <strong className="text-emerald-400 block font-bold">4. WhatsApp Offer Updates:</strong>
                          <span className="text-[11px] text-slate-400">
                            அதிகாரப்பூர்வ WhatsApp எண்: <strong>72993 99199</strong> • நேரடி ஆஃபர் மெசேஜ்கள் &amp; வவுச்சர் சரிபார்ப்பு.
                          </span>
                        </div>

                        <div className="p-2.5 bg-stone-950 rounded-xl border border-stone-800 text-xs">
                          <strong className="text-cyan-400 block font-bold">5. Online Store (sssmart.in):</strong>
                          <span className="text-[11px] text-slate-400">
                            லைவ் தயாரிப்பு அட்டவணை, மளிகை கார்ட், Cash on Delivery / UPI &amp; 2 மணி நேர எக்ஸ்பிரஸ் டெலிவரி.
                          </span>
                        </div>

                        <div className="p-2.5 bg-stone-950 rounded-xl border border-stone-800 text-xs">
                          <strong className="text-pink-400 block font-bold">6. Staff Workspace &amp; Tasks:</strong>
                          <span className="text-[11px] text-slate-400">
                            AI தயாரிப்பு பதிவேற்றம் • 1 தயாரிப்புக்கு ₹2 மட்டும் (ஒரு நாளில் 150 தயாரிப்புகள் பதிவேற்றினால் ₹50 போனஸ்) • POS பில்லிங் கவுண்டர் • ஊதிய கணக்கீடு.
                          </span>
                        </div>
                      </div>

                      {onOpenAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenAdmin();
                          }}
                          className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>முழு Admin Panel திறக்க (Open Full Admin Console)</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* CARD 4: BILL SCRATCH FORM */}
              {msg.actionCard === 'bill_scratch_form' && (
                <div className="w-full max-w-md mt-3 p-4 sm:p-5 rounded-2xl bg-stone-900 border-2 border-amber-500/70 shadow-2xl text-left animate-scaleIn">
                  <div className="flex items-center gap-2 mb-3 pb-2 border-b border-amber-500/30">
                    <Receipt className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-black text-amber-300 uppercase tracking-wide">
                      4. New Year Offer Scratch Card Entry
                    </span>
                  </div>

                  <form onSubmit={handleGenerateScratchCard} className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        1. Bill Number (பில் எண்) *
                      </label>
                      <input
                        type="text"
                        required
                        value={billNumber}
                        onChange={(e) => setBillNumber(e.target.value.toUpperCase())}
                        placeholder="e.g. 7892 or SS-7892"
                        className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-xs font-mono font-bold text-white focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        2. Total Bill Amount (பில் தொகை ₹) *
                      </label>
                      <input
                        type="number"
                        required
                        min={99}
                        value={billAmount}
                        onChange={(e) => setBillAmount(e.target.value)}
                        placeholder="குறைந்தது ₹99 (e.g. 450)"
                        className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-xs font-mono font-bold text-white focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    {scratchFormError && (
                      <p className="text-[11px] text-rose-400 font-bold">{scratchFormError}</p>
                    )}

                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-rose-500 to-pink-600 hover:from-amber-600 hover:to-pink-700 text-white font-black text-xs shadow-md shadow-amber-600/30 transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Ticket className="w-4 h-4" />
                      <span>Generate Scratch Card (கார்டை திறக்க) →</span>
                    </button>
                  </form>
                </div>
              )}

              {/* CARD 4: SCRATCH CANVAS FOIL */}
              {msg.actionCard === 'scratch_card_canvas' && activePrize && (
                <div className="w-full max-w-md mt-3 p-4 rounded-3xl bg-black border-2 border-amber-400/80 shadow-2xl flex flex-col items-center space-y-3 animate-scaleIn">
                  <div className="w-full flex items-center justify-between text-xs text-amber-200 px-2 pb-1 border-b border-stone-800">
                    <span className="font-mono font-bold">Bill #{billNumber}</span>
                    <span className="font-black text-pink-400">₹{parseFloat(billAmount).toFixed(2)}</span>
                  </div>

                  <div className="relative w-full h-72 rounded-2xl overflow-hidden border-2 border-amber-400 bg-stone-950 select-none">
                    <div className="absolute inset-0 z-0 pointer-events-none select-none">
                      <VinayagarGiftReveal
                        prize={activePrize}
                        billNumber={billNumber}
                        isRevealed={isCanvasScratched}
                        variant="scratch"
                      />
                    </div>

                    <canvas
                      ref={canvasRef}
                      width={400}
                      height={300}
                      onPointerDown={(e) => {
                        setIsDrawing(true);
                        const rect = e.currentTarget.getBoundingClientRect();
                        scratchAtPoint(e.clientX - rect.left, e.clientY - rect.top);
                      }}
                      onPointerMove={(e) => {
                        if (!isDrawing) return;
                        const rect = e.currentTarget.getBoundingClientRect();
                        scratchAtPoint(e.clientX - rect.left, e.clientY - rect.top);
                      }}
                      onPointerUp={() => setIsDrawing(false)}
                      className={`absolute inset-0 w-full h-full touch-none z-20 select-none cursor-grab active:cursor-grabbing transition-opacity duration-700 ${
                        isCanvasScratched ? 'opacity-0 pointer-events-none' : 'opacity-100'
                      }`}
                    />
                  </div>

                  <div className="w-full flex items-center justify-between text-xs text-stone-300 px-1">
                    <span>
                      {isCanvasScratched ? (
                        <strong className="text-emerald-400 flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                          <span>பரிசு திறக்கப்பட்டது!</span>
                        </strong>
                      ) : (
                        <span>தேய்த்த அளவு: <strong className="text-pink-400">{scratchPercent}%</strong></span>
                      )}
                    </span>

                    {!isCanvasScratched && (
                      <button
                        type="button"
                        onClick={handleFullReveal}
                        className="px-2.5 py-1 rounded-lg bg-pink-600/30 hover:bg-pink-600 text-pink-300 hover:text-white font-bold text-xs border border-pink-500/50 cursor-pointer flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Quick Reveal</span>
                      </button>
                    )}
                  </div>

                  {statusMessage && (
                    <div className="w-full p-2.5 rounded-xl bg-emerald-950 border border-emerald-500 text-emerald-200 text-xs font-bold text-center animate-fadeIn">
                      {statusMessage}
                    </div>
                  )}
                </div>
              )}

              {/* CARD 5: BILL TO POINTS */}
              {msg.actionCard === 'bill_to_points_card' && (
                <div className="w-full max-w-md mt-3 p-4 rounded-2xl bg-stone-900 border-2 border-cyan-500/70 text-left space-y-3 animate-scaleIn">
                  <div className="flex items-center gap-2 pb-2 border-b border-cyan-500/30">
                    <Coins className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-black text-cyan-300 uppercase">5. Bill to Claim SS Coin Hub</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    SS Super Market பில்லின் போட்டோவை பதிவேற்றி SS Coin-களாக மாற்றுங்கள்.
                    <br />
                    <strong>1000 SS Coins = ₹100 கேஷ்பேக்!</strong>
                  </p>
                  {onOpenBillToPoints && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenBillToPoints();
                      }}
                      className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>பில் அப்லோட் செய்து SS Coin பெறுக →</span>
                    </button>
                  )}
                </div>
              )}

              {/* CARD 6: GOOGLE REVIEW */}
              {msg.actionCard === 'google_review_card' && (
                <div className="w-full max-w-md mt-3 p-4 rounded-2xl bg-stone-900 border-2 border-yellow-500/70 text-left space-y-3 animate-scaleIn">
                  <div className="flex items-center gap-2 pb-2 border-b border-yellow-500/30">
                    <Star className="w-4 h-4 text-yellow-400" />
                    <span className="text-xs font-black text-yellow-300 uppercase">6. Google Review +50 SS Coins</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    SS Super Market-க்கு Google Maps-ல் 5-Star ரிவியூ கொடுத்து உடனடி <strong>+50 SS Coins</strong> பெறுங்கள்!
                  </p>
                  <a
                    href="https://search.google.com/local/writereview?placeid=ChIJ054Z_9rXUzoRz73XG8p7Eeg"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-400 hover:to-amber-500 text-slate-950 font-black text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                  >
                    <span>Google-ல் Review செய்க (Rate on Google) ★★★★★</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              {/* CARD 7: ECOMMERS */}
              {msg.actionCard === 'ecommers_card' && (
                <div className="w-full max-w-md mt-3 p-4 rounded-2xl bg-stone-900 border-2 border-rose-500/70 text-left space-y-3 animate-scaleIn">
                  <div className="flex items-center gap-2 pb-2 border-b border-rose-500/30">
                    <ShoppingBag className="w-4 h-4 text-rose-400" />
                    <span className="text-xs font-black text-rose-300 uppercase">7. E-Commerce (sssmart.in)</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    அரிசி, பருப்பு, எண்ணெய், மளிகை மற்றும் வீட்டு உபயோகப் பொருட்கள் sssmart.in-ல் அதிரடி சலுகைகளுடன் கிடைக்கும்!
                  </p>
                  {onOpenShopping && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenShopping();
                      }}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>ஆன்லைன் ஸ்டோருக்கு செல்ல (Open Online Store) →</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
          <div ref={chatBottomRef} />
        </div>

        {/* BOTTOM INPUT BAR: Text / Speak Options (Tamil Voice Catch) */}
        <div className="bg-stone-900 border-t-2 border-pink-500/40 p-3 sm:p-4 text-white shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleUserQuery(textInput);
            }}
            className="flex items-center gap-2"
          >
            {voiceAvailable && (
              <button
                type="button"
                onClick={toggleListening}
                className={`p-3 rounded-2xl transition-all cursor-pointer flex items-center justify-center shrink-0 ${
                  isListening
                    ? 'bg-rose-600 text-white ring-4 ring-rose-500/50 animate-pulse'
                    : 'bg-stone-800 hover:bg-pink-600 text-pink-300 hover:text-white border border-pink-500/30'
                }`}
                title={isListening ? 'Listening Tamil voice...' : 'Speak in Tamil (தமிழ் குரல்)'}
              >
                {isListening ? <MicOff className="w-5 h-5 text-white" /> : <Mic className="w-5 h-5" />}
              </button>
            )}

            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={
                isListening
                  ? '🎤 தமிழில் பேசுங்கள்... (Listening...)'
                  : 'தமிழில் பேசுங்கள் அல்லது தட்டச்சு செய்யுங்கள்... (Type or Speak)'
              }
              className="flex-1 px-4 py-3 bg-stone-950 border border-pink-500/40 rounded-2xl text-xs sm:text-sm font-medium text-white placeholder-stone-500 focus:outline-none focus:border-pink-400 focus:ring-1 focus:ring-pink-400/50"
            />

            <button
              type="submit"
              disabled={!textInput.trim()}
              className="p-3 rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 disabled:opacity-40 text-white font-bold transition-all cursor-pointer shrink-0 shadow-md shadow-pink-600/30"
              title="Send"
            >
              <Send className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                }
                onClose();
              }}
              className="px-3.5 py-3 rounded-2xl bg-stone-800 hover:bg-rose-600 active:scale-95 text-stone-200 hover:text-white font-bold text-xs border border-stone-700 transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 shadow-md"
              title="Close AI Tab (மூடுக) and Return to Main Screen"
            >
              <X className="w-4 h-4" />
              <span>Close</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
