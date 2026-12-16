export type InteractiveId =
  | 'bed'
  | 'pillows'
  | 'koala'
  | 'diary'
  | 'laptop'
  | 'window'
  | 'poster_koala'
  | 'poster_tree'
  | 'bananas'
  | 'flowers';

export type MonitaAction =
  | 'idle'
  | 'walking'
  | 'sleeping'
  | 'pillow_cave'
  | 'reaching_sun'
  | 'listening_koala'
  | 'at_laptop'
  | 'at_diary'
  | 'admiring';

export type LaptopApp =
  | 'home'
  | 'homework'
  | 'distraction'
  | 'monkey_lang'
  | 'banana_count'
  | 'lock';

export type HomeworkCategory = 'cooking' | 'math' | 'humans';

export interface DiaryEntry {
  id: string;
  date: string;
  title?: string;
  content: string;
  isDefault?: boolean;
}

export interface RoomInteractionMeta {
  id: InteractiveId;
  label: string;
  hint: string;
}

export const INTERACTION_META: Record<InteractiveId, RoomInteractionMeta> = {
  bed: {
    id: 'bed',
    label: 'Monitas Bett',
    hint: 'Einkuscheln, Licht ausmachen und ihren Traum sehen',
  },
  pillows: {
    id: 'pillows',
    label: 'Gemütliche Kissen',
    hint: 'Zu einer Kissenhöhle mit Lichterkette stapeln',
  },
  koala: {
    id: 'koala',
    label: 'Koala-Stofftier',
    hint: 'Die endlose Gutenacht-Geschichte anhören',
  },
  diary: {
    id: 'diary',
    label: 'Monitas Tagebuch',
    hint: 'Eintrag vom 15.12.2026 lesen oder weiterschreiben',
  },
  laptop: {
    id: 'laptop',
    label: 'Monitas Laptop',
    hint: 'Hausaufgaben, Ablenkungskurs, Affensprache & Schloss',
  },
  window: {
    id: 'window',
    label: 'Fenster zur runden Banane',
    hint: 'Nach der Sonne am Himmel greifen',
  },
  poster_koala: {
    id: 'poster_koala',
    label: 'Poster: Bester Besitzer',
    hint: 'Poster genau ansehen (enthält vielleicht einen Hinweis)',
  },
  poster_tree: {
    id: 'poster_tree',
    label: 'Poster: Kletter-Auszeichnung',
    hint: 'Urkunde genau ansehen (enthält vielleicht einen Hinweis)',
  },
  bananas: {
    id: 'bananas',
    label: 'Bananen-Deko',
    hint: 'Monitas liebste Bananen-Schätze bewundern',
  },
  flowers: {
    id: 'flowers',
    label: 'Blumenkranz',
    hint: 'Blumen auf den Kopf stecken, um Koala zu helfen',
  },
};
