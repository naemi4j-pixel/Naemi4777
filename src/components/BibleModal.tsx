import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import { BIBLE_BOOK_MAP, EINHEITSUEBERSETZUNG_BOOKS } from '../data/bibleBooks';
import { soundEngine } from '../utils/sound';

interface BibleVerse {
  verse: number;
  heading?: string;
  text: string;
}

interface BibleChapterData {
  bookId: string;
  bookName: string;
  chapter: number;
  translation: string;
  verses: BibleVerse[];
}

interface BibleModalProps {
  onClose: () => void;
}

const QUICK_BOOKMARKS: { label: string; bookId: string; chapter: number; verse: number | null }[] = [
  { label: '1. Mose 1', bookId: 'gen', chapter: 1, verse: 1 },
  { label: 'Psalm 23', bookId: 'psa', chapter: 23, verse: 1 },
  { label: 'Matthäus 5', bookId: 'mat', chapter: 5, verse: 1 },
  { label: 'Johannes 3,16', bookId: 'jhn', chapter: 3, verse: 16 },
  { label: '1. Korinther 13', bookId: '1co', chapter: 13, verse: 1 },
];

export default function BibleModal({ onClose }: BibleModalProps) {
  const [bookId, setBookId] = useState<string>('gen');
  const [chapter, setChapter] = useState<number>(1);
  const [selectedVerse, setSelectedVerse] = useState<number | null>(null);
  const [singleVerseOnly, setSingleVerseOnly] = useState<boolean>(false);
  const [fontSize, setFontSize] = useState<number>(16);

  const [data, setData] = useState<BibleChapterData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadSeq, setReloadSeq] = useState<number>(0);

  const verseRefs = useRef<Record<number, HTMLParagraphElement | null>>({});

  const currentBook = BIBLE_BOOK_MAP[bookId] ?? EINHEITSUEBERSETZUNG_BOOKS[0];
  const atBooks = useMemo(() => EINHEITSUEBERSETZUNG_BOOKS.filter((b) => b.testament === 'AT'), []);
  const ntBooks = useMemo(() => EINHEITSUEBERSETZUNG_BOOKS.filter((b) => b.testament === 'NT'), []);

  const loadChapter = useCallback(async (targetBook: string, targetChapter: number, signal: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/bible?book=${encodeURIComponent(targetBook)}&chapter=${encodeURIComponent(String(targetChapter))}`,
        { signal },
      );
      const json = (await res.json()) as BibleChapterData & { error?: string };
      if (!res.ok || !json.verses) {
        throw new Error(json.error || 'Kapitel konnte nicht geladen werden.');
      }
      setData(json);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setError((err as Error).message || 'Verbindung zur Bibel fehlgeschlagen.');
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadChapter(bookId, chapter, controller.signal);
    return () => controller.abort();
  }, [bookId, chapter, reloadSeq, loadChapter]);

  // Smoothly scroll to the chosen verse once the chapter finishes loading
  useEffect(() => {
    if (!loading && data && selectedVerse !== null && !singleVerseOnly) {
      const el = verseRefs.current[selectedVerse];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [loading, data, selectedVerse, singleVerseOnly]);

  const handleBookChange = (nextBookId: string) => {
    soundEngine.playClick();
    setBookId(nextBookId);
    setChapter(1);
    setSelectedVerse(null);
    setSingleVerseOnly(false);
  };

  const handleChapterChange = (nextChap: number) => {
    soundEngine.playClick();
    setChapter(nextChap);
    setSelectedVerse(null);
    setSingleVerseOnly(false);
  };

  const handlePrevChapter = () => {
    soundEngine.playClick();
    if (chapter > 1) {
      setChapter(chapter - 1);
      setSelectedVerse(null);
      setSingleVerseOnly(false);
    } else {
      const idx = EINHEITSUEBERSETZUNG_BOOKS.findIndex((b) => b.id === bookId);
      if (idx > 0) {
        const prevBook = EINHEITSUEBERSETZUNG_BOOKS[idx - 1];
        setBookId(prevBook.id);
        setChapter(prevBook.chapters);
        setSelectedVerse(null);
        setSingleVerseOnly(false);
      }
    }
  };

  const handleNextChapter = () => {
    soundEngine.playClick();
    if (chapter < currentBook.chapters) {
      setChapter(chapter + 1);
      setSelectedVerse(null);
      setSingleVerseOnly(false);
    } else {
      const idx = EINHEITSUEBERSETZUNG_BOOKS.findIndex((b) => b.id === bookId);
      if (idx >= 0 && idx < EINHEITSUEBERSETZUNG_BOOKS.length - 1) {
        const nextBook = EINHEITSUEBERSETZUNG_BOOKS[idx + 1];
        setBookId(nextBook.id);
        setChapter(1);
        setSelectedVerse(null);
        setSingleVerseOnly(false);
      }
    }
  };

  const visibleVerses = useMemo(() => {
    if (!data) return [];
    if (singleVerseOnly && selectedVerse !== null) {
      return data.verses.filter((v) => v.verse === selectedVerse);
    }
    return data.verses;
  }, [data, singleVerseOnly, selectedVerse]);

  const chapterNumbers = useMemo(
    () => Array.from({ length: currentBook.chapters }, (_, i) => i + 1),
    [currentBook.chapters],
  );

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="relative flex h-[min(780px,93vh)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-4 border-[#6d2834] bg-[#fdf6e9] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Burgundy Leather Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#d9b87c] bg-[#5c1a24] px-5 py-3.5 text-[#fdf6e9]">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e6b84c]/60 bg-[#752330] text-[#f6d37a]">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-wide text-[#fef3d6] leading-tight">
                Die Bibel · Einheitsübersetzung
              </h2>
              <p className="text-[11px] text-[#e9d2b0]">
                {currentBook.name}, Kapitel {chapter}
                {selectedVerse ? `, Vers ${selectedVerse}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Font size adjuster */}
            <div className="flex items-center gap-1 rounded-lg border border-[#e6b84c]/40 bg-[#4a131c] px-1.5 py-1">
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.max(13, s - 2))}
                aria-label="Text kleiner"
                className="flex h-6 w-6 items-center justify-center rounded text-[#f6d37a] hover:bg-[#6d202d] cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="px-1 text-[11px] font-semibold text-[#fef3d6]">Aa</span>
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.min(24, s + 2))}
                aria-label="Text größer"
                className="flex h-6 w-6 items-center justify-center rounded text-[#f6d37a] hover:bg-[#6d202d] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Bibel schließen"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#fef3d6] hover:bg-[#7a2634] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Selector Bar: Buch, Kapitel, Vers */}
        <div className="border-b border-[#e5d2b0] bg-[#f7ebd4] px-4 py-3 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            {/* Buch */}
            <label className="sm:col-span-5 flex flex-col gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6d2834]">
                Buch
              </span>
              <select
                value={bookId}
                onChange={(e) => handleBookChange(e.target.value)}
                className="rounded-lg border border-[#d6ba8b] bg-[#fffaf0] px-3 py-2 text-sm font-semibold text-stone-900 focus:border-[#6d2834] focus:outline-none cursor-pointer"
              >
                <optgroup label="Altes Testament">
                  {atBooks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Neues Testament">
                  {ntBooks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>

            {/* Kapitel */}
            <label className="sm:col-span-3 flex flex-col gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6d2834]">
                Kapitel
              </span>
              <select
                value={chapter}
                onChange={(e) => handleChapterChange(Number(e.target.value))}
                className="rounded-lg border border-[#d6ba8b] bg-[#fffaf0] px-3 py-2 text-sm font-semibold text-stone-900 focus:border-[#6d2834] focus:outline-none cursor-pointer"
              >
                {chapterNumbers.map((num) => (
                  <option key={num} value={num}>
                    Kapitel {num}
                  </option>
                ))}
              </select>
            </label>

            {/* Vers */}
            <label className="sm:col-span-4 flex flex-col gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6d2834]">
                Vers
              </span>
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedVerse === null ? 'all' : String(selectedVerse)}
                  onChange={(e) => {
                    soundEngine.playClick();
                    const v = e.target.value;
                    if (v === 'all') {
                      setSelectedVerse(null);
                      setSingleVerseOnly(false);
                    } else {
                      setSelectedVerse(Number(v));
                    }
                  }}
                  disabled={!data || loading}
                  className="flex-1 rounded-lg border border-[#d6ba8b] bg-[#fffaf0] px-3 py-2 text-sm font-semibold text-stone-900 focus:border-[#6d2834] focus:outline-none cursor-pointer disabled:opacity-60"
                >
                  <option value="all">Ganzes Kapitel ({data?.verses.length ?? '…'} Verse)</option>
                  {(data?.verses ?? []).map((v) => (
                    <option key={v.verse} value={v.verse}>
                      Vers {v.verse}
                    </option>
                  ))}
                </select>
                {selectedVerse !== null && (
                  <button
                    type="button"
                    onClick={() => setSingleVerseOnly((v) => !v)}
                    title={singleVerseOnly ? 'Ganzes Kapitel anzeigen' : 'Nur diesen Vers anzeigen'}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      singleVerseOnly
                        ? 'border-[#6d2834] bg-[#6d2834] text-white'
                        : 'border-[#d6ba8b] bg-[#fffaf0] text-[#6d2834] hover:bg-[#f2dfbe]'
                    }`}
                  >
                    {singleVerseOnly ? 'Alle' : 'Nur Vers'}
                  </button>
                )}
              </div>
            </label>
          </div>

          {/* Quick Bookmarks Row */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-[11px] font-semibold text-stone-600 mr-1">Lesezeichen:</span>
            {QUICK_BOOKMARKS.map((bm) => (
              <button
                key={bm.label}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setBookId(bm.bookId);
                  setChapter(bm.chapter);
                  setSelectedVerse(bm.verse);
                  setSingleVerseOnly(false);
                }}
                className="rounded-md border border-[#d9c198] bg-[#fffbf2] px-2.5 py-1 text-[11px] font-semibold text-[#5c1a24] hover:bg-[#f3e1be] cursor-pointer transition-colors"
              >
                {bm.label}
              </button>
            ))}
          </div>
        </div>

        {/* Open Bible Parchment Reading Area */}
        <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-10 sm:py-7 bg-[#fdf6e9]">
          {loading && (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 text-[#6d2834]">
              <Loader2 className="h-8 w-8 animate-spin" />
              <p className="text-sm font-semibold">
                Lade {currentBook.name} {chapter} (Einheitsübersetzung)...
              </p>
            </div>
          )}

          {!loading && error && (
            <div className="mx-auto max-w-md rounded-xl border border-amber-300 bg-amber-50 p-6 text-center space-y-3">
              <p className="text-sm font-semibold text-amber-950">{error}</p>
              <button
                type="button"
                onClick={() => setReloadSeq((s) => s + 1)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#6d2834] px-4 py-2 text-xs font-semibold text-white hover:bg-[#521c25] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Erneut laden
              </button>
            </div>
          )}

          {!loading && !error && data && (
            <article className="mx-auto max-w-2xl space-y-4">
              <header className="border-b border-[#e5d2b0] pb-3 text-center">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8c434f]">
                  {data.translation}
                </p>
                <h3 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#3f161d]">
                  {data.bookName} {data.chapter}
                </h3>
              </header>

              <div className="space-y-3 leading-relaxed text-stone-800" style={{ fontSize: `${fontSize}px` }}>
                {visibleVerses.map((item) => {
                  const isHighlighted = selectedVerse === item.verse;
                  return (
                    <div key={item.verse}>
                      {item.heading && (
                        <h4 className="mt-5 mb-2 font-display text-base sm:text-lg font-bold text-[#6d2834]">
                          {item.heading}
                        </h4>
                      )}
                      <p
                        ref={(el) => {
                          verseRefs.current[item.verse] = el;
                        }}
                        onClick={() => {
                          setSelectedVerse((prev) => (prev === item.verse ? null : item.verse));
                        }}
                        className={`rounded-lg px-2.5 py-1.5 transition-colors cursor-pointer whitespace-pre-line ${
                          isHighlighted
                            ? 'bg-amber-200/75 ring-1 ring-amber-400 text-stone-950'
                            : 'hover:bg-[#f6ead3]'
                        }`}
                      >
                        <sup className="mr-1.5 font-mono-num text-[0.72em] font-bold text-[#8c2d3c] select-none">
                          {item.verse}
                        </sup>
                        {item.text}
                      </p>
                    </div>
                  );
                })}
              </div>
            </article>
          )}
        </div>

        {/* Footer Chapter Navigation */}
        <div className="flex items-center justify-between gap-3 border-t border-[#e5d2b0] bg-[#f7ebd4] px-5 py-3">
          <button
            type="button"
            onClick={handlePrevChapter}
            disabled={bookId === 'gen' && chapter === 1}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6ba8b] bg-[#fffaf0] px-3.5 py-2 text-xs font-semibold text-[#5c1a24] hover:bg-[#f2dfbe] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            Vorheriges Kapitel
          </button>

          <span className="text-xs font-semibold text-stone-600 hidden sm:inline">
            Tippe auf einen Vers, um ihn zu markieren
          </span>

          <button
            type="button"
            onClick={handleNextChapter}
            disabled={bookId === 'rev' && chapter === 22}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6ba8b] bg-[#fffaf0] px-3.5 py-2 text-xs font-semibold text-[#5c1a24] hover:bg-[#f2dfbe] disabled:opacity-40 cursor-pointer"
          >
            Nächstes Kapitel
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
