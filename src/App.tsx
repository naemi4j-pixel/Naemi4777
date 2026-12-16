import { useCallback, useEffect, useState } from 'react';
import {
  BedDouble,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Flower2,
  Laptop,
  Star,
  Sun,
  Tent,
  Volume2,
  VolumeX,
} from 'lucide-react';
import DiaryModal, { DEFAULT_DIARY_ENTRY } from './components/DiaryModal';
import FireworksOverlay from './components/FireworksOverlay';
import LaptopModal from './components/LaptopModal';
import RoomViewport from './components/RoomViewport';
import { KoalaStoryModal, PosterModal, RoomStatusBanner } from './components/StoryOverlay';
import {
  DiaryEntry,
  INTERACTION_META,
  InteractiveId,
  MonitaAction,
} from './types/game';
import { soundEngine } from './utils/sound';

const DIARY_STORAGE_KEY = 'monitas-zimmer-diary-v1';

export default function App() {
  const [diaryEntries, setDiaryEntries] = useState<DiaryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(DIARY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DiaryEntry[];
        const hasDefault = parsed.some((e) => e.id === DEFAULT_DIARY_ENTRY.id);
        return hasDefault ? parsed : [DEFAULT_DIARY_ENTRY, ...parsed];
      }
    } catch {
      // Ignore corrupted localStorage
    }
    return [DEFAULT_DIARY_ENTRY];
  });

  useEffect(() => {
    try {
      localStorage.setItem(DIARY_STORAGE_KEY, JSON.stringify(diaryEntries));
    } catch {
      // Ignore storage quota errors
    }
  }, [diaryEntries]);

  const [hoveredId, setHoveredId] = useState<InteractiveId | null>(null);
  const [pendingCommand, setPendingCommand] = useState<{ id: InteractiveId; seq: number } | null>(null);

  const [lightsOff, setLightsOff] = useState(false);
  const [pillowCaveOpen, setPillowCaveOpen] = useState(false);
  const [flowerCrownOn, setFlowerCrownOn] = useState(false);
  const [actionState, setActionState] = useState<MonitaAction>('idle');

  const [diaryOpen, setDiaryOpen] = useState(false);
  const [laptopOpen, setLaptopOpen] = useState(false);
  const [koalaStoryOpen, setKoalaStoryOpen] = useState(false);
  const [posterOpen, setPosterOpen] = useState<'poster_koala' | 'poster_tree' | null>(null);
  const [statusBanner, setStatusBanner] = useState<
    'reaching_sun' | 'sleeping' | 'pillow_cave' | 'bananas' | null
  >(null);

  const [fireworkSeq, setFireworkSeq] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<'overview' | 'desk' | 'bed' | 'window'>('overview');
  const [cameraPresetSeq, setCameraPresetSeq] = useState(0);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [flowerToast, setFlowerToast] = useState<string | null>(null);

  const sendMonitaTo = useCallback((id: InteractiveId) => {
    soundEngine.playClick();
    // Reset temporary bed/cave states when walking somewhere else
    if (id !== 'bed') {
      setLightsOff(false);
    }
    if (id !== 'pillows') {
      setPillowCaveOpen(false);
    }
    setKoalaStoryOpen(false);
    setStatusBanner(null);
    setActionState('walking');
    setPendingCommand((prev) => ({ id, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const handleArriveAtObject = useCallback(
    (id: InteractiveId) => {
      switch (id) {
        case 'diary':
          setActionState('at_diary');
          setDiaryOpen(true);
          soundEngine.playSparkle();
          break;
        case 'laptop':
          setActionState('at_laptop');
          setLaptopOpen(true);
          soundEngine.playSparkle();
          break;
        case 'koala':
          setActionState('listening_koala');
          setKoalaStoryOpen(true);
          soundEngine.playMonkeySound('sleepy');
          break;
        case 'window':
          setActionState('reaching_sun');
          setStatusBanner('reaching_sun');
          soundEngine.playMonkeySound('uhuh');
          break;
        case 'bed':
          setPillowCaveOpen(false);
          setLightsOff((prev) => {
            const next = !prev;
            setActionState(next ? 'sleeping' : 'idle');
            setStatusBanner(next ? 'sleeping' : null);
            soundEngine.playMonkeySound(next ? 'sleepy' : 'giggle');
            return next;
          });
          break;
        case 'pillows':
          setLightsOff(false);
          setPillowCaveOpen((prev) => {
            const next = !prev;
            setActionState(next ? 'pillow_cave' : 'idle');
            setStatusBanner(next ? 'pillow_cave' : null);
            soundEngine.playSparkle();
            return next;
          });
          break;
        case 'poster_koala':
        case 'poster_tree':
          setActionState('admiring');
          setPosterOpen(id);
          break;
        case 'bananas':
          setActionState('admiring');
          setStatusBanner('bananas');
          soundEngine.playMonkeySound('uhuh');
          break;
        case 'flowers':
          setFlowerCrownOn((prev) => {
            const next = !prev;
            setFlowerToast(
              next
                ? 'Monita hat sich Blumen auf den Kopf gesteckt!'
                : 'Monita hat den Blumenkranz wieder abgelegt.',
            );
            window.setTimeout(() => setFlowerToast(null), 3200);
            soundEngine.playMonkeySound('giggle');
            return next;
          });
          setActionState('idle');
          break;
      }
    },
    [],
  );

  const selectCamera = (preset: 'overview' | 'desk' | 'bed' | 'window') => {
    soundEngine.playClick();
    setCameraPreset(preset);
    setCameraPresetSeq((s) => s + 1);
  };

  const toggleMute = () => {
    const next = !muted;
    soundEngine.muted = next;
    setMuted(next);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#2a1f28]">
      {/* Full-Viewport 3D Scene */}
      <RoomViewport
        pendingCommand={pendingCommand}
        lightsOff={lightsOff}
        pillowCaveOpen={pillowCaveOpen}
        flowerCrownOn={flowerCrownOn}
        laptopOpen={laptopOpen}
        actionState={actionState}
        fireworkSeq={fireworkSeq}
        cameraPreset={cameraPreset}
        cameraPresetSeq={cameraPresetSeq}
        onArriveAtObject={handleArriveAtObject}
        onHoverChange={setHoveredId}
      />

      {/* Minimal Top-Left Header */}
      <header className="pointer-events-none fixed left-4 top-4 z-10 flex items-center gap-3">
        <div className="pointer-events-auto rounded-xl border border-rose-200/80 bg-[#fffaf7]/95 px-4 py-2.5 shadow-md">
          <h1 className="font-display text-lg font-bold text-rose-950 leading-none">
            Monitas Zimmer
          </h1>
          <p className="mt-1 text-xs text-stone-600">
            Tippe auf Dinge im Zimmer — Monita läuft hin!
          </p>
        </div>

        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? 'Ton einschalten' : 'Ton stummschalten'}
          className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200/80 bg-[#fffaf7]/95 text-rose-800 shadow-md hover:bg-rose-50 transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </header>

      {/* Subtle Hover Tooltip */}
      {hoveredId && !diaryOpen && !laptopOpen && !posterOpen && (
        <div className="pointer-events-none fixed top-4 left-1/2 z-10 -translate-x-1/2 rounded-xl border border-amber-200 bg-[#fffdf7]/95 px-4 py-2 text-center shadow-lg">
          <p className="text-xs font-bold text-rose-950">{INTERACTION_META[hoveredId].label}</p>
          <p className="text-[11px] text-stone-600">{INTERACTION_META[hoveredId].hint}</p>
        </div>
      )}

      {/* Flower Crown Toast */}
      {flowerToast && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-20 -translate-x-1/2 rounded-xl border border-rose-200 bg-[#fffaf7] px-4 py-2 text-xs font-semibold text-rose-900 shadow-lg">
          {flowerToast}
        </div>
      )}

      {/* Koala Endless Bedtime Story Overlay */}
      {koalaStoryOpen && (
        <KoalaStoryModal
          onClose={() => {
            setKoalaStoryOpen(false);
            setActionState('idle');
          }}
        />
      )}

      {/* Room Status Banner (Sun, Sleeping Dream, Pillow Cave, Bananas) */}
      {statusBanner && !diaryOpen && !laptopOpen && (
        <RoomStatusBanner
          mode={statusBanner}
          onAction={() => {
            if (statusBanner === 'sleeping') {
              setLightsOff(false);
              setActionState('idle');
            } else if (statusBanner === 'pillow_cave') {
              setPillowCaveOpen(false);
              setActionState('idle');
            } else {
              setActionState('idle');
            }
            setStatusBanner(null);
          }}
          onDismiss={() => setStatusBanner(null)}
        />
      )}

      {/* Collapsible Bottom Control Dock */}
      <div className="fixed bottom-4 left-1/2 z-10 -translate-x-1/2 flex flex-col items-center max-w-[95vw]">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg rounded-b-md border border-rose-200 bg-[#fffaf7]/95 px-3 py-1 text-[11px] font-semibold text-rose-900 shadow-sm hover:bg-rose-50 cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              Steuerung einblenden
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              Steuerung ausblenden
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-rose-200/90 bg-[#fffaf7]/95 px-3.5 py-2.5 shadow-xl">
            {/* Walk-to shortcuts */}
            <div className="flex flex-wrap items-center justify-center gap-1">
              <button
                type="button"
                onClick={() => sendMonitaTo('laptop')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-600 whitespace-nowrap cursor-pointer"
              >
                <Laptop className="h-3.5 w-3.5" />
                Laptop
              </button>
              <button
                type="button"
                onClick={() => sendMonitaTo('diary')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-50 whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Tagebuch
              </button>
              <button
                type="button"
                onClick={() => sendMonitaTo('koala')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-50 whitespace-nowrap cursor-pointer"
              >
                <Star className="h-3.5 w-3.5" />
                Koala
              </button>
              <button
                type="button"
                onClick={() => sendMonitaTo('pillows')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-50 whitespace-nowrap cursor-pointer"
              >
                <Tent className="h-3.5 w-3.5" />
                Kissenhöhle
              </button>
              <button
                type="button"
                onClick={() => sendMonitaTo('bed')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-50 whitespace-nowrap cursor-pointer"
              >
                <BedDouble className="h-3.5 w-3.5" />
                Schlafen
              </button>
              <button
                type="button"
                onClick={() => sendMonitaTo('window')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-50 whitespace-nowrap cursor-pointer"
              >
                <Sun className="h-3.5 w-3.5" />
                Sonne
              </button>
              <button
                type="button"
                onClick={() => sendMonitaTo('flowers')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-50 whitespace-nowrap cursor-pointer"
              >
                <Flower2 className="h-3.5 w-3.5" />
                Blumen
              </button>
            </div>

            <div className="hidden sm:block h-5 w-px bg-rose-200" aria-hidden="true" />

            {/* Camera Angle Presets */}
            <div className="flex items-center gap-1 rounded-lg bg-rose-100/70 p-0.5">
              {(
                [
                  ['overview', 'Zimmer'],
                  ['bed', 'Bett'],
                  ['desk', 'Schreibtisch'],
                  ['window', 'Fenster'],
                ] as const
              ).map(([preset, label]) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => selectCamera(preset)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                    cameraPreset === preset
                      ? 'bg-white text-rose-950 shadow-sm'
                      : 'text-rose-800 hover:text-rose-950'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Diary Modal */}
      {diaryOpen && (
        <DiaryModal
          entries={diaryEntries}
          onSaveEntry={(entry) => setDiaryEntries((prev) => [entry, ...prev])}
          onDeleteEntry={(id) =>
            setDiaryEntries((prev) => prev.filter((item) => item.id !== id))
          }
          onClose={() => {
            setDiaryOpen(false);
            setActionState('idle');
          }}
        />
      )}

      {/* Laptop Modal */}
      {laptopOpen && (
        <LaptopModal
          initialApp="homework"
          onClose={() => {
            setLaptopOpen(false);
            setActionState('idle');
          }}
          onOpenDiary={() => {
            setDiaryOpen(true);
          }}
          onTriggerFireworks={() => setFireworkSeq((s) => s + 1)}
        />
      )}

      {/* Poster Inspector Modal */}
      {posterOpen && (
        <PosterModal
          posterId={posterOpen}
          onClose={() => {
            setPosterOpen(null);
            setActionState('idle');
          }}
        />
      )}

      {/* Celebratory Fireworks Overlay */}
      <FireworksOverlay activeSeq={fireworkSeq} />
    </div>
  );
}
