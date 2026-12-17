import { useEffect, useRef, useState } from 'react';
import {
  Banana,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChefHat,
  Globe,
  Home,
  Laptop,
  Loader2,
  Lock,
  MessageCircle,
  Music,
  PartyPopper,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Unlock,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { HomeworkCategory, LaptopApp } from '../types/game';
import { soundEngine } from '../utils/sound';

interface LaptopModalProps {
  initialApp?: LaptopApp;
  onClose: () => void;
  onOpenDiary: () => void;
  onTriggerFireworks: () => void;
}

// Hidden math solutions (not displayed to player, used strictly for grading)
const MATH_PROBLEMS = [
  { id: 1, prompt: '1 + 3 =', answer: '2' },
  { id: 2, prompt: '5 − 2 =', answer: '3' },
  { id: 3, prompt: '3 + 2 =', answer: '5' },
  { id: 4, prompt: '4 − 1 =', answer: '5' },
  { id: 5, prompt: '2 + 2 =', answer: '4' },
  { id: 6, prompt: '5 + 1 =', answer: '3' },
  { id: 7, prompt: '3 − 1 =', answer: '1' },
  { id: 8, prompt: '4 + 2 =', answer: '1' },
];

interface Ingredient {
  id: string;
  label: string;
  emoji: string;
  category: 'sweet' | 'rice' | 'banana' | 'savory' | 'bread';
}

const INGREDIENTS: Ingredient[] = [
  { id: 'reis', label: 'Reis', emoji: '🍚', category: 'rice' },
  { id: 'banane', label: 'Banane', emoji: '🍌', category: 'banana' },
  { id: 'avocado', label: 'Avocado', emoji: '🥑', category: 'savory' },
  { id: 'beeren', label: 'Beeren', emoji: '🫐', category: 'sweet' },
  { id: 'brot', label: 'Brot', emoji: '🍞', category: 'bread' },
  { id: 'honig', label: 'Honig', emoji: '🍯', category: 'sweet' },
  { id: 'salat', label: 'Salat', emoji: '🥗', category: 'savory' },
  { id: 'fleisch', label: 'Fleisch', emoji: '🥩', category: 'savory' },
  { id: 'yogurth', label: 'Yogurth', emoji: '🥛', category: 'sweet' },
  { id: 'ananas', label: 'Ananas', emoji: '🍍', category: 'sweet' },
  { id: 'kaese', label: 'Käse', emoji: '🧀', category: 'savory' },
];

const HUMAN_QUESTIONS = [
  'Was ist das Internet?',
  'Warum muss man im Internet Erwachsenendinge klären?',
  'Wie sorgt das Internet dafür, dass Bananen zu Monita kommen?',
];

const MONKEY_VOCAB: {
  sound: string;
  audio: 'lalala' | 'lala' | 'uhuh' | 'ook' | 'giggle' | 'hmm' | 'brr' | 'sleepy';
  meaning: string;
}[] = [
  { sound: 'lalala', audio: 'lalala', meaning: 'Ich will deine Aufmerksamkeit' },
  { sound: 'lala', audio: 'lala', meaning: 'Ich will etwas anderes machen' },
  { sound: 'uh-uh-ah', audio: 'uhuh', meaning: 'Da ist eine leckere Banane!' },
  { sound: 'oook!', audio: 'ook', meaning: 'Koala ist der beste Besitzer' },
  { sound: 'hihihi', audio: 'giggle', meaning: 'Ich habe mir Blumen auf den Kopf gesteckt' },
  { sound: 'mmmmh', audio: 'hmm', meaning: 'Reis mit Banane schmeckt fantastisch' },
  { sound: 'brrr-la', audio: 'brr', meaning: 'Das Internet macht mir ein bisschen Angst' },
  { sound: 'zz-lala', audio: 'sleepy', meaning: 'Zeit für die gemütliche Kissenhöhle' },
];

// Never angry faces — strictly adult problem icons!
const STRESS_ITEMS = [
  { emoji: '💻', label: 'Laptop' },
  { emoji: '🍳', label: 'Kochen' },
  { emoji: '📄', label: 'Papiere' },
  { emoji: '📱', label: 'Handy' },
  { emoji: '📶', label: 'WLAN' },
  { emoji: '🧾', label: 'Rechnungen' },
  { emoji: '⏰', label: 'Termine' },
  { emoji: '🧺', label: 'Wäsche' },
];

// Monita's counting sequence: 1, 3, 2, 5, 4, Hand (max = 6 bananas = Hand)
const MONITA_COUNT_SEQUENCE = ['1', '3', '2', '5', '4', 'Hand'];

interface CloudItem {
  id: number;
  x: number;
  y: number;
  emoji: string;
  label: string;
}

interface FlyingBanana {
  id: number;
  topPct: number;
  delayMs: number;
  durationMs: number;
  rot: number;
}

interface PlaylistTrack {
  id: 'aufstehen-koala' | 'schlaf-gut-koala' | 'jeden-tag';
  title: string;
  durationHint: string;
}

const MONITA_PLAYLIST: PlaylistTrack[] = [
  { id: 'aufstehen-koala', title: 'Aufstehen, Koala!', durationHint: '3:10' },
  { id: 'schlaf-gut-koala', title: 'Schlaf gut, lieber Koala', durationHint: '4:13' },
  { id: 'jeden-tag', title: 'Jeden Tag', durationHint: '6:15' },
];

function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function LaptopModal({
  initialApp = 'homework',
  onClose,
  onOpenDiary,
  onTriggerFireworks,
}: LaptopModalProps) {
  const [activeApp, setActiveApp] = useState<LaptopApp>(initialApp);
  const [homeworkCat, setHomeworkCat] = useState<HomeworkCategory>('cooking');

  // --- Cooking State ---
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);
  const [cookResult, setCookResult] = useState<{ good: boolean; text: string } | null>(null);

  // --- Math State ---
  const [mathInputs, setMathInputs] = useState<Record<number, string>>({});
  const [mathGraded, setMathGraded] = useState<Record<number, boolean> | null>(null);

  // --- Humans Study State ---
  const [humanQuestionIdx, setHumanQuestionIdx] = useState(0);
  const [humanAnswer, setHumanAnswer] = useState('');
  const [humanFeedback, setHumanFeedback] = useState<string | null>(null);

  // --- Distraction Course State ---
  const [courseActive, setCourseActive] = useState(false);
  const [trickMode, setTrickMode] = useState<'grimace' | 'banana'>('grimace');
  const [clouds, setClouds] = useState<CloudItem[]>([]);
  const [distractionScore, setDistractionScore] = useState(0);
  const [lastTrickMsg, setLastTrickMsg] = useState<string | null>(null);
  const cloudIdRef = useRef(1);

  // --- Monkey Language State ---
  const [activeVocab, setActiveVocab] = useState<string | null>(null);

  // --- Banana Counting State ---
  const [bananaPhase, setBananaPhase] = useState<'ready' | 'flying' | 'guess' | 'result'>('ready');
  const [bananaCountActual, setBananaCountActual] = useState(3);
  const [flyingBananas, setFlyingBananas] = useState<FlyingBanana[]>([]);
  const [bananaGuess, setBananaGuess] = useState('');
  const [bananaResultMsg, setBananaResultMsg] = useState<{ ok: boolean; msg: string } | null>(null);

  // --- Combination Lock State ---
  const [lockCode, setLockCode] = useState('');
  const [lockUnlocked, setLockUnlocked] = useState(false);
  const [lockError, setLockError] = useState(false);

  // --- Monita Website Browser State ---
  const [websiteReloadKey, setWebsiteReloadKey] = useState(0);
  const [websiteLoaded, setWebsiteLoaded] = useState(false);

  // --- Monita Playlist Audio Player State ---
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTrackId, setCurrentTrackId] = useState<PlaylistTrack['id'] | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioTime, setAudioTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioVolume, setAudioVolume] = useState(0.85);
  const [audioMuted, setAudioMuted] = useState(false);

  const currentTrack = MONITA_PLAYLIST.find((t) => t.id === currentTrackId) ?? null;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = audioMuted ? 0 : audioVolume;
  }, [audioMuted, audioVolume]);

  useEffect(() => {
    return () => {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
    };
  }, []);

  const playTrack = (trackId: PlaylistTrack['id']) => {
    const audio = audioRef.current;
    if (!audio) return;
    setAudioError(null);

    if (currentTrackId === trackId) {
      if (audio.paused) {
        setAudioLoading(true);
        audio
          .play()
          .then(() => {
            setIsPlaying(true);
            setAudioLoading(false);
          })
          .catch(() => {
            setIsPlaying(false);
            setAudioLoading(false);
            setAudioError('Das Lied konnte nicht abgespielt werden. Bitte tippe noch einmal drauf.');
          });
      } else {
        audio.pause();
        setIsPlaying(false);
      }
      return;
    }

    setCurrentTrackId(trackId);
    setAudioTime(0);
    setAudioDuration(0);
    setAudioLoading(true);
    audio.src = `/api/playlist/audio/${encodeURIComponent(trackId)}`;
    audio.currentTime = 0;
    audio
      .play()
      .then(() => {
        setIsPlaying(true);
        setAudioLoading(false);
      })
      .catch(() => {
        setIsPlaying(false);
        setAudioLoading(false);
        setAudioError('Das Lied konnte gerade nicht geladen werden.');
      });
  };

  const stepTrack = (delta: 1 | -1) => {
    const currentIdx = currentTrackId
      ? MONITA_PLAYLIST.findIndex((t) => t.id === currentTrackId)
      : 0;
    const nextIdx = (currentIdx + delta + MONITA_PLAYLIST.length) % MONITA_PLAYLIST.length;
    playTrack(MONITA_PLAYLIST[nextIdx].id);
  };

  // Distraction Course Spawner
  useEffect(() => {
    if (activeApp !== 'distraction' || !courseActive) return;
    const spawn = () => {
      const item = STRESS_ITEMS[Math.floor(Math.random() * STRESS_ITEMS.length)];
      const id = cloudIdRef.current++;
      setClouds((prev) => [
        ...prev.slice(-5),
        {
          id,
          x: 12 + Math.random() * 72,
          y: 12 + Math.random() * 48,
          emoji: item.emoji,
          label: item.label,
        },
      ]);
    };
    spawn();
    const interval = window.setInterval(spawn, 1150);
    return () => window.clearInterval(interval);
  }, [activeApp, courseActive]);

  const toggleIngredient = (id: string) => {
    soundEngine.playClick();
    setCookResult(null);
    setSelectedIngredients((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const evaluateCooking = () => {
    if (selectedIngredients.length < 2) {
      setCookResult({
        good: false,
        text: 'Wähle mindestens 2 Zutaten aus, damit Monita richtig kochen kann!',
      });
      return;
    }

    const hasReis = selectedIngredients.includes('reis');
    const hasBanane = selectedIngredients.includes('banane');
    const unfitting = selectedIngredients.filter((id) => {
      const ing = INGREDIENTS.find((i) => i.id === id);
      return ing?.category === 'savory';
    });

    if (hasReis && hasBanane) {
      if (unfitting.length === 0) {
        soundEngine.playSparkle();
        setCookResult({
          good: true,
          text: 'Perfekt! Reis und Banane sind zusammen eine Traumkombination! Monita schlemmt glücklich.',
        });
      } else {
        soundEngine.playMonkeySound('brr');
        const names = unfitting
          .map((u) => INGREDIENTS.find((i) => i.id === u)?.label)
          .join(', ');
        setCookResult({
          good: false,
          text: `Oh je! Reis und Banane allein wären super gewesen, aber mit ${names} passt das leider überhaupt nicht zusammen!`,
        });
      }
      return;
    }

    if (unfitting.length > 0 && selectedIngredients.some((id) => {
      const ing = INGREDIENTS.find((i) => i.id === id);
      return ing?.category === 'sweet' || ing?.category === 'banana';
    })) {
      soundEngine.playMonkeySound('brr');
      setCookResult({
        good: false,
        text: 'Hmm, süße Früchte mit würzigen Sachen gemischt? Das schmeckt sogar für ein Äffchen sehr wild!',
      });
      return;
    }

    soundEngine.playSparkle();
    setCookResult({
      good: true,
      text: 'Lecker! Eine kreative Mischung — Monita gibt dir dafür einen goldenen Kochlöffel.',
    });
  };

  const evaluateMath = (e: React.FormEvent) => {
    e.preventDefault();
    const results: Record<number, boolean> = {};
    let correctCount = 0;
    MATH_PROBLEMS.forEach((p) => {
      const val = (mathInputs[p.id] || '').trim().toLowerCase();
      const ok = val === p.answer.toLowerCase();
      results[p.id] = ok;
      if (ok) correctCount += 1;
    });
    setMathGraded(results);
    if (correctCount === MATH_PROBLEMS.length) {
      soundEngine.playSparkle();
    } else {
      soundEngine.playClick();
    }
  };

  const evaluateHumanStudy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!humanAnswer.trim()) return;
    soundEngine.playSparkle();
    setHumanFeedback(
      'Richtig! Monita nickt begeistert: „Ahaaa, so funktioniert also diese komische Internet-Sache der Menschen!“',
    );
  };

  const popCloud = (cloud: CloudItem) => {
    soundEngine.playPop();
    setClouds((prev) => prev.filter((c) => c.id !== cloud.id));
    setDistractionScore((s) => s + 1);
    setLastTrickMsg(
      trickMode === 'grimace'
        ? `Grimasse gegen ${cloud.label}! Koala lacht!`
        : `Bananen-Trick gegen ${cloud.label}! Koala ist abgelenkt!`,
    );
  };

  const startBananaRound = () => {
    // 1 to 6 bananas max (6 = Hand!)
    const count = 1 + Math.floor(Math.random() * 6);
    setBananaCountActual(count);
    setBananaGuess('');
    setBananaResultMsg(null);
    const items: FlyingBanana[] = Array.from({ length: count }, (_, idx) => ({
      id: idx,
      topPct: 16 + ((idx * 17) % 62),
      delayMs: idx * 280,
      durationMs: 1350 + (idx % 3) * 180,
      rot: -25 + idx * 14,
    }));
    setFlyingBananas(items);
    setBananaPhase('flying');
    soundEngine.playMonkeySound('uhuh');

    const totalMs = (count - 1) * 280 + 1650;
    window.setTimeout(() => {
      setBananaPhase('guess');
    }, totalMs);
  };

  const checkBananaGuess = (e: React.FormEvent) => {
    e.preventDefault();
    const expected = MONITA_COUNT_SEQUENCE[bananaCountActual - 1];
    const normalized = bananaGuess.trim().toLowerCase();
    const ok = normalized === expected.toLowerCase();
    if (ok) {
      soundEngine.playSparkle();
      setBananaResultMsg({
        ok: true,
        msg: `Richtig! Nach Monitas Zählweise (1, 3, 2, 5, 4, Hand) waren das genau „${expected}“ Bananen!`,
      });
    } else {
      soundEngine.playMonkeySound('lala');
      setBananaResultMsg({
        ok: false,
        msg: `Fast! Monita hat ${bananaCountActual} Bananen gesehen — in ihrer Zählweise (1, 3, 2, 5, 4, Hand) heißt das „${expected}“!`,
      });
    }
    setBananaPhase('result');
  };

  const handleLockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lockCode.trim() === '16102026') {
      setLockError(false);
      setLockUnlocked(true);
      soundEngine.playFirework();
      onTriggerFireworks();
    } else {
      setLockError(true);
      soundEngine.playMonkeySound('brr');
    }
  };

  const navItems: { id: LaptopApp; label: string; icon: React.ReactNode }[] = [
    { id: 'homework', label: 'Offene Hausaufgabe', icon: <Calculator className="h-4 w-4" /> },
    { id: 'distraction', label: 'Ablenkungskurs', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'monkey_lang', label: 'Affensprache', icon: <MessageCircle className="h-4 w-4" /> },
    { id: 'banana_count', label: 'Bananen-Zählen', icon: <Banana className="h-4 w-4" /> },
    { id: 'website', label: 'Die Website der Monita', icon: <Globe className="h-4 w-4" /> },
    { id: 'playlist', label: 'Die Playlist der Monita', icon: <Music className="h-4 w-4" /> },
    {
      id: 'lock',
      label: lockUnlocked ? 'Schloss offen' : 'Zahlenschloss',
      icon: lockUnlocked ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="relative flex h-[min(740px,92vh)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-4 border-pink-300 bg-[#fffafc] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Laptop Top Bar */}
        <div className="flex items-center justify-between gap-4 border-b border-pink-200 bg-gradient-to-r from-pink-100 via-rose-50 to-amber-50 px-5 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-pink-500 text-white">
              <Laptop className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-rose-950 leading-tight">
                Monitas Schul-Laptop
              </h2>
              <p className="text-[11px] text-rose-700">
                Monita-Schule · Lern- & Ablenkungsprogramme
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {currentTrack && activeApp !== 'playlist' && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  playTrack(currentTrack.id);
                }}
                title={isPlaying ? 'Lied pausieren' : 'Lied weiter abspielen'}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-100 whitespace-nowrap cursor-pointer"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span className="max-w-[140px] truncate">{currentTrack.title}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDiary();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-pink-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-pink-50 whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Tagebuch öffnen
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Laptop schließen"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-700 hover:bg-pink-200/60 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* App Navigation Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-pink-100 bg-white px-4 py-2">
          {navItems.map((item) => {
            const active = activeApp === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setActiveApp(item.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-rose-500 text-white shadow-sm'
                    : 'text-stone-600 hover:bg-rose-50 hover:text-rose-900'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Main Screen Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {/* ==================== 1. OFFENE HAUSAUFGABE ==================== */}
          {activeApp === 'homework' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-4">
                <div>
                  <h3 className="font-display text-2xl font-bold text-stone-900">
                    Offene Hausaufgabe
                  </h3>
                  <p className="text-sm text-stone-600">
                    Wähle ein Schulfach — du kannst alles beliebig oft ausprobieren!
                  </p>
                </div>

                {/* 3 Homework Category Tabs */}
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-stone-100 p-1">
                  <button
                    type="button"
                    onClick={() => setHomeworkCat('cooking')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      homeworkCat === 'cooking'
                        ? 'bg-white text-rose-900 shadow-sm'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <ChefHat className="h-3.5 w-3.5" />
                    Kochen üben
                  </button>
                  <button
                    type="button"
                    onClick={() => setHomeworkCat('math')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      homeworkCat === 'math'
                        ? 'bg-white text-rose-900 shadow-sm'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <Calculator className="h-3.5 w-3.5" />
                    Mathe lernen
                  </button>
                  <button
                    type="button"
                    onClick={() => setHomeworkCat('humans')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      homeworkCat === 'humans'
                        ? 'bg-white text-rose-900 shadow-sm'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Menschen studieren
                  </button>
                </div>
              </div>

              {/* A) KOCHEN ÜBEN */}
              {homeworkCat === 'cooking' && (
                <div className="space-y-4">
                  <p className="text-sm text-stone-700">
                    Tippe Zutaten an, um sie in Monitas Rührschüssel zu legen, und probiere aus, was
                    zusammen schmeckt:
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {INGREDIENTS.map((ing) => {
                      const picked = selectedIngredients.includes(ing.id);
                      return (
                        <button
                          key={ing.id}
                          type="button"
                          onClick={() => toggleIngredient(ing.id)}
                          className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-all cursor-pointer ${
                            picked
                              ? 'border-rose-400 bg-rose-50 text-rose-950 shadow-sm'
                              : 'border-stone-200 bg-white text-stone-700 hover:border-rose-200 hover:bg-rose-50/40'
                          }`}
                        >
                          <span className="text-xl" aria-hidden="true">
                            {ing.emoji}
                          </span>
                          <span>{ing.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-sm text-stone-700">
                      <span className="font-semibold text-stone-900">In der Schüssel: </span>
                      {selectedIngredients.length === 0
                        ? 'Noch nichts ausgewählt'
                        : selectedIngredients
                            .map((id) => {
                              const i = INGREDIENTS.find((x) => x.id === id);
                              return `${i?.emoji ?? ''} ${i?.label ?? id}`;
                            })
                            .join(' + ')}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedIngredients([]);
                          setCookResult(null);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Leeren
                      </button>
                      <button
                        type="button"
                        onClick={evaluateCooking}
                        className="rounded-lg bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-600 cursor-pointer"
                      >
                        Zusammen mischen &amp; bewerten
                      </button>
                    </div>
                  </div>

                  {cookResult && (
                    <div
                      className={`flex items-start gap-3 rounded-xl border p-4 text-sm font-medium ${
                        cookResult.good
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                          : 'border-amber-300 bg-amber-50 text-amber-950'
                      }`}
                    >
                      {cookResult.good ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
                      ) : (
                        <XCircle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                      )}
                      <span>{cookResult.text}</span>
                    </div>
                  )}
                </div>
              )}

              {/* B) MATHE LERNEN (Kariertes Papier + Textinputs für Zahlen & "Hand") */}
              {homeworkCat === 'math' && (
                <form
                  onSubmit={evaluateMath}
                  className="math-grid-paper rounded-xl border border-blue-200 p-5 sm:p-6 shadow-inner space-y-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h4 className="font-display text-lg font-bold text-stone-900">
                        Monitas Mathe-Arbeitsblatt
                      </h4>
                      <p className="text-xs text-stone-600">
                        Du kannst Zahlen oder Buchstaben eintragen (z.B. auch „Hand“).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMathInputs({});
                        setMathGraded(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Nochmal üben
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {MATH_PROBLEMS.map((prob) => {
                      const graded = mathGraded ? mathGraded[prob.id] : null;
                      return (
                        <div
                          key={prob.id}
                          className="flex items-center justify-between gap-3 rounded-lg border border-blue-100 bg-white/85 px-4 py-2.5"
                        >
                          <label
                            htmlFor={`math-${prob.id}`}
                            className="font-mono-num text-sm font-semibold text-stone-800 whitespace-nowrap"
                          >
                            {prob.id}. {prob.prompt}
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              id={`math-${prob.id}`}
                              type="text"
                              value={mathInputs[prob.id] || ''}
                              onChange={(e) => {
                                setMathGraded(null);
                                setMathInputs((prev) => ({ ...prev, [prob.id]: e.target.value }));
                              }}
                              placeholder="?"
                              className="w-24 rounded-md border border-blue-200 bg-white px-2.5 py-1.5 text-center font-mono-num text-sm font-semibold text-stone-900 focus:border-rose-400 focus:outline-none"
                            />
                            {graded === true && (
                              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                            )}
                            {graded === false && (
                              <XCircle className="h-5 w-5 text-rose-500 shrink-0" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {mathGraded ? (
                      <p className="text-sm font-semibold text-stone-800">
                        Auswertung:{' '}
                        {Object.values(mathGraded).filter(Boolean).length} von{' '}
                        {MATH_PROBLEMS.length} Aufgaben nach Monitas Logik richtig!
                      </p>
                    ) : (
                      <span className="text-xs text-stone-500">
                        Tipp: Monita rechnet ganz nach ihrem eigenen Affen-Kopf!
                      </span>
                    )}
                    <button
                      type="submit"
                      className="rounded-lg bg-rose-500 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-600 cursor-pointer"
                    >
                      Hausaufgabe prüfen
                    </button>
                  </div>
                </form>
              )}

              {/* C) MENSCHEN STUDIEREN */}
              {homeworkCat === 'humans' && (
                <form onSubmit={evaluateHumanStudy} className="space-y-4">
                  <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-5 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-rose-700">
                        Forschungsfrage {humanQuestionIdx + 1} von {HUMAN_QUESTIONS.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setHumanQuestionIdx((i) => (i + 1) % HUMAN_QUESTIONS.length);
                          setHumanAnswer('');
                          setHumanFeedback(null);
                        }}
                        className="text-xs font-semibold text-rose-700 hover:text-rose-950 underline cursor-pointer"
                      >
                        Andere Frage testen
                      </button>
                    </div>
                    <h4 className="font-display text-xl font-bold text-stone-900">
                      „{HUMAN_QUESTIONS[humanQuestionIdx]}“
                    </h4>
                    <textarea
                      rows={4}
                      value={humanAnswer}
                      onChange={(e) => {
                        setHumanFeedback(null);
                        setHumanAnswer(e.target.value);
                      }}
                      placeholder="Erkläre es Monita in deinen eigenen Worten..."
                      className="w-full rounded-xl border border-rose-200 bg-white p-3.5 text-sm text-stone-900 focus:border-rose-400 focus:outline-none"
                      required
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setHumanAnswer('');
                          setHumanFeedback(null);
                        }}
                        className="rounded-lg border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                      >
                        Neu antworten
                      </button>
                      <button
                        type="submit"
                        className="rounded-lg bg-rose-500 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-600 cursor-pointer"
                      >
                        Antwort abgeben
                      </button>
                    </div>
                  </div>

                  {humanFeedback && (
                    <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-950">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
                      <span>{humanFeedback}</span>
                    </div>
                  )}
                </form>
              )}
            </div>
          )}

          {/* ==================== 2. ABLENKUNGSKURS ==================== */}
          {activeApp === 'distraction' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-2xl font-bold text-stone-900">
                    Monitas Ablenkungskurs
                  </h3>
                  <p className="text-sm text-stone-600">
                    Klicke die Erwachsenen-Stress-Wolken über Koalas Kopf weg!
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-1">
                    <button
                      type="button"
                      onClick={() => setTrickMode('grimace')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                        trickMode === 'grimace' ? 'bg-white text-rose-900 shadow-sm' : 'text-stone-600'
                      }`}
                    >
                      😜 Grimasse
                    </button>
                    <button
                      type="button"
                      onClick={() => setTrickMode('banana')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                        trickMode === 'banana' ? 'bg-white text-rose-900 shadow-sm' : 'text-stone-600'
                      }`}
                    >
                      🍌 Bananen-Trick
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCourseActive((v) => !v);
                      if (!courseActive) setClouds([]);
                    }}
                    className="rounded-lg bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-600 cursor-pointer"
                  >
                    {courseActive ? 'Pause' : 'Kurs starten'}
                  </button>
                </div>
              </div>

              <div className="relative h-80 w-full overflow-hidden rounded-2xl border border-sky-200 bg-gradient-to-b from-sky-50 to-amber-50">
                {/* Score & Feedback */}
                <div className="absolute left-4 top-3 z-10 flex items-center gap-3 text-xs font-semibold text-stone-700">
                  <span className="font-mono-num">Abgelenkte Wolken: {distractionScore}</span>
                  {lastTrickMsg && <span className="text-rose-700">· {lastTrickMsg}</span>}
                </div>

                {/* Popping Stress Clouds (never angry emojis!) */}
                {clouds.map((cloud) => (
                  <button
                    key={cloud.id}
                    type="button"
                    onClick={() => popCloud(cloud)}
                    style={{ left: `${cloud.x}%`, top: `${cloud.y}%` }}
                    className="absolute z-10 flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-md hover:scale-105 hover:border-rose-300 transition-transform cursor-pointer"
                  >
                    <span className="text-lg">{cloud.emoji}</span>
                    <span>{cloud.label}</span>
                  </button>
                ))}

                {/* Cute Koala sitting at bottom */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center">
                  <div className="text-5xl select-none" aria-hidden="true">
                    🐨
                  </div>
                  <p className="mt-1 text-xs font-semibold text-stone-700">
                    {clouds.length === 0
                      ? 'Koala ist ganz entspannt!'
                      : 'Tippe die Wolken über Koalas Kopf an!'}
                  </p>
                </div>

                {!courseActive && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/75 p-6 text-center">
                    <p className="font-display text-lg font-bold text-stone-900">
                      Bereit für den Ablenkungskurs?
                    </p>
                    <p className="mt-1 text-sm text-stone-600 max-w-md">
                      Über Koalas Kopf tauchen lauter Erwachsenendinge (Laptop, Kochen, Papiere,
                      Handy, WLAN) auf — klicke sie schnell mit lustigen Grimassen oder Bananen-Tricks weg!
                    </p>
                    <button
                      type="button"
                      onClick={() => setCourseActive(true)}
                      className="mt-4 rounded-lg bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-600 cursor-pointer"
                    >
                      Jetzt starten
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== 3. VOKABELTRAINER AFFENSPRACHE ==================== */}
          {activeApp === 'monkey_lang' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-stone-900">
                  Vokabeltrainer: Affensprache
                </h3>
                <p className="text-sm text-stone-600">
                  Klicke einen Affenlaut an, um ihn zu hören und auf Deutsch zu übersetzen.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {MONKEY_VOCAB.map((entry) => {
                  const selected = activeVocab === entry.sound;
                  return (
                    <button
                      key={entry.sound}
                      type="button"
                      onClick={() => {
                        soundEngine.playMonkeySound(entry.audio);
                        setActiveVocab(entry.sound);
                      }}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-rose-400 bg-rose-50 shadow-sm'
                          : 'border-stone-200 bg-white hover:border-rose-200'
                      }`}
                    >
                      <div>
                        <p className="font-display text-lg font-bold text-rose-900">
                          „{entry.sound}“
                        </p>
                        <p className="text-sm text-stone-700 mt-0.5">{entry.meaning}</p>
                      </div>
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
                        <Volume2 className="h-4 w-4" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== 4. BANANEN-ZÄHLEN ==================== */}
          {activeApp === 'banana_count' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-stone-900">
                  Fliegende Bananen zählen
                </h3>
                <p className="text-sm text-stone-600">
                  Monitas Rechenlogik: Man zählt{' '}
                  <span className="font-mono-num font-semibold text-rose-700">
                    1 → 3 → 2 → 5 → 4 → Hand
                  </span>{' '}
                  (es gibt keine größere Zahl als „Hand“!).
                </p>
              </div>

              <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-sky-50 flex items-center justify-center">
                {bananaPhase === 'ready' && (
                  <div className="text-center p-6">
                    <p className="text-sm text-stone-700 mb-3">
                      Gleich fliegen höchstens „Hand“ Bananen über den Bildschirm. Zähle mit!
                    </p>
                    <button
                      type="button"
                      onClick={startBananaRound}
                      className="rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-600 cursor-pointer"
                    >
                      Bananen losfliegen lassen!
                    </button>
                  </div>
                )}

                {bananaPhase === 'flying' && (
                  <div className="absolute inset-0">
                    {flyingBananas.map((fb) => (
                      <div
                        key={fb.id}
                        style={{
                          top: `${fb.topPct}%`,
                          animation: `flyBanana ${fb.durationMs}ms linear ${fb.delayMs}ms forwards`,
                          transform: `translateX(-80px) rotate(${fb.rot}deg)`,
                        }}
                        className="absolute left-0 text-4xl select-none"
                      >
                        🍌
                      </div>
                    ))}
                    <style>{`
                      @keyframes flyBanana {
                        0% { left: -12%; opacity: 0.9; }
                        15% { opacity: 1; }
                        100% { left: 108%; opacity: 0.9; }
                      }
                    `}</style>
                  </div>
                )}

                {(bananaPhase === 'guess' || bananaPhase === 'result') && (
                  <form onSubmit={checkBananaGuess} className="w-full max-w-md p-5 space-y-3 text-center">
                    <p className="font-display text-lg font-bold text-stone-900">
                      Wie viele Bananen sind nach Monitas Zählweise geflogen?
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <input
                        type="text"
                        value={bananaGuess}
                        onChange={(e) => setBananaGuess(e.target.value)}
                        placeholder="z.B. 3 oder Hand"
                        className="w-40 rounded-lg border border-amber-300 bg-white px-3 py-2 text-center font-mono-num text-base font-semibold text-stone-900 focus:border-rose-400 focus:outline-none"
                        required
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-rose-500 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600 cursor-pointer"
                      >
                        Prüfen
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                      {MONITA_COUNT_SEQUENCE.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setBananaGuess(opt)}
                          className="rounded-md border border-amber-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-amber-100 cursor-pointer"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>

                    {bananaResultMsg && (
                      <div
                        className={`mt-3 rounded-xl border p-3 text-sm font-medium ${
                          bananaResultMsg.ok
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                            : 'border-amber-200 bg-amber-50 text-amber-950'
                        }`}
                      >
                        {bananaResultMsg.msg}
                        <div className="mt-2">
                          <button
                            type="button"
                            onClick={startBananaRound}
                            className="rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-amber-600 cursor-pointer"
                          >
                            Noch eine Runde
                          </button>
                        </div>
                      </div>
                    )}
                  </form>
                )}
              </div>
            </div>
          )}

          {/* ==================== 5. DIE WEBSITE DER MONITA ==================== */}
          {activeApp === 'website' && (
            <div className="flex h-full min-h-[520px] flex-col overflow-hidden rounded-xl border border-pink-200 bg-white shadow-inner">
              {/* Mini Laptop Browser Toolbar */}
              <div className="flex flex-wrap items-center gap-2 border-b border-pink-100 bg-rose-50/80 px-3 py-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setWebsiteLoaded(false);
                    setWebsiteReloadKey((k) => k + 1);
                  }}
                  title="Startseite laden"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-pink-200 bg-white text-rose-800 hover:bg-pink-50 cursor-pointer"
                >
                  <Home className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setWebsiteLoaded(false);
                    setWebsiteReloadKey((k) => k + 1);
                  }}
                  title="Neu laden"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-pink-200 bg-white text-rose-800 hover:bg-pink-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <div className="flex flex-1 items-center gap-1.5 rounded-md border border-pink-200 bg-white px-3 py-1 text-xs text-stone-700 overflow-hidden">
                  <Globe className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                  <span className="truncate font-mono-num text-[11px]">
                    https://temp-ydtxcuaznwdjqewkbgag.webadorsite.com/
                  </span>
                </div>
              </div>

              {/* Embedded Live Website Frame (proxied via strict single-host allowlist) */}
              <div className="relative flex-1 bg-[#fdf8f3]">
                {!websiteLoaded && (
                  <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#fdf8f3]/90 text-rose-900">
                    <Globe className="h-7 w-7 text-rose-500" />
                    <p className="text-xs font-semibold">Lade die Website der Monita...</p>
                  </div>
                )}
                <iframe
                  key={websiteReloadKey}
                  title="Die Website der Monita"
                  src="/api/monita-website?path=/"
                  sandbox="allow-scripts allow-forms"
                  onLoad={() => setWebsiteLoaded(true)}
                  className="h-full w-full border-0 bg-white"
                />
              </div>
            </div>
          )}

          {/* ==================== 6. DIE PLAYLIST DER MONITA ==================== */}
          {activeApp === 'playlist' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-pink-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-amber-400 text-white shadow-sm">
                    <Music className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-2xl font-bold text-stone-900">
                      Die Playlist der Monita
                    </h3>
                    <p className="text-sm text-stone-600">
                      Tippe ein Lied an — es spielt direkt hier am Laptop ab!
                    </p>
                  </div>
                </div>
                <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
                  {MONITA_PLAYLIST.length} Lieblingslieder
                </span>
              </div>

              {/* Song Selection Cards */}
              <div className="space-y-2.5">
                {MONITA_PLAYLIST.map((track, idx) => {
                  const isSelected = currentTrackId === track.id;
                  const isTrackPlaying = isSelected && isPlaying;
                  const isTrackLoading = isSelected && audioLoading;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => playTrack(track.id)}
                      className={`group flex w-full items-center justify-between gap-4 rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-rose-400 bg-gradient-to-r from-rose-50 via-pink-50 to-amber-50 shadow-md'
                          : 'border-stone-200 bg-white hover:border-rose-300 hover:bg-rose-50/40'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-pink-200 bg-rose-100">
                          <img
                            src={`/api/playlist/cover/${track.id}`}
                            alt={track.title}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                          <div
                            className={`absolute inset-0 flex items-center justify-center transition-colors ${
                              isSelected ? 'bg-rose-950/35' : 'bg-black/20 group-hover:bg-black/35'
                            }`}
                          >
                            {isTrackLoading ? (
                              <Loader2 className="h-5 w-5 animate-spin text-white" />
                            ) : isTrackPlaying ? (
                              <Pause className="h-5 w-5 fill-white text-white" />
                            ) : (
                              <Play className="h-5 w-5 fill-white text-white translate-x-0.5" />
                            )}
                          </div>
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num text-xs font-bold text-rose-500">
                              0{idx + 1}
                            </span>
                            <p className="truncate font-display text-lg font-bold text-stone-900">
                              {track.title}
                            </p>
                          </div>
                          <p className="text-xs text-stone-600 mt-0.5">
                            {isTrackLoading
                              ? 'Wird geladen...'
                              : isTrackPlaying
                              ? 'Spielt gerade ab'
                              : isSelected
                              ? 'Pausiert · Tippen zum Weiterspielen'
                              : 'Tippen zum Abspielen'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {isTrackPlaying && (
                          <div className="flex items-end gap-0.5 h-4" aria-hidden="true">
                            <span className="w-1 h-2 bg-rose-500 rounded-full animate-pulse" />
                            <span className="w-1 h-4 bg-amber-500 rounded-full animate-pulse" />
                            <span className="w-1 h-3 bg-pink-500 rounded-full animate-pulse" />
                          </div>
                        )}
                        <span className="font-mono-num text-xs font-semibold text-stone-500">
                          {isSelected && audioDuration > 0
                            ? formatAudioTime(audioDuration)
                            : track.durationHint}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {audioError && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-950">
                  {audioError}
                </div>
              )}

              {/* Built-In Laptop Music Player Controls */}
              <div className="rounded-2xl border border-pink-200 bg-gradient-to-r from-rose-50/90 via-[#fff9f2] to-amber-50/90 p-4 shadow-inner space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-600">
                      {currentTrack ? (isPlaying ? 'Läuft gerade' : 'Ausgewählt') : 'Bereit zum Abspielen'}
                    </p>
                    <p className="truncate font-display text-base font-bold text-stone-900">
                      {currentTrack ? currentTrack.title : 'Wähle oben eines der 3 Lieder aus'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => stepTrack(-1)}
                      aria-label="Vorheriges Lied"
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-pink-200 bg-white text-rose-800 hover:bg-rose-50 cursor-pointer"
                    >
                      <SkipBack className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => playTrack(currentTrack?.id ?? MONITA_PLAYLIST[0].id)}
                      aria-label={isPlaying ? 'Pause' : 'Abspielen'}
                      className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500 text-white shadow-sm hover:bg-rose-600 cursor-pointer"
                    >
                      {audioLoading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : isPlaying ? (
                        <Pause className="h-5 w-5 fill-white" />
                      ) : (
                        <Play className="h-5 w-5 fill-white translate-x-0.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => stepTrack(1)}
                      aria-label="Nächstes Lied"
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-pink-200 bg-white text-rose-800 hover:bg-rose-50 cursor-pointer"
                    >
                      <SkipForward className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Progress / Seek Bar */}
                <div className="flex items-center gap-3">
                  <span className="font-mono-num text-[11px] font-semibold text-stone-600 w-9 text-right">
                    {formatAudioTime(audioTime)}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={audioDuration || 100}
                    step={0.5}
                    value={Math.min(audioTime, audioDuration || 100)}
                    disabled={!currentTrack || !audioDuration}
                    onChange={(e) => {
                      const nextTime = Number(e.target.value);
                      setAudioTime(nextTime);
                      if (audioRef.current) {
                        audioRef.current.currentTime = nextTime;
                      }
                    }}
                    aria-label="Wiedergabeposition"
                    className="h-2 flex-1 accent-rose-500 cursor-pointer disabled:opacity-40"
                  />
                  <span className="font-mono-num text-[11px] font-semibold text-stone-600 w-9">
                    {audioDuration > 0
                      ? formatAudioTime(audioDuration)
                      : currentTrack?.durationHint ?? '0:00'}
                  </span>
                </div>

                {/* Volume Control */}
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAudioMuted((m) => !m)}
                    aria-label={audioMuted ? 'Ton einschalten' : 'Stummschalten'}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-rose-800 hover:bg-rose-100 cursor-pointer"
                  >
                    {audioMuted || audioVolume === 0 ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={audioMuted ? 0 : audioVolume}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setAudioVolume(v);
                      if (v > 0 && audioMuted) setAudioMuted(false);
                    }}
                    aria-label="Lautstärke"
                    className="h-1.5 w-24 accent-rose-500 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ==================== 7. ZAHLENSCHLOSS ==================== */}
          {activeApp === 'lock' && (
            <div className="mx-auto max-w-md py-4 text-center space-y-5">
              {!lockUnlocked ? (
                <>
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
                    <Lock className="h-8 w-8" />
                  </div>
                  <div>
                    <h3 className="font-display text-2xl font-bold text-stone-900">
                      Geheimes Zahlenschloss
                    </h3>
                    <p className="mt-1 text-sm text-stone-600">
                      Finde den 8-stelligen Geheimcode über die Poster an der Wand und Monitas
                      Tagebuch!
                    </p>
                  </div>

                  <form onSubmit={handleLockSubmit} className="space-y-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      value={lockCode}
                      onChange={(e) => {
                        setLockError(false);
                        setLockCode(e.target.value);
                      }}
                      placeholder="________"
                      className="w-full rounded-xl border-2 border-rose-200 bg-white px-4 py-3 text-center font-mono-num text-2xl font-bold tracking-[0.25em] text-stone-900 focus:border-rose-500 focus:outline-none"
                    />
                    {lockError && (
                      <p className="text-xs font-semibold text-rose-600">
                        Das stimmt noch nicht! Tipp: Tag + Monat vom Koala-Poster + Jahr von der
                        Baumkletter-Urkunde.
                      </p>
                    )}
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-rose-500 px-5 py-3 text-sm font-semibold text-white hover:bg-rose-600 transition-colors cursor-pointer"
                    >
                      Schloss öffnen
                    </button>
                  </form>
                </>
              ) : (
                <div className="relative overflow-hidden rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-rose-50 via-amber-50 to-pink-50 p-7 space-y-4">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-400 text-white shadow-md">
                    <PartyPopper className="h-8 w-8" />
                  </div>
                  <h3 className="font-display text-3xl font-bold text-rose-950">
                    Du bist der beste Koala!
                  </h3>
                  <p className="text-sm text-stone-700 leading-relaxed">
                    Monita jubelt, das geheime Feuerwerk steigt im ganzen Zimmer auf und sie drückt
                    dich ganz fest!
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playFirework();
                      onTriggerFireworks();
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-600 cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4" />
                    Nochmal Feuerwerk zünden!
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Hidden HTML5 Audio Element for Monita's Playlist */}
        <audio
          ref={audioRef}
          preload="none"
          onLoadedMetadata={(e) => {
            const dur = e.currentTarget.duration;
            if (Number.isFinite(dur) && dur > 0) setAudioDuration(dur);
          }}
          onTimeUpdate={(e) => {
            setAudioTime(e.currentTarget.currentTime);
          }}
          onCanPlay={() => setAudioLoading(false)}
          onWaiting={() => setAudioLoading(true)}
          onPlay={() => {
            setIsPlaying(true);
            setAudioLoading(false);
          }}
          onPause={() => setIsPlaying(false)}
          onEnded={() => {
            setIsPlaying(false);
            stepTrack(1);
          }}
          onError={() => {
            setIsPlaying(false);
            setAudioLoading(false);
            setAudioError('Das Lied konnte gerade nicht abgespielt werden.');
          }}
          className="hidden"
        />
      </div>
    </div>
  );
}
