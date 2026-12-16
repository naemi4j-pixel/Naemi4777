import { useState } from 'react';
import { BookOpen, PenLine, Plus, Trash2, X } from 'lucide-react';
import { DiaryEntry } from '../types/game';
import { soundEngine } from '../utils/sound';

export const DEFAULT_DIARY_ENTRY: DiaryEntry = {
  id: 'default-2026-12-15',
  date: '15.12.2026',
  title: 'Mein Tag mit Koala & der runden Banane',
  isDefault: true,
  content:
    '15.12.2026 Ich bin heute aufgewacht und hab seeehr gut geschlafen, Koala hat mir wieder die Geschichte erzählt! Dann hatte ich eine Stunde in der Monita Schule, ach ich habe natürlich woher Brot gegessen. Danach hatte mein Besitzer Zeit für mich!! :))) Und ich konnte auch mit Jana rede! Später war ich dabei als mein Besitzer wichtige Erwachsenedinge geklärt hat. Er meinte etwas mit Internet. Ich weiß nicht ganz was das ist, aber ich glaube das macht das seine Bananen zu mir kommen. Er war dadurch ziemlich gestresst und tat mir leid. Ich wollte ihn ablenken, dafür bin ich doch da! Aber ich musste Hausaufgaben machen. :( Danach habe ich mir Blumen auf den Kopf gesteckt und gehofft ich könnte ihn wenigsten so ein bisschen helfen. Hui und ich habe heute gesehen wie die runde Bananen die tagsüber am Himmel ist und Licht gibt wieder runter geht. Es sah schön aus. Fangen und essen konnte ich sie trotzdem nicht. Naja ich hoffe ich kann Koala morgen ein biscchen mehr ablenken. Wenn nicht überlege ich nochmal einen Ablenkungskurs zu nehmen.',
};

interface DiaryModalProps {
  entries: DiaryEntry[];
  onSaveEntry: (entry: DiaryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClose: () => void;
}

export default function DiaryModal({
  entries,
  onSaveEntry,
  onDeleteEntry,
  onClose,
}: DiaryModalProps) {
  const [tab, setTab] = useState<'read' | 'write'>('read');
  const [newDate, setNewDate] = useState('16.12.2026');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newContent.trim();
    if (!trimmed) return;
    soundEngine.playSparkle();
    onSaveEntry({
      id: `entry-${Date.now()}`,
      date: newDate.trim() || '16.12.2026',
      title: newTitle.trim() || 'Ein neuer Tag in Monitas Leben',
      content: trimmed,
      isDefault: false,
    });
    setNewTitle('');
    setNewContent('');
    setSavedNotice(true);
    setTab('read');
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-rose-200 bg-[#fffaf7] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-rose-100 bg-rose-50/90 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500 text-white">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-rose-950">
                Monitas Tagebuch
              </h2>
              <p className="text-xs text-rose-700">
                Geheime Gedanken eines kleinen Affenmädchens
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-rose-100/80 p-1">
              <button
                type="button"
                onClick={() => setTab('read')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'read'
                    ? 'bg-white text-rose-900 shadow-sm'
                    : 'text-rose-700 hover:text-rose-950'
                }`}
              >
                Einträge lesen ({entries.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('write')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'write'
                    ? 'bg-white text-rose-900 shadow-sm'
                    : 'text-rose-700 hover:text-rose-950'
                }`}
              >
                <PenLine className="h-3.5 w-3.5" />
                Neuer Eintrag
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tagebuch schließen"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-rose-700 hover:bg-rose-200/60 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 diary-lined-paper">
          {savedNotice && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
              Dein neuer Tagebucheintrag wurde gespeichert!
            </div>
          )}

          {tab === 'read' ? (
            <>
              {entries.map((entry) => (
                <article
                  key={entry.id}
                  className="rounded-xl border border-rose-200/80 bg-white/95 p-5 shadow-sm space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-rose-600">
                      <span className="font-mono-num">{entry.date}</span>
                      {entry.title && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-stone-700">{entry.title}</span>
                        </>
                      )}
                    </div>
                    {!entry.isDefault && (
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        className="inline-flex items-center gap-1 text-xs text-stone-400 hover:text-rose-600 transition-colors cursor-pointer"
                        title="Eintrag löschen"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Löschen
                      </button>
                    )}
                  </div>
                  <p className="text-[15px] leading-relaxed text-stone-800 whitespace-pre-wrap">
                    {entry.content}
                  </p>
                </article>
              ))}

              {/* Subtle Lock Hint Sticky Note */}
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                <p className="font-semibold">Kleiner Klebezettel im Einband:</p>
                <p className="mt-1 text-amber-900">
                  „Mein Laptop-Zahlenschloss hat 8 Ziffern: Erst der Tag und Monat vom Koala-Poster
                  an der Wand, direkt dahinter das Jahr von meiner Kletter-Auszeichnung (ohne Punkte)!“
                </p>
              </div>
            </>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="rounded-xl border border-rose-200 bg-white p-5 space-y-4 shadow-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-stone-600">Datum</span>
                    <input
                      type="text"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      placeholder="16.12.2026"
                      className="w-full rounded-lg border border-rose-200 bg-rose-50/40 px-3 py-2 text-sm text-stone-900 focus:border-rose-400 focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-stone-600">
                      Überschrift (optional)
                    </span>
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="z.B. Mein Ablenkungsplan"
                      className="w-full rounded-lg border border-rose-200 bg-rose-50/40 px-3 py-2 text-sm text-stone-900 focus:border-rose-400 focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-stone-600">
                    Aus Monitas Sicht weiterschreiben
                  </span>
                  <textarea
                    rows={7}
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    placeholder="Heute habe ich versucht, Koala mit einer Banane abzulenken..."
                    className="w-full rounded-lg border border-rose-200 bg-rose-50/30 px-3.5 py-2.5 text-[15px] leading-relaxed text-stone-900 focus:border-rose-400 focus:outline-none"
                    required
                  />
                </label>

                <div className="flex items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setTab('read')}
                    className="px-4 py-2 text-sm font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
                  >
                    Abbrechen
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-lg bg-rose-500 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-600 transition-colors cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Eintrag speichern
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
