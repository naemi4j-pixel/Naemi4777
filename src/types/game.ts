export type RoomId = 'bedroom' | 'hallway' | 'bathroom' | 'kitchen' | 'livingroom' | 'garden';

export type TimeOfDay = 'morning' | 'day' | 'evening' | 'night';

export type InteractiveId =
  // Bedroom
  | 'bed'
  | 'pillows'
  | 'koala'
  | 'diary'
  | 'laptop'
  | 'window'
  | 'poster_koala'
  | 'poster_tree'
  | 'bananas'
  | 'flowers'
  | 'bedroom_switch'
  | 'climb_bedroom'
  | 'prayer_spot'
  // Hallway
  | 'cardboard_box'
  | 'climb_hallway'
  | 'hallway_decor'
  // Bathroom
  | 'bath_sink'
  | 'toothbrush'
  | 'hairbrush'
  | 'toilet'
  | 'shower'
  | 'bathtub'
  | 'rubber_duck'
  | 'banana_towel'
  // Kitchen
  | 'fridge'
  | 'kitchen_sink'
  | 'kitchen_drawers'
  | 'stove'
  | 'oven'
  | 'chair_1'
  | 'chair_2'
  | 'chair_3'
  | 'chair_4'
  // Living room
  | 'couch'
  | 'toy_floor'
  | 'toy_shelf_slot'
  | 'book_koalas'
  | 'book_bananas'
  | 'book_humans'
  | 'book_monita'
  | 'climb_livingroom'
  | 'living_vine'
  | 'living_rope'
  | 'bible'
  // Garden
  | 'garden_door'
  | 'treehouse_climb'
  | 'treehouse_telescope'
  | 'garden_flowers'
  | 'banana_plant'
  | 'garden_hammock'
  | 'garden_shelf'
  | 'butterfly_bush'
  | 'garden_tree_small'
  | 'garden_tree_medium'
  | 'garden_tree_tall'
  | 'garden_tree_high'
  // Monita direct click
  | 'monita';

export type MonitaAction =
  | 'idle'
  | 'walking'
  | 'sleeping'
  | 'pillow_cave'
  | 'reaching_sun'
  | 'listening_koala'
  | 'at_laptop'
  | 'at_diary'
  | 'admiring'
  | 'sitting_chair'
  | 'couch_jumping'
  | 'in_box'
  | 'brushing_teeth'
  | 'brushing_hair'
  | 'washing_dishes'
  | 'setting_table'
  | 'playing_toy'
  | 'reading_book'
  | 'climbing'
  | 'swinging'
  | 'treehouse_lookout'
  | 'telescope_watching'
  | 'treehouse_roam'
  | 'descending_treehouse'
  | 'picking_flowers'
  | 'watering_plant'
  | 'hammock_swing'
  | 'chasing_butterflies'
  | 'stargazing'
  | 'eating_good'
  | 'eating_bad'
  | 'yawning'
  | 'waving'
  | 'stumbled'
  | 'happy_jump'
  | 'praying';

export type MonitaMood = 'happy' | 'tired' | 'hungry' | 'bored' | 'curious';

export type LaptopApp =
  | 'home'
  | 'homework'
  | 'distraction'
  | 'monkey_lang'
  | 'banana_count'
  | 'website'
  | 'playlist'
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
  bed: { id: 'bed', label: 'Monitas Bett', hint: 'Einkuscheln, Licht ausmachen und träumen' },
  pillows: { id: 'pillows', label: 'Gemütliche Kissen', hint: 'Zu einer Kissenhöhle mit Lichterkette stapeln' },
  koala: { id: 'koala', label: 'Koala-Stofftier', hint: 'Die endlose Gutenacht-Geschichte anhören' },
  diary: { id: 'diary', label: 'Monitas Tagebuch', hint: 'Eintrag lesen oder selbst weiterschreiben' },
  laptop: { id: 'laptop', label: 'Monitas Laptop', hint: 'Hausaufgaben, Ablenkungskurs & Zahlenschloss' },
  window: { id: 'window', label: 'Fenster zur runden Banane', hint: 'Nach der Sonne am Himmel greifen' },
  poster_koala: { id: 'poster_koala', label: 'Poster: Bester Besitzer', hint: 'Poster genau ansehen' },
  poster_tree: { id: 'poster_tree', label: 'Poster: Kletter-Auszeichnung', hint: 'Urkunde genau ansehen' },
  bananas: { id: 'bananas', label: 'Bananen-Deko', hint: 'Monitas Bananen-Schätze bewundern' },
  flowers: { id: 'flowers', label: 'Blumenkranz', hint: 'Blumen auf den Kopf stecken' },
  bedroom_switch: { id: 'bedroom_switch', label: 'Lichtschalter (Schlafzimmer)', hint: 'Schlafzimmer-Licht manuell an/aus schalten' },
  climb_bedroom: { id: 'climb_bedroom', label: 'Kletterseil (Schlafzimmer)', hint: 'Monita klettert fröhlich daran hoch' },
  prayer_spot: { id: 'prayer_spot', label: 'Gebetsplatz vor dem Bett', hint: 'Monita kniet sich vor ihr Bett und betet still' },
  cardboard_box: { id: 'cardboard_box', label: 'Geheimnisvoller Karton', hint: 'Hineinhüpfen und verstecken (oder herausholen)' },
  climb_hallway: { id: 'climb_hallway', label: 'Kletterast im Flur', hint: 'Affenmäßig am Flur-Ast hochklettern' },
  hallway_decor: { id: 'hallway_decor', label: 'Flur-Galerie', hint: 'Süße Monita-Bilder im Flur anschauen' },
  bath_sink: { id: 'bath_sink', label: 'Waschbecken & Spiegel', hint: 'Pfötchen waschen vor dem großen Spiegel' },
  toothbrush: { id: 'toothbrush', label: 'Zahnbürste', hint: 'Monita putzt sich fleißig die Zähne' },
  hairbrush: { id: 'hairbrush', label: 'Haarbürste', hint: 'Fell kämmen & Blumen im Haar hübsch stecken' },
  toilet: { id: 'toilet', label: 'Toilette', hint: 'Badezimmer-Örtchen' },
  shower: { id: 'shower', label: 'Dusche', hint: 'Warme Regenbrause anschauen' },
  bathtub: { id: 'bathtub', label: 'Badewanne', hint: 'Gemütliche Schaum-Badewanne' },
  rubber_duck: { id: 'rubber_duck', label: 'Kleines Badeentchen', hint: 'Mit dem süßen Badeentchen planschen' },
  banana_towel: { id: 'banana_towel', label: 'Rosa Bananen-Handtuch', hint: 'Weiches rosa Handtuch mit Bananenmuster' },
  fridge: { id: 'fridge', label: 'Kühlschrank', hint: 'Snack geben (Brot/Banane) oder für Monita kochen' },
  kitchen_sink: { id: 'kitchen_sink', label: 'Küchen-Spüle', hint: 'Monita spült Teller und Tassen mit Schwamm' },
  kitchen_drawers: { id: 'kitchen_drawers', label: 'Küchen-Schubladen', hint: 'Teller, Messer und Gabel holen & Tisch decken' },
  stove: { id: 'stove', label: 'Herd', hint: 'Hier brodelt Monitas Bananen-Topf' },
  oven: { id: 'oven', label: 'Backofen', hint: 'Warmes Bananenbrot duftet darin' },
  chair_1: { id: 'chair_1', label: 'Esstisch-Stuhl 1', hint: 'Monita klettert auf diesen Holzstuhl' },
  chair_2: { id: 'chair_2', label: 'Esstisch-Stuhl 2', hint: 'Monita klettert auf diesen Holzstuhl' },
  chair_3: { id: 'chair_3', label: 'Esstisch-Stuhl 3', hint: 'Monita klettert auf diesen Holzstuhl' },
  chair_4: { id: 'chair_4', label: 'Esstisch-Stuhl 4', hint: 'Monita klettert auf diesen Holzstuhl' },
  couch: { id: 'couch', label: 'Große Wohnzimmer-Couch', hint: 'Monita hüpft voller Freude darauf!' },
  toy_floor: { id: 'toy_floor', label: 'Affenspielzeug (Boden)', hint: 'Monita spielt fröhlich mit dem Spielzeug' },
  toy_shelf_slot: { id: 'toy_shelf_slot', label: 'Regalfach', hint: 'Spielzeug ordentlich ins Regal räumen / wieder herausholen' },
  book_koalas: { id: 'book_koalas', label: 'Buch: „Koalas“', hint: 'Monita liest alles über Koalas' },
  book_bananas: { id: 'book_bananas', label: 'Buch: „Bananen“', hint: 'Monita liest ihr Lieblingsbuch über Bananen' },
  book_humans: { id: 'book_humans', label: 'Buch: „Menschen“', hint: 'Monita studiert lustige Fakten über Menschen' },
  book_monita: { id: 'book_monita', label: 'Buch: „Monitas Welt“', hint: 'Geschichten aus dem Affenleben lesen' },
  climb_livingroom: { id: 'climb_livingroom', label: 'Kletterbaum (Wohnzimmer)', hint: 'Hoch hinauf auf das Kletterregal klettern' },
  living_vine: { id: 'living_vine', label: 'Dschungel-Liane', hint: 'Monita schwingt fröhlich an der Liane!' },
  living_rope: { id: 'living_rope', label: 'Schwing-Seil (Wohnzimmer)', hint: 'Anlauf nehmen und am Seil schwingen!' },
  bible: { id: 'bible', label: 'Die Bibel (Einheitsübersetzung)', hint: 'Auf dem Couchtisch öffnen — Buch, Kapitel & Vers auswählen und lesen' },
  garden_door: { id: 'garden_door', label: 'Offene Gartentür', hint: 'Hinaus in Monitas bunten Garten spazieren' },
  treehouse_climb: { id: 'treehouse_climb', label: 'Großer Baum & Baumhaus', hint: 'Hinaufklettern auf die Baumhaus-Plattform und in die Ferne schauen' },
  treehouse_telescope: { id: 'treehouse_telescope', label: 'Baumhaus-Fernrohr', hint: 'Durchschauen und die „runde Banane am Himmel“ beobachten' },
  garden_flowers: { id: 'garden_flowers', label: 'Blumenwiese', hint: 'Frische Blumen pflücken und direkt auf den Kopf stecken' },
  banana_plant: { id: 'banana_plant', label: 'Bananenstaude & Gießkanne', hint: 'Gießen, damit neue goldene Bananen wachsen!' },
  garden_hammock: { id: 'garden_hammock', label: 'Bananenblatt-Hängematte', hint: 'Gemütlich hineinlegen und sanft schaukeln' },
  garden_shelf: { id: 'garden_shelf', label: 'Garten-Regal', hint: 'Geschnitzte kleine Bananen & süße Koalas bewundern' },
  butterfly_bush: { id: 'butterfly_bush', label: 'Schmetterlings-Busch', hint: 'Schmetterlingen hinterherhüpfen — einer landet auf der Nase!' },
  garden_tree_small: { id: 'garden_tree_small', label: 'Kleiner Kirschbaum', hint: 'Flink ein kleines Stück hinaufklettern' },
  garden_tree_medium: { id: 'garden_tree_medium', label: 'Mittelhohe Palme', hint: 'Bis unter die Palmwedel klettern' },
  garden_tree_tall: { id: 'garden_tree_tall', label: 'Hohe Birke', hint: 'Hoch hinauf zwischen die hellen Zweige klettern' },
  garden_tree_high: { id: 'garden_tree_high', label: 'Riesen-Gartenbaum', hint: 'Ganz hoch bis fast in die Baumkrone klettern!' },
  monita: { id: 'monita', label: 'Monita', hint: 'Anklicken für süße Reaktionen & Gesichtsausdrücke' },
};
