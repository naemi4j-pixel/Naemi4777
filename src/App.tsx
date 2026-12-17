import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  Bath,
  BedDouble,
  BookMarked,
  BookOpen,
  Box,
  ChefHat,
  ChevronDown,
  ChevronUp,
  Droplets,
  Eye,
  Flower2,
  Home,
  Lamp,
  Laptop,
  Lightbulb,
  Moon,
  Sofa,
  Sparkles,
  Star,
  Sun,
  Sunrise,
  Sunset,
  Tent,
  Trees,
  UtensilsCrossed,
  Volume2,
  VolumeX,
} from 'lucide-react';
import BibleModal from './components/BibleModal';
import DiaryModal, { DEFAULT_DIARY_ENTRY } from './components/DiaryModal';
import FireworksOverlay from './components/FireworksOverlay';
import { BookId, BookReaderModal, FridgeModal } from './components/HouseModals';
import LaptopModal from './components/LaptopModal';
import RoomViewport, { CameraPreset, ClimbableId } from './components/RoomViewport';
import { KoalaStoryModal, PosterModal, RoomStatusBanner } from './components/StoryOverlay';
import {
  DiaryEntry,
  INTERACTION_META,
  InteractiveId,
  MonitaAction,
  MonitaMood,
  TimeOfDay,
} from './types/game';
import { soundEngine } from './utils/sound';

const DIARY_STORAGE_KEY = 'monitas-zimmer-diary-v1';
const TIME_ORDER: TimeOfDay[] = ['morning', 'day', 'evening', 'night'];

const MONITA_CLICK_LINES = [
  'Monita kichert vergnügt!',
  'Monita zwinkert dir frech zu!',
  'Monita macht ein süßes „Oh!“-Gesicht!',
  'Monita strahlt über beide Äffchen-Ohren!',
];

const MOOD_LABELS: Record<MonitaMood, string> = {
  happy: 'Fröhlich',
  tired: 'Etwas müde',
  hungry: 'Hat Hunger',
  bored: 'Gelangweilt',
  curious: 'Neugierig',
};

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
  const [bedroomManualLightOff, setBedroomManualLightOff] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');
  const [autoTimeEnabled, setAutoTimeEnabled] = useState(true);
  const [pillowCaveOpen, setPillowCaveOpen] = useState(false);
  const [flowerCrownOn, setFlowerCrownOn] = useState(false);
  const [toyInShelf, setToyInShelf] = useState(false);
  const [tableIsSet, setTableIsSet] = useState(false);
  const [inBox, setInBox] = useState(false);
  const [bananaPlantGrown, setBananaPlantGrown] = useState(false);
  const [onTreehouse, setOnTreehouse] = useState(false);

  const [activeChairId, setActiveChairId] = useState<'chair_1' | 'chair_2' | 'chair_3' | 'chair_4' | null>(null);
  const [activeClimbId, setActiveClimbId] = useState<ClimbableId | null>(null);
  const [activeSwingId, setActiveSwingId] = useState<'living_vine' | 'living_rope' | null>(null);
  const [actionState, setActionState] = useState<MonitaAction>('idle');
  const [mood, setMood] = useState<MonitaMood>('happy');

  const [diaryOpen, setDiaryOpen] = useState(false);
  const [laptopOpen, setLaptopOpen] = useState(false);
  const [fridgeOpen, setFridgeOpen] = useState(false);
  const [bibleOpen, setBibleOpen] = useState(false);
  const [activeBook, setActiveBook] = useState<BookId | null>(null);
  const [koalaStoryOpen, setKoalaStoryOpen] = useState(false);
  const [posterOpen, setPosterOpen] = useState<'poster_koala' | 'poster_tree' | null>(null);
  const [statusBanner, setStatusBanner] = useState<
    'reaching_sun' | 'sleeping' | 'pillow_cave' | 'bananas' | null
  >(null);

  const [fireworkSeq, setFireworkSeq] = useState(0);
  const [expressionSeq, setExpressionSeq] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('bedroom');
  const [cameraPresetSeq, setCameraPresetSeq] = useState(0);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);

  const lastInteractionRef = useRef<number>(Date.now());
  const toastTimeoutRef = useRef<number | null>(null);
  const clickIndexRef = useRef(0);

  const showToast = useCallback((msg: string, duration = 3600) => {
    setToastText(msg);
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = window.setTimeout(() => {
      setToastText(null);
    }, duration);
  }, []);

  const markInteraction = useCallback(() => {
    lastInteractionRef.current = Date.now();
  }, []);

  const clearPosesForWalk = useCallback(() => {
    markInteraction();
    setLightsOff(false);
    setPillowCaveOpen(false);
    setInBox(false);
    setActiveChairId(null);
    setActiveClimbId(null);
    setActiveSwingId(null);
    setKoalaStoryOpen(false);
    setStatusBanner(null);
    setActionState('walking');
  }, [markInteraction]);

  const handleStartTreehouseRoam = useCallback(() => {
    markInteraction();
    setStatusBanner(null);
    setActionState('treehouse_roam');
  }, [markInteraction]);

  const handleTreehouseDescend = useCallback(() => {
    markInteraction();
    soundEngine.playClick();
    soundEngine.playMonkeySound('uhuh');
    setStatusBanner(null);
    setActionState('descending_treehouse');
    showToast('Monita klettert vorsichtig vom Baumhaus wieder hinunter!', 3000);
  }, [markInteraction, showToast]);

  const prepareForWalk = useCallback(
    (id: InteractiveId) => {
      markInteraction();
      if (id !== 'bed') setLightsOff(false);
      if (id !== 'pillows') setPillowCaveOpen(false);
      if (id !== 'cardboard_box') setInBox(false);
      setActiveChairId(null);
      setActiveClimbId(null);
      setActiveSwingId(null);
      setKoalaStoryOpen(false);
      setStatusBanner(null);
      setActionState('walking');
    },
    [markInteraction],
  );

  // Automatic short-cycle Time-of-Day progression (morning -> day -> evening -> night)
  useEffect(() => {
    if (!autoTimeEnabled) return;
    const id = window.setInterval(() => {
      setTimeOfDay((prev) => {
        const next = TIME_ORDER[(TIME_ORDER.indexOf(prev) + 1) % TIME_ORDER.length];
        if (next === 'evening') {
          showToast('Abenddämmerung — der Himmel färbt sich bunt und die Lampen gehen an!', 3000);
        } else if (next === 'night') {
          showToast('Sternennacht! Monita wird langsam müde...', 3000);
        } else if (next === 'morning') {
          showToast('Guten Morgen! Die Sonne geht wieder auf.', 2600);
        }
        return next;
      });
    }, 24000);
    return () => window.clearInterval(id);
  }, [autoTimeEnabled, showToast]);

  // Sync natural mood shifts with TimeOfDay
  useEffect(() => {
    if (timeOfDay === 'night') {
      setMood('tired');
    } else if (timeOfDay === 'morning') {
      setMood('hungry');
    } else if (timeOfDay === 'day' && mood === 'tired') {
      setMood('happy');
    }
  }, [mood, timeOfDay]);

  const handleActionFinished = useCallback(
    (finished: 'climbing' | 'swinging' | 'walking' | 'descend_treehouse') => {
      if (finished === 'climbing') {
        setActiveClimbId(null);
        setActionState('idle');
        showToast('Geschafft! Monita ist hoch und sicher wieder heruntergeklettert.', 2800);
      } else if (finished === 'swinging') {
        setActiveSwingId(null);
        setActionState('idle');
        showToast('Huiii! Das Schwingen hat riesigen Spaß gemacht!', 2800);
      } else if (finished === 'descend_treehouse') {
        setOnTreehouse(false);
        setActionState('idle');
        showToast('Sicher unten! Monita ist wieder auf der Gartenwiese.', 2800);
      } else if (finished === 'walking') {
        setActionState((curr) => (curr === 'walking' ? 'idle' : curr));
      }
    },
    [showToast],
  );

  const handleArriveAtObject = useCallback(
    (id: InteractiveId) => {
      markInteraction();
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
            if (!next) setMood('happy');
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
            showToast(
              next
                ? 'Monita hat sich Blumen auf den Kopf gesteckt!'
                : 'Monita hat den Blumenkranz wieder abgelegt.',
            );
            soundEngine.playMonkeySound('giggle');
            return next;
          });
          setActionState('idle');
          break;
        case 'bedroom_switch':
          setBedroomManualLightOff((prev) => {
            const next = !prev;
            showToast(
              next
                ? 'Schlafzimmer-Licht ausgeschaltet. Jetzt kann Monita prima schlafen!'
                : 'Schlafzimmer-Licht wieder eingeschaltet!',
            );
            return next;
          });
          setActionState('idle');
          break;
        case 'prayer_spot':
          setLightsOff(false);
          setPillowCaveOpen(false);
          setActionState('praying');
          soundEngine.playSparkle();
          showToast('Monita kniet sich still vor ihr Bett und betet.', 3800);
          break;
        case 'climb_bedroom':
        case 'climb_hallway':
        case 'climb_livingroom':
          setActiveClimbId(id);
          setActionState('climbing');
          soundEngine.playMonkeySound('uhuh');
          showToast('Schau mal! Monita klettert einmal hoch und wieder herunter!');
          break;
        case 'living_vine':
        case 'living_rope':
          setActiveSwingId(id);
          setActionState('swinging');
          soundEngine.playMonkeySound('giggle');
          showToast(
            id === 'living_vine'
              ? 'Huiii! Monita schwingt fröhlich an der Dschungel-Liane!'
              : 'Huiii! Monita schwingt am Wohnzimmer-Seil hin und her!',
          );
          break;
        case 'cardboard_box':
          setInBox((prev) => {
            const next = !prev;
            if (next) {
              setActionState('in_box');
              soundEngine.playMonkeySound('giggle');
              showToast(
                'Hups! Monita hüpft in den Karton und versteckt sich darin! (Klicke nochmal zum Rausspringen)',
                4000,
              );
            } else {
              setActionState('happy_jump');
              soundEngine.playSparkle();
              soundEngine.playMonkeySound('giggle');
              showToast('Boing! Monita springt freudig wieder aus dem Karton!', 3400);
              window.setTimeout(() => {
                setActionState((curr) => (curr === 'happy_jump' ? 'idle' : curr));
              }, 1400);
            }
            return next;
          });
          break;
        case 'hallway_decor':
          setActionState('admiring');
          soundEngine.playMonkeySound('lala');
          showToast('Monita bewundert ihre Bilder-Galerie im Flur!');
          break;
        case 'bath_sink':
          setActionState('admiring');
          soundEngine.playPop();
          showToast('Monita schaut in den Badezimmerspiegel und wäscht sich die Pfötchen!');
          break;
        case 'toothbrush':
          setActionState('brushing_teeth');
          soundEngine.playPop();
          showToast('Schrubb, schrubb! Monita putzt sich fleißig die Zähne!');
          window.setTimeout(() => {
            setActionState((curr) => (curr === 'brushing_teeth' ? 'idle' : curr));
          }, 4200);
          break;
        case 'hairbrush':
          setActionState('brushing_hair');
          setFlowerCrownOn(true);
          soundEngine.playSparkle();
          showToast('Vor dem Spiegel kämmt Monita ihr flauschiges Fell und steckt ihre Blumen wieder hübsch!');
          window.setTimeout(() => {
            setActionState((curr) => (curr === 'brushing_hair' ? 'idle' : curr));
          }, 4200);
          break;
        case 'toilet':
          setActionState('idle');
          soundEngine.playPop();
          showToast('Blitzblank! Im Bad ist alles tipptopp.');
          break;
        case 'shower':
          setActionState('admiring');
          showToast('Die gemütliche Dusche glänzt schön sauber!');
          break;
        case 'bathtub':
        case 'rubber_duck':
          setActionState('happy_jump');
          soundEngine.playPop();
          showToast('Quak, quak! Monita planscht mit dem kleinen gelben Badeentchen!');
          window.setTimeout(() => {
            setActionState((curr) => (curr === 'happy_jump' ? 'idle' : curr));
          }, 2600);
          break;
        case 'banana_towel':
          setActionState('admiring');
          showToast('Kuschelig! Das rosa Handtuch hat gelbe Bananen darauf.');
          break;
        case 'fridge':
          setActionState('admiring');
          setFridgeOpen(true);
          soundEngine.playSparkle();
          break;
        case 'kitchen_sink':
          setActionState('washing_dishes');
          soundEngine.playPop();
          showToast('Monita schrubbt Teller und Tassen mit dem Schwamm blitzblank!');
          window.setTimeout(() => {
            setActionState((curr) => (curr === 'washing_dishes' ? 'idle' : curr));
          }, 4200);
          break;
        case 'kitchen_drawers':
          setActionState('setting_table');
          setTableIsSet(true);
          soundEngine.playSparkle();
          showToast('Ganz brav! Monita holt Teller, Messer und Gabel und deckt ordentlich den Esstisch.');
          window.setTimeout(() => {
            setActionState((curr) => (curr === 'setting_table' ? 'idle' : curr));
          }, 3000);
          break;
        case 'stove':
          setActionState('admiring');
          showToast('Auf dem Herd brodelt Monitas Bananen-Topf!');
          break;
        case 'oven':
          setActionState('admiring');
          showToast('Warm und gemütlich — aus dem Backofen duftet es nach frischem Brot!');
          break;
        case 'chair_1':
        case 'chair_2':
        case 'chair_3':
        case 'chair_4':
          setActiveChairId(id);
          setActionState('sitting_chair');
          soundEngine.playMonkeySound('lala');
          showToast('Monita hat sich ordentlich auf den Stuhl am Esstisch gesetzt!');
          break;
        case 'couch':
          setActionState('couch_jumping');
          setMood('happy');
          soundEngine.playMonkeySound('giggle');
          showToast('Huiii! Monita hüpft voller Freude auf der großen Couch!');
          break;
        case 'toy_floor':
          if (!toyInShelf) {
            setActionState('playing_toy');
            setMood('happy');
            soundEngine.playMonkeySound('giggle');
            showToast('Monita spielt fröhlich mit ihrem Affenspielzeug!');
            window.setTimeout(() => {
              setActionState((curr) => (curr === 'playing_toy' ? 'idle' : curr));
            }, 4000);
          } else {
            setActionState('idle');
          }
          break;
        case 'toy_shelf_slot':
          setToyInShelf((prev) => {
            const next = !prev;
            soundEngine.playSparkle();
            showToast(
              next
                ? 'Brav aufgeräumt! Das Spielzeug steht jetzt ordentlich im Regal.'
                : 'Spielzeug wieder auf dem Boden! Jetzt kann Monita wieder damit spielen.',
            );
            return next;
          });
          setActionState('idle');
          break;
        case 'book_koalas':
        case 'book_bananas':
        case 'book_humans':
        case 'book_monita':
          setActionState('reading_book');
          setActiveBook(id);
          soundEngine.playSparkle();
          break;
        case 'bible':
          setActionState('reading_book');
          setBibleOpen(true);
          soundEngine.playSparkle();
          break;
        case 'garden_door':
          setActionState('idle');
          soundEngine.playMonkeySound('lala');
          setCameraPreset('garden');
          setCameraPresetSeq((s) => s + 1);
          showToast('Hinaus durch die offene Tür in Monitas blühenden Garten!');
          break;
        case 'treehouse_climb':
          setActionState('treehouse_lookout');
          soundEngine.playMonkeySound('uhuh');
          showToast(
            'Ganz hoch hinauf ins Baumhaus! Monita schaut stolz von der freien Plattform in die Ferne.',
            3800,
          );
          break;
        case 'treehouse_telescope':
          setActionState('telescope_watching');
          setTimeOfDay((prev) => (prev === 'evening' ? prev : 'evening'));
          soundEngine.playSparkle();
          showToast(
            'Durch das Fernrohr sieht Monita abends zu, wie die „runde Banane am Himmel“ langsam untergeht!',
            4400,
          );
          break;
        case 'garden_flowers':
          setActionState('picking_flowers');
          soundEngine.playSparkle();
          showToast(
            'Monita pflückt frische bunte Blumen und steckt sie sich direkt ins Fell auf den Kopf!',
            3800,
          );
          window.setTimeout(() => {
            setFlowerCrownOn(true);
            setActionState((curr) => (curr === 'picking_flowers' ? 'idle' : curr));
          }, 2500);
          break;
        case 'banana_plant':
          setActionState('watering_plant');
          soundEngine.playPop();
          showToast(
            'Mit der Gießkanne wässert Monita ihre Bananenstaude — schau, wie neue goldene Bananen wachsen!',
            4000,
          );
          window.setTimeout(() => {
            setBananaPlantGrown(true);
            soundEngine.playSparkle();
            setActionState((curr) => (curr === 'watering_plant' ? 'idle' : curr));
          }, 2800);
          break;
        case 'garden_hammock':
          setActionState('hammock_swing');
          soundEngine.playMonkeySound('lala');
          showToast(
            'Wie gemütlich! Monita schaukelt sanft in der gewebten Bananenblatt-Hängematte.',
            3800,
          );
          break;
        case 'garden_shelf':
          setActionState('admiring');
          soundEngine.playSparkle();
          showToast('Im Garten-Regal stehen kleine geschnitzte Bananen und süße Koalas!', 3600);
          break;
        case 'butterfly_bush':
          setActionState('chasing_butterflies');
          soundEngine.playMonkeySound('giggle');
          showToast(
            'Hüpf, hüpf! Monita folgt den bunten Schmetterlingen — gleich landet einer sanft auf ihrer Nasenspitze!',
            5200,
          );
          window.setTimeout(() => {
            setActionState((curr) => (curr === 'chasing_butterflies' ? 'idle' : curr));
          }, 5800);
          break;
        case 'garden_tree_small':
          setActiveClimbId(id);
          setActionState('climbing');
          soundEngine.playMonkeySound('giggle');
          showToast('Auf das kleine Kirschbäumchen klettert Monita flink hinauf und wieder hinab!', 3200);
          break;
        case 'garden_tree_medium':
          setActiveClimbId(id);
          setActionState('climbing');
          soundEngine.playMonkeySound('uhuh');
          showToast('Mittelhoch! Monita klettert an der schlanken Garten-Palme hinauf und sicher wieder hinab!', 3400);
          break;
        case 'garden_tree_tall':
          setActiveClimbId(id);
          setActionState('climbing');
          soundEngine.playMonkeySound('uhuh');
          showToast('Hoch hinaus! Monita klettert hoch in die weiße Birke und sicher wieder hinunter!', 3600);
          break;
        case 'garden_tree_high':
          setActiveClimbId(id);
          setActionState('climbing');
          soundEngine.playMonkeySound('uhuh');
          showToast('Ganz weit oben! Monita klettert bis in die Krone der großen Eiche und wieder herunter!', 3800);
          break;
      }
    },
    [markInteraction, showToast, toyInShelf],
  );

  const sendMonitaTo = useCallback(
    (id: InteractiveId) => {
      soundEngine.playClick();
      if (id === 'cardboard_box' && inBox) {
        handleArriveAtObject('cardboard_box');
        return;
      }
      prepareForWalk(id);
      setPendingCommand((prev) => ({ id, seq: (prev?.seq ?? 0) + 1 }));
    },
    [handleArriveAtObject, inBox, prepareForWalk],
  );

  // Autonomous feelings & behaviors loop
  useEffect(() => {
    const interval = window.setInterval(() => {
      const anyModalOpen =
        diaryOpen || laptopOpen || fridgeOpen || bibleOpen || !!activeBook || !!posterOpen || koalaStoryOpen;
      if (anyModalOpen || inBox) return;

      const idleMs = Date.now() - lastInteractionRef.current;

      // Natural mood shifts over idle time
      if (idleMs > 18000 && mood === 'happy') {
        const pool: MonitaMood[] =
          timeOfDay === 'night' || timeOfDay === 'evening' ? ['tired'] : ['bored', 'hungry', 'tired'];
        setMood(pool[Math.floor(Math.random() * pool.length)]);
      }

      if (actionState !== 'idle') return;

      // 1. Unattended -> waves sweetly and friendly!
      if (idleMs > 12000 && idleMs < 20000) {
        setActionState('waving');
        soundEngine.playMonkeySound('lala');
        showToast('Monita winkt dir süß und freundlich zu!', 3000);
        window.setTimeout(() => {
          setActionState((curr) => (curr === 'waving' ? 'idle' : curr));
        }, 3000);
        return;
      }

      // 2. Tired -> yawns
      if (mood === 'tired' && Math.random() < 0.55) {
        setActionState('yawning');
        soundEngine.playMonkeySound('sleepy');
        showToast('Monita gähnt müde... Vielleicht mag sie schlafen gehen?', 3200);
        window.setTimeout(() => {
          setActionState((curr) => (curr === 'yawning' ? 'idle' : curr));
        }, 3000);
        return;
      }

      // 3. Bored -> plays with a toy on her own!
      if (mood === 'bored' && idleMs > 14000) {
        if (!toyInShelf) {
          showToast('Monita langweilt sich und spielt von selbst mit ihrem Spielzeug!', 3400);
          sendMonitaTo('toy_floor');
        } else {
          showToast('Monita langweilt sich und schwingt an der Liane!', 3200);
          sendMonitaTo('living_vine');
        }
        return;
      }

      // 4. Occasional stumble -> gets back up and looks around surprised
      if (idleMs > 20000 && Math.random() < 0.32) {
        setActionState('stumbled');
        soundEngine.playPop();
        showToast('Hoppla! Monita ist hingefallen, steht wieder auf und schaut sich verwundert um.', 3600);
        window.setTimeout(() => {
          setActionState((curr) => (curr === 'stumbled' ? 'idle' : curr));
        }, 3400);
      }
    }, 4000);

    return () => window.clearInterval(interval);
  }, [
    actionState,
    activeBook,
    bibleOpen,
    diaryOpen,
    fridgeOpen,
    inBox,
    koalaStoryOpen,
    laptopOpen,
    mood,
    posterOpen,
    sendMonitaTo,
    showToast,
    timeOfDay,
    toyInShelf,
  ]);

  const handleMonitaClick = useCallback(() => {
    markInteraction();
    setExpressionSeq((s) => s + 1);
    const idx = clickIndexRef.current % MONITA_CLICK_LINES.length;
    clickIndexRef.current += 1;
    const patterns = ['giggle', 'uhuh', 'lalala', 'lala'] as const;
    soundEngine.playMonkeySound(patterns[idx]);
    showToast(MONITA_CLICK_LINES[idx], 2600);
    if (actionState === 'stumbled' || actionState === 'yawning' || actionState === 'waving') {
      setActionState('idle');
    }
  }, [actionState, markInteraction, showToast]);

  const handleGiveBanana = useCallback(() => {
    markInteraction();
    soundEngine.playSparkle();
    soundEngine.playMonkeySound('giggle');
    setInBox(false);
    setLightsOff(false);
    setPillowCaveOpen(false);
    setActiveChairId(null);
    setActiveClimbId(null);
    setActiveSwingId(null);
    setMood('happy');
    setActionState('happy_jump');
    showToast('Eine frische Banane! Monita freut sich riesig und macht einen Freudensprung!', 3400);
    window.setTimeout(() => {
      setActionState((curr) => (curr === 'happy_jump' ? 'idle' : curr));
    }, 3200);
  }, [markInteraction, showToast]);

  const selectCamera = (preset: CameraPreset) => {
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
    <div className="relative h-screen w-screen overflow-hidden bg-[#7cc4f5]">
      {/* Full-Viewport 3D House Scene */}
      <RoomViewport
        pendingCommand={pendingCommand}
        lightsOff={lightsOff}
        bedroomManualLightOff={bedroomManualLightOff}
        pillowCaveOpen={pillowCaveOpen}
        flowerCrownOn={flowerCrownOn}
        laptopOpen={laptopOpen}
        toyInShelf={toyInShelf}
        tableIsSet={tableIsSet}
        inBox={inBox}
        bananaPlantGrown={bananaPlantGrown}
        activeChairId={activeChairId}
        activeClimbId={activeClimbId}
        activeSwingId={activeSwingId}
        actionState={actionState}
        mood={mood}
        timeOfDay={timeOfDay}
        expressionSeq={expressionSeq}
        fireworkSeq={fireworkSeq}
        cameraPreset={cameraPreset}
        cameraPresetSeq={cameraPresetSeq}
        onStartWalk={prepareForWalk}
        onStartFloorWalk={clearPosesForWalk}
        onStartTreehouseRoam={handleStartTreehouseRoam}
        onArriveAtObject={handleArriveAtObject}
        onActionFinished={handleActionFinished}
        onTreehouseChange={setOnTreehouse}
        onMonitaClick={handleMonitaClick}
        onHoverChange={setHoveredId}
      />

      {/* Minimal Top-Left Header */}
      <header className="pointer-events-none fixed left-4 top-4 z-10 flex flex-wrap items-center gap-2.5">
        <div className="pointer-events-auto rounded-xl border border-amber-300/80 bg-[#fdf4e8]/95 px-4 py-2.5 shadow-md">
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-lg font-bold text-rose-950 leading-none">
              Monitas Zuhause
            </h1>
            <span className="text-xs font-semibold text-amber-800">
              · {MOOD_LABELS[mood]}
            </span>
          </div>
          <p className="mt-1 text-xs text-stone-600">
            Steuern: Boden/Objekte antippen oder WASD / Pfeile · Leertaste = Hüpfen · Ziehen = Umschauen & Himmel
          </p>
        </div>

        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? 'Ton einschalten' : 'Ton stummschalten'}
          className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-xl border border-amber-300/80 bg-[#fdf4e8]/95 text-rose-800 shadow-md hover:bg-amber-100 transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>

        {/* Time-of-day selector + Auto progression toggle */}
        <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-amber-300/80 bg-[#fdf4e8]/95 p-1 shadow-md">
          {(
            [
              { id: 'morning', label: 'Morgen', icon: Sunrise },
              { id: 'day', label: 'Tag', icon: Sun },
              { id: 'evening', label: 'Abend', icon: Sunset },
              { id: 'night', label: 'Nacht', icon: Moon },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setTimeOfDay(id);
                if (id === 'evening' || id === 'night') {
                  showToast('Es wird dunkel — die Lampen im Haus gehen automatisch an!', 2800);
                }
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                timeOfDay === id
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'text-stone-700 hover:bg-amber-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setAutoTimeEnabled((v) => !v);
            }}
            title="Automatischer Tageszeiten-Wechsel"
            className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              autoTimeEnabled
                ? 'bg-emerald-600 text-white'
                : 'bg-stone-200 text-stone-700'
            }`}
          >
            Auto
          </button>
        </div>
      </header>

      {/* Subtle Hover Tooltip */}
      {hoveredId && !diaryOpen && !laptopOpen && !fridgeOpen && !bibleOpen && !activeBook && !posterOpen && (
        <div className="pointer-events-none fixed top-24 sm:top-4 left-1/2 z-10 -translate-x-1/2 rounded-xl border border-amber-300 bg-[#fdf6ea]/95 px-4 py-2 text-center shadow-lg">
          <p className="text-xs font-bold text-rose-950">{INTERACTION_META[hoveredId].label}</p>
          <p className="text-[11px] text-stone-600">{INTERACTION_META[hoveredId].hint}</p>
        </div>
      )}

      {/* Activity / Reaction Toast */}
      {toastText && (
        <div className="pointer-events-none fixed top-28 sm:top-16 left-1/2 z-20 max-w-[90vw] -translate-x-1/2 rounded-xl border border-rose-200 bg-[#fdf4e8] px-4 py-2 text-center text-xs font-semibold text-rose-950 shadow-lg">
          {toastText}
        </div>
      )}

      {/* Subtle Hungry Hint when idle & hungry */}
      {mood === 'hungry' && actionState === 'idle' && !toastText && !fridgeOpen && (
        <div className="pointer-events-none fixed top-28 sm:top-16 left-1/2 z-10 -translate-x-1/2 rounded-xl border border-amber-300 bg-[#fef6e4] px-4 py-1.5 text-xs font-medium text-amber-950 shadow-md">
          Monita hat Hunger und schaut Richtung Kühlschrank...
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

      {/* Room Status Banner */}
      {statusBanner && !diaryOpen && !laptopOpen && !fridgeOpen && !bibleOpen && !activeBook && (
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
      <div className="fixed bottom-3 left-1/2 z-10 -translate-x-1/2 flex flex-col items-center max-w-[96vw]">
        {onTreehouse && actionState !== 'descending_treehouse' && (
          <button
            type="button"
            onClick={handleTreehouseDescend}
            className="mb-2 inline-flex items-center gap-2 rounded-xl border-2 border-emerald-500 bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-lg hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            <ArrowDown className="h-4 w-4" />
            Runter gehen
          </button>
        )}

        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1 inline-flex items-center gap-1.5 rounded-t-lg rounded-b-md border border-amber-300 bg-[#fdf4e8]/95 px-3 py-1 text-[11px] font-semibold text-rose-900 shadow-sm hover:bg-amber-100 cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              Räume & Aktionen einblenden
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              Steuerung ausblenden
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-amber-300/90 bg-[#fdf4e8]/95 px-3.5 py-2.5 shadow-xl">
            {/* Row 1: Room Camera Presets */}
            <div className="flex flex-wrap items-center justify-center gap-1 rounded-lg bg-amber-100/80 p-1">
              {(
                [
                  { id: 'bedroom', label: 'Schlafzimmer', icon: BedDouble },
                  { id: 'hallway', label: 'Flur', icon: Box },
                  { id: 'bathroom', label: 'Bad', icon: Bath },
                  { id: 'kitchen', label: 'Küche', icon: ChefHat },
                  { id: 'livingroom', label: 'Wohnzimmer', icon: Sofa },
                  { id: 'garden', label: 'Garten', icon: Trees },
                  { id: 'house', label: 'Haus & Garten', icon: Home },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => selectCamera(id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                    cameraPreset === id
                      ? 'bg-rose-500 text-white shadow-sm'
                      : 'text-rose-950 hover:bg-amber-200/70'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {label}
                </button>
              ))}
            </div>

            {/* Row 2: Quick Activity & Feeling Shortcuts */}
            <div className="flex flex-wrap items-center justify-center gap-1">
              <button
                type="button"
                onClick={handleGiveBanana}
                className="inline-flex items-center gap-1 rounded-lg bg-yellow-400 px-2.5 py-1.5 text-xs font-bold text-stone-900 hover:bg-yellow-300 whitespace-nowrap cursor-pointer"
              >
                <span>🍌</span>
                Banane geben
              </button>
              <button
                type="button"
                onClick={() => sendMonitaTo('laptop')}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-600 whitespace-nowrap cursor-pointer"
              >
                <Laptop className="h-3.5 w-3.5" />
                Laptop
              </button>
              <button
                type="button"
                onClick={() => sendMonitaTo('diary')}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-[#fff9f0] px-2.5 py-1.5 text-xs font-semibold text-rose-950 hover:bg-amber-100 whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Tagebuch
              </button>
              <button
                type="button"
                onClick={() => {
                  if (cameraPreset !== 'livingroom' && cameraPreset !== 'house') selectCamera('livingroom');
                  sendMonitaTo('bible');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-400 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 whitespace-nowrap cursor-pointer"
              >
                <BookMarked className="h-3.5 w-3.5" />
                Bibel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (cameraPreset !== 'bedroom' && cameraPreset !== 'house') selectCamera('bedroom');
                  sendMonitaTo('prayer_spot');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-[#fff9f0] px-2.5 py-1.5 text-xs font-semibold text-rose-950 hover:bg-amber-100 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Beten
              </button>
              <button
                type="button"
                onClick={() => sendMonitaTo('koala')}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-[#fff9f0] px-2.5 py-1.5 text-xs font-semibold text-rose-950 hover:bg-amber-100 whitespace-nowrap cursor-pointer"
              >
                <Star className="h-3.5 w-3.5" />
                Koala
              </button>
              <button
                type="button"
                onClick={() => sendMonitaTo('pillows')}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-[#fff9f0] px-2.5 py-1.5 text-xs font-semibold text-rose-950 hover:bg-amber-100 whitespace-nowrap cursor-pointer"
              >
                <Tent className="h-3.5 w-3.5" />
                Kissenhöhle
              </button>
              <button
                type="button"
                onClick={() => sendMonitaTo('bedroom_switch')}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-[#fff9f0] px-2.5 py-1.5 text-xs font-semibold text-rose-950 hover:bg-amber-100 whitespace-nowrap cursor-pointer"
              >
                {bedroomManualLightOff ? <Lamp className="h-3.5 w-3.5" /> : <Lightbulb className="h-3.5 w-3.5" />}
                {bedroomManualLightOff ? 'Licht an' : 'Licht aus'}
              </button>
              <button
                type="button"
                onClick={() => sendMonitaTo('cardboard_box')}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-[#fff9f0] px-2.5 py-1.5 text-xs font-semibold text-rose-950 hover:bg-amber-100 whitespace-nowrap cursor-pointer"
              >
                <Box className="h-3.5 w-3.5" />
                {inBox ? 'Aus Karton' : 'Karton'}
              </button>
              <button
                type="button"
                onClick={() => sendMonitaTo('fridge')}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-[#fff9f0] px-2.5 py-1.5 text-xs font-semibold text-rose-950 hover:bg-amber-100 whitespace-nowrap cursor-pointer"
              >
                <UtensilsCrossed className="h-3.5 w-3.5" />
                Kühlschrank
              </button>
              <button
                type="button"
                onClick={() => sendMonitaTo('couch')}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-[#fff9f0] px-2.5 py-1.5 text-xs font-semibold text-rose-950 hover:bg-amber-100 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Couch
              </button>
              <button
                type="button"
                onClick={() => sendMonitaTo('living_vine')}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-[#fff9f0] px-2.5 py-1.5 text-xs font-semibold text-rose-950 hover:bg-amber-100 whitespace-nowrap cursor-pointer"
              >
                <Trees className="h-3.5 w-3.5" />
                Liane
              </button>
              <button
                type="button"
                onClick={() => sendMonitaTo('flowers')}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-[#fff9f0] px-2.5 py-1.5 text-xs font-semibold text-rose-950 hover:bg-amber-100 whitespace-nowrap cursor-pointer"
              >
                <Flower2 className="h-3.5 w-3.5" />
                Blumen
              </button>
              <button
                type="button"
                onClick={() => {
                  if (cameraPreset !== 'garden' && cameraPreset !== 'house') selectCamera('garden');
                  sendMonitaTo('treehouse_climb');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-950 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
              >
                <Trees className="h-3.5 w-3.5" />
                Baumhaus
              </button>
              <button
                type="button"
                onClick={() => {
                  if (cameraPreset !== 'garden' && cameraPreset !== 'house') selectCamera('garden');
                  sendMonitaTo('treehouse_telescope');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-950 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                Fernrohr
              </button>
              <button
                type="button"
                onClick={() => {
                  if (cameraPreset !== 'garden' && cameraPreset !== 'house') selectCamera('garden');
                  sendMonitaTo('banana_plant');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-950 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
              >
                <Droplets className="h-3.5 w-3.5" />
                Gießen
              </button>
              <button
                type="button"
                onClick={() => {
                  if (cameraPreset !== 'garden' && cameraPreset !== 'house') selectCamera('garden');
                  sendMonitaTo('garden_hammock');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-950 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
              >
                <Tent className="h-3.5 w-3.5" />
                Hängematte
              </button>
              <button
                type="button"
                onClick={() => {
                  if (cameraPreset !== 'garden' && cameraPreset !== 'house') selectCamera('garden');
                  sendMonitaTo('butterfly_bush');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-950 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Schmetterlinge
              </button>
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

      {/* Fridge Modal */}
      {fridgeOpen && (
        <FridgeModal
          onClose={() => {
            setFridgeOpen(false);
            setActionState('idle');
          }}
          onServeFood={({ isGood, isBanana, message }) => {
            setFridgeOpen(false);
            setMood('happy');
            if (isBanana) {
              setActionState('happy_jump');
              soundEngine.playSparkle();
              soundEngine.playMonkeySound('giggle');
            } else if (isGood) {
              setActionState('eating_good');
              soundEngine.playSparkle();
              soundEngine.playMonkeySound('uhuh');
            } else {
              setActionState('eating_bad');
              soundEngine.playMonkeySound('brr');
            }
            showToast(message, 4200);
            window.setTimeout(() => {
              setActionState((curr) =>
                curr === 'happy_jump' || curr === 'eating_good' || curr === 'eating_bad' ? 'idle' : curr,
              );
            }, 3800);
          }}
        />
      )}

      {/* Living Room Bible Modal (Einheitsübersetzung) */}
      {bibleOpen && (
        <BibleModal
          onClose={() => {
            setBibleOpen(false);
            setActionState('idle');
          }}
        />
      )}

      {/* Living Room Book Reader Modal */}
      {activeBook && (
        <BookReaderModal
          bookId={activeBook}
          onClose={() => {
            setActiveBook(null);
            setActionState('idle');
          }}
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
