import { useEffect, useState } from 'react';
import { Award, Moon, Sparkles, Star, Sun, Tent, X } from 'lucide-react';
import { soundEngine } from '../utils/sound';

const STORY_STEPS = [
  'Es war einmal eine Ameise,',
  'aja die Ameisen, sie sind fleißig und haben eine Königin genauso wie die Bienen,',
  'aja die Bienen, sie sind fleißig und haben eine Königin genauso wie die Ameisen,',
  'aja die Ameisen, sie sind fleißig und haben eine Königin genauso wie die Bienen,',
  'aja die Bienen, sie sind fleißig und haben eine Königin genauso wie die Ameisen...',
];

interface KoalaStoryModalProps {
  onClose: () => void;
}

export function KoalaStoryModal({ onClose }: KoalaStoryModalProps) {
  const [stepIndex, setStepIndex] = useState(2);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (!autoPlay) return;
    const id = window.setInterval(() => {
      setStepIndex((prev) => prev + 1);
    }, 3400);
    return () => window.clearInterval(id);
  }, [autoPlay]);

  const visibleLines = Array.from({ length: Math.min(stepIndex + 1, 8) }, (_, idx) => {
    const actualIdx = stepIndex >= 8 ? stepIndex - 7 + idx : idx;
    if (actualIdx === 0) return STORY_STEPS[0];
    return actualIdx % 2 === 1 ? STORY_STEPS[1] : STORY_STEPS[2];
  });

  return (
    <div className="fixed bottom-28 left-1/2 z-20 w-[min(560px,92vw)] -translate-x-1/2 rounded-2xl border border-stone-200 bg-[#fffdf9] p-5 shadow-2xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-stone-500">
            Koala-Stofftier · Gutenacht-Geschichte
          </p>
          <h3 className="font-display text-lg font-bold text-stone-900">
            Die endlose Ameisen-und-Bienen-Geschichte
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Geschichte schließen"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 max-h-40 overflow-y-auto rounded-xl border border-amber-100 bg-amber-50/70 p-3.5 text-sm leading-relaxed text-stone-800 space-y-1.5">
        {visibleLines.map((line, i) => (
          <p key={i} className={i === visibleLines.length - 1 ? 'font-medium text-amber-950' : 'text-stone-600'}>
            {line}
          </p>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setAutoPlay((v) => !v)}
          className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
        >
          {autoPlay ? 'Auto-Erzählen: An' : 'Auto-Erzählen: Aus'}
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playMonkeySound('sleepy');
              setStepIndex((s) => s + 1);
            }}
            className="rounded-lg bg-rose-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-600 cursor-pointer"
          >
            Weiter zuhören
          </button>
        </div>
      </div>
    </div>
  );
}

interface PosterModalProps {
  posterId: 'poster_koala' | 'poster_tree';
  onClose: () => void;
}

export function PosterModal({ posterId, onClose }: PosterModalProps) {
  const isKoala = posterId === 'poster_koala';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border-4 border-amber-200 bg-[#fffaf3] p-6 shadow-2xl text-center space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Poster schließen"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {isKoala ? (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600">
              <Star className="h-8 w-8 fill-amber-400" />
            </div>
            <h3 className="font-display text-2xl font-bold text-rose-950">
              Koala ist der beste Besitzer
            </h3>
            <p className="text-sm text-stone-600 leading-relaxed">
              Handgemaltes Poster von Monita mit einem kuscheligen Koala und goldenen Sternen.
            </p>
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
              <p className="text-xs font-semibold text-rose-700">Datum unten rechts in Rosa:</p>
              <p className="font-mono-num text-xl font-bold text-rose-950 mt-0.5">
                Seit dem 16.10.!
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Award className="h-8 w-8" />
            </div>
            <h3 className="font-display text-2xl font-bold text-emerald-950">
              Auszeichnung für am höchsten auf Bäume zu klettern
            </h3>
            <p className="text-sm text-stone-600 leading-relaxed">
              Offizielle Dschungel-Urkunde mit goldener Medaille, verliehen an die tapferste kleine Kletter-Äffin.
            </p>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
              <p className="text-xs font-semibold text-emerald-700">Urkunden-Stempel:</p>
              <p className="font-mono-num text-xl font-bold text-emerald-950 mt-0.5">
                Jahr: 2026 · 1. Platz Monita
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface RoomStatusBannerProps {
  mode: 'reaching_sun' | 'sleeping' | 'pillow_cave' | 'bananas';
  onAction: () => void;
  onDismiss: () => void;
}

export function RoomStatusBanner({ mode, onAction, onDismiss }: RoomStatusBannerProps) {
  const config = {
    reaching_sun: {
      icon: <Sun className="h-5 w-5 text-amber-500" />,
      title: 'Die runde Banane am Himmel!',
      body: 'Monita hüpft so hoch sie kann und greift nach der Sonne — aber fangen und essen kann sie sie leider nicht.',
      btn: 'Wieder runterkommen',
    },
    sleeping: {
      icon: <Moon className="h-5 w-5 text-indigo-400" />,
      title: 'Licht aus · Monita träumt süß',
      body: 'Eingekuschelt unter der Decke träumt Monita von fliegenden goldenen Bananen und ihrem Koala.',
      btn: 'Aufwachen & Licht an',
    },
    pillow_cave: {
      icon: <Tent className="h-5 w-5 text-amber-500" />,
      title: 'Gemütliche Kissenhöhle mit Lichterkette',
      body: 'Die Kissen haben sich zu einer warmen kleinen Höhle gestapelt und Monita sitzt mittendrin!',
      btn: 'Höhle wieder abbauen',
    },
    bananas: {
      icon: <Sparkles className="h-5 w-5 text-yellow-500" />,
      title: 'Monitas Bananen-Sammlung',
      body: 'Bananen-Girlande, Bananen-Schale und das Riesen-Bananenkissen — alles riecht nach Bananenglück!',
      btn: 'Weiter umschauen',
    },
  }[mode];

  return (
    <div className="fixed bottom-28 left-1/2 z-20 w-[min(520px,92vw)] -translate-x-1/2 rounded-2xl border border-stone-200 bg-[#fffdf9] p-4 shadow-2xl flex items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 border border-amber-100">
          {config.icon}
        </div>
        <div>
          <h4 className="font-display text-base font-bold text-stone-900">{config.title}</h4>
          <p className="text-xs text-stone-600 mt-0.5 leading-relaxed">{config.body}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onAction}
          className="rounded-lg bg-rose-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-600 whitespace-nowrap cursor-pointer"
        >
          {config.btn}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Hinweis schließen"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 hover:bg-stone-100 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
