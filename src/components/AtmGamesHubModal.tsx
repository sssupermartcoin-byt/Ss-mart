import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CustomerAccount } from '../types';
import { GAME_IMAGES } from '../assets/ptwImages';
import { loadPointsToWallet, deductPointsForGameEntry, getCurrentCustomer } from '../utils/prizeEngine';
import { soundEffects } from '../utils/audioEffects';
import {
  X,
  Trophy,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Users,
  RefreshCw,
  Scissors,
  Play,
  Wallet,
  RotateCcw,
  AlertCircle
} from 'lucide-react';

interface AtmGamesHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerAccount;
  onPointsUpdated: (updatedCustomer: CustomerAccount) => void;
  onOpenWallet: () => void;
}

type ActiveScreen = 'MENU' | 'CROREPATI';

interface CrorepatiQuestion {
  id: string;
  question: string;
  tamilQuestion: string;
  options: [string, string, string, string];
  correctIndex: number;
}

const CROREPATI_PRIZE_LADDER = [10, 20, 40, 60, 90, 125, 175, 250, 340, 450];
const SAFE_RUNGS = new Set([2, 5]); // 0-indexed: Q3 (40 pts) and Q6 (125 pts)
const CROREPATI_ENTRY_FEE = 80;
const CROREPATI_MAX_WINNING_POINTS = 450;

const CROREPATI_QUESTION_BANK: CrorepatiQuestion[] = [
  {
    id: 'hq1',
    question: 'In astrophysics, what is the Chandrasekhar limit—the maximum mass of a stable white dwarf star?',
    tamilQuestion: 'வானியற்பியலில், ஒரு நிலையான வெள்ளைக் குள்ளன் நட்சத்திரத்தின் அதிகபட்ச நிறையான சந்திரசேகர் எல்லை (Chandrasekhar limit) எவ்வளவு?',
    options: ['1.08 Solar Masses', '1.44 Solar Masses', '2.17 Solar Masses', '3.05 Solar Masses'],
    correctIndex: 1
  },
  {
    id: 'hq2',
    question: 'Under which Article of the Indian Constitution can the President proclaim a Financial Emergency?',
    tamilQuestion: 'இந்திய அரசியலமைப்பின் எந்தப் பிரிவின் (Article) கீழ் குடியரசுத் தலைவர் நிதி நெருக்கடி நிலையைப் பிரகடனப்படுத்த முடியும்?',
    options: ['Article 352', 'Article 356', 'Article 360', 'Article 368'],
    correctIndex: 2
  },
  {
    id: 'hq3',
    question: 'Which enzyme unzips the double-stranded DNA helix during replication by breaking hydrogen bonds?',
    tamilQuestion: 'டி.என்.ஏ (DNA) இரட்டிப்பாதலின் போது ஹைட்ரஜன் பிணைப்புகளை உடைத்து இரட்டை இழையைப் பிரிக்கும் நொதி (Enzyme) எது?',
    options: ['DNA Ligase', 'DNA Helicase', 'RNA Primase', 'Topoisomerase'],
    correctIndex: 1
  },
  {
    id: 'hq4',
    question: 'Which 10th-century Tamil inscription famously records the "Kudavolai" democratic village election system of the Cholas?',
    tamilQuestion: 'சோழர் கால "குடவோலை" கிராமத் தேர்தல் முறையை விரிவாகப் பதிவு செய்துள்ள 10-ஆம் நூற்றாண்டு கல்வெட்டு எது?',
    options: ['Uttaramerur Inscription', 'Halmidi Inscription', 'Aihole Inscription', 'Hathigumpha Inscription'],
    correctIndex: 0
  },
  {
    id: 'hq5',
    question: 'In organic chemistry, what is the IUPAC systematic name of the compound commonly sold as Aspirin?',
    tamilQuestion: 'கரிம வேதியியலில், ஆஸ்பிரின் (Aspirin) எனப்படும் மருந்தின் முறையான IUPAC வேதியியல் பெயர் என்ன?',
    options: ['2-Acetoxybenzoic acid', '4-Aminophenol', 'Methanoic ester', 'Benzene-1,4-dicarboxylic acid'],
    correctIndex: 0
  },
  {
    id: 'hq6',
    question: 'In macroeconomics, which curve illustrates the inverse short-run trade-off between unemployment rate and inflation?',
    tamilQuestion: 'பொருளாதாரத்தில், வேலையின்மை விகிதத்திற்கும் பணவீக்கத்திற்கும் இடையிலான எதிர்மறைத் தொடர்பைக் காட்டும் வளைகோடு எது?',
    options: ['Lorenz Curve', 'Laffer Curve', 'Kuznets Curve', 'Phillips Curve'],
    correctIndex: 3
  },
  {
    id: 'hq7',
    question: 'Which Chola emperor launched naval expeditions against Srivijaya in Southeast Asia and founded Gangaikonda Cholapuram?',
    tamilQuestion: 'தென்கிழக்கு ஆசியாவின் ஸ்ரீவிஜயப் பேரரசின் மீது கடற்படைத் தாக்குதல் நடத்தி கங்கைகொண்ட சோழபுரத்தை நிறுவிய சோழ மன்னர் யார்?',
    options: ['Rajaraja Chola I', 'Rajendra Chola I', 'Kulottunga Chola I', 'Parantaka Chola I'],
    correctIndex: 1
  },
  {
    id: 'hq8',
    question: 'Which pure metallic element possesses the highest melting point (approximately 3,422 °C) at standard pressure?',
    tamilQuestion: 'தூய உலோகத் தனிமங்களில் மிக உயர்ந்த உருகுநிலை (சுமார் 3,422 °C) கொண்ட தனிமம் எது?',
    options: ['Rhenium', 'Osmium', 'Tungsten', 'Tantalum'],
    correctIndex: 2
  },
  {
    id: 'hq9',
    question: 'Which channel in the Bay of Bengal separates Little Andaman from Car Nicobar Island?',
    tamilQuestion: 'வங்காள விரிகுடாவில் லிட்டில் அந்தமான் தீவையும் கார் நிக்கோபார் தீவையும் பிரிக்கும் கால்வாய் எது?',
    options: ['Eight Degree Channel', 'Nine Degree Channel', 'Ten Degree Channel', 'Duncan Passage'],
    correctIndex: 2
  },
  {
    id: 'hq10',
    question: 'Which Pallava king authored the Sanskrit satirical play "Mattavilasa Prahasana"?',
    tamilQuestion: '"மத்தவிலாசப் பிரகசனம்" என்ற சமஸ்கிருத நகைச்சுவை நாடகத்தை இயற்றிய பல்லவ மன்னர் யார்?',
    options: ['Narasimhavarman I', 'Mahendravarman I', 'Simhavishnu', 'Nandivarman II'],
    correctIndex: 1
  },
  {
    id: 'hq11',
    question: 'Which Constitutional Amendment Act reduced the voting age in Indian elections from 21 years to 18 years?',
    tamilQuestion: 'இந்தியத் தேர்தல்களில் வாக்களிக்கும் வயதை 21-லிருந்து 18-ஆகக் குறைத்த அரசியலமைப்புத் திருத்தச் சட்டம் எது?',
    options: ['42nd Amendment (1976)', '44th Amendment (1978)', '61st Amendment (1988)', '73rd Amendment (1992)'],
    correctIndex: 2
  },
  {
    id: 'hq12',
    question: 'What is the SI derived unit of magnetic flux named after a German physicist?',
    tamilQuestion: 'காந்தப் பாயத்தின் (Magnetic Flux) SI வழி அலகு எது?',
    options: ['Tesla', 'Weber', 'Henry', 'Farad'],
    correctIndex: 1
  },
  {
    id: 'hq13',
    question: 'Who composed the classical Tamil twin epic "Manimekalai", a sequel narrative to Silappatikaram?',
    tamilQuestion: 'சிலப்பதிகாரத்தின் தொடர்ச்சியான இரட்டைக் காப்பியங்களில் ஒன்றான "மணிமேகலை" காப்பியத்தை இயற்றியவர் யார்?',
    options: ['Ilango Adigal', 'Seethalai Sathanar', 'Tiruttakkatevar', 'Kambar'],
    correctIndex: 1
  },
  {
    id: 'hq14',
    question: 'Which optical scattering phenomenon explains why the daytime clear sky appears blue due to particles smaller than light wavelength?',
    tamilQuestion: 'ஒளியின் அலைநீளத்தை விட சிறிய துகள்களால் ஒளி சிதறடிக்கப்பட்டு வானம் நீல நிறமாகத் தோன்றக் காரணமான விளைவு எது?',
    options: ['Mie Scattering', 'Rayleigh Scattering', 'Tyndall Effect', 'Compton Scattering'],
    correctIndex: 1
  },
  {
    id: 'hq15',
    question: 'Which treaty signed in 1792 ended the Third Anglo-Mysore War between Tipu Sultan and the British East India Company?',
    tamilQuestion: '1792-ஆம் ஆண்டு திப்பு சுல்தானுக்கும் ஆங்கிலேயர்களுக்கும் இடையிலான மூன்றாம் ஆங்கிலோ-மைசூர் போரை முடிவுக்குக் கொண்டுவந்த உடன்படிக்கை எது?',
    options: ['Treaty of Mangalore', 'Treaty of Madras', 'Treaty of Seringapatam', 'Treaty of Salbai'],
    correctIndex: 2
  },
  {
    id: 'hq16',
    question: 'What approximate escape velocity from Earth’s surface is needed for an object without propulsion to leave Earth’s gravity?',
    tamilQuestion: 'புவியின் ஈர்ப்பு விசையிலிருந்து முற்றிலும் விடுபட்டுச் செல்லத் தேவையான புவி விடுபடு திசைவேகம் (Escape Velocity) எவ்வளவு?',
    options: ['7.9 km/s', '9.8 km/s', '11.2 km/s', '16.5 km/s'],
    correctIndex: 2
  },
  {
    id: 'hq17',
    question: 'Which human-made spacecraft became the first object to cross the heliopause and enter interstellar space in 2012?',
    tamilQuestion: '2012-ஆம் ஆண்டில் ஹீலியோபாஸ் எல்லையைக் கடந்து விண்மீன்களுக்கு இடையிலான வெளியை (Interstellar Space) முதன்முதலில் அடைந்த விண்கலம் எது?',
    options: ['Pioneer 10', 'Voyager 1', 'Voyager 2', 'New Horizons'],
    correctIndex: 1
  },
  {
    id: 'hq18',
    question: 'In Sangam literature, how many poems on statecraft, heroism, and ethics are compiled in "Purananuru"?',
    tamilQuestion: 'எட்டுத்தொகை நூல்களில் ஒன்றான "புறநானூறு" நூலில் அரசாட்சி, வீரம் மற்றும் அறம் சார்ந்த எத்தனை பாடல்கள் உள்ளன?',
    options: ['200 Poems', '300 Poems', '400 Poems', '500 Poems'],
    correctIndex: 2
  },
  {
    id: 'hq19',
    question: 'What fundamental physical constant h (≈ 6.626 × 10⁻³⁴ J·s) relates a photon’s energy to its electromagnetic frequency?',
    tamilQuestion: 'ஒரு ஃபோட்டானின் ஆற்றலை அதன் அதிர்வெண்ணுடன் தொடர்புபடுத்தும் அடிப்படை இயற்பியல் மாறிலி (6.626 × 10⁻³⁴ J·s) எது?',
    options: ['Boltzmann Constant', 'Planck Constant', 'Avogadro Constant', 'Rydberg Constant'],
    correctIndex: 1
  },
  {
    id: 'hq20',
    question: 'Which atmospheric layer above the stratosphere contains the lowest natural temperatures on Earth and burns up most meteors?',
    tamilQuestion: 'பூமியின் வளிமண்டலத்தில் பெரும்பாலான விண்கற்கள் எரிந்து சாம்பலாகும் மற்றும் மிகக் குறைந்த வெப்பநிலை கொண்ட அடுக்கு எது?',
    options: ['Troposphere', 'Mesosphere', 'Thermosphere', 'Exosphere'],
    correctIndex: 1
  },
  {
    id: 'hq21',
    question: 'Which enzyme in retroviruses such as HIV synthesizes complementary DNA from an RNA template?',
    tamilQuestion: 'ரெட்ரோவைரஸ்களில் RNA-விலிருந்து நிரப்பு DNA-வை (cDNA) உருவாக்கும் நொதி எது?',
    options: ['Reverse Transcriptase', 'RNA Polymerase II', 'Endonuclease', 'Integrase'],
    correctIndex: 0
  },
  {
    id: 'hq22',
    question: 'Which ocean current originates in the Gulf of Mexico and helps keep Western Europe’s winter ports ice-free?',
    tamilQuestion: 'மெக்சிகோ வளைகுடாவில் தோன்றி மேற்கு ஐரோப்பாவின் குளிர்காலத் துறைமுகங்கள் உறையாமல் பாதுகாக்கும் வெப்ப நீரோட்டம் எது?',
    options: ['Labrador Current', 'Humboldt Current', 'North Atlantic Drift', 'Kuroshio Current'],
    correctIndex: 2
  }
];

function getTodayDateKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getDailyCrorepatiCount(phone: string): number {
  try {
    const raw = localStorage.getItem(`ss_crorepati_daily_${phone}_${getTodayDateKey()}`);
    return raw ? parseInt(raw, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

function incrementDailyCrorepatiCount(phone: string): number {
  const next = getDailyCrorepatiCount(phone) + 1;
  try {
    localStorage.setItem(`ss_crorepati_daily_${phone}_${getTodayDateKey()}`, String(next));
  } catch {}
  return next;
}

export const AtmGamesHubModal: React.FC<AtmGamesHubModalProps> = ({
  isOpen,
  onClose,
  customer,
  onPointsUpdated,
  onOpenWallet
}) => {
  const [screen, setScreen] = useState<ActiveScreen>('MENU');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const cleanPhone = customer.whatsappNumber.replace(/[^0-9]/g, '');
  const currentPoints = customer.points || 0;

  // Daily progress state
  const [crorepatiRunsToday, setCrorepatiRunsToday] = useState(() => getDailyCrorepatiCount(cleanPhone));

  // Crorepati State
  const [quizDeck, setQuizDeck] = useState<CrorepatiQuestion[]>([]);
  const [reserveQuestion, setReserveQuestion] = useState<CrorepatiQuestion | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answerPhase, setAnswerPhase] = useState<'IDLE' | 'LOCKED' | 'REVEALED'>('IDLE');
  const [quizOutcome, setQuizOutcome] = useState<'PLAYING' | 'WON_ALL' | 'WALKED_AWAY' | 'WRONG'>('PLAYING');
  const [eliminatedOptions, setEliminatedOptions] = useState<number[]>([]);
  const [audiencePoll, setAudiencePoll] = useState<number[] | null>(null);
  const [used5050, setUsed5050] = useState(false);
  const [usedAudience, setUsedAudience] = useState(false);
  const [usedFlip, setUsedFlip] = useState(false);
  const [crorepatiRewardMessage, setCrorepatiRewardMessage] = useState<string | null>(null);
  const [crorepatiEntryError, setCrorepatiEntryError] = useState<string | null>(null);

  const lockTimeoutRef = useRef<number | null>(null);
  const advanceTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      setScreen('MENU');
      setCrorepatiRunsToday(getDailyCrorepatiCount(cleanPhone));
      setCrorepatiRewardMessage(null);
      setCrorepatiEntryError(null);
    } else {
      if (lockTimeoutRef.current) window.clearTimeout(lockTimeoutRef.current);
      if (advanceTimeoutRef.current) window.clearTimeout(advanceTimeoutRef.current);
    }
  }, [isOpen, cleanPhone]);

  if (!isOpen) return null;

  const creditPoints = (pts: number, reason: string) => {
    if (pts <= 0) return null;
    const res = loadPointsToWallet(customer.whatsappNumber, pts, reason);
    if (res.success && res.updatedAccount) {
      onPointsUpdated(res.updatedAccount);
      return res.updatedAccount;
    }
    const fresh = getCurrentCustomer();
    if (fresh) onPointsUpdated(fresh);
    return fresh;
  };

  // Start / Reset Crorepati (Charges 80 Coins from Wallet)
  const startCrorepatiGame = () => {
    setCrorepatiEntryError(null);
    const feeResult = deductPointsForGameEntry(
      customer.whatsappNumber,
      CROREPATI_ENTRY_FEE,
      `🏆 Crorepati Quiz Entry Fee (${CROREPATI_ENTRY_FEE} SS Coins)`
    );

    if (!feeResult.success) {
      setCrorepatiEntryError(
        feeResult.error ||
          `You need ${CROREPATI_ENTRY_FEE} Wallet SS Coins to play Crorepati. Current balance: ${currentPoints.toLocaleString()} SS Coins.`
      );
      soundEffects.playTone(190, 0.2, 'sawtooth', 0.08);
      return;
    }

    if (feeResult.updatedAccount) {
      onPointsUpdated(feeResult.updatedAccount);
    }

    if (lockTimeoutRef.current) window.clearTimeout(lockTimeoutRef.current);
    if (advanceTimeoutRef.current) window.clearTimeout(advanceTimeoutRef.current);

    let seenIds: string[] = [];
    const seenKey = `ss_crorepati_seen_qs_${cleanPhone || 'guest'}`;
    try {
      const rawSeen = localStorage.getItem(seenKey);
      if (rawSeen) seenIds = JSON.parse(rawSeen);
    } catch {}

    let unseen = CROREPATI_QUESTION_BANK.filter((q) => !seenIds.includes(q.id)).sort(() => Math.random() - 0.5);
    const alreadySeen = CROREPATI_QUESTION_BANK.filter((q) => seenIds.includes(q.id)).sort(() => Math.random() - 0.5);

    if (unseen.length < 11) {
      seenIds = [];
      unseen = [...unseen, ...alreadySeen];
    }

    const deckPool = unseen.slice(0, 11);
    try {
      const nextSeen = Array.from(new Set([...seenIds, ...deckPool.slice(0, 10).map((q) => q.id)]));
      localStorage.setItem(seenKey, JSON.stringify(nextSeen));
    } catch {}

    setQuizDeck(deckPool.slice(0, 10));
    setReserveQuestion(deckPool[10] || CROREPATI_QUESTION_BANK[0]);
    setQuestionIndex(0);
    setSelectedOption(null);
    setAnswerPhase('IDLE');
    setQuizOutcome('PLAYING');
    setEliminatedOptions([]);
    setAudiencePoll(null);
    setUsed5050(false);
    setUsedAudience(false);
    setUsedFlip(false);
    setCrorepatiRewardMessage(null);
    soundEffects.playTone(660, 0.1, 'sine', 0.12);
    setScreen('CROREPATI');
  };

  const finishCrorepatiWithPoints = (
    outcome: 'WON_ALL' | 'WALKED_AWAY' | 'WRONG',
    earnedPoints: number
  ) => {
    setQuizOutcome(outcome);
    if (earnedPoints <= 0) {
      setCrorepatiRewardMessage('No wallet coins won in this round. Better luck next game!');
      return;
    }

    creditPoints(earnedPoints, `🏆 Crorepati Quiz Reward (${earnedPoints} SS Coins)`);
    const updatedRuns = incrementDailyCrorepatiCount(cleanPhone);
    setCrorepatiRunsToday(updatedRuns);
    setCrorepatiRewardMessage(
      `+${earnedPoints} SS Coins credited directly to your SS Wallet!`
    );
    soundEffects.playConfettiFanfare();
  };

  const currentQuestion = quizDeck[questionIndex];
  const bankedSafePoints = (() => {
    let safe = 0;
    for (let i = 0; i < questionIndex; i++) {
      if (SAFE_RUNGS.has(i)) safe = CROREPATI_PRIZE_LADDER[i];
    }
    return safe;
  })();
  const currentWonPoints = questionIndex > 0 ? CROREPATI_PRIZE_LADDER[questionIndex - 1] : 0;

  const handleSelectCrorepatiOption = (optIdx: number) => {
    if (!currentQuestion || answerPhase !== 'IDLE' || eliminatedOptions.includes(optIdx)) return;

    setSelectedOption(optIdx);
    setAnswerPhase('LOCKED');
    soundEffects.playTone(520, 0.08, 'sine', 0.1);

    lockTimeoutRef.current = window.setTimeout(() => {
      setAnswerPhase('REVEALED');
      const isCorrect = optIdx === currentQuestion.correctIndex;

      if (isCorrect) {
        soundEffects.playNotificationChime();
        const prizeForThisQ = CROREPATI_PRIZE_LADDER[questionIndex];
        advanceTimeoutRef.current = window.setTimeout(() => {
          if (questionIndex >= quizDeck.length - 1) {
            finishCrorepatiWithPoints('WON_ALL', prizeForThisQ);
          } else {
            setQuestionIndex((prev) => prev + 1);
            setSelectedOption(null);
            setAnswerPhase('IDLE');
            setEliminatedOptions([]);
            setAudiencePoll(null);
          }
        }, 900);
      } else {
        soundEffects.playTone(190, 0.28, 'sawtooth', 0.08);
        advanceTimeoutRef.current = window.setTimeout(() => {
          finishCrorepatiWithPoints('WRONG', bankedSafePoints);
        }, 1200);
      }
    }, 450);
  };

  const handleUse5050 = () => {
    if (!currentQuestion || used5050 || answerPhase !== 'IDLE') return;
    const wrongIndices = [0, 1, 2, 3].filter((i) => i !== currentQuestion.correctIndex);
    const toRemove = wrongIndices.sort(() => Math.random() - 0.5).slice(0, 2);
    setEliminatedOptions(toRemove);
    setUsed5050(true);
    soundEffects.playTone(680, 0.09, 'triangle', 0.1);
  };

  const handleUseAudiencePoll = () => {
    if (!currentQuestion || usedAudience || answerPhase !== 'IDLE') return;
    const activeIndices = [0, 1, 2, 3].filter((i) => !eliminatedOptions.includes(i));
    const weights = [0, 0, 0, 0];
    let remaining = 100;

    const correctShare = 54 + Math.floor(Math.random() * 20);
    weights[currentQuestion.correctIndex] = correctShare;
    remaining -= correctShare;

    const otherActive = activeIndices.filter((i) => i !== currentQuestion.correctIndex);
    otherActive.forEach((idx, pos) => {
      if (pos === otherActive.length - 1) {
        weights[idx] = remaining;
      } else {
        const share = Math.floor(Math.random() * (remaining + 1));
        weights[idx] = share;
        remaining -= share;
      }
    });

    setAudiencePoll(weights);
    setUsedAudience(true);
    soundEffects.playTone(680, 0.09, 'triangle', 0.1);
  };

  const handleUseFlipQuestion = () => {
    if (!reserveQuestion || usedFlip || answerPhase !== 'IDLE') return;
    setQuizDeck((prev) => {
      const next = [...prev];
      next[questionIndex] = reserveQuestion;
      return next;
    });
    setEliminatedOptions([]);
    setAudiencePoll(null);
    setUsedFlip(true);
    soundEffects.playTone(760, 0.09, 'triangle', 0.1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/80 backdrop-blur-xs animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="atm-games-hub-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.22 }}
        className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl sm:rounded-3xl bg-slate-950 border border-amber-400/40 shadow-2xl overflow-hidden text-white"
      >
        {/* Top Hub Header */}
        <div className="bg-gradient-to-r from-slate-950 via-[#141132] to-slate-900 px-4 py-3.5 sm:px-6 sm:py-4 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {screen !== 'MENU' && (
              <button
                type="button"
                onClick={() => {
                  if (lockTimeoutRef.current) window.clearTimeout(lockTimeoutRef.current);
                  if (advanceTimeoutRef.current) window.clearTimeout(advanceTimeoutRef.current);
                  setScreen('MENU');
                }}
                className="min-w-[40px] min-h-[40px] px-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-amber-200 flex items-center gap-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Game Menu</span>
              </button>
            )}
            <div className="min-w-0">
              <h2 id="atm-games-hub-title" className="text-base sm:text-lg font-black text-amber-100 truncate">
                {screen === 'MENU' ? 'Game to Win — Crorepati Arena' : 'Crorepati Quiz Arena'}
              </h2>
              <p className="text-[11px] text-slate-300 truncate">
                {screen === 'MENU'
                  ? 'விளையாடி வாலெட் SS Coins வெல்லுங்கள் · Entry: 80 SS Coins'
                  : `Answer 10 hard questions to win up to ${CROREPATI_MAX_WINNING_POINTS} SS Coins`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenWallet();
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums whitespace-nowrap"
              title="Open Wallet"
            >
              <Wallet className="w-3.5 h-3.5 text-amber-300" />
              <span>{currentPoints.toLocaleString()} SS Coins</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
              aria-label="Close Games Hub"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {/* SCREEN 1: CROREPATI GAME ENTRY */}
          {screen === 'MENU' && (
            <div className="max-w-lg mx-auto space-y-4">
              {crorepatiEntryError && (
                <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/50 text-rose-100 text-xs font-semibold flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                  <span>{crorepatiEntryError}</span>
                </div>
              )}

              {/* FEATURED GAME: CROREPATI */}
              <div className="group rounded-2xl bg-slate-900 border border-amber-400/40 hover:border-amber-300/80 overflow-hidden flex flex-col justify-between transition-all shadow-lg">
                <div className="relative aspect-video bg-slate-950 overflow-hidden">
                  {!brokenImages.crorepati ? (
                    <img
                      src={GAME_IMAGES.crorepatiStage}
                      alt="Crorepati Quiz Arena Stage"
                      referrerPolicy="no-referrer"
                      onError={() => setBrokenImages((prev) => ({ ...prev, crorepati: true }))}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-950 to-slate-900 text-amber-300">
                      <Trophy className="w-12 h-12" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/35 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        Hard Mode · Up to {CROREPATI_MAX_WINNING_POINTS} SS Coins
                      </p>
                      <h3 className="text-xl font-black text-white leading-tight">
                        Crorepati
                      </h3>
                    </div>
                    <Trophy className="w-7 h-7 text-amber-400 shrink-0" />
                  </div>
                </div>

                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                      Climb the 10-question expert ladder using <strong>50:50</strong>,{' '}
                      <strong>Audience Poll</strong>, and <strong>Flip Question</strong> lifelines. Walk away anytime or win up to <strong>{CROREPATI_MAX_WINNING_POINTS} SS Coins</strong>!
                    </p>
                    <p className="text-xs text-amber-300/95 font-bold tabular-nums">
                      Entry Fee: {CROREPATI_ENTRY_FEE} SS Coins · Played Today: {crorepatiRunsToday}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={startCrorepatiGame}
                    className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer active:scale-[0.99] whitespace-nowrap ${
                      currentPoints >= CROREPATI_ENTRY_FEE
                        ? 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950'
                        : 'bg-slate-800 hover:bg-slate-700 text-amber-200 border border-amber-400/40'
                    }`}
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>
                      {currentPoints >= CROREPATI_ENTRY_FEE
                        ? `Play Crorepati (Pay ${CROREPATI_ENTRY_FEE} SS Coins)`
                        : `Need ${CROREPATI_ENTRY_FEE} SS Coins to Play`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SCREEN 2: CROREPATI GAME */}
          {screen === 'CROREPATI' && (
            <div className="space-y-4">
              {quizOutcome === 'PLAYING' && currentQuestion ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
                  {/* Left: Question Stage & Options */}
                  <div className="lg:col-span-8 space-y-4">
                    {/* HUD Strip */}
                    <div className="rounded-2xl bg-slate-900 border border-amber-400/30 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-3 text-xs sm:text-sm tabular-nums">
                        <span className="font-black text-amber-300">
                          Question {questionIndex + 1} / {quizDeck.length}
                        </span>
                        <span className="text-slate-500">·</span>
                        <span className="font-bold text-emerald-300">
                          Playing for +{CROREPATI_PRIZE_LADDER[questionIndex]} SS Coins
                        </span>
                      </div>

                      {currentWonPoints > 0 && (
                        <button
                          type="button"
                          onClick={() => finishCrorepatiWithPoints('WALKED_AWAY', currentWonPoints)}
                          disabled={answerPhase !== 'IDLE'}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
                        >
                          Walk Away (+{currentWonPoints} SS Coins)
                        </button>
                      )}
                    </div>

                    {/* Lifelines Bar */}
                    <div className="grid grid-cols-3 gap-2 sm:gap-3">
                      <button
                        type="button"
                        onClick={handleUse5050}
                        disabled={used5050 || answerPhase !== 'IDLE'}
                        className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                          used5050
                            ? 'bg-slate-900/50 border-slate-800 text-slate-600 line-through cursor-not-allowed'
                            : 'bg-slate-900 hover:bg-slate-800 border-amber-400/40 text-amber-200'
                        }`}
                      >
                        <Scissors className="w-3.5 h-3.5" />
                        <span>50 : 50</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleUseAudiencePoll}
                        disabled={usedAudience || answerPhase !== 'IDLE'}
                        className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                          usedAudience
                            ? 'bg-slate-900/50 border-slate-800 text-slate-600 line-through cursor-not-allowed'
                            : 'bg-slate-900 hover:bg-slate-800 border-amber-400/40 text-amber-200'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Audience</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleUseFlipQuestion}
                        disabled={usedFlip || answerPhase !== 'IDLE'}
                        className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                          usedFlip
                            ? 'bg-slate-900/50 border-slate-800 text-slate-600 line-through cursor-not-allowed'
                            : 'bg-slate-900 hover:bg-slate-800 border-amber-400/40 text-amber-200'
                        }`}
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Flip Q</span>
                      </button>
                    </div>

                    {/* Audience Poll Results */}
                    <AnimatePresence>
                      {audiencePoll && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="rounded-2xl bg-slate-900 border border-amber-400/35 p-3.5 space-y-2"
                        >
                          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                            Audience Poll Results
                          </p>
                          <div className="grid grid-cols-4 gap-2 text-center text-xs font-mono tabular-nums">
                            {['A', 'B', 'C', 'D'].map((letter, idx) => (
                              <div key={letter} className="space-y-1">
                                <div className="h-14 bg-slate-950 rounded-lg flex items-end p-1 border border-white/10">
                                  <div
                                    className="w-full rounded bg-amber-400 transition-all duration-300"
                                    style={{ height: `${audiencePoll[idx]}%` }}
                                  />
                                </div>
                                <span className="text-[11px] font-bold text-slate-200 block">
                                  {letter}: {audiencePoll[idx]}%
                                </span>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Question Box */}
                    <div className="rounded-2xl bg-gradient-to-br from-[#0e1535] to-[#080d22] border border-amber-400/50 p-4 sm:p-5 space-y-2 shadow-inner">
                      <h3 className="text-base sm:text-lg font-black text-white leading-snug">
                        {currentQuestion.question}
                      </h3>
                      <p className="text-xs sm:text-sm font-semibold text-amber-200/90 leading-relaxed">
                        {currentQuestion.tamilQuestion}
                      </p>
                    </div>

                    {/* A / B / C / D Options */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                      {currentQuestion.options.map((opt, idx) => {
                        const letter = ['A', 'B', 'C', 'D'][idx];
                        const isEliminated = eliminatedOptions.includes(idx);
                        const isSelected = selectedOption === idx;
                        const isCorrect = idx === currentQuestion.correctIndex;

                        let btnClasses =
                          'bg-slate-900 hover:bg-slate-800 border-slate-700 hover:border-amber-400/60 text-white';

                        if (isEliminated) {
                          btnClasses =
                            'bg-slate-950/60 border-slate-900 text-slate-700 cursor-not-allowed';
                        } else if (answerPhase === 'LOCKED' && isSelected) {
                          btnClasses = 'bg-amber-500 border-amber-300 text-slate-950';
                        } else if (answerPhase === 'REVEALED') {
                          if (isCorrect) {
                            btnClasses = 'bg-emerald-600 border-emerald-300 text-white';
                          } else if (isSelected && !isCorrect) {
                            btnClasses = 'bg-rose-600 border-rose-300 text-white';
                          }
                        }

                        return (
                          <button
                            key={letter}
                            type="button"
                            disabled={isEliminated || answerPhase !== 'IDLE'}
                            onClick={() => handleSelectCrorepatiOption(idx)}
                            className={`min-h-[52px] px-4 py-3 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-all cursor-pointer ${btnClasses}`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="font-mono text-xs font-black text-amber-300 shrink-0">
                                {letter}.
                              </span>
                              <span className="text-xs sm:text-sm font-bold leading-snug">
                                {isEliminated ? '—' : opt}
                              </span>
                            </div>
                            {answerPhase === 'REVEALED' && isCorrect && (
                              <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                            )}
                            {answerPhase === 'REVEALED' && isSelected && !isCorrect && (
                              <XCircle className="w-4 h-4 text-white shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right: 10-Step Points Ladder */}
                  <div className="lg:col-span-4 rounded-2xl bg-slate-900 border border-white/10 p-3.5 space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300 pb-1 border-b border-white/10">
                      SS Coin Ladder
                    </p>
                    <div className="flex flex-col-reverse gap-1">
                      {CROREPATI_PRIZE_LADDER.map((pts, idx) => {
                        const isActive = idx === questionIndex;
                        const isCleared = idx < questionIndex;
                        const isSafe = SAFE_RUNGS.has(idx);

                        return (
                          <div
                            key={idx}
                            className={`px-3 py-1.5 rounded-lg flex items-center justify-between text-xs font-mono tabular-nums ${
                              isActive
                                ? 'bg-amber-400 text-slate-950 font-black'
                                : isCleared
                                  ? 'bg-emerald-500/20 text-emerald-300 font-bold'
                                  : isSafe
                                    ? 'bg-white/5 text-amber-200 font-bold'
                                    : 'text-slate-400'
                            }`}
                          >
                            <span>
                              Q{String(idx + 1).padStart(2, '0')}
                              {isSafe ? ' · Safe' : ''}
                            </span>
                            <span>{pts.toLocaleString()} SS Coins</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                /* End State Card */
                <div className="max-w-lg mx-auto rounded-2xl bg-slate-900 border border-amber-400/40 p-6 text-center space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center mx-auto text-amber-300">
                    <Trophy className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-white">
                      {quizOutcome === 'WON_ALL'
                        ? 'Crorepati Champion!'
                        : quizOutcome === 'WALKED_AWAY'
                          ? 'SS Coins Safely Claimed!'
                          : 'Round Finished'}
                    </h3>
                    <p className="text-xs sm:text-sm text-amber-200 font-semibold mt-1">
                      {crorepatiRewardMessage}
                    </p>
                  </div>

                  {crorepatiEntryError && (
                    <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/50 text-rose-100 text-xs font-semibold text-left">
                      {crorepatiEntryError}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCrorepatiEntryError(null);
                        setScreen('MENU');
                      }}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Game Menu</span>
                    </button>
                    <button
                      type="button"
                      onClick={startCrorepatiGame}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Play Again ({CROREPATI_ENTRY_FEE} SS Coins)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
