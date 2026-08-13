import React, { useState, useEffect, useCallback } from "react";
import { storage } from "./firebase";

// When this app runs bundled inside the native iOS shell, there is no same-origin
// server to answer "/api/claude" — so in that build we point it at the real
// deployed web app instead. Left blank, it resolves relatively, which is correct
// for the web (Vercel) deployment. Set VITE_API_BASE_URL when building for native.
const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

// ————————————————————————————————————————————————
// HEIMDALL — The Family House Ledger, v2
// Asgard · Nana's House · Captunia — shared across all five family units
// ————————————————————————————————————————————————

const STORAGE_KEY = "heimdall-ledger-v1";

const THEMES = {
  asgard: {
    label: "Asgard", sub: "Appalachian Mountains · North Carolina", emblem: "⛰",
    bg: "#F3EFE4", panel: "#FFFFFF", deep: "#22392C", mid: "#3D5A46",
    accent: "#B08A2E", accentSoft: "#F0E6CC", ink: "#22261F", faint: "#6E7A6B", line: "#D8D2BF",
  },
  nanas: {
    label: "Nana's House", sub: "", emblem: "🕯",
    bg: "#EFEBE6", panel: "#FFFFFF", deep: "#4A3B2E", mid: "#6E5A46",
    accent: "#7A8450", accentSoft: "#E6E8D6", ink: "#2A241E", faint: "#8A7C6E", line: "#D9D0C4",
  },
  captunia: {
    label: "Captunia", sub: "Harris Creek · St. Michaels, Maryland", emblem: "⚓",
    bg: "#EFF2F0", panel: "#FFFFFF", deep: "#16425B", mid: "#3E708C",
    accent: "#C1543C", accentSoft: "#F4DFD7", ink: "#1E2429", faint: "#5F7280", line: "#CBD6DA",
  },
};

const LADDERS = {
  asgard: {
    name: "The Roll of Stewards", realmLabel: "Asgard realm (main house & Nana's)",
    titles: [
      [0, "Wanderer"], [150, "Hearth Tender"], [400, "Provisioner"],
      [900, "Keeper of the House"], [1800, "High Steward"], [3500, "Warden of the Mountain"],
    ],
    treasures: [
      [150, "🔥", "Ember of the Eternal Hearth"],
      [400, "🍯", "Mead Horn of Plenty"],
      [900, "🗝", "Key to Valaskjálf, Odin's Hall"],
      [1800, "🛡", "Shield of the Einherjar"],
      [3500, "🌈", "Charter of the Bifröst"],
    ],
    legend: "Wanderer → Hearth Tender (150, 🔥 Ember of the Eternal Hearth) → Provisioner (400, 🍯 Mead Horn of Plenty) → Keeper of the House (900, 🗝 Key to Valaskjálf) → High Steward (1,800, 🛡 Shield of the Einherjar) → Warden of the Mountain (3,500, 🌈 Charter of the Bifröst)",
  },
  captunia: {
    name: "The Ship's Muster", realmLabel: "Captunia waters",
    titles: [
      [0, "Stowaway"], [150, "Deckhand"], [400, "Able Seaman"],
      [900, "Boatswain"], [1800, "First Mate"], [3500, "Admiral of Harris Creek"],
    ],
    treasures: [
      [150, "⚓", "Brass Anchor of the Buttercup"],
      [400, "🪢", "The Master's Knot"],
      [900, "🧭", "Compass of Harris Creek"],
      [1800, "⛵", "Colors of The Snark"],
      [3500, "🔱", "Trident of the Chesapeake"],
    ],
    legend: "Stowaway → Deckhand (150, ⚓ Brass Anchor of the Buttercup) → Able Seaman (400, 🪢 The Master's Knot) → Boatswain (900, 🧭 Compass of Harris Creek) → First Mate (1,800, ⛵ Colors of The Snark) → Admiral of Harris Creek (3,500, 🔱 Trident of the Chesapeake)",
  },
};
const EXPERIENCES = {
  mountain: [
    ["Wild animal sighting", 2], ["Gnome or troll sighting", 3],
    ["Mushroom / plant / tree ID", 2], ["Bird ID", 2],
    ["Trail clearing", 15], ["Target practice", 2],
    ["Hike completed", 3], ["Lappy expedition (off-road ride)", 2],
  ],
  bay: [
    ["Wild animal sighting", 2], ["USS Buttercup voyage", 3],
    ["Sail on The Snark", 3], ["Kayak / water-toy outing", 2],
    ["Crabbing or fishing", 3], ["Bird ID", 2],
    ["Hot tub or pool soak", 1], ["Shed tidied, toys stowed", 10],
  ],
};

const TALES = {
  mountain: [
    ["Why Thor Wore a Wedding Veil", "When the giant Thrym stole Thor's hammer, he demanded the goddess Freyja as ransom. Freyja refused so furiously her necklace burst. So Loki hatched a plan: Thor himself would go, veiled and gowned as the bride. At the wedding feast the 'bride' ate an entire ox, eight salmon, and drank three barrels of mead. 'Never have I seen a bride so hungry!' marveled Thrym. 'She has not eaten in eight days for longing,' said Loki smoothly, 'nor slept — see how red her eyes burn.' Charmed, Thrym called for the hammer to bless the marriage, laid it in the bride's lap — and Thor threw off his veil. The old poets say even the mightiest must sometimes do the humbling chore, and that it is always the quiet moment when the hammer comes back to hand."],
    ["The Tomte's Bargain", "Every proper Norse farm kept a tomte — a little guardian no taller than a boot, with a grey beard older than the house itself. By night he swept what was left unswept, calmed the animals, and mended small things. His wage? Only this: that the household keep the farm tidy and leave him a bowl of porridge with a pat of butter at Yule. But woe to the slovenly! Milk soured, tools wandered, sleepers woke with their hair in elf-knots. One farmer forgot the butter and found his best cow's tail braided to the barn door. So when you leave this mountain house swept and stocked, know that the tomte counts it. And when you don't — well. He counts that too."],
    ["Heimdall at the Bridge", "At the rainbow bridge Bifröst stands Heimdall, watchman of the gods, and no sentry ever matched him. He needs less sleep than a bird. He sees a hundred leagues by day or by night, and hears the grass growing in the meadows and the wool growing on sheep. Nine mothers bore him, the waves of the sea, and he carries Gjallarhorn, the horn whose blast will one day be heard through all the worlds. Until that day he simply watches — comings and goings, who left the gate open, who shut it well. This ledger is named for him. He would have approved of the departure checklist."],
    ["The Troll Who Argued with the Sun", "Trolls, as everyone in the mountains knows, must be home underhill before sunrise, for daylight turns them to stone. One old troll, stubborn as bedrock, stayed out to argue that the sun had no authority over him. He was still listing his objections when dawn topped the ridge. He stands there yet — a great lumpish boulder with something like a nose. This is why the high slopes are scattered with strangely shaped stones, and why old hikers nod politely to the odd ones. Argue with your kin, the saying goes, but never with the sunrise."],
    ["Odin's Ravens", "Each dawn, two ravens leave Odin's shoulders and fly over all the world: Huginn, whose name means Thought, and Muninn, whose name means Memory. At breakfast they return and whisper everything they have seen. Odin confessed he feared for Huginn on those long flights — but feared more for Muninn. Thought can be summoned fresh each morning; memory, once lost, does not fly home. The old god's remedy would be familiar to anyone with a house ledger: send out your ravens faithfully, and write down what they tell you."],
    ["Yggdrasil, the World Tree", "All the worlds hang in the branches of one ash tree, Yggdrasil, so vast no one has seen its crown. An unnamed eagle sits at the top, wise beyond telling; the dragon Nidhogg gnaws the deepest root; and up and down the trunk all day runs Ratatoskr the squirrel, faithfully carrying insults from the dragon to the eagle and back again, keeping the feud fresh for a thousand years. Watch the squirrels on the woodpile a while. Note the self-importance. Some jobs, the poets say, have always had someone willing to do them."],
  ],
  bay: [
    ["Chessie of the Chesapeake", "Since at least the 1930s, watermen on the bay have sworn to glimpsing a dark, serpentine something — twenty, thirty feet of it — moving through calm water with no wake a boat would make. In 1982 a family at Kent Island caught it on videotape, and scientists who studied the footage could only shrug: unexplained. They call her Chessie. She has never harmed a soul, never tipped a kayak, and seems mostly to enjoy warm evenings, which is very Maryland of her. Keep an eye on Harris Creek at dusk. The camera in your pocket is better than the one Kent Island had."],
    ["Why Ships Have Eyes", "Sailors of the old Mediterranean painted great eyes on the bows of their ships — oculi — so the vessel could see her own way through fog and shoal. Later ages carved figureheads instead: a lady, a lion, a swan, each holding the ship's spirit in her wooden gaze. To this day sailors say 'she' of a boat, and a boat neglected is said to look away from her owner. It costs nothing to greet the USS Buttercup when you step aboard, and old skippers would tell you it is cheaper than whatever happens when you don't."],
    ["The Kraken's Nap", "Norse sailors told of an island that appeared where no island was charted — low, dark, and conveniently placed for a landing. Crews would anchor, climb out, even light cook-fires. Then the island would breathe. The kraken is so vast, the old accounts insist, that it is mistaken for land, and it sleeps for a century at a stretch, waking only when something warm is lit upon its back. Harris Creek is far too shallow for a kraken. Almost certainly. But if you ever spot an unfamiliar island off the dock, perhaps have lunch ashore."],
    ["The Oyster Wars", "This one is true. In the 1800s the Chesapeake's oyster beds were worth more than gold mines, and men fought over them — oyster pirates dredging by night, the Maryland Oyster Navy chasing them under sail and steam, cannon fire echoing over the flats. Skipjacks — the last working sailboats in America — still dredge a few beds today. And Harris Creek? Its reefs were prize territory then; now they are a sanctuary, one of the largest oyster restoration sites on Earth, quietly rebuilding beneath your kayak. Every oyster below you filters fifty gallons of bay a day. An honest day's work, by any ledger."],
    ["Davy Jones' Locker", "Every drowned cargo, every lost anchor, every sailor the sea has kept — all of it, sailors say, is filed away in the locker of Davy Jones, the spirit of the deep. Nobody agrees on who he was: a careless pub-keeper, a pirate, the ghost of Jonah himself. But all agree on the custom: the first sip of a sailor's drink is poured over the side, a small tax to keep his ledger short. If someone's lemonade goes overboard at the dock this summer, they may simply be observing an ancient and prudent maritime tradition."],
    ["The Bell Buoy's Song", "A bell buoy has no batteries and no bell-ringer. The waves alone rock it, and the bell swings and sounds — which means the bay itself decides the song. Old sailors could read the water by ear: slow and mournful, a lazy swell; quick and bright, wind coming; silence, dead calm and time to whistle for a breeze. They called the buoys the bay's ghosts, singing sailors home. Some night on the porch, count the seconds between rings. You will be reading the water the way it has been read for two hundred years."],
  ],
};

const BOOK_SEEDS = {
  asgard: [
    { title: "Water & well pump — winter shutdown", body: "Well pump breaker: in the work room — flip to OFF (Nov–Mar).\nMain water: red valve in the furnace room, below.\nUnscrew both outside spigots and leave open.\n\"Unplug\" the red rectangular connector in the furnace." },
    { title: "Key contacts", body: "Exterminator: (add)\nPlumber: (add)\nElectrician: (add)\nNearest hardware store: (add)" },
    { title: "Freezer power outage — the coin trick", body: "How solid the food looks when you arrive tells you nothing about the months in between \u2014 a freezer can thaw fully, sit liquid for days, and refreeze rock-hard long before you get there. Ice crystals at arrival are NOT evidence it never thawed. Only a planted test can answer that.\n\nThe test: freeze a cup of water solid, then set a coin on top of the ice before you leave. This works no matter how long you're gone \u2014 a coin that sinks through melted ice cannot float back to the surface on refreeze, so it holds the answer for a week or six months alike.\n\nOn arrival, check the coin BEFORE trusting how anything looks or feels:\n\u2022 Coin still on the surface \u2192 never thawed. Freezer contents are safe.\n\u2022 Coin sunk into the ice, at all \u2192 it fully thawed at some unknown point and refroze. Discard ALL meat, poultry, and fish, no matter how solid they look or feel now. Do not taste-test. Do not cook \u201cto be safe\u201d \u2014 some spoilage toxins survive cooking. There is no safe middle option once the timeline is unknown.\n\nAny off smell, sliminess, or grey-green color on a package is an automatic toss regardless of what the coin shows.\n\nFor real certainty on how long or when it happened, a ~$30\u201360 WiFi freezer sensor (SensorPush or similar) that alerts on temperature rise beats any after-the-fact test. Reset the coin cup every time you leave, monitor or not." },
  ],
  nanas: [
    { title: "Mouse patrol", body: "Glue trap & mouse trap locations: (add)\nBait and reset every visit.\nDeep-clean supplies kept: (add)" },
  ],
  captunia: [
    { title: "Key contacts", body: "Marina / boat mechanic: (add)\nPlumber: (add)\nPool & hot tub service: (add)\nExterminator: (add)" },
    { title: "Boats & water toys", body: "USS Buttercup (motor boat), The Snark (sailboat), kayaks & water toys — stored in the shed.\nFuel, keys, and lifejacket locations: (add)" },
    { title: "Freezer power outage — the coin trick", body: "How solid the food looks when you arrive tells you nothing about the months in between \u2014 a freezer can thaw fully, sit liquid for days, and refreeze rock-hard long before you get there. Ice crystals at arrival are NOT evidence it never thawed. Only a planted test can answer that.\n\nThe test: freeze a cup of water solid, then set a coin on top of the ice before you leave. This works no matter how long you're gone \u2014 a coin that sinks through melted ice cannot float back to the surface on refreeze, so it holds the answer for a week or six months alike.\n\nOn arrival, check the coin BEFORE trusting how anything looks or feels:\n\u2022 Coin still on the surface \u2192 never thawed. Freezer contents are safe.\n\u2022 Coin sunk into the ice, at all \u2192 it fully thawed at some unknown point and refroze. Discard ALL meat, poultry, and fish, no matter how solid they look or feel now. Do not taste-test. Do not cook \u201cto be safe\u201d \u2014 some spoilage toxins survive cooking. There is no safe middle option once the timeline is unknown.\n\nAny off smell, sliminess, or grey-green color on a package is an automatic toss regardless of what the coin shows.\n\nFor real certainty on how long or when it happened, a ~$30\u201360 WiFi freezer sensor (SensorPush or similar) that alerts on temperature rise beats any after-the-fact test. Reset the coin cup every time you leave, monitor or not." },
  ],
};

const CHORE_SEEDS = [
  "Wash & remake linens", "Clean floors", "Spot-clean rugs",
  "Clean bathrooms", "Wipe kitchen counters & appliances", "Empty all trash",
];


const POINTS = {
  departure: 10, checklistBonus: 15, chore: 8, problemReport: 3, problemFix: 20,
  pantry: 3, toss: 5, signup: 2, trapCheck: 12, deepClean: 35, errand: 8,
};
const EXP_DAILY_CAP = 12; // max fun points per family unit per day — the ledger rewards caretaking
const STAGE_POINTS = { planned: 5, underway: 10, done: 30 };
const STAGE_ORDER = ["idea", "planned", "underway", "done"];
const NANAS_MULT = 2; // Nana's house tasks pay double

const SEED_UNITS = ["Pops & BB", "Newcotts", "Minis", "Mobis", "Wesos"];

let _cid = 0;
const ck = (text, seasonal = false) => ({ id: "c" + (++_cid), text, seasonal });
const ASGARD_CHECKLIST = [
  ck("Close & lock all windows and doors"),
  ck("Turn off: night lights, oven light, fireplace flood, workbench power switch"),
  ck("Empty coffee makers & unplug"),
  ck("Run garbage disposal"),
  ck("Check/clean microwave — \"surface light\" off"),
  ck("Check/clean butter dish"),
  ck("Unplug everything — piano, stereo, WiFi"),
  ck("Empty tea kettle"),
  ck("Close flue, remove gas keys"),
  ck("Empty trash"),
  ck("Remove ALL perishable food"),
  ck("Dirty linens & towels to the laundry room"),
  ck("Sweep"),
  ck("Clean bathrooms — night light off"),
  ck("Keep toilet lids up / open"),
  ck("Close dryer door"),
  ck("Leave dishwasher ajar"),
  ck("Check for all chargers & electronics (iPads!)"),
  ck("Check undercounter lights"),
  ck("Close all blinds"),
  ck("Close piano cover"),
  ck("Living-room fan off"),
  ck("See separate checklist on 2nd floor"),
  ck("Stack porch chairs & bring inside; picnic table into screen porch"),
  ck("Turn propane (gas grill) off; bring grill into screen porch"),
  ck("Lock / close up Mutti's house"),
  ck("Lock up Nana's house"),
  ck("Lower thermostat to 40° (Oct–April)", true),
  ck("Well pump OFF — flip circuit breaker in work room (Nov–Mar)", true),
  ck("Turn off main water in furnace room — red valve below (Nov–Mar)", true),
  ck("\"Unplug\" red rectangular connector in furnace (Nov–Mar)", true),
  ck("Detach hoses; unscrew both outside spigots & leave open (Nov–Mar)", true),
  ck("Padlock the gate (Nov–March)", true),
];

const emptyHouse = () => ({ log: [], tasks: [], projects: [], pantry: [], shopping: [], experiences: [], chores: [], problems: [], book: [] });
const DEFAULT_DATA = {
  familyUnits: SEED_UNITS,
  points: { asgard: {}, captunia: {} },
  houses: { asgard: emptyHouse(), nanas: emptyHouse(), captunia: emptyHouse() },
  checklists: { asgard: ASGARD_CHECKLIST, nanas: [], captunia: [] },
};

const uid = () => Math.random().toString(36).slice(2, 10);
const today = () => new Date().toISOString().slice(0, 10);

function titleFor(pts, titles) { let t = titles[0][1]; for (const [m, n] of titles) if (pts >= m) t = n; return t; }
function nextTitle(pts, titles) { for (const [m, n] of titles) if (pts < m) return { need: m - pts, name: n }; return null; }
function expiryStatus(dateStr) {
  if (!dateStr) return "none";
  const days = Math.floor((new Date(dateStr + "T00:00:00") - new Date()) / 86400000);
  if (days < 0) return "expired";
  if (days <= 30) return "soon";
  return "ok";
}

async function compressImage(file, maxDim = 900, quality = 0.72) {
  const dataUrl = await new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(new Error("read failed"));
    r.readAsDataURL(file);
  });
  const img = await new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i); i.onerror = () => rej(new Error("decode failed"));
    i.src = dataUrl;
  });
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

async function savePhoto(dataUrl) {
  const id = "ph" + Math.random().toString(36).slice(2, 10);
  await storage.set("heimdall-photo-" + id, dataUrl, true);
  return id;
}

function PhotoThumb({ photoId }) {
  const [url, setUrl] = useState(null);
  const [big, setBig] = useState(false);
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const r = await storage.get("heimdall-photo-" + photoId, true);
        if (live && r && r.value) setUrl(r.value);
      } catch { /* photo missing */ }
    })();
    return () => { live = false; };
  }, [photoId]);
  if (!url) return <div style={{ width: 84, height: 64, background: "#EEE", borderRadius: 6, display: "grid", placeItems: "center", fontFamily: "Helvetica, sans-serif", fontSize: 10, color: "#999" }}>photo…</div>;
  return (
    <img src={url} alt="attached" onClick={() => setBig(!big)}
      style={big ? { maxWidth: "100%", borderRadius: 8, cursor: "zoom-out", display: "block", margin: "6px 0" } : { width: 84, height: 64, objectFit: "cover", borderRadius: 6, cursor: "zoom-in" }} />
  );
}

function Ledger() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState("idle");
  const [plaque, setPlaque] = useState("asgard");
  const [wing, setWing] = useState("main");
  const house = plaque === "asgard" && wing === "nanas" ? "nanas" : plaque;
  const [tab, setTab] = useState("log");
  const [me, setMe] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  const T = THEMES[house];

  useEffect(() => {
    (async () => {
      try {
        const res = await storage.get(STORAGE_KEY, true);
        if (res && res.value) {
          const p = JSON.parse(res.value);
          setData({
            familyUnits: p.familyUnits && p.familyUnits.length ? Array.from(new Set([...p.familyUnits, ...SEED_UNITS])) : SEED_UNITS,
            points: (() => {
              const pp = p.points || {};
              const vals = Object.values(pp);
              if (vals.length && typeof vals[0] === "number") return { asgard: pp, captunia: {} }; // legacy combined → Asgard
              return { asgard: (pp.asgard || {}), captunia: (pp.captunia || {}) };
            })(),
            houses: (() => {
              const migrate = (h, key) => {
                const m = { ...emptyHouse(), ...(h || {}) };
                if ((!m.problems || !m.problems.length) && m.tasks && m.tasks.length) {
                  m.problems = m.tasks.map((t) => ({ id: t.id, desc: t.title, reportedBy: t.addedBy, date: t.date, status: t.done ? "fixed" : "open", fixedBy: t.doneBy }));
                }
                if (!m.chores || !m.chores.length) m.chores = CHORE_SEEDS.map((n) => ({ id: Math.random().toString(36).slice(2, 10), name: n }));
                if (!m.book || !m.book.length) m.book = (BOOK_SEEDS[key] || []).map((b) => ({ id: Math.random().toString(36).slice(2, 10), ...b }));
                return m;
              };
              return {
                asgard: migrate(p.houses && p.houses.asgard, "asgard"),
                nanas: migrate(p.houses && p.houses.nanas, "nanas"),
                captunia: migrate(p.houses && p.houses.captunia, "captunia"),
              };
            })(),
            checklists: {
              asgard: (p.checklists && p.checklists.asgard && p.checklists.asgard.length) ? p.checklists.asgard : ASGARD_CHECKLIST,
              nanas: (p.checklists && p.checklists.nanas) || [],
              captunia: (p.checklists && p.checklists.captunia) || [],
            },
          });
        } else setData(DEFAULT_DATA);
      } catch { setData(DEFAULT_DATA); }
      finally { setLoading(false); }
    })();
  }, []);

  const persist = useCallback(async (next) => {
    setData(next);
    setSaveState("saving");
    try {
      await storage.set(STORAGE_KEY, JSON.stringify(next), true);
      setSaveState("saved");
      setTimeout(() => setSaveState("idle"), 1500);
    } catch { setSaveState("error"); }
  }, []);

  const realm = house === "captunia" ? "captunia" : "asgard";
  const award = (d, unit, pts) => {
    if (!unit) return d;
    const rp = d.points[realm] || {};
    return { ...d, points: { ...d.points, [realm]: { ...rp, [unit]: (rp[unit] || 0) + pts } } };
  };
  const awardMany = (d, unitList, pts) => unitList.reduce((acc, u) => award(acc, u, pts), d);
  const updateHouse = (d, patch) => ({ ...d, houses: { ...d.houses, [house]: { ...d.houses[house], ...patch } } });

  if (loading || !data) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#F3EFE4", fontFamily: "Charter, Georgia, serif", color: "#22392C" }}>
        <div><div style={{ fontSize: 42 }}>👁</div><div style={{ fontSize: 20, marginTop: 8 }}>Heimdall is opening the ledger…</div></div>
      </div>
    );
  }

  const H = data.houses[house];
  const CL = data.checklists[house] || [];
  const units = data.familyUnits;
  const isNanas = house === "nanas";
  const choreValue = POINTS.chore * (isNanas ? NANAS_MULT : 1);
  const fixValue = POINTS.problemFix * (isNanas ? NANAS_MULT : 1);

  const serif = "Charter, Georgia, 'Bookman Old Style', serif";
  const sans = "Helvetica, 'Helvetica Neue', Arial, sans-serif";

  const label = { fontFamily: sans, fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: T.faint, textAlign: "left" };
  const input = { fontFamily: serif, fontSize: 15, padding: "9px 12px", border: `1px solid ${T.line}`, borderRadius: 6, background: "#FDFCF9", color: T.ink, outline: "none", width: "100%", boxSizing: "border-box" };
  const btn = (primary = true) => ({ fontFamily: sans, fontSize: 13, letterSpacing: "0.04em", padding: "9px 16px", borderRadius: 6, border: primary ? "none" : `1px solid ${T.line}`, background: primary ? T.deep : "transparent", color: primary ? "#FFF" : T.mid, cursor: "pointer" });
  const panel = { background: T.panel, border: `1px solid ${T.line}`, borderRadius: 10, padding: "20px 22px", marginBottom: 18, textAlign: "left" };
  const h3 = { fontFamily: sans, fontSize: 13, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: T.mid, margin: "0 0 12px", textAlign: "left" };

  const MePicker = () => (
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <span style={label}>Recording as</span>
      <select style={{ ...input, width: "auto", minWidth: 170 }} value={me} onChange={(e) => setMe(e.target.value)}>
        <option value="">— choose your family unit —</option>
        {units.map((u) => <option key={u} value={u}>{u}</option>)}
      </select>
    </div>
  );

  // ——————————— TAB: Comings & Goings ———————————
  const LogTab = () => {
    const [form, setForm] = useState({ kind: "departure", date: today(), condition: "shipshape", notes: "" });
    const [showCL, setShowCL] = useState(false);
    const [checked, setChecked] = useState({});
    const [logPhoto, setLogPhoto] = useState(null);
    const [busyPhoto, setBusyPhoto] = useState(false);
    const attachLog = async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      setBusyPhoto(true);
      try { setLogPhoto(await compressImage(f)); } catch { setLogPhoto(null); }
      setBusyPhoto(false);
      e.target.value = "";
    };
    const set = (k, v) => setForm({ ...form, [k]: v });
    const conditions = house === "captunia"
      ? [["shipshape", "Shipshape"], ["decent", "Fair seas"], ["rough", "Ran aground"]]
      : [["shipshape", "Fit for Odin"], ["decent", "Passable"], ["rough", "The trolls got in"]];
    const core = CL.filter((c) => !c.seasonal);
    const coreDone = core.filter((c) => checked[c.id]).length;
    const allCore = core.length > 0 && coreDone === core.length;
    return (
      <>
        <div style={panel}>
          <h3 style={h3}>Record a stay</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginBottom: 12 }}>
            <div><div style={label}>Type</div>
              <select style={input} value={form.kind} onChange={(e) => set("kind", e.target.value)}>
                <option value="arrival">Arrival — state we found it in</option>
                <option value="departure">Departure — state we left it in</option>
              </select></div>
            <div><div style={label}>Date</div><input type="date" style={input} value={form.date} onChange={(e) => set("date", e.target.value)} /></div>
            <div><div style={label}>Condition</div>
              <select style={input} value={form.condition} onChange={(e) => set("condition", e.target.value)}>
                {conditions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select></div>
          </div>
          <div style={label}>Notes — linens, thermostat, water, anything the next crew should know</div>
          <textarea style={{ ...input, minHeight: 70, marginTop: 4 }} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 8, flexWrap: "wrap" }}>
            <label style={{ ...btn(false), display: "inline-block" }}>
              📷 add a photo (optional)
              <input type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={attachLog} />
            </label>
            {busyPhoto && <span style={{ fontFamily: serif, fontStyle: "italic", fontSize: 13, color: T.mid }}>Shrinking the photo…</span>}
            {logPhoto && (
              <>
                <img src={logPhoto} alt="to attach" style={{ width: 70, height: 52, objectFit: "cover", borderRadius: 6 }} />
                <span style={{ fontFamily: sans, fontSize: 11, color: T.faint }}>will save with this entry</span>
                <button style={{ ...btn(false), padding: "2px 8px", fontSize: 11 }} onClick={() => setLogPhoto(null)}>✕</button>
              </>
            )}
          </div>

          {form.kind === "departure" && CL.length > 0 && (
            <div style={{ marginTop: 14, border: `1px solid ${T.line}`, borderRadius: 8, padding: "12px 14px", background: "#FBFAF6" }}>
              <button style={{ ...btn(false), padding: "4px 10px" }} onClick={() => setShowCL(!showCL)}>
                {showCL ? "Hide" : "Open"} departure checklist — {coreDone}/{core.length} core items {allCore ? `✓ +${POINTS.checklistBonus} bonus` : `(all = +${POINTS.checklistBonus} bonus)`}
              </button>
              {showCL && (
                <div style={{ marginTop: 10 }}>
                  {CL.map((c) => (
                    <label key={c.id} style={{ display: "flex", gap: 9, alignItems: "flex-start", padding: "4px 0", fontFamily: serif, fontSize: 14.5, color: c.seasonal ? T.mid : T.ink, cursor: "pointer" }}>
                      <input type="checkbox" checked={!!checked[c.id]} onChange={() => setChecked({ ...checked, [c.id]: !checked[c.id] })} style={{ marginTop: 3 }} />
                      <span>{c.text}{c.seasonal && <span style={{ fontFamily: sans, fontSize: 10, letterSpacing: "0.08em", color: T.accent, marginLeft: 6 }}>SEASONAL</span>}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          <div style={{ marginTop: 12, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <button style={btn()} onClick={async () => {
              if (!me) return;
              let photoId = null;
              if (logPhoto) { try { photoId = await savePhoto(logPhoto); } catch { photoId = null; } }
              const entry = { id: uid(), unit: me, ...form, photoId, checklist: form.kind === "departure" && CL.length ? `${coreDone}/${core.length}` : null };
              let d = updateHouse(data, { log: [entry, ...H.log] });
              if (form.kind === "departure") {
                d = award(d, me, POINTS.departure);
                if (allCore) d = award(d, me, POINTS.checklistBonus);
              }
              persist(d);
              setForm({ kind: "departure", date: today(), condition: "shipshape", notes: "" });
              setChecked({}); setShowCL(false); setLogPhoto(null);
            }}>
              Log it {form.kind === "departure" ? `(+${POINTS.departure}${allCore ? ` +${POINTS.checklistBonus}` : ""} pts)` : ""}
            </button>
            {!me && <span style={{ fontFamily: sans, fontSize: 12, color: T.accent }}>Choose your family unit above first.</span>}
          </div>
        </div>
        <div style={panel}>
          <h3 style={h3}>The log of {T.label}</h3>
          {H.log.length === 0 && <p style={{ fontFamily: serif, color: T.faint, margin: 0 }}>{house === "captunia" ? "The tide log is blank — even the kraken has nothing to report." : "No stays recorded yet — Huginn and Muninn, the ravens of memory and thought, have nothing to report."}</p>}
          {H.log.map((e) => (
            <div key={e.id} style={{ borderBottom: `1px solid ${T.line}`, padding: "10px 0" }}>
              <div style={{ fontFamily: sans, fontSize: 12, color: T.faint }}>
                {e.date} · {e.unit} · {e.kind === "departure" ? "Departed" : "Arrived"} · {e.condition === "shipshape" ? "✦ excellent" : e.condition === "decent" ? "◦ decent" : "✕ rough"}{e.checklist ? ` · checklist ${e.checklist}` : ""}
              </div>
              {e.notes && <div style={{ fontFamily: serif, fontSize: 15, color: T.ink, marginTop: 3 }}>{e.notes}</div>}
              {e.photoId && <div style={{ marginTop: 6 }}><PhotoThumb photoId={e.photoId} /></div>}
            </div>
          ))}
        </div>
      </>
    );
  };

  // ——————————— TAB: Checklist editor ———————————
  const ChecklistTab = () => {
    const [text, setText] = useState("");
    const [seasonal, setSeasonal] = useState(false);
    return (
      <div style={panel}>
        <h3 style={h3}>{T.label} departure checklist — the ritual of leaving well</h3>
        {CL.length === 0 && <p style={{ fontFamily: serif, color: T.faint }}>No checklist yet for {T.label}. Build it below — the first draft is a gift to every future guest.</p>}
        {CL.map((c) => (
          <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0", borderBottom: `1px solid ${T.line}` }}>
            <div style={{ flex: 1, fontFamily: serif, fontSize: 15, color: T.ink }}>
              {c.text}{c.seasonal && <span style={{ fontFamily: sans, fontSize: 10, letterSpacing: "0.08em", color: T.accent, marginLeft: 6 }}>SEASONAL</span>}
            </div>
            <button style={{ ...btn(false), padding: "2px 9px", fontSize: 11 }} onClick={() => persist({ ...data, checklists: { ...data.checklists, [house]: CL.filter((x) => x.id !== c.id) } })}>remove</button>
          </div>
        ))}
        <div style={{ display: "flex", gap: 8, marginTop: 14, alignItems: "center", flexWrap: "wrap" }}>
          <input style={{ ...input, flex: 1, minWidth: 220 }} placeholder="New checklist item…" value={text} onChange={(e) => setText(e.target.value)} />
          <label style={{ fontFamily: sans, fontSize: 12, color: T.mid, display: "flex", gap: 5, alignItems: "center" }}>
            <input type="checkbox" checked={seasonal} onChange={() => setSeasonal(!seasonal)} /> seasonal
          </label>
          <button style={btn()} onClick={() => {
            if (!text.trim()) return;
            persist({ ...data, checklists: { ...data.checklists, [house]: [...CL, { id: uid(), text: text.trim(), seasonal }] } });
            setText(""); setSeasonal(false);
          }}>Add</button>
        </div>
      </div>
    );
  };

  // ——————————— TAB: Work — chores, problems, projects ———————————
  const WorkTab = () => {
    const chores = H.chores || [];
    const problems = H.problems || [];
    const [choreText, setChoreText] = useState("");
    const [probDesc, setProbDesc] = useState("");
    const [probPhoto, setProbPhoto] = useState(null);
    const [projForm, setProjForm] = useState({ title: "", notes: "" });
    const [projPhoto, setProjPhoto] = useState(null);
    const [busyPhoto, setBusyPhoto] = useState(false);
    const cap = plaque === "captunia";
    const openProbs = problems.filter((x) => x.status !== "fixed");
    const fixedProbs = problems.filter((x) => x.status === "fixed").slice(0, 6);

    const attach = async (e, setter) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      setBusyPhoto(true);
      try { setter(await compressImage(f)); } catch { setter(null); }
      setBusyPhoto(false);
      e.target.value = "";
    };

    const honorToday = (name) => problems.some((x) => x.desc === name && x.date === today());
    const quickLog = (name, pts) => {
      if (!me || honorToday(name)) return; // once per day
      let d = updateHouse(data, { problems: [{ id: uid(), desc: name, reportedBy: me, date: today(), status: "fixed", fixedBy: me }, ...problems] });
      d = award(d, me, pts);
      persist(d);
    };

    return (
      <>
        {isNanas && (
          <div style={{ ...panel, background: T.accentSoft, border: `1px solid ${T.accent}` }}>
            <h3 style={{ ...h3, color: T.deep }}>Honors of Nana's House — all work here pays {NANAS_MULT}×</h3>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button style={{ ...btn(), opacity: honorToday("Checked & reset mouse/glue traps") ? 0.5 : 1 }} onClick={() => quickLog("Checked & reset mouse/glue traps", POINTS.trapCheck)}>{honorToday("Checked & reset mouse/glue traps") ? "Traps logged today ✓" : `Traps checked & reset (+${POINTS.trapCheck})`}</button>
              <button style={{ ...btn(), opacity: honorToday("Deep clean of Nana's house") ? 0.5 : 1 }} onClick={() => quickLog("Deep clean of Nana's house", POINTS.deepClean)}>{honorToday("Deep clean of Nana's house") ? "Deep clean logged today ✓" : `Deep clean done (+${POINTS.deepClean})`}</button>
            </div>
          </div>
        )}

        {/* ——— CHORES ——— */}
        <div style={panel}>
          <h3 style={h3}>{cap ? "🧽 Swab & Stow — every-visit chores" : "🧹 The Tomte's List — every-visit chores"} · +{choreValue} each</h3>
          <p style={{ fontFamily: serif, fontStyle: "italic", fontSize: 13.5, color: T.faint, margin: "0 0 10px" }}>
            {cap ? "A tidy ship is a lucky ship — no barnacle ever grew on a scrubbed hull." : "Norse farms kept a tomte — a small bearded guardian who blesses tidy households and knots the hair of the slovenly. He is watching."}
          </p>
          {chores.map((c) => (
            <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: `1px solid ${T.line}` }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: serif, fontSize: 15.5, color: T.ink }}>{c.name}</div>
                {c.lastDone && <div style={{ fontFamily: sans, fontSize: 11, color: T.faint }}>last done {c.lastDone.date} by {c.lastDone.unit}</div>}
              </div>
              <button style={{ ...btn(false), opacity: c.lastDone && c.lastDone.date === today() ? 0.45 : 1 }} onClick={() => {
                if (!me) return;
                if (c.lastDone && c.lastDone.date === today()) return; // once per day — no point farming
                let d = updateHouse(data, { chores: chores.map((x) => (x.id === c.id ? { ...x, lastDone: { unit: me, date: today() } } : x)) });
                d = award(d, me, choreValue);
                persist(d);
              }}>{c.lastDone && c.lastDone.date === today() ? "Done today ✓" : "Done this visit ✓"}</button>
              <button style={{ ...btn(false), padding: "4px 8px", fontSize: 11 }} onClick={() => persist(updateHouse(data, { chores: chores.filter((x) => x.id !== c.id) }))}>✕</button>
            </div>
          ))}
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <input style={input} placeholder="Add a recurring chore…" value={choreText} onChange={(e) => setChoreText(e.target.value)} />
            <button style={btn()} onClick={() => {
              if (!choreText.trim()) return;
              persist(updateHouse(data, { chores: [...chores, { id: uid(), name: choreText.trim() }] }));
              setChoreText("");
            }}>Add</button>
          </div>
        </div>

        {/* ——— PROBLEMS ——— */}
        <div style={panel}>
          <h3 style={h3}>{cap ? "🦀 Barnacles — things needing fixing" : "🛠 Troll Damage — things needing fixing"} · spot +{POINTS.problemReport}, fix +{fixValue}</h3>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
            <input style={{ ...input, flex: 1, minWidth: 200 }} placeholder="e.g., Leaky faucet in hall bath, torn porch screen…" value={probDesc} onChange={(e) => setProbDesc(e.target.value)} />
            <label style={{ ...btn(false), display: "inline-block" }}>
              📷 photo
              <input type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={(e) => attach(e, setProbPhoto)} />
            </label>
            <button style={btn()} onClick={async () => {
              if (!probDesc.trim() || !me) return;
              let photoId = null;
              if (probPhoto) { try { photoId = await savePhoto(probPhoto); } catch { photoId = null; } }
              let d = updateHouse(data, { problems: [{ id: uid(), desc: probDesc.trim(), photoId, reportedBy: me, date: today(), status: "open" }, ...problems] });
              d = award(d, me, POINTS.problemReport);
              persist(d);
              setProbDesc(""); setProbPhoto(null);
            }}>Report it (+{POINTS.problemReport})</button>
          </div>
          {busyPhoto && <div style={{ fontFamily: serif, fontStyle: "italic", fontSize: 13, color: T.mid, marginBottom: 8 }}>Shrinking the photo…</div>}
          {probPhoto && <div style={{ marginBottom: 10 }}><img src={probPhoto} alt="to attach" style={{ width: 84, height: 64, objectFit: "cover", borderRadius: 6 }} /> <span style={{ fontFamily: sans, fontSize: 11, color: T.faint }}>attached — will save with the report</span></div>}
          {openProbs.length === 0 && <p style={{ fontFamily: serif, color: T.faint, margin: 0 }}>{cap ? "The hull is clean. Not a barnacle in sight." : "No troll damage reported. Suspiciously quiet."}</p>}
          {openProbs.map((x) => (
            <div key={x.id} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "10px 0", borderBottom: `1px solid ${T.line}` }}>
              {x.photoId && <PhotoThumb photoId={x.photoId} />}
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: serif, fontSize: 15.5, color: T.ink }}>{x.desc}</div>
                <div style={{ fontFamily: sans, fontSize: 11, color: T.faint }}>spotted by {x.reportedBy} · {x.date}</div>
              </div>
              <button style={btn(false)} onClick={() => {
                if (!me) return;
                let d = updateHouse(data, { problems: problems.map((y) => (y.id === x.id ? { ...y, status: "fixed", fixedBy: me, fixedDate: today() } : y)) });
                d = award(d, me, fixValue);
                persist(d);
              }}>Fixed it (+{fixValue})</button>
            </div>
          ))}
          {fixedProbs.length > 0 && (
            <>
              <div style={{ ...label, marginTop: 14 }}>Recently vanquished</div>
              {fixedProbs.map((x) => <div key={x.id} style={{ fontFamily: serif, fontSize: 14, color: T.faint, padding: "4px 0" }}>✓ {x.desc} — {x.fixedBy}</div>)}
            </>
          )}
        </div>

        {/* ——— PROJECTS ——— */}
        <div style={panel}>
          <h3 style={h3}>{cap ? "⛵ Grand Voyages — the big ideas" : "🏗 Great Sagas — the big ideas"} · crew earns at each stage: planned +{STAGE_POINTS.planned} · underway +{STAGE_POINTS.underway} · done +{STAGE_POINTS.done}</h3>
          <input style={{ ...input, marginBottom: 8 }} placeholder={cap ? "e.g., Rebuild the dock ladder, new kayak rack…" : "e.g., Build a sauna, treehouse by the creek…"} value={projForm.title} onChange={(e) => setProjForm({ ...projForm, title: e.target.value })} />
          <textarea style={{ ...input, minHeight: 56 }} placeholder="Scope, materials, timing…" value={projForm.notes} onChange={(e) => setProjForm({ ...projForm, notes: e.target.value })} />
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8, flexWrap: "wrap" }}>
            <label style={{ ...btn(false), display: "inline-block" }}>
              📷 photo
              <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => attach(e, setProjPhoto)} />
            </label>
            {projPhoto && <img src={projPhoto} alt="to attach" style={{ width: 60, height: 46, objectFit: "cover", borderRadius: 5 }} />}
            <button style={btn()} onClick={async () => {
              if (!projForm.title.trim() || !me) return;
              let photoId = null;
              if (projPhoto) { try { photoId = await savePhoto(projPhoto); } catch { photoId = null; } }
              persist(updateHouse(data, { projects: [{ id: uid(), ...projForm, photoId, addedBy: me, status: "idea", date: today(), crew: [me], awardedStages: [] }, ...H.projects] }));
              setProjForm({ title: "", notes: "" }); setProjPhoto(null);
            }}>Propose it</button>
          </div>
          <div style={{ marginTop: 14 }}>
            {H.projects.length === 0 && <p style={{ fontFamily: serif, color: T.faint, margin: 0 }}>{cap ? "No voyages charted." : "No sagas begun."}</p>}
            {H.projects.map((pj) => {
              const crew = pj.crew || [];
              const onCrew = me && crew.includes(me);
              return (
                <div key={pj.id} style={{ padding: "12px 0", borderTop: `1px solid ${T.line}` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <div style={{ fontFamily: serif, fontSize: 17, fontWeight: 600, color: pj.status === "done" ? T.faint : T.deep, textDecoration: pj.status === "done" ? "line-through" : "none" }}>{pj.title}</div>
                    <select style={{ ...input, width: "auto", fontSize: 13, padding: "4px 8px" }} value={pj.status} onChange={(e) => {
                      const status = e.target.value;
                      const awarded = pj.awardedStages || [];
                      let d = data;
                      const newAwarded = [...awarded];
                      const fromIdx = STAGE_ORDER.indexOf(pj.status);
                      const toIdx = STAGE_ORDER.indexOf(status);
                      for (let i = fromIdx + 1; i <= toIdx; i++) {
                        const st = STAGE_ORDER[i];
                        if (STAGE_POINTS[st] && !newAwarded.includes(st)) {
                          const recips = crew.length ? crew : (me ? [me] : []);
                          d = awardMany(d, recips, STAGE_POINTS[st]);
                          newAwarded.push(st);
                        }
                      }
                      d = { ...d, houses: { ...d.houses, [house]: { ...d.houses[house], projects: d.houses[house].projects.map((y) => (y.id === pj.id ? { ...y, status, awardedStages: newAwarded } : y)) } } };
                      persist(d);
                    }}>
                      {STAGE_ORDER.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                    <button style={{ ...btn(false), padding: "4px 10px", fontSize: 12 }} onClick={() => {
                      if (!me) return;
                      const newCrew = onCrew ? crew.filter((c) => c !== me) : [...crew, me];
                      let d = updateHouse(data, { projects: H.projects.map((y) => (y.id === pj.id ? { ...y, crew: newCrew } : y)) });
                      if (!onCrew) d = award(d, me, POINTS.signup);
                      persist(d);
                    }}>{onCrew ? "Leave crew" : `Join crew (+${POINTS.signup})`}</button>
                  </div>
                  {pj.photoId && <div style={{ marginTop: 6 }}><PhotoThumb photoId={pj.photoId} /></div>}
                  {pj.notes && <div style={{ fontFamily: serif, fontSize: 14, color: T.ink, marginTop: 4 }}>{pj.notes}</div>}
                  <div style={{ fontFamily: sans, fontSize: 11, color: T.faint, marginTop: 3 }}>proposed by {pj.addedBy} · {pj.date} · crew: {crew.length ? crew.join(", ") : "none yet — join up!"}</div>
                </div>
              );
            })}
          </div>
        </div>
      </>
    );
  };

  // ——————————— TAB: Pantry (with photo → Claude) ———————————
  const PantryTab = () => {
    const [form, setForm] = useState({ item: "", qty: "", category: "food", expires: "" });
    const [scanning, setScanning] = useState(false);
    const [scanErr, setScanErr] = useState("");
    const [scanned, setScanned] = useState([]);
    const sorted = [...H.pantry].sort((a, b) => {
      const rank = { expired: 0, soon: 1, ok: 2, none: 3 };
      return rank[expiryStatus(a.expires)] - rank[expiryStatus(b.expires)];
    });
    const pill = (st) => {
      const m = {
        expired: { bg: "#E8C4BC", tx: "#7A2E1E", t: "expired" },
        soon: { bg: T.accentSoft, tx: T.accent, t: "use soon" },
        ok: { bg: "#DCE7DC", tx: "#3D5A46", t: "good" },
        none: { bg: "#EEE", tx: "#888", t: "no date" },
      }[st];
      return <span style={{ fontFamily: sans, fontSize: 10, letterSpacing: "0.06em", textTransform: "uppercase", background: m.bg, color: m.tx, borderRadius: 20, padding: "3px 9px" }}>{m.t}</span>;
    };

    const handlePhoto = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      setScanErr(""); setScanned([]); setScanning(true);
      try {
        const b64 = await new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(r.result.split(",")[1]);
          r.onerror = () => rej(new Error("read failed"));
          r.readAsDataURL(file);
        });
        const mediaType = file.type || "image/jpeg";
        const resp = await fetch(API_BASE + "/api/claude", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "claude-sonnet-4-6",
            max_tokens: 1000,
            messages: [{
              role: "user",
              content: [
                { type: "image", source: { type: "base64", media_type: mediaType, data: b64 } },
                { type: "text", text: `You are cataloguing a family vacation-house pantry/fridge from this photo. Today is ${today()}. List every distinct food or supply item you can identify. If a printed expiration or best-by date is legible, use it; otherwise estimate a reasonable expiration date from the item type (e.g., canned goods +2 years from today, dry pasta +1 year, condiments +6 months, cleaning supplies leave blank). Respond with ONLY a JSON array, no prose, no markdown fences: [{"item": string, "qty": string, "category": "food" or "supplies", "expires": "YYYY-MM-DD" or ""}]` }
              ],
            }],
          }),
        });
        const out = await resp.json();
        const text = (out.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n");
        const clean = text.replace(/```json|```/g, "").trim();
        const arr = JSON.parse(clean);
        if (!Array.isArray(arr) || arr.length === 0) throw new Error("empty");
        setScanned(arr.map((x) => ({ id: uid(), item: String(x.item || ""), qty: String(x.qty || "1"), category: x.category === "supplies" ? "supplies" : "food", expires: /^\d{4}-\d{2}-\d{2}$/.test(x.expires || "") ? x.expires : "" })));
      } catch (err) {
        setScanErr("Couldn't read that photo — try a clearer shot or better light, or add items by hand below.");
      } finally { setScanning(false); e.target.value = ""; }
    };

    const [shopItem, setShopItem] = useState("");
    const [showLore, setShowLore] = useState(false);
    const shopping = H.shopping || [];
    return (
      <>
        <div style={{ ...panel, paddingBottom: showLore ? 22 : 14 }}>
          <button onClick={() => setShowLore(!showLore)} style={{ width: "100%", textAlign: "left", background: "transparent", border: "none", padding: 0, cursor: "pointer", fontFamily: sans, fontSize: 13, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: T.mid }}>
            {showLore ? "▾" : "▸"} 📜 The Lore of the Larder — how to judge old food
          </button>
          {showLore && (
            <div style={{ fontFamily: serif, fontSize: 14.5, lineHeight: 1.6, color: T.ink, marginTop: 12, textAlign: "left" }}>
              <p style={{ margin: "0 0 8px" }}><b>The date on a sealed jar or can refers to the unopened product</b> — and it is almost always a <i>quality</i> date, not a safety date (infant formula is the lone true safety date). Once opened, the printed date no longer matters.</p>
              <p style={{ margin: "0 0 4px" }}><b>🛡 The Immortals — keep, almost regardless of date:</b></p>
              <p style={{ margin: "0 0 8px" }}>Sugar syrups (agave, honey, maple), vinegar-based sauces (Worcestershire, hot sauce, mustard), white rice, plain grits, salt, and canned/glass-bottled soda. Diet soda is the traitor among them — sweeteners turn off-tasting ~1 year past date.</p>
              <p style={{ margin: "0 0 4px" }}><b>⚖ The Middle Shelf — nose decides, ~1–2 years past date here:</b></p>
              <p style={{ margin: "0 0 8px" }}>Oats, quinoa, brown rice, pasta mixes, granola, crackers, and any flavor packet containing fats (cheese, butter, bacon). Rancid smells like paint or old crayons; musty means damp got in. Soft crackers can be revived 5 min at 300° for s'mores duty.</p>
              <p style={{ margin: "0 0 4px" }}><b>🍂 The Quick to Fall:</b></p>
              <p style={{ margin: "0 0 8px" }}>Nuts — walnuts worst of all (2–4 months at room temp). <b>Nuts never live here between visits</b>: they arrive in the cooler and leave with you, or live in the freezer. A bag of unknown vintage is a toss unopened.</p>
              <p style={{ margin: "0 0 4px" }}><b>🥫 Canned goods:</b></p>
              <p style={{ margin: "0 0 8px" }}>High-acid (tomato, fruit, pineapple, cranberry, anything pickled or marinated): the acid eats the can lining — <b>2 years past date → toss</b>. Low-acid (beans, corn, soup): <b>5 years</b>. Sealed jars of relish & pickles: 2 years.</p>
              <p style={{ margin: "0 0 8px" }}>• <b>Asgard humidity rule:</b> the mountain damp halves the dry-goods windows above, rusts can seams from the outside — check them — and soaks into cardboard. Keep dry goods in airtight jars, not boxes; it defeats moisture and moths alike.</p>
              <p style={{ margin: "0 0 8px" }}>• <b>Toss regardless of date:</b> bulging or seam-dented cans, rust at seams, popped jar buttons, spurting on opening, fizz where none belongs, mold, or any off smell.</p>
              <p style={{ margin: 0, fontStyle: "italic", color: T.mid }}>When in doubt, throw it out — the purge pays +{POINTS.toss} either way, and no treasure in Valhalla was ever won by tasting ten-year-old V8.</p>
            </div>
          )}
        </div>
        <div style={panel}>
          <h3 style={h3}>🛒 Shopping list — what {T.label} needs · buying earns +{POINTS.errand}</h3>
          <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
            <input style={input} placeholder="e.g., Paper towels, coffee, batteries…" value={shopItem} onChange={(e) => setShopItem(e.target.value)} />
            <button style={btn()} onClick={() => {
              if (!shopItem.trim() || !me) return;
              persist(updateHouse(data, { shopping: [{ id: uid(), item: shopItem.trim(), addedBy: me, date: today() }, ...shopping] }));
              setShopItem("");
            }}>Add</button>
          </div>
          {shopping.length === 0 && <p style={{ fontFamily: serif, color: T.faint, margin: 0 }}>Nothing wanted. The larder is content.</p>}
          {shopping.map((s) => (
            <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 0", borderBottom: `1px solid ${T.line}` }}>
              <div style={{ flex: 1 }}>
                <span style={{ fontFamily: serif, fontSize: 15, color: T.ink }}>{s.item}</span>
                <span style={{ fontFamily: sans, fontSize: 11, color: T.faint, marginLeft: 8 }}>asked by {s.addedBy}</span>
              </div>
              <button style={{ ...btn(), padding: "4px 10px", fontSize: 12 }} onClick={() => {
                if (!me) return;
                let d = updateHouse(data, {
                  shopping: shopping.filter((x) => x.id !== s.id),
                  pantry: [{ id: uid(), item: s.item, qty: "1", category: "food", expires: "", updatedBy: me }, ...H.pantry],
                });
                d = award(d, me, POINTS.errand);
                persist(d);
              }}>Bought it (+{POINTS.errand})</button>
              <button style={{ ...btn(false), padding: "4px 8px", fontSize: 12 }} onClick={() => persist(updateHouse(data, { shopping: shopping.filter((x) => x.id !== s.id) }))}>✕</button>
            </div>
          ))}
        </div>

        <div style={{ ...panel, background: T.accentSoft, border: `1px solid ${T.accent}` }}>
          <h3 style={{ ...h3, color: T.deep }}>📷 Photograph the shelves — Heimdall's eye lists the items</h3>
          <p style={{ fontFamily: serif, fontSize: 14.5, color: T.ink, margin: "0 0 10px" }}>Snap the fridge or a shelf. Items and estimated expirations appear for your review — no typing, still +{POINTS.pantry} pts apiece.</p>
          <input type="file" accept="image/*" capture="environment" onChange={handlePhoto} style={{ fontFamily: sans, fontSize: 13 }} />
          {scanning && <div style={{ fontFamily: serif, fontStyle: "italic", color: T.mid, marginTop: 10 }}>Peering into the larder…</div>}
          {scanErr && <div style={{ fontFamily: sans, fontSize: 12, color: "#7A2E1E", marginTop: 10 }}>{scanErr}</div>}
          {scanned.length > 0 && (
            <div style={{ marginTop: 12 }}>
              {scanned.map((s, i) => (
                <div key={s.id} style={{ display: "grid", gridTemplateColumns: "2fr 0.7fr 1fr 1.1fr auto", gap: 6, marginBottom: 6 }}>
                  <input style={{ ...input, padding: "5px 8px", fontSize: 13.5 }} value={s.item} onChange={(e) => setScanned(scanned.map((x, j) => (j === i ? { ...x, item: e.target.value } : x)))} />
                  <input style={{ ...input, padding: "5px 8px", fontSize: 13.5 }} value={s.qty} onChange={(e) => setScanned(scanned.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)))} />
                  <select style={{ ...input, padding: "5px 8px", fontSize: 13.5 }} value={s.category} onChange={(e) => setScanned(scanned.map((x, j) => (j === i ? { ...x, category: e.target.value } : x)))}>
                    <option value="food">food</option><option value="supplies">supplies</option>
                  </select>
                  <input type="date" style={{ ...input, padding: "5px 8px", fontSize: 13.5 }} value={s.expires} onChange={(e) => setScanned(scanned.map((x, j) => (j === i ? { ...x, expires: e.target.value } : x)))} />
                  <button style={{ ...btn(false), padding: "2px 8px", fontSize: 12 }} onClick={() => setScanned(scanned.filter((_, j) => j !== i))}>✕</button>
                </div>
              ))}
              {(() => {
                const daysTo = (d) => Math.floor((new Date(d + "T00:00:00") - new Date()) / 86400000);
                const w3 = scanned.filter((x) => x.expires && daysTo(x.expires) >= 0 && daysTo(x.expires) <= 92);
                const w6 = scanned.filter((x) => x.expires && daysTo(x.expires) > 92 && daysTo(x.expires) <= 183);
                if (!w3.length && !w6.length) return null;
                return (
                  <div style={{ marginTop: 10, border: "1px solid #B08A2E", background: "#FBF3DC", borderRadius: 8, padding: "10px 14px" }}>
                    <div style={{ fontFamily: sans, fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#7A5A10" }}>⚠ Perishables warning</div>
                    {w3.length > 0 && <div style={{ fontFamily: serif, fontSize: 14, color: "#4A3B0E", marginTop: 5 }}><b>Likely bad within 3 months:</b> {w3.map((x) => x.item).join(", ")}</div>}
                    {w6.length > 0 && <div style={{ fontFamily: serif, fontSize: 14, color: "#4A3B0E", marginTop: 4 }}><b>Within 6 months:</b> {w6.map((x) => x.item).join(", ")}</div>}
                    <div style={{ fontFamily: serif, fontStyle: "italic", fontSize: 13.5, color: "#4A3B0E", marginTop: 6 }}>If no one knows when the next visit will be, take these home with you — the trolls will not eat them, and the mice at Nana's need no encouragement.</div>
                  </div>
                );
              })()}
              <button style={{ ...btn(), marginTop: 6 }} onClick={() => {
                if (!me || scanned.length === 0) return;
                const items = scanned.filter((s) => s.item.trim()).map((s) => ({ ...s, updatedBy: me }));
                let d = updateHouse(data, { pantry: [...items, ...H.pantry] });
                d = award(d, me, POINTS.pantry * items.length);
                persist(d); setScanned([]);
              }}>Add all {scanned.length} items (+{POINTS.pantry * scanned.length} pts)</button>
            </div>
          )}
        </div>

        <div style={panel}>
          <h3 style={h3}>Or stock the shelves by hand (+{POINTS.pantry} pts per entry)</h3>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: 8, marginBottom: 10 }}>
            <input style={input} placeholder="Item" value={form.item} onChange={(e) => setForm({ ...form, item: e.target.value })} />
            <input style={input} placeholder="Qty" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} />
            <select style={input} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="food">Food</option><option value="supplies">Supplies</option>
            </select>
            <input type="date" style={input} value={form.expires} onChange={(e) => setForm({ ...form, expires: e.target.value })} />
          </div>
          <button style={btn()} onClick={() => {
            if (!form.item.trim() || !me) return;
            let d = updateHouse(data, { pantry: [{ id: uid(), ...form, updatedBy: me }, ...H.pantry] });
            d = award(d, me, POINTS.pantry);
            persist(d);
            setForm({ item: "", qty: "", category: "food", expires: "" });
          }}>Add to pantry</button>
        </div>

        <div style={panel}>
          <h3 style={h3}>{T.label} larder — expired items float up · tossing them earns +{POINTS.toss} purge points</h3>
          {sorted.length === 0 && <p style={{ fontFamily: serif, color: T.faint, margin: 0 }}>The shelves are unrecorded. A single photo wins easy points.</p>}
          {sorted.map((it) => {
            const st = expiryStatus(it.expires);
            return (
              <div key={it.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: `1px solid ${T.line}` }}>
                <div style={{ flex: 1 }}>
                  <span style={{ fontFamily: serif, fontSize: 15, color: T.ink }}>{it.item}</span>
                  <span style={{ fontFamily: sans, fontSize: 12, color: T.faint, marginLeft: 8 }}>{it.qty} · {it.category}{it.expires ? ` · exp ${it.expires}` : ""}</span>
                </div>
                {pill(st)}
                {st === "expired" ? (
                  <button style={{ ...btn(), padding: "4px 10px", fontSize: 12, background: "#7A2E1E" }} onClick={() => {
                    if (!me) return;
                    let d = updateHouse(data, { pantry: H.pantry.filter((x) => x.id !== it.id) });
                    d = award(d, me, POINTS.toss);
                    persist(d);
                  }}>Toss it (+{POINTS.toss})</button>
                ) : (
                  <button style={{ ...btn(false), padding: "4px 10px", fontSize: 12 }} onClick={() => persist(updateHouse(data, { pantry: H.pantry.filter((x) => x.id !== it.id) }))}>Used up</button>
                )}
              </div>
            );
          })}
        </div>
      </>
    );
  };

  // ——————————— TAB: Experiences ———————————
  const ExpTab = () => {
    const cats = EXPERIENCES[plaque === "captunia" ? "bay" : "mountain"];
    const [cat, setCat] = useState(0);
    const [note, setNote] = useState("");
    const exps = H.experiences || [];
    const flavor = plaque === "captunia"
      ? "Voyages of the USS Buttercup, runs of The Snark, herons on the creek — log the good stuff."
      : "Bear tracks, chanterelles, gnome sightings by the woodpile, Lappy expeditions — log the good stuff.";
    return (
      <>
        <div style={{ ...panel, background: T.accentSoft, border: `1px solid ${T.accent}` }}>
          <h3 style={{ ...h3, color: T.deep }}>{plaque === "captunia" ? "🌊 Ship's Log of Adventures" : "🌲 Saga of the Woods"}</h3>
          <p style={{ fontFamily: serif, fontSize: 14.5, color: T.ink, margin: "0 0 10px" }}>{flavor} <span style={{ fontStyle: "italic", color: T.mid }}>Adventures earn a few points, capped at {EXP_DAILY_CAP}/day per family unit — after that they're logged for glory alone. The ledger's real rewards are for caretaking.</span></p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10, marginBottom: 10 }}>
            <div><div style={label}>What happened</div>
              <select style={input} value={cat} onChange={(e) => setCat(Number(e.target.value))}>
                {cats.map(([c, pts], i) => <option key={c} value={i}>{c} (+{pts})</option>)}
              </select></div>
            <div><div style={label}>The tale — what, where, who saw it</div>
              <input style={input} placeholder="e.g., Pileated woodpecker by the creek" value={note} onChange={(e) => setNote(e.target.value)} /></div>
          </div>
          <button style={btn()} onClick={() => {
            if (!me) return;
            const [c, basePts] = cats[cat];
            const usedToday = exps.filter((x) => x.unit === me && x.date === today()).reduce((a, x) => a + (x.pts || 0), 0);
            const pts = Math.max(0, Math.min(basePts, EXP_DAILY_CAP - usedToday));
            let d = updateHouse(data, { experiences: [{ id: uid(), unit: me, cat: c, pts, note: note.trim(), date: today() }, ...exps] });
            if (pts > 0) d = award(d, me, pts);
            persist(d);
            setNote("");
          }}>Record it</button>
          {!me && <span style={{ fontFamily: sans, fontSize: 12, color: T.accent, marginLeft: 10 }}>Choose your family unit above first.</span>}
        </div>
        <div style={panel}>
          <h3 style={h3}>The saga so far</h3>
          {exps.length === 0 && <p style={{ fontFamily: serif, color: T.faint, margin: 0 }}>{plaque === "captunia" ? "No adventures logged. The Snark waits patiently at her mooring." : "No adventures logged. The gnomes remain officially unconfirmed."}</p>}
          {exps.map((e) => (
            <div key={e.id} style={{ borderBottom: `1px solid ${T.line}`, padding: "9px 0" }}>
              <div style={{ fontFamily: sans, fontSize: 12, color: T.faint }}>{e.date} · {e.unit} · {e.cat} · +{e.pts}</div>
              {e.note && <div style={{ fontFamily: serif, fontSize: 15, color: T.ink, marginTop: 2 }}>{e.note}</div>}
            </div>
          ))}
        </div>
      </>
    );
  };

  // ——————————— TAB: Tales — stories, no points ———————————
  const TalesTab = () => {
    const tales = TALES[plaque === "captunia" ? "bay" : "mountain"];
    const [openIdx, setOpenIdx] = useState(0);
    const [topic, setTopic] = useState("");
    const [genTale, setGenTale] = useState(null);
    const [genBusy, setGenBusy] = useState(false);
    const [genErr, setGenErr] = useState("");
    const cap = plaque === "captunia";
    const askSkald = async () => {
      setGenBusy(true); setGenErr(""); setGenTale(null);
      try {
        const resp = await fetch(API_BASE + "/api/claude", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "claude-sonnet-4-6",
            max_tokens: 1000,
            messages: [{
              role: "user",
              content: `You are the family skald at ${cap ? "a beloved bay house on Harris Creek near St. Michaels, Maryland" : "a beloved mountain house called Asgard in the Appalachians of North Carolina"}. Tell ONE short ${cap ? "nautical or Chesapeake Bay" : "Norse mythology, gnome, troll, or fairy"} tale, 150-220 words, suitable for all ages — vivid, warm, a touch of humor, a little true wonder or real history where it fits.${" "}${topic.trim() ? "The tale should involve: " + topic.trim() + "." : ""} Respond with only the tale. Begin with a short title on its own line.`,
            }],
          }),
        });
        const out = await resp.json();
        const text = (out.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n").trim();
        if (!text) throw new Error("empty");
        setGenTale(text);
      } catch { setGenErr("The skald has lost his voice — try again in a moment."); }
      finally { setGenBusy(false); }
    };
    return (
      <>
        <div style={panel}>
          <h3 style={h3}>{cap ? "⚓ Galley Tales" : "🔥 Fireside Sagas"} — for wonder, not points</h3>
          {tales.map(([title, body], i) => (
            <div key={title} style={{ borderBottom: `1px solid ${T.line}` }}>
              <button onClick={() => setOpenIdx(openIdx === i ? -1 : i)} style={{ width: "100%", textAlign: "left", background: "transparent", border: "none", padding: "12px 0", cursor: "pointer", fontFamily: serif, fontSize: 17, fontWeight: 600, color: T.deep }}>
                {openIdx === i ? "▾ " : "▸ "}{title}
              </button>
              {openIdx === i && <p style={{ fontFamily: serif, fontSize: 15.5, lineHeight: 1.65, color: T.ink, margin: "0 0 14px", textAlign: "left" }}>{body}</p>}
            </div>
          ))}
        </div>
        <div style={{ ...panel, background: T.accentSoft, border: `1px solid ${T.accent}` }}>
          <h3 style={{ ...h3, color: T.deep }}>🪕 Ask the skald for a new tale</h3>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input style={{ ...input, flex: 1, minWidth: 200 }} placeholder={cap ? "Optional: about… (herons, the Snark, a lighthouse)" : "Optional: about… (a gnome, Lappy, the creek)"} value={topic} onChange={(e) => setTopic(e.target.value)} />
            <button style={btn()} disabled={genBusy} onClick={askSkald}>{genBusy ? "Composing…" : "Tell us a tale"}</button>
          </div>
          {genErr && <div style={{ fontFamily: sans, fontSize: 12, color: "#7A2E1E", marginTop: 8 }}>{genErr}</div>}
          {genTale && <div style={{ fontFamily: serif, fontSize: 15.5, lineHeight: 1.65, color: T.ink, marginTop: 12, whiteSpace: "pre-wrap", textAlign: "left" }}>{genTale}</div>}
        </div>
      </>
    );
  };

  // ——————————— TAB: House Book — reference, no points ———————————
  const BookTab = () => {
    const book = H.book || [];
    const [form, setForm] = useState({ title: "", body: "" });
    const [editId, setEditId] = useState(null);
    const [draft, setDraft] = useState({ title: "", body: "" });
    const [confirmDel, setConfirmDel] = useState(null);
    return (
      <>
        <div style={panel}>
          <h3 style={h3}>📖 The House Book — how {T.label} works</h3>
          <p style={{ fontFamily: serif, fontStyle: "italic", fontSize: 13.5, color: T.faint, margin: "0 0 12px" }}>Contacts, quirks, shutoffs, and hard-won knowledge. The things you'd want to know with a pipe leaking and the owner nine time zones away. No passwords here — this book is visible to everyone with the app.</p>
          {book.length === 0 && <p style={{ fontFamily: serif, color: T.faint, margin: 0 }}>The book is blank — add the first entry below.</p>}
          {book.map((b) => (
            <div key={b.id} style={{ padding: "12px 0", borderBottom: `1px solid ${T.line}` }}>
              {editId === b.id ? (
                <>
                  <input style={{ ...input, marginBottom: 6 }} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
                  <textarea style={{ ...input, minHeight: 90 }} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
                  <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                    <button style={btn()} onClick={() => {
                      if (!draft.title.trim()) return;
                      persist(updateHouse(data, { book: book.map((x) => (x.id === b.id ? { ...x, title: draft.title.trim(), body: draft.body, updatedBy: me || x.updatedBy, date: today() } : x)) }));
                      setEditId(null);
                    }}>Save</button>
                    <button style={btn(false)} onClick={() => setEditId(null)}>Cancel</button>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                    <div style={{ flex: 1, fontFamily: serif, fontSize: 17, fontWeight: 600, color: T.deep }}>{b.title}</div>
                    <button style={{ ...btn(false), padding: "2px 9px", fontSize: 11 }} onClick={() => { setEditId(b.id); setDraft({ title: b.title, body: b.body }); setConfirmDel(null); }}>edit</button>
                    {confirmDel === b.id ? (
                      <>
                        <button style={{ ...btn(), padding: "2px 9px", fontSize: 11, background: T.accent }} onClick={() => { persist(updateHouse(data, { book: book.filter((x) => x.id !== b.id) })); setConfirmDel(null); }}>sure?</button>
                        <button style={{ ...btn(false), padding: "2px 7px", fontSize: 11 }} onClick={() => setConfirmDel(null)}>no</button>
                      </>
                    ) : (
                      <button style={{ ...btn(false), padding: "2px 8px", fontSize: 11 }} onClick={() => setConfirmDel(b.id)}>✕</button>
                    )}
                  </div>
                  <div style={{ fontFamily: serif, fontSize: 15, lineHeight: 1.55, color: T.ink, whiteSpace: "pre-wrap", marginTop: 4, textAlign: "left" }}>{b.body}</div>
                  {b.updatedBy && <div style={{ fontFamily: sans, fontSize: 10.5, color: T.faint, marginTop: 4 }}>updated by {b.updatedBy} · {b.date}</div>}
                </>
              )}
            </div>
          ))}
        </div>
        <div style={panel}>
          <h3 style={h3}>Add an entry</h3>
          <input style={{ ...input, marginBottom: 6 }} placeholder="Title — e.g., Trash & recycling day, Furnace quirks…" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <textarea style={{ ...input, minHeight: 80 }} placeholder="The knowledge itself…" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          <button style={{ ...btn(), marginTop: 8 }} onClick={() => {
            if (!form.title.trim()) return;
            persist(updateHouse(data, { book: [...book, { id: uid(), title: form.title.trim(), body: form.body, updatedBy: me || "", date: today() }] }));
            setForm({ title: "", body: "" });
          }}>Add to the book</button>
        </div>
      </>
    );
  };

  // ——————————— TAB: Leaderboard ———————————
  const BoardTab = () => {
    const L = LADDERS[realm];
    const rp = data.points[realm] || {};
    const rows = units.map((u) => ({ u, p: rp[u] || 0 })).sort((a, b) => b.p - a.p);
    return (
      <div style={panel}>
        <h3 style={h3}>{L.name} — {L.realmLabel} · a separate game from the other property</h3>
        {rows.map((r, i) => {
          const nt = nextTitle(r.p, L.titles);
          return (
            <div key={r.u} style={{ display: "flex", alignItems: "baseline", gap: 14, padding: "12px 0", borderBottom: `1px solid ${T.line}` }}>
              <div style={{ fontFamily: serif, fontSize: 26, color: i === 0 ? T.accent : T.faint, width: 34 }}>{i === 0 ? "♛" : i + 1}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: serif, fontSize: 18, fontWeight: 600, color: T.deep }}>{r.u}</div>
                <div style={{ fontFamily: sans, fontSize: 12, color: T.mid }}>{titleFor(r.p, L.titles)}{nt ? ` — ${nt.need} pts to ${nt.name}` : " — highest rank achieved"}</div>
                {L.treasures.some(([m]) => r.p >= m) && (
                  <div style={{ marginTop: 4 }}>
                    {L.treasures.filter(([m]) => r.p >= m).map(([m, ic, name]) => (
                      <span key={m} title={name} style={{ fontFamily: sans, fontSize: 11, background: T.accentSoft, color: T.deep, borderRadius: 20, padding: "3px 9px", marginRight: 5, display: "inline-block", marginBottom: 3 }}>{ic} {name}</span>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ fontFamily: serif, fontSize: 22, color: T.ink }}>{r.p}<span style={{ fontFamily: sans, fontSize: 11, color: T.faint }}> pts</span></div>
            </div>
          );
        })}
        <div style={{ marginTop: 16, fontFamily: sans, fontSize: 12, color: T.faint, lineHeight: 1.7 }}>
          The ledger rewards caretaking: Departure log +{POINTS.departure} (full checklist +{POINTS.checklistBonus} bonus) · Chore +{POINTS.chore} · Problem spotted +{POINTS.problemReport}, fixed +{POINTS.problemFix} (work pays {NANAS_MULT}× at Nana's) · Toss expired food +{POINTS.toss} · Pantry entry +{POINTS.pantry} · Shopping run +{POINTS.errand} · Project crew +{POINTS.signup}, stages +{STAGE_POINTS.planned}/+{STAGE_POINTS.underway}/+{STAGE_POINTS.done} each · Nana's honors: traps +{POINTS.trapCheck}, deep clean +{POINTS.deepClean} · Experiences: small & capped at {EXP_DAILY_CAP}/day
          <br />Ranks & treasures won along the way: {L.legend}
        </div>
        <div style={{ marginTop: 18 }}>
          {!confirmReset ? (
            <button style={{ ...btn(false), fontSize: 11 }} onClick={() => setConfirmReset(true)}>Reset entire ledger…</button>
          ) : (
            <span>
              <span style={{ fontFamily: sans, fontSize: 12, color: T.accent, marginRight: 10 }}>This wipes everything for everyone. Certain?</span>
              <button style={{ ...btn(), fontSize: 11, background: T.accent }} onClick={() => {
                const seeded = (key) => ({ ...emptyHouse(), chores: CHORE_SEEDS.map((n) => ({ id: uid(), name: n })), book: (BOOK_SEEDS[key] || []).map((b) => ({ id: uid(), ...b })) });
                persist({ familyUnits: SEED_UNITS, points: { asgard: {}, captunia: {} }, houses: { asgard: seeded("asgard"), nanas: seeded("nanas"), captunia: seeded("captunia") }, checklists: { asgard: ASGARD_CHECKLIST.map((c) => ({ ...c })), nanas: [], captunia: [] } });
                setConfirmReset(false);
              }}>Yes, reset</button>
              <button style={{ ...btn(false), fontSize: 11, marginLeft: 6 }} onClick={() => setConfirmReset(false)}>Cancel</button>
            </span>
          )}
        </div>
      </div>
    );
  };

  const TABS = [
    ["log", "Comings & Goings"], ["checklist", "Checklist"], ["work", "Work"],
    ["pantry", "Pantry"], ["exp", "Experiences"],
    ["tales", plaque === "captunia" ? "Galley Tales" : "Fireside Sagas"],
    ["book", "House Book"],
    ["board", plaque === "captunia" ? "Ship's Muster" : "Roll of Stewards"],
  ];

  return (
    <div style={{ minHeight: "100vh", background: T.bg, transition: "background 0.4s", padding: "0 0 60px" }}>
      <div style={{ background: T.deep, color: "#F5F1E6", padding: "26px 24px 22px", transition: "background 0.4s" }}>
        <div style={{ maxWidth: 880, margin: "0 auto", textAlign: "left" }}>
          <div style={{ fontFamily: sans, fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", opacity: 0.75 }}>👁 Heimdall · The Family House Ledger</div>
          <div style={{ fontFamily: serif, fontSize: 40, fontWeight: 600, lineHeight: 1.1, marginTop: 6 }}>{house === "nanas" ? "⛰ Asgard — Nana's House" : T.emblem + " " + T.label}</div>
          {T.sub && <div style={{ fontFamily: serif, fontStyle: "italic", fontSize: 15, opacity: 0.85, marginTop: 2 }}>{T.sub}</div>}
        </div>
      </div>

      <div style={{ maxWidth: 880, margin: "0 auto", padding: "20px 24px" }}>
        {(() => { const mo = new Date().getMonth() + 1; return (mo >= 10 || mo <= 4); })() && (
          <div style={{ background: "#E3EDF5", border: "1px solid #9FB8CC", borderRadius: 8, padding: "10px 14px", marginBottom: 14, fontFamily: serif, fontSize: 14, color: "#16425B", textAlign: "left" }}>
            ❄ <b>Winterization season</b> — the seasonal checklist items apply when closing up: thermostat, well pump, water, spigots, gate. The pipes do not forgive.
          </div>
        )}
        <div style={{ display: "flex", gap: 8, marginBottom: plaque === "asgard" ? 8 : 18 }}>
          {["asgard", "captunia"].map((key) => {
            const th = THEMES[key];
            const active = plaque === key;
            return (
              <button key={key} onClick={() => { setPlaque(key); setWing("main"); }} style={{
                flex: 1, fontFamily: serif, fontSize: 16.5, padding: "11px 8px", borderRadius: 8,
                border: active ? `2px solid ${th.deep}` : `1px solid ${T.line}`,
                background: active ? th.deep : "#FFF", color: active ? "#FFF" : th.deep,
                cursor: "pointer", transition: "all 0.25s",
              }}>{th.emblem} {th.label}</button>
            );
          })}
        </div>
        {plaque === "asgard" && (
          <div style={{ display: "flex", gap: 6, marginBottom: 18 }}>
            {[["main", "⛰ Main House"], ["nanas", "🕯 Nana's House"]].map(([w, l]) => (
              <button key={w} onClick={() => setWing(w)} style={{
                flex: 1, fontFamily: sans, fontSize: 12.5, padding: "8px 10px", borderRadius: 6,
                border: wing === w ? `2px solid ${THEMES[w === "nanas" ? "nanas" : "asgard"].deep}` : `1px solid ${T.line}`,
                background: wing === w ? THEMES[w === "nanas" ? "nanas" : "asgard"].deep : "#FFF",
                color: wing === w ? "#FFF" : T.mid, cursor: "pointer", transition: "all 0.25s",
              }}>{l}</button>
            ))}
          </div>
        )}

        <div style={{ ...panel, display: "flex", flexWrap: "wrap", gap: 14, alignItems: "center", justifyContent: "space-between" }}>
          <MePicker />
          <div style={{ fontFamily: sans, fontSize: 11, color: saveState === "error" ? T.accent : T.faint }}>
            {saveState === "saving" ? "saving…" : saveState === "saved" ? "✓ saved for all" : saveState === "error" ? "save failed — retry" : "shared ledger · visible to all family units"}
          </div>
        </div>

        <div style={{ display: "flex", gap: 2, marginBottom: 16, flexWrap: "wrap" }}>
          {TABS.map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} style={{
              fontFamily: sans, fontSize: 13, padding: "8px 12px", border: "none",
              borderBottom: tab === k ? `3px solid ${T.accent}` : "3px solid transparent",
              background: "transparent", color: tab === k ? T.deep : T.faint,
              fontWeight: tab === k ? 700 : 400, cursor: "pointer",
            }}>{l}</button>
          ))}
        </div>

        {tab === "log" && <LogTab />}
        {tab === "checklist" && <ChecklistTab />}
        {tab === "work" && <WorkTab />}
        {tab === "pantry" && <PantryTab />}
        {tab === "exp" && <ExpTab />}
        {tab === "tales" && <TalesTab />}
        {tab === "book" && <BookTab />}
        {tab === "board" && <BoardTab />}

        <div style={{ fontFamily: serif, fontStyle: "italic", fontSize: 13, color: T.faint, textAlign: "left", marginTop: 8 }}>
          "Heimdall sees a hundred leagues by day or night" — two properties, five families, one ledger.
        </div>
      </div>
    </div>
  );
}


class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div style={{ minHeight: "100vh", background: "#F3EFE4", fontFamily: "Georgia, serif", color: "#22392C", padding: 30, textAlign: "left" }}>
          <div style={{ fontSize: 40 }}>🐛</div>
          <div style={{ fontSize: 22, fontWeight: 600, margin: "10px 0 6px" }}>A troll got into the ledger</div>
          <p style={{ fontSize: 15, maxWidth: 480 }}>Something went wrong while drawing the page. Your family's data is safe in shared storage. Screenshot the message below and send it to the ledger-keeper:</p>
          <pre style={{ background: "#FFF", border: "1px solid #D8D2BF", borderRadius: 8, padding: 14, fontSize: 12.5, whiteSpace: "pre-wrap", maxWidth: 560 }}>{String(this.state.error && (this.state.error.stack || this.state.error.message || this.state.error))}</pre>
          <button onClick={() => this.setState({ error: null })} style={{ marginTop: 10, padding: "9px 16px", borderRadius: 6, border: "none", background: "#22392C", color: "#FFF", fontSize: 13, cursor: "pointer" }}>Try again</button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <Ledger />
    </ErrorBoundary>
  );
}
