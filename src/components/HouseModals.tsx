import { useState } from 'react';
import { BookOpen, ChefHat, ChevronLeft, ChevronRight, Sparkles, Utensils, X } from 'lucide-react';
import { soundEngine } from '../utils/sound';

// ============================================================================
// FRIDGE SNACK & COOKING MODAL
// ============================================================================

interface Ingredient {
  id: string;
  label: string;
  emoji: string;
  savory?: boolean;
}

const FRIDGE_INGREDIENTS: Ingredient[] = [
  { id: 'reis', label: 'Reis', emoji: '🍚' },
  { id: 'banane', label: 'Banane', emoji: '🍌' },
  { id: 'brot', label: 'Brot', emoji: '🍞' },
  { id: 'honig', label: 'Honig', emoji: '🍯' },
  { id: 'beeren', label: 'Beeren', emoji: '🍓' },
  { id: 'yogurth', label: 'Yogurth', emoji: '🥛' },
  { id: 'ananas', label: 'Ananas', emoji: '🍍' },
  { id: 'avocado', label: 'Avocado', emoji: '🥑' },
  { id: 'salat', label: 'Salat', emoji: '🥗', savory: true },
  { id: 'fleisch', label: 'Fleisch', emoji: '🥩', savory: true },
  { id: 'kaese', label: 'Käse', emoji: '🧀', savory: true },
];

function evaluateMeal(ids: string[]): { isGood: boolean; feedback: string } {
  if (ids.length === 0) {
    return { isGood: false, feedback: 'Wähle mindestens eine Zutat aus dem Kühlschrank!' };
  }
  const hasReis = ids.includes('reis');
  const hasBanane = ids.includes('banane');
  const hasSavory = ids.some((id) => FRIDGE_INGREDIENTS.find((i) => i.id === id)?.savory);
  const hasSweet = ids.some((id) => ['banane', 'honig', 'beeren', 'ananas', 'yogurth'].includes(id));

  if (hasReis && hasBanane && !hasSavory) {
    return {
      isGood: true,
      feedback: 'Reis und Banane zusammen! Das ist Monitas absolutes Lieblingsessen.',
    };
  }
  if (hasReis && hasBanane && hasSavory) {
    return {
      isGood: false,
      feedback: 'Oje — Reis und Banane mit etwas Unpassendem gemischt! Monita verzieht lieb das Gesicht.',
    };
  }
  if (hasSweet && hasSavory) {
    return {
      isGood: false,
      feedback: 'Süßes und Deftiges durcheinander? Monita probiert tapfer, findet es aber etwas seltsam!',
    };
  }
  if (ids.includes('brot') && (ids.includes('honig') || ids.includes('banane') || ids.length === 1)) {
    return {
      isGood: true,
      feedback: 'Köstliches Brot — genau wie vor der Monita-Schule!',
    };
  }
  if (hasSavory && !hasSweet) {
    return {
      isGood: true,
      feedback: 'Eine kräftige Mahlzeit! Monita mampft alles zufrieden auf.',
    };
  }
  return {
    isGood: true,
    feedback: 'Fruchtig, frisch und lecker! Monita strahlt über beide Ohren.',
  };
}

interface FridgeModalProps {
  onClose: () => void;
  onServeFood: (result: { isGood: boolean; isBanana: boolean; message: string }) => void;
}

export function FridgeModal({ onClose, onServeFood }: FridgeModalProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [cookedResult, setCookedResult] = useState<{ isGood: boolean; feedback: string } | null>(null);

  const toggleIngredient = (id: string) => {
    soundEngine.playClick();
    setCookedResult(null);
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleCook = () => {
    if (selected.length === 0) return;
    const res = evaluateMeal(selected);
    setCookedResult(res);
    if (res.isGood) {
      soundEngine.playSparkle();
    } else {
      soundEngine.playMonkeySound('brr');
    }
  };

  const handleFeedCooked = () => {
    if (!cookedResult) return;
    onServeFood({
      isGood: cookedResult.isGood,
      isBanana: selected.length === 1 && selected[0] === 'banane',
      message: cookedResult.feedback,
    });
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-2xl border-4 border-emerald-200 bg-[#fdf8ef] p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-amber-200 pb-3">
          <div>
            <p className="text-xs font-semibold text-emerald-700">Küche · Monitas Kühlschrank</p>
            <h2 className="font-display text-2xl font-bold text-stone-900">
              Snack holen oder kochen
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kühlschrank schließen"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 hover:bg-amber-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Snacks */}
        <div className="mt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Schneller Snack für Monita
          </h3>
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                onServeFood({
                  isGood: true,
                  isBanana: false,
                  message: 'Monita knabbert zufrieden an ihrem leckeren Brot!',
                })
              }
              className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-left hover:bg-amber-100 transition-colors cursor-pointer"
            >
              <span className="text-2xl">🍞</span>
              <div>
                <p className="text-sm font-bold text-stone-900">Ein Brot geben</p>
                <p className="text-xs text-stone-600">Knuspriges Brot wie am Morgen</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                onServeFood({
                  isGood: true,
                  isBanana: true,
                  message: 'Eine Banane! Monita macht einen riesigen Freudensprung!',
                })
              }
              className="flex items-center gap-3 rounded-xl border border-yellow-300 bg-yellow-100/80 px-4 py-3 text-left hover:bg-yellow-200 transition-colors cursor-pointer"
            >
              <span className="text-2xl">🍌</span>
              <div>
                <p className="text-sm font-bold text-stone-900">Eine Banane geben</p>
                <p className="text-xs text-stone-600">Monita hüpft voller Freude!</p>
              </div>
            </button>
          </div>
        </div>

        {/* Cook a Meal Together */}
        <div className="mt-5 rounded-xl border border-emerald-200 bg-[#f4faf4] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ChefHat className="h-4 w-4 text-emerald-700" />
              <h3 className="text-sm font-bold text-emerald-950">Für Monita etwas kochen</h3>
            </div>
            {selected.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelected([]);
                  setCookedResult(null);
                }}
                className="text-xs font-medium text-stone-500 hover:text-stone-800 cursor-pointer"
              >
                Topf leeren
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-stone-600">
            Wähle Zutaten aus, koche sie zusammen und serviere Monita dein Gericht!
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {FRIDGE_INGREDIENTS.map((item) => {
              const active = selected.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleIngredient(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-emerald-500 bg-emerald-600 text-white shadow-sm'
                      : 'border-amber-200 bg-[#fffaf0] text-stone-800 hover:bg-amber-50'
                  }`}
                >
                  <span>{item.emoji}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={selected.length === 0}
              onClick={handleCook}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-45 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Jetzt zusammen kochen ({selected.length})
            </button>

            {cookedResult && (
              <button
                type="button"
                onClick={handleFeedCooked}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-600 cursor-pointer"
              >
                <Utensils className="h-3.5 w-3.5" />
                Monita servieren & probieren lassen
              </button>
            )}
          </div>

          {cookedResult && (
            <div
              className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                cookedResult.isGood
                  ? 'border-emerald-300 bg-emerald-100/80 text-emerald-950'
                  : 'border-amber-300 bg-amber-100/80 text-amber-950'
              }`}
            >
              {cookedResult.feedback}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// LIVING ROOM BOOK READER MODAL
// ============================================================================

export type BookId = 'book_koalas' | 'book_bananas' | 'book_humans' | 'book_monita';

interface BookContent {
  title: string;
  subtitle: string;
  accent: string;
  pages: { heading: string; text: string }[];
}

const BOOKS: Record<BookId, BookContent> = {
  book_koalas: {
    title: 'Das große Buch der Koalas',
    subtitle: 'Monitas Lieblingskapitel über den allerbesten Besitzer',
    accent: 'border-slate-300 bg-slate-50',
    pages: [
      {
        heading: 'Kapitel 1 · Warum Koalas so toll sind',
        text: 'Koalas sind kuschelige, ruhige und ganz besonders kluge Wesen. Sie können stundenlang entspannt zuhören und erzählen vor dem Einschlafen die allerbesten Geschichten über Ameisen und Bienen.',
      },
      {
        heading: 'Kapitel 2 · Koala & Monita',
        text: 'Ein Koala passt auf seine kleine Monita auf, schenkt ihr Bananen über das geheimnisvolle Internet und freut sich riesig, wenn Monita sich Blumen auf den Kopf steckt und ihn von Erwachsenendingen ablenkt.',
      },
    ],
  },
  book_bananas: {
    title: 'Alles über Bananen',
    subtitle: 'Krumm, gelb und einfach unwiderstehlich',
    accent: 'border-yellow-300 bg-yellow-50',
    pages: [
      {
        heading: 'Kapitel 1 · Die echte Banane',
        text: 'Bananen wachsen in großen Büscheln an sonnigen Stauden. Sie schmecken roh, im Obstsalat und ganz besonders zusammen mit gekochtem Reis!',
      },
      {
        heading: 'Kapitel 2 · Die runde Banane am Himmel',
        text: 'Tagsüber schwebt eine große, leuchtende runde Banane am Himmel. Sie macht das ganze Haus schön hell — aber selbst wenn Monita noch so hoch springt, fangen und essen kann man sie leider nicht.',
      },
    ],
  },
  book_humans: {
    title: 'Menschen verstehen leicht gemacht',
    subtitle: 'Studienmaterial für die Monita-Schule',
    accent: 'border-sky-300 bg-sky-50',
    pages: [
      {
        heading: 'Kapitel 1 · Wichtige Erwachsenendinge',
        text: 'Manchmal sitzen Menschen vor leuchtenden Bildschirmen und erledigen „wichtige Erwachsenendinge“. Dabei tippen sie schnell auf Tasten und schauen ganz ernst.',
      },
      {
        heading: 'Kapitel 2 · Das Internet',
        text: 'Niemand im Affenwald weiß genau, wie das Internet funktioniert — aber fest steht: irgendwie sorgt es dafür, dass immer wieder frische Bananen bei Monita ankommen!',
      },
    ],
  },
  book_monita: {
    title: 'Monitas Welt & Abenteuer',
    subtitle: 'Klettern, Verstecken und fröhliche Tage',
    accent: 'border-rose-300 bg-rose-50',
    pages: [
      {
        heading: 'Kapitel 1 · Kletterkönigin 2026',
        text: 'Kein Seil ist zu lang und kein Ast zu hoch: Monita klettert mit Schwanz und Pfötchen flink bis ganz nach oben und winkt fröhlich herunter.',
      },
      {
        heading: 'Kapitel 2 · Kartons & Kuschelkissen',
        text: 'Wenn irgendwo ein leerer Karton steht, hüpft Monita sofort hinein! Und nach einem langen Spieltag kuschelt sie sich in ihre leuchtende Kissenhöhle oder auf die große Wohnzimmer-Couch.',
      },
    ],
  },
};

interface BookReaderModalProps {
  bookId: BookId;
  onClose: () => void;
}

export function BookReaderModal({ bookId, onClose }: BookReaderModalProps) {
  const [pageIdx, setPageIdx] = useState(0);
  const book = BOOKS[bookId];
  const page = book.pages[pageIdx];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border-4 border-amber-200 bg-[#fbf4e4] p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-200/70 text-amber-900">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-stone-900">{book.title}</h2>
              <p className="text-xs text-stone-600">{book.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Buch schließen"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 hover:bg-amber-200/50 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className={`rounded-xl border p-5 space-y-2 ${book.accent}`}>
          <p className="text-xs font-bold uppercase tracking-wide text-stone-500">
            Seite {pageIdx + 1} von {book.pages.length}
          </p>
          <h3 className="font-display text-lg font-bold text-stone-900">{page.heading}</h3>
          <p className="text-sm leading-relaxed text-stone-700">{page.text}</p>
        </div>

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            disabled={pageIdx === 0}
            onClick={() => {
              soundEngine.playClick();
              setPageIdx((p) => Math.max(0, p - 1));
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-[#fffaf0] px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-amber-50 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Zurück
          </button>

          {pageIdx < book.pages.length - 1 ? (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPageIdx((p) => p + 1);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-600 cursor-pointer"
            >
              Weiterlesen
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
            >
              Buch weglegen
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
