// État du jeu + règles de calcul (sans DOM)
export const CONFIG = {
  costGrowth: 1.15,          // croissance exponentielle du coût
  offlineMaxHours: 8,        // plafond des gains hors-ligne
  offlineRate: 0.5,          // efficacité hors-ligne (50 %)
  autosaveSec: 10,
};

// Données chargées au démarrage (data/*.json, assets/manifest.json)
export const DATA = { pets: [], effects: [], titles: [], buildings: [], eras: [], manifest: {}, config: {}, skins: [], rarities: [], upgradeList: [], achList: [], projects: [], tips: [], backgrounds: [], infos: [], quiz: [], talents: [], events: [], calendar: [], missions: {} };

// Identifiant joueur anonyme (8 caractères, sans caractères ambigus)
export function newPlayerId() {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const r = crypto.getRandomValues(new Uint8Array(8));
  return [...r].map(x => abc[x % abc.length]).join('');
}

export function freshState() {
  return {
    v: 2,
    coins: 0,
    totalEarned: 0,   // total produit dans cette partie (sert aux ères)
    totalClicks: 0,
    handEarned: 0,
    buildings: {},    // { id: nombre possédé }
    crystals: 0,
    welcomed: false,
    playerId: newPlayerId(),
    pseudo: '',
    skins: { classique: 1 },          // { id: nombre obtenu }
    skin: 'classique',                 // skin équipé
    gacha: { pulls: 0, sinceLegend: 0, bgPulls: 0, bgSinceLegend: 0, petPulls: 0, petSinceLegend: 0 },
    bgs: {},                           // décors obtenus { id: nombre }
    bg: 'auto',                        // décor équipé ('auto' = décor de l'ère)
    claimed: [],                       // bons QR déjà encaissés (anti-rejeu)
    mini: { day: '', crystalsToday: 0, plays: 0, stars: 0, perfect: 0, puzzles: 0, best: {}, by: {} },
    upgrades: {},                      // { id: true } améliorations achetées
    achievements: {},                  // { id: horodatage } succès obtenus
    projects: {},                      // { id: true } projets de La Co'Cotte réalisés (remis à zéro par saison)
    buffs: [],                         // bonus temporaires { id, name, cps, click, until }
    golden: 0,                         // Cocottes dorées attrapées
    tuto: false,                       // tutoriel terminé ou passé
    tips: { last: 0, read: [], pending: null }, // astuces numériques
    boosts: { infoLast: 0, quizLast: 0, infoSeen: [], quizSeen: [], quizOk: 0 }, // station Boosts
    daily: { last: '', streak: 0, best: 0 },   // bonus quotidien
    net: { token: '', listed: true, total: 0, players: 0, lastSync: 0, tamper: '', resetGen: 0 }, // mode communautaire (tamper : anomalies à signaler)
    cloud: { on: true, rev: 0, last: 0, recovery: false }, // sauvegarde en ligne (version connue, dernier envoi)
    counters: { bought: 0, upgBought: 0, tips: 0, infos: 0, missions: 0, // compteurs pour les missions et succès
      matsGot: 0, batGot: 0, crafted: 0, orders: 0, projBought: 0, equips: 0, records: 0, weekly: 0,
      giftsSent: 0, likes: 0, galleryShared: 0, huntFinds: 0, bossWins: 0 },
    mats: { bois: 0, filament: 0, composants: 0, batteries: 0 }, // matériaux récupérés
    matsTick: Date.now(),              // dernier calcul des matériaux produits par les projets
    orders: { list: [], next: 0, rep: 0 }, // tableau des commandes + réputation
    weekly: { week: '', list: [], bonus: false }, // missions de la semaine
    flags: {},                         // succès secrets (actions particulières)
    mega: { level: 0 },                // Méga-Prestige (niveau)
    pets: { poussin: 1 }, pet: 'poussin', petLv: {},  // compagnons (obtenus, affiché, niveaux dans l'Aventure)
    fxOwned: { fumee: 1 }, fx: 'fumee',              // effets de clic
    title: '',                                        // titre affiché dans les classements
    adv: { team: ['poussin'], stage: 1, best: 0, auto: true, frag: 0, last: 0, wins: 0, day: '', cToday: 0, mToday: 0, farm: 0 }, // Aventure (idle)
    advent: { year: 0, opened: [] },                  // calendrier de l'Avent
    pixel: { art: '', status: '', sent: 0 },          // Atelier pixel
    chess: { ai: {}, cur: null, online: 0, level: 2, color: 'r', learn: { lessons: [], puzzles: [] } }, // Échecs
    surv: { bolts: 0, up: {}, best: 0, bestKills: 0, runs: 0, wins: 0, kills: 0, day: '', cToday: 0, heat: 0, heatMax: 0, bestHeat: 0, tools: ['laser'], tool: 'laser', mode: 'classic', bestInf: 0, q: {}, seen: [], dailyDay: '', dailyWins: 0 }, // Co'Survivor (jeu à part)
    achMilestones: [],                 // paliers de succès déjà récompensés
    missions: { day: '', list: [], bonus: false },  // missions du jour
    helpSeen: {},                      // explications des activités déjà vues
    online: { claimedWeeks: [], team: null, teamWinner: null, bossClaimed: [], huntBonus: [], giftDay: '', hiddenAnnounce: 0 }, // fonctions en ligne
    prestige: { seasons: 0, seeds: 0, lifetime: 0, spent: 0, talents: {} }, // Nouvelles saisons + talents
    startedAt: Date.now(),
    lastSave: Date.now(),
    settings: { sound: false, music: false, sfxVol: 0.7, musicVol: 0.5, buyQty: 1, track: 'classique', dark: false },
  };
}

export let state = freshState();
export function replaceState(s) { state = s; }

export const owned = id => state.buildings[id] || 0;

// Coût de `qty` unités : somme géométrique base·r^n·(r^qty − 1)/(r − 1)
export function costOf(b, qty = 1) {
  const r = CONFIG.costGrowth, n = owned(b.id);
  return Math.ceil(b.baseCost * Math.pow(r, n) * (Math.pow(r, qty) - 1) / (r - 1) * (hasTalent('soldes') ? 0.95 : 1));
}

// ---------- Multiplicateurs ----------
const bought = type => DATA.upgradeList.filter(u => u.type === type && state.upgrades[u.id]);

// Effets des projets réalisés
export const projectEffects = type => DATA.projects.filter(p => state.projects[p.id]).flatMap(p => p.effects).filter(e => e.type === type);

// Bonus temporaires actifs (Cocotte dorée, boosts)
export const activeBuffs = () => state.buffs.filter(b => b.until > Date.now());
export const buffMult = kind => activeBuffs().reduce((m, b) => m * (b[kind] || 1), 1);

// Événements en cours (dates locales AAAA-MM-JJ, vides = permanent)
export const activeEvents = () => {
  const t = new Date().toLocaleDateString('sv-SE');
  return DATA.events.filter(e => (!e.start || e.start <= t) && (!e.end || t <= e.end));
};
export const eventPct = () => activeEvents().reduce((a, e) => a + (e.bonusPct || 0), 0);

// Équipe gagnante du mois dernier : bonus pour ses membres
export const teamPct = () => (state.online.team && state.online.team === state.online.teamWinner ? (DATA.config.community?.teamBonusPct ?? 10) : 0);

// Objectifs collectifs atteints (valeur en cache, fonctionne hors ligne)
export const communityPct = () => (DATA.config.community?.goals || []).filter(g => state.net.total >= g.at).reduce((a, g) => a + g.pct, 0);

// Talents de saison achetés avec les graines
export const hasTalent = id => !!state.prestige.talents[id];

// Graines de saison (prestige) : toutes les graines gagnées comptent, même dépensées
export const seedBonus = () => state.prestige.seeds * ((DATA.config.prestige?.seedPct ?? 2) + (hasTalent('fertile') ? 1 : 0));

// Améliorations propres à un bâtiment (×2 par palier) + projets
export function buildingMult(id) {
  return bought('building').filter(u => u.building === id).reduce((m, u) => m * u.mult, 1)
    * projectEffects('building').filter(e => e.target === id).reduce((m, e) => m * e.mult, 1);
}
export const upgradesGlobal = () => bought('global').reduce((m, u) => m * u.mult, 1);
export const achievementBonus = () => Object.keys(state.achievements).length * (DATA.config.achievements?.prodBonusPct ?? 1);

export function buildingCps(b) { return b.baseCps * buildingMult(b.id) * globalMult(); }

// Doublons : chaque exemplaire en plus du premier (skins et décors)
const extra = o => Object.values(o).reduce((a, n) => a + Math.max(0, (n | 0) - 1), 0);
export const skinDupes = () => extra(state.skins);
export const bgDupes = () => extra(state.bgs);
export const dupBonus = () => skinDupes() * (DATA.config.gacha?.dupSkinPct ?? 1) + bgDupes() * (DATA.config.gacha?.dupBgPct ?? 0.5);

// Bonus de collection : +X % de production par skin différent obtenu (hors skin de départ) + doublons (sans plafond)
export function collectionBonus() {
  const pct = DATA.config.gacha?.collectionBonusPct ?? 1, bgPct = DATA.config.gacha?.collectionBgPct ?? 0.5;
  const petPct = DATA.config.gacha?.petPct ?? 0.3, fxPct = DATA.config.gacha?.fxPct ?? 0.2;
  return (Object.keys(state.skins).filter(k => k !== 'perso').length - 1) * pct + Object.keys(state.bgs).length * bgPct
    + Math.max(0, Object.keys(state.pets).length - 1) * petPct + Math.max(0, Object.keys(state.fxOwned).length - 1) * fxPct + dupBonus();
}
// Paliers de projets réalisés (cette saison) : +X % tous les N projets
export const projMilestonePct = () => {
  const c = DATA.config.projects || {};
  return Math.floor(Object.keys(state.projects).length / (c.milestoneEvery ?? 5)) * (c.milestonePct ?? 5);
};
// Réputation (commandes livrées) : +X % par niveau
export const repLevel = () => Math.floor(state.orders.rep / (DATA.config.orders?.repPerLevel ?? 10));
export const repPct = () => repLevel() * (DATA.config.orders?.repPct ?? 1);

export function globalMult() {
  return (1 + collectionBonus() / 100) * (1 + achievementBonus() / 100) * (1 + seedBonus() / 100) * (1 + communityPct() / 100) * (1 + teamPct() / 100) * (1 + eventPct() / 100) * upgradesGlobal()
    * projectEffects('global').reduce((m, e) => m * e.mult, 1) * (1 + projMilestonePct() / 100) * (1 + repPct() / 100)
    * (1 + (state.mega?.level || 0) * (DATA.config.mega?.bonusPct ?? 25) / 100);
}

export function totalCps() {
  return DATA.buildings.reduce((s, b) => s + owned(b.id) * buildingCps(b), 0) * buffMult('cps');
}

// Valeur d'un clic : base × améliorations de clic + % de la production
export function clickValue() {
  const mult = bought('click').reduce((m, u) => m * u.mult, 1) * (hasTalent('mains') ? 2 : 1)
    * projectEffects('click').reduce((m, e) => m * e.mult, 1);
  const pct = bought('clickCps').reduce((p, u) => p + u.pct, 0);
  return (mult + totalCps() * pct / 100) * buffMult('click');
}

export function earn(n) {
  state.coins += n;
  state.totalEarned += n;
  state.prestige.lifetime += n;
}

export function addCrystals(n) { state.crystals = Math.max(0, Math.floor(state.crystals + n)); }

export function buy(b, qty) {
  const c = costOf(b, qty);
  if (state.coins < c) return false;
  state.coins -= c;
  state.buildings[b.id] = owned(b.id) + qty;
  state.counters.bought += qty;
  return true;
}

export function currentEra() {
  let era = DATA.eras[0];
  for (const e of DATA.eras) if (state.totalEarned >= e.unlockAt) era = e;
  return era;
}
