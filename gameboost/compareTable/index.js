console.debug('*** Experiment started ***')

// Config for Experiment
const config = {
  // dir: 'http://127.0.0.1:5500/<dir>/<project>',
  dir: 'https://flopsi69.github.io/crs/<dir>/<project>',
  clarity: ['set', 'exp_comparison', 'variant_1'],
  debug: false
}

// const orig = console.log
// console.log = function (...args) {
//   orig.apply(console, ['Debug:', ...args])
// }

const STORAGE_KEY = 'lav-compare-v1'
const MAX_ITEMS = 4
const PLP_COMPONENT = 'main/accounts/shop/index/page'
const PDP_COMPONENT = 'main/accounts/shop/show/page'
const GAME_HOME_PREFIX = 'main/games/show'
const HASH_RE = /^#compare\/([a-z0-9-]+)/i
const MOBILE_VIEW_QUERY = '(max-width: 899px)'

/* ==========================================================================
   PER-GAME ATTRIBUTE CONFIG  (extend here to add a new game)
   --------------------------------------------------------------------------
   Key = game slug. Each game lists rows for the sections it supports:
     key      -> Key Differences       (a Price row is always prepended)
     contents -> Account Contents
     access   -> Access & Compatibility
     extra    -> Additional Details
   Seller & Protection is identical for every game (see SELLER_ROWS).
   A section without rows is hidden. A row is hidden when none of the compared
   accounts has a value; if only some have one -> "Not specified".
   Row factories (field = key of `account.data`):
     num(label, field)          number, thousands separators, highest = best
     txt(label, field)          plain text
     lst(label, field)          list joined with ", "
     yes(label, field)          boolean -> Yes / No
     rnk(label, tier, division) rank "Tier Division"
     lnk(label, field, noun)    "View N <noun>" link to the account page, N = the count in `field`
     tag(label, field, tagName) Yes when the list `field` has `tagName`, otherwise "Not specified"
   Options: { best: 'max' | 'min' | null, zeroMissing: true, suffix: '%',
              plain: true (no thousands separator, e.g. a year),
              nullAsZero: true (a missing value is shown as 0, as the listing card does) }
   ========================================================================== */
const num = (label, field, o = {}) => ({ label, field, type: 'count', best: 'max', ...o })
const txt = (label, field, o = {}) => ({ label, field, type: 'text', ...o })
const lst = (label, field, o = {}) => ({ label, field, type: 'list', ...o })
const yes = (label, field, o = {}) => ({ label, field, type: 'bool', ...o })
const rnk = (label, field, divField) => ({ label, field, divField, type: 'rank' })
const lnk = (label, field, noun) => ({ label, field, noun, type: 'link' })
const tag = (label, field, tagName) => ({ label, field, tagName, type: 'tag' })

const GAMES = {
  fortnite: {
    name: 'Fortnite',
    key: [
      txt('Platform', 'platform'),
      num('Outfits / Skins', 'outfits_count'),
      lnk('Notable outfits', 'outfits_count', 'outfits'),
      num('V-Bucks', 'v_bucks_count', { nullAsZero: true }),
      num('Account level', 'account_level')
    ],
    contents: [
      num('Emotes', 'emotes_count'),
      num('Pickaxes', 'pickaxes_count'),
      num('Back Blings', 'backblings_count'),
      num('Gliders', 'gliders_count'),
      num('Wraps', 'wraps_count'),
      num('Sprays', 'sprays_count')
    ],
    access: [
      lst('Account type', 'account_tags'),
      lst('Linkable platforms', 'linkable_platforms'),
      // the Founder's Pack is the edition that includes Save the World
      tag('Save the World', 'account_tags', "Founder's Pack"),
      tag('Email changeable', 'account_tags', 'Instant Email Change')
    ],
    extra: [num('Loadings / Banners', 'loadings_count')]
  },
  valorant: {
    name: 'Valorant',
    key: [
      txt('Region', 'server'),
      rnk('Rank', 'current_tier', 'current_division'),
      num('Weapon skins', 'weapon_skins_count'),
      num('Agents', 'agents_count'),
      num('Account level', 'level')
    ],
    contents: [
      num('Valorant Points (VP)', 'valorant_points'),
      num('Radianite Points (RP)', 'radianite_points'),
      num('Player cards', 'cards_count'),
      num('Sprays', 'sprays_count'),
      num('Gun buddies', 'buddies_count'),
      num('Titles', 'titles_count')
    ],
    access: [lst('Platforms', 'platforms'), yes('Original email', 'has_original_email')],
    extra: [
      yes('Ranked ready', 'is_ranked_ready'),
      rnk('Peak rank', 'peak_tier', 'peak_division')
    ]
  },
  'league-of-legends': {
    name: 'League of Legends',
    key: [
      txt('Server', 'server'),
      rnk('Rank', 'current_tier', 'current_division'),
      yes('Ranked ready', 'is_ranked_ready'),
      num('Champions', 'champions_count'),
      num('Skins', 'skins_count'),
      num('Blue Essence', 'blue_essence')
    ],
    contents: [num('Riot Points (RP)', 'riot_points')],
    access: [yes('Original email', 'has_original_email')],
    extra: [
      num('Account level', 'level'),
      num('Win rate', 'winrate', { suffix: '%' }),
      rnk('Flex rank', 'flex_tier', 'flex_division'),
      txt('Level-up method', 'level_up_method')
    ]
  },
  'clash-of-clans': {
    name: 'Clash of Clans',
    key: [
      num('Town Hall', 'town_hall_level'),
      num('Barbarian King', 'barbarian_king_level'),
      num('Archer Queen', 'archer_queen_level'),
      num('Grand Warden', 'grand_warden_level'),
      num('Royal Champion', 'royal_champion_level'),
      num('Minion Prince', 'minion_prince_level'),
      num('Dragon Duke', 'dragon_duke_level'),
      yes('Maxed base', 'max'),
      num('Gems', 'gems_count')
    ],
    contents: [],
    access: [],
    extra: [
      num('Trophies', 'trophy_count'),
      num('Experience level', 'experience_level'),
      num('Builder Hall', 'builder_hall_level'),
      num('Battle Machine', 'battle_machine_level'),
      num('Clan level', 'clan_level'),
      txt('Clan role', 'clan_role')
    ]
  },
  'grand-theft-auto-v': {
    name: 'Grand Theft Auto V',
    key: [
      txt('Platform / Edition', 'platform'),
      txt('GTA$ balance', 'cash_amount'),
      num('Account level', 'account_level'),
      num('Modded cars', 'cars_count')
    ],
    contents: [],
    access: [lst('Account type', 'account_tags')],
    extra: [yes('Dual characters', 'has_dual_characters')]
  },
  'brawl-stars': {
    name: 'Brawl Stars',
    key: [
      num('Trophies', 'trophies_count'),
      num('Brawlers', 'brawlers_count'),
      num('Maxed brawlers', 'max_level_brawlers_count'),
      num('Hypercharges', 'hypercharge_count'),
      num('Skins', 'skins_count'),
      num('Gems', 'gems_count')
    ],
    contents: [num('Buffies', 'buffies_count')],
    access: [],
    extra: [
      rnk('Ranked progress', 'current_rank', 'current_division'),
      num('Account level', 'experience_level'),
      num('Brawlers at rank 30+', 'brawlers_rank_30_plus_count'),
      num('Total prestige', 'total_prestige_count')
    ]
  },
  'rocket-league': {
    name: 'Rocket League',
    key: [
      txt('Platform', 'platform'),
      rnk('Rank', 'current_tier', 'current_division'),
      num('Items', 'items_count'),
      num('Credits', 'credits_count'),
      num('Account level', 'account_level')
    ],
    contents: [],
    access: [lst('Linkable platforms', 'linkable_platforms')],
    extra: [lst('Game modes', 'game_modes'), rnk('Previous rank', 'previous_tier', 'previous_division')]
  },
  'call-of-duty': {
    name: 'Call of Duty',
    key: [
      txt('Game title', 'main_game'),
      lst('Platform', 'linkable_platforms'),
      num('Prestige', 'prestige_level'),
      num('Account level', 'account_level'),
      num('Weapon camos', 'camos_count'),
      num('Operators', 'operators_count')
    ],
    contents: [
      num('Weapon blueprints', 'blueprints_count'),
      num('Skins', 'skins_count'),
      num('Weapon unlocks', 'weapon_unlocks_count'),
      num('CP balance', 'cod_points_count'),
      num('Bundles', 'bundles_count')
    ],
    access: [],
    extra: [
      txt('Battle Pass progress', 'battle_pass_progress'),
      lst('Extra games', 'extra_games'),
      num('Currency', 'currency_count')
    ]
  },
  'genshin-impact': {
    name: 'Genshin Impact',
    key: [
      txt('Region', 'server'),
      num('Adventure Rank', 'adventure_rank'),
      num('Primogems', 'primogems_count')
    ],
    contents: [
      num('Characters', 'characters_count'),
      num('Weapons', 'weapons_count'),
      num('Event characters', 'events_count'),
      num('Standard characters', 'standard_count'),
      txt('Main character', 'main_character')
    ],
    access: [
      lst('Platforms', 'platforms'),
      txt('Account type', 'account_type'),
      yes('Email not linked', 'email_not_linked')
    ],
    extra: []
  },
  'raid-shadow-legends': {
    name: 'Raid: Shadow Legends',
    key: [
      num('Legendary champions', 'legendary_champion_count'),
      num('Mythical champions', 'mythical_champion_count'),
      num('Champion power', 'champion_power_count'),
      num('Account level', 'account_level'),
      num('Gems', 'gems_count')
    ],
    contents: [
      num('Champions', 'champions_count'),
      num('Epic champions', 'epic_champion_count'),
      num('Energy', 'energy_count'),
      num('Silver', 'silver_count'),
      num('Shards', 'shards_count'),
      num('Keys', 'keys_count'),
      num('Books', 'books_count')
    ],
    access: [txt('Platform', 'platform')],
    extra: []
  },
  'pokemon-go': {
    name: 'Pokemon Go',
    key: [
      txt('Team', 'team'),
      num('Trainer level', 'account_level'),
      num('Shiny Pokémon', 'shiny_pokemons_count'),
      num('Legendary Pokémon', 'legendary_pokemons_count'),
      num('Stardust', 'stardust_count')
    ],
    contents: [
      num('Pokémon', 'pokemons_count'),
      num('Mythical Pokémon', 'mythical_pokemons_count'),
      num('Items', 'items_count'),
      num('Pokécoins', 'poke_coins_count')
    ],
    access: [txt('Login method', 'login_method')],
    extra: [
      num('Account year', 'account_year', { best: null, zeroMissing: true, plain: true }),
      txt('Level-up method', 'level_up_method'),
      num('Experience', 'experience_count')
    ]
  }
}

// Same for every game. `type` selects the extractor in cellValue()
const PRICE_ROW = { label: 'Price', type: 'price', best: 'min' }
const SELLER_ROWS = [
  { label: 'Seller', type: 'seller' },
  { label: 'Seller rating', type: 'rating' },
  { label: 'Successful sales', type: 'sales' },
  { label: 'Delivery', type: 'delivery' },
  // Not account data: the site promises the same 14-day warranty on every account (decision with the client)
  { label: 'Warranty', type: 'warranty' }
]

const SECTIONS = [
  { id: 'key', title: 'Key Differences', icon: 'star' },
  { id: 'contents', title: 'Account Contents', icon: 'layers' },
  { id: 'access', title: 'Access & Compatibility', icon: 'monitor' },
  { id: 'seller', title: 'Seller & Protection', icon: 'shield' },
  { id: 'extra', title: 'Additional Details', icon: 'info' }
]

// Styles for Experiment
const styles = /* css */ `
  /* ---------- Theme tokens ----------
     Default = the Figma design (site "dark" theme). The other site themes (html.blue / .purple / .light /
     .halloween / .xmas) take their colours from the site's own CSS variables, so the experiment follows the theme. */
  html {
    --lav-bg: #0e1015; --lav-fg: #f4f6fa; --lav-fg-soft: rgba(250,250,250,.9); --lav-fg-2: #bdc7d5; --lav-fg-3: #a1a1aa; --lav-fg-mute: #7d8aa0;
    --lav-surface: #131a24; --lav-surface-2: #1c2633; --lav-surface-3: #2a3a4f; --lav-field: #0e131b; --lav-head: #131a24;
    --lav-row: #0b1017; --lav-row-alt: #11141c; --lav-line: #19212d; --lav-line-2: #293647; --lav-line-3: #3d5069;
    --lav-primary: #2563eb; --lav-primary-hover: #1d4fd8; --lav-on-primary: #fafafa; --lav-link: #3896f8;
    --lav-primary-10: rgba(37,99,235,.1); --lav-primary-16: rgba(37,99,235,.16); --lav-primary-20: rgba(37,99,235,.2); --lav-primary-25: rgba(37,99,235,.25);
    --lav-float-bg: rgba(0,18,56,.3); /* Figma: the floating panels (toast, dropdown) */ --lav-sep: rgba(255,255,255,.1); --lav-btn-border: rgba(255,255,255,.52); --lav-btn-border-hover: #fff;
    --lav-best: #005b40; --lav-on-best: #f4f5f7; --lav-ok: #43e88c; --lav-star: #ffd341; --lav-warn-fg: #fbbf24; --lav-thumb-shadow: #010f34;
    /* "Added to compare" toast (Figma 7334:42376) */
    /* the tint sits on a solid #161c25 underlay (Figma 7352:1712) so the text keeps its contrast over any page content; it covers the whole toast, a smaller patch showed up as a stripe */
    --lav-toast-under: linear-gradient(#161c25, #161c25);
    --lav-toast-bg: linear-gradient(var(--lav-float-bg), var(--lav-float-bg)), var(--lav-toast-under);
    --lav-toast-title: #f2f3f6; --lav-toast-desc: #c4c8d0;
    --lav-toast-close-bg: #615d75; --lav-toast-close-fg: #fff; /* a bit lighter than Figma's #3D394B: easier to see and to hit */
    --lav-toast-scrim: #181a20;
  }
  html.blue, html.purple, html.light, html.halloween, html.xmas {
    --lav-bg: hsl(var(--background)); --lav-fg: hsl(var(--foreground)); --lav-fg-soft: hsl(var(--foreground) / .9);
    --lav-fg-2: hsl(var(--muted-foreground)); --lav-fg-3: hsl(var(--muted-foreground)); --lav-fg-mute: hsl(var(--muted-foreground) / .8);
    --lav-surface: hsl(var(--card-surface)); --lav-surface-2: hsl(var(--secondary)); --lav-surface-3: hsl(var(--secondary-hover));
    --lav-field: hsl(var(--field)); --lav-head: hsl(var(--muted));
    --lav-row: hsl(var(--card)); --lav-row-alt: hsl(var(--card-surface));
    --lav-line: hsl(var(--border)); --lav-line-2: hsl(var(--field-ring)); --lav-line-3: hsl(var(--field-ring-hover));
    --lav-primary: hsl(var(--primary)); --lav-primary-hover: hsl(var(--primary-hover)); --lav-on-primary: hsl(var(--primary-foreground));
    --lav-link: hsl(var(--primary-light-foreground));
    --lav-primary-10: hsl(var(--primary) / .1); --lav-primary-16: hsl(var(--primary) / .16); --lav-primary-20: hsl(var(--primary) / .2); --lav-primary-25: hsl(var(--primary) / .25);
    --lav-float-bg: hsl(var(--popover) / .94); --lav-sep: hsl(var(--foreground) / .1);
    --lav-btn-border: hsl(var(--foreground) / .52); --lav-btn-border-hover: hsl(var(--foreground));
    --lav-thumb-shadow: hsl(var(--background));
    --lav-toast-under: linear-gradient(transparent, transparent);
    --lav-toast-bg: linear-gradient(var(--lav-primary-10), var(--lav-primary-10)), var(--lav-float-bg);
    --lav-toast-title: var(--lav-fg); --lav-toast-desc: var(--lav-fg-2);
    --lav-toast-close-bg: var(--lav-surface-3); --lav-toast-close-fg: var(--lav-fg); --lav-toast-scrim: var(--lav-bg);
  }
  /* blue and Christmas themes: the floating panels use the same design colour as the default theme */
  html.blue, html.xmas {
    --lav-float-bg: rgba(0,18,56,.3);
    --lav-toast-under: linear-gradient(#161c25, #161c25);
    --lav-toast-bg: linear-gradient(var(--lav-float-bg), var(--lav-float-bg)), var(--lav-toast-under);
  }
  html.light {
    --lav-row: #fff; --lav-row-alt: hsl(var(--background)); --lav-head: hsl(214 26% 93%); --lav-surface: #fff;
    --lav-surface-2: hsl(var(--muted)); --lav-surface-3: hsl(var(--border));
    --lav-link: hsl(var(--primary)); --lav-btn-border: hsl(var(--foreground) / .35);
    --lav-best: #d1fae5; --lav-on-best: #065f46; --lav-ok: #16a34a; --lav-star: #f5b301; --lav-warn-fg: #b45309;
    --lav-thumb-shadow: rgba(15,23,42,.25);
  }
  .lav-root, .lav-view { font-family: inherit; color: var(--lav-fg); }
  .lav-ico { width: 1em; height: 1em; display: inline-block; flex: none; vertical-align: -0.125em; }

  /* ---------- Compare button (PLP card / PDP) ---------- */
  .lav-compare-btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    height: 40px; padding: 8px 16px; border-radius: 55px;
    border: 1px solid var(--lav-btn-border); background: rgba(156,163,175,.1);
    color: var(--lav-fg); font-family: inherit; font-size: 14px; font-weight: 500; line-height: 20px;
    white-space: nowrap; cursor: pointer; transition: background .2s, border-color .2s, color .2s;
    min-width: 0;
  }
  .lav-compare-btn .lav-ico { font-size: 20px; }
  @media (hover: hover) {
    .lav-compare-btn:hover { background: rgba(156,163,175,.22); border-color: var(--lav-btn-border-hover); }
  }
  .lav-compare-btn.is-active { border-color: var(--lav-primary); background: var(--lav-primary-20); color: var(--lav-fg); }
  .lav-compare-btn.is-active .lav-ico { color: var(--lav-link); }

  /* PLP card (Figma 7333:35631 / 7333:41955 / 7347:733): price, a Buy button and an icon-only compare button, ALWAYS in one row.
     Buy takes the space left (tight side padding, as in the "limit width" design). The card body is a size container
     (14px side padding): narrower cards scale the price and gaps down, and cards under 270px switch to the compact look
     (no Buy arrow, 12px label, compare icon without a border). Keep the base rules above the @container blocks. */
  .lav-card-body { container-type: inline-size; padding-left: 14px !important; padding-right: 14px !important; }
  .lav-card-row { flex-wrap: nowrap !important; align-items: center !important; gap: 10px !important; }
  .lav-card-row > .lav-plp-price { flex: 0 0 auto !important; }
  .lav-card-row > .lav-plp-price > span:first-child { font-size: 22px !important; line-height: 36px !important; }
  .lav-card-row > .lav-buy { flex: 1 1 0 !important; min-width: 0; height: 40px; padding-left: 10px !important; padding-right: 10px !important; }
  .lav-card-row > .lav-compare-btn {
    flex: 0 0 39px !important; width: 39px; height: 40px; padding: 0; margin-left: -4px;
    border-color: rgba(255,255,255,.3); background: transparent;
  }
  html.light .lav-card-row > .lav-compare-btn { border-color: var(--lav-btn-border); }
  .lav-card-row > .lav-compare-btn > span { display: none; }
  .lav-card-row > .lav-compare-btn .lav-ico { font-size: 21px; }
  .lav-card-row > .lav-compare-btn.is-active { border-color: var(--lav-primary); background: var(--lav-primary-20); }
  @media (hover: hover) {
    .lav-card-row > .lav-compare-btn:not(.is-active):hover { background: rgba(156,163,175,.15); border-color: rgba(255,255,255,.5); }
    html.light .lav-card-row > .lav-compare-btn:not(.is-active):hover { border-color: var(--lav-btn-border-hover); }
  }
  @container (max-width: 289px) {
    .lav-card-row { gap: 8px !important; }
    .lav-card-row > .lav-plp-price { gap: 3px !important; }
    .lav-card-row > .lav-plp-price > span:first-child { font-size: 20px !important; line-height: 32px !important; }
    .lav-card-row > .lav-plp-price > span:nth-child(2) { font-size: 12px !important; }
    .lav-card-row > .lav-compare-btn { margin-left: -2px !important; }
  }
  /* cards ~270-299px: Buy still has its arrow and 14px label, so the price is scaled down further to leave it room */
  @container (max-width: 271px) {
    .lav-card-row { gap: 6px !important; }
    .lav-card-row > .lav-plp-price > span:first-child { font-size: 17px !important; line-height: 28px !important; }
    .lav-card-row > .lav-plp-price > span:nth-child(2) { font-size: 10px !important; }
    .lav-card-row > .lav-buy { padding-left: 5px !important; padding-right: 5px !important; }
    .lav-card-row > .lav-buy > i { margin-left: 2px !important; }
    .lav-card-row > .lav-compare-btn { margin-left: 0 !important; }
  }
  /* card < 270px (= body content < 242px + 14px + 14px padding): compact look from the design */
  @container (max-width: 241px) {
    .lav-card-row { gap: 10px !important; }
    .lav-card-row > .lav-plp-price > span:first-child { font-size: 20px !important; line-height: 32px !important; }
    .lav-card-row > .lav-plp-price > span:nth-child(2) { font-size: 12px !important; }
    .lav-card-row > .lav-buy { font-size: 12px !important; padding-left: 12px !important; padding-right: 12px !important; }
    .lav-card-row > .lav-buy > i { display: none; }
    .lav-card-row > .lav-compare-btn {
      flex-basis: 24px !important; width: 24px !important; margin-left: -6px !important; /* 4px after Buy */
      border: 0 !important; background: transparent !important; box-shadow: none !important;
    }
    .lav-card-row > .lav-compare-btn.is-active .lav-ico { color: var(--lav-link); }
  }
  /* very narrow cards or long prices: the currency code goes first (the symbol stays), then the price shrinks further */
  @container (max-width: 221px) {
    .lav-card-row > .lav-plp-price > span:first-child { font-size: 18px !important; line-height: 28px !important; }
    .lav-card-row > .lav-plp-price > span:nth-child(2) { display: none; }
    .lav-card-row > .lav-buy { padding-left: 8px !important; padding-right: 8px !important; }
  }
  @container (max-width: 201px) {
    .lav-card-row > .lav-plp-price > span:first-child { font-size: 16px !important; line-height: 24px !important; }
  }

  /* PDP buy box + mobile sticky bar (Figma 7088:17063 / 7088:19886): pill buttons, icon on the right */
  .lav-pdp-buy { border-radius: 36px !important; min-height: 40px; }
  .lav-pdp-chat, .lav-pdp-cmp {
    display: inline-flex !important; align-items: center; justify-content: center; gap: 6px; vertical-align: top; box-sizing: border-box;
    width: calc(50% - 5px) !important; height: 40px !important; margin: 10px 0 0 !important; padding: 0 12px !important;
    border: 0 !important; border-radius: 36px !important; background: rgba(156,163,175,.1) !important;
    box-shadow: 0 0 0 1px rgba(156,163,175,.2) !important; color: var(--lav-fg) !important;
    font-family: inherit; font-size: 14px !important; line-height: 20px !important; font-weight: 500; text-transform: capitalize; white-space: nowrap;
  }
  .lav-pdp-cmp { margin-left: 10px !important; }
  .lav-pdp-cmp.lav-pdp-full { width: 100% !important; margin-left: 0 !important; }
  .lav-pdp-chat > i { display: none !important; }
  .lav-pdp-chat .lav-ico { width: 16.24px; height: 16.94px; }
  .lav-pdp-cmp .lav-ico { font-size: 21px; }
  @media (hover: hover) {
    .lav-pdp-chat:hover, .lav-pdp-cmp:hover { background: rgba(156,163,175,.2) !important; }
  }
  .lav-pdp-cmp.is-active { background: var(--lav-primary-20) !important; box-shadow: 0 0 0 1px var(--lav-primary) !important; }
  /* mobile sticky bar: one row, a big Buy button + two 40px icon buttons (chat, compare) */
  .lav-pdp-bar { flex-wrap: nowrap !important; align-items: center !important; gap: 8px !important; padding: 12px 8px !important; }
  .lav-pdp-bar > .lav-pdp-buy { flex: 1 1 0 !important; min-width: 0; width: auto !important; height: 40px; white-space: nowrap; }
  .lav-pdp-bar > .lav-pdp-chat, .lav-pdp-bar > .lav-pdp-cmp {
    flex: 0 0 40px !important; width: 40px !important; height: 40px !important; min-width: 40px; margin: 0 !important; padding: 0 !important;
  }
  .lav-pdp-bar > .lav-pdp-cmp > span { display: none; }
  .lav-pdp-bar > .lav-pdp-chat .lav-ico { width: 20px; height: 21px; }
  .lav-pdp-bar > .lav-pdp-cmp .lav-ico { font-size: 22px; }

  /* ---------- Nav icon + dropdown ---------- */
  .lav-nav-compare { position: relative; display: flex; align-items: center; }
  .lav-nav-btn {
    position: relative; width: 40px; height: 40px; border-radius: 9999px; border: 0; padding: 0;
    display: inline-flex; align-items: center; justify-content: center;
    background: transparent; color: var(--lav-fg); cursor: pointer; transition: background .2s;
  }
  .lav-nav-btn .lav-ico { font-size: 20px; }
  @media (hover: hover) { .lav-nav-btn:hover { background: rgba(156,163,175,.12); } }
  .lav-nav-btn.is-open { background: var(--lav-primary-25); }
  .lav-nav-badge {
    position: absolute; top: 1px; right: 1px; min-width: 16px; height: 16px; padding: 0 4px; box-sizing: border-box;
    border-radius: 9999px; background: #ef4343; color: var(--lav-on-primary); font-size: 11px; font-weight: 600; line-height: 16px; text-align: center;
  }
  .lav-nav-badge:empty, .lav-nav-badge[data-n="0"] { display: none; }

  .lav-backdrop { position: fixed; inset: 0; z-index: 10000; background: rgba(0,0,0,.55); display: none; }
  .lav-pop {
    position: fixed; z-index: 10001; display: none; width: 424px; box-sizing: border-box;
    background: var(--lav-float-bg); backdrop-filter: blur(15px); -webkit-backdrop-filter: blur(15px);
    border: 1px solid var(--lav-primary); border-radius: 16px; padding: 20px 20px 16px;
    box-shadow: 0 24px 34px rgba(0,0,0,.35);
  }
  .lav-pop.is-open { display: block; }
  .lav-pop::before {
    content: ''; position: absolute; top: -11px; right: var(--lav-arrow, 55px); width: 18px; height: 11px;
    background: var(--lav-primary); -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 11'%3E%3Cpath d='M0 11L1.88798 9.40247C4.92483 6.83284 7.35384 3.62155 9 0C10.6462 3.62155 13.0752 6.83284 16.112 9.40247L18 11H0Z' fill='%23000'/%3E%3C/svg%3E") center / 18px 11px no-repeat; mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 11'%3E%3Cpath d='M0 11L1.88798 9.40247C4.92483 6.83284 7.35384 3.62155 9 0C10.6462 3.62155 13.0752 6.83284 16.112 9.40247L18 11H0Z' fill='%23000'/%3E%3C/svg%3E") center / 18px 11px no-repeat; /* Figma pointer shape */
  }
  .lav-pop__head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
  .lav-pop__title { font-size: 16px; font-weight: 600; color: var(--lav-fg); line-height: 24px; }
  .lav-pop__close { display: none; background: none; border: 0; padding: 4px; color: var(--lav-fg); cursor: pointer; font-size: 16px; }
  .lav-pop__list { display: flex; flex-direction: column; }
  .lav-pop__row { display: flex; align-items: center; gap: 10px; padding: 7px 0; }
  .lav-pop__row + .lav-pop__row { border-top: 1px solid rgba(156,163,175,.18); }
  .lav-pop__logo { width: 28px; height: 28px; border-radius: 4px; object-fit: cover; flex: none; background: var(--lav-surface-2); }
  .lav-pop__name { flex: 1; min-width: 0; font-size: 14px; color: var(--lav-fg-soft); line-height: 24px; }
  .lav-pop__name b { display: block; font-weight: 400; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .lav-pop__sub { display: none; font-size: 11px; font-weight: 500; opacity: .5; line-height: 20px; }
  .lav-chip {
    display: inline-flex; align-items: center; justify-content: center; min-width: 24px; height: 24px; padding: 0 12px; box-sizing: border-box;
    border-radius: 4px; background: rgba(156,163,175,.1); color: var(--lav-fg-soft); font-size: 12px; font-weight: 500;
  }
  .lav-chip--n { padding: 0 6px; }
  .lav-pill {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 36px; padding: 0 18px; box-sizing: border-box;
    border-radius: 36px; background: var(--lav-primary); color: var(--lav-on-primary) !important; font-size: 14px; font-weight: 500; text-decoration: none !important;
    border: 0; cursor: pointer; font-family: inherit; transition: background .2s; white-space: nowrap;
  }
  @media (hover: hover) { .lav-pill:hover { background: var(--lav-primary-hover); } }
  .lav-pill .lav-ico { font-size: 12px; }
  .lav-pill > i { font-size: 11px; line-height: 14px; width: 14.2px; text-align: center; color: var(--lav-on-primary); }
  .lav-pop__empty { font-size: 14px; line-height: 20px; color: var(--lav-fg-2); padding: 4px 0 8px; }

  @media (min-width: 1024px) {
    /* Figma 7116:2453 */
    .lav-pop {
      width: 418px; border-radius: 10px; padding: 18px;
      background: linear-gradient(var(--lav-primary-10), var(--lav-primary-10)), var(--lav-float-bg);
    }
    .lav-pop__head { margin-bottom: 16px; }
    .lav-pop__title { font-size: 14px; line-height: 20px; }
    .lav-pop__row { padding: 2px 0; gap: 16px; }
    .lav-pop__row + .lav-pop__row { border-top: 0; margin-top: 11px; }
    .lav-pop__logo { width: 26px; height: 28px; margin-right: -7px; border-radius: 0; background: none; object-fit: contain; }
    .lav-pop__name { font-size: 12px; line-height: 24px; }
    .lav-pop .lav-chip { font-size: 12px; line-height: 20px; box-shadow: 0 1px 2px rgba(0,0,0,.05); }
    .lav-pop .lav-pop__tag { width: 66px; font-size: 11px; padding: 0 10px; }
    .lav-pop .lav-pill { width: 74px; height: 28px; padding: 0; gap: 4px; line-height: 24px; color: var(--lav-on-primary) !important; box-shadow: 0 1px 2px rgba(0,0,0,.05); }
  }

  @media (max-width: 1023px) {
    .lav-backdrop.is-open { display: block; }
    .lav-pop {
      left: 16px !important; right: 16px !important; top: auto !important; bottom: 20px; width: auto;
      border-radius: 23px; padding: 24px 20px; background: var(--lav-float-bg);
    }
    .lav-pop::before { display: none; }
    /* Figma 7121:900 */
    .lav-pop__title { font-size: 20px; line-height: 26px; }
    .lav-pop__head { margin-bottom: 24px; align-items: flex-start; }
    .lav-pop__close { display: block; padding: 10px; margin: -10px -1px -10px 0; line-height: 0; color: var(--lav-fg); }
    .lav-pop__close .lav-ico { width: 11.7px; height: 11.7px; }
    .lav-pop__row { position: relative; padding: 2px 0; gap: 9px; }
    .lav-pop__row + .lav-pop__row { border-top: 0; margin-top: 22px; }
    .lav-pop__row + .lav-pop__row::before { content: ''; position: absolute; top: -11.5px; left: 50px; right: 50px; height: 1px; background: var(--lav-sep); }
    .lav-pop__logo { width: 43px; height: 47px; border-radius: 0; background: none; object-fit: contain; }
    .lav-pop .lav-pill { width: 84px; padding: 0; gap: 4px; line-height: 24px; color: var(--lav-on-primary) !important; }
    .lav-pop .lav-chip { line-height: 20px; margin-right: 7px; box-shadow: 0 1px 2px rgba(0,0,0,.05); }
    .lav-pop__sub { display: block; }
    .lav-pop__tag { display: none; }
  }
  /* small phones (375px): give the game name enough room ("League of Legends") */
  @media (max-width: 420px) {
    .lav-pop__logo { width: 40px; height: 44px; }
    .lav-pop .lav-pill { width: 78px; }
    .lav-pop .lav-chip { margin-right: 4px; }
  }

  /* ---------- Toast ---------- */
  .lav-toast {
    position: fixed; z-index: 10002; top: 72px; right: 16px; display: flex; align-items: center; gap: 24px; box-sizing: border-box;
    padding: 8px 12px; border-radius: 10px; border: 1px solid var(--lav-primary); max-width: calc(100vw - 32px);
    background: var(--lav-toast-bg);
    backdrop-filter: blur(15px); -webkit-backdrop-filter: blur(15px); box-shadow: 0 24px 34px rgba(0,0,0,.35);
    opacity: 0; transform: translateY(-8px); pointer-events: none; transition: opacity .25s, transform .25s; visibility: hidden;
  }
  .lav-toast.is-show { opacity: 1; transform: none; pointer-events: auto; visibility: visible; }
  .lav-toast::before {
    content: ''; position: absolute; top: -11px; right: var(--lav-arrow, 60px); width: 18px; height: 11px;
    background: var(--lav-primary); -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 11'%3E%3Cpath d='M0 11L1.88798 9.40247C4.92483 6.83284 7.35384 3.62155 9 0C10.6462 3.62155 13.0752 6.83284 16.112 9.40247L18 11H0Z' fill='%23000'/%3E%3C/svg%3E") center / 18px 11px no-repeat; mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 11'%3E%3Cpath d='M0 11L1.88798 9.40247C4.92483 6.83284 7.35384 3.62155 9 0C10.6462 3.62155 13.0752 6.83284 16.112 9.40247L18 11H0Z' fill='%23000'/%3E%3C/svg%3E") center / 18px 11px no-repeat; /* Figma pointer shape */
  }
  .lav-toast.no-arrow::before { display: none; }
  /* mobile only: the toast is sticky and has a close button on its top-right corner (Figma 7333:41784); on desktop it hides itself after 5s */
  .lav-toast__close {
    display: none; position: absolute; top: -14px; right: -1px; z-index: 2; width: 21px; height: 21px; box-sizing: border-box; padding: 0; margin: 0;
    border: 0; border-radius: 9999px; background: var(--lav-toast-close-bg); color: var(--lav-toast-close-fg); cursor: pointer;
    align-items: center; justify-content: center; line-height: 0; transition: filter .15s;
  }
  .lav-toast__close:hover { filter: brightness(1.2); }
  .lav-toast__close .lav-ico { width: 9px; height: 9px; }
  .lav-toast__close .lav-ico path { stroke-width: 1.5; }
  .lav-toast__close::after { content: ''; position: absolute; inset: -9px -9px -7px; } /* bigger tap area */
  /* mobile, page scrolled (the header is gone): the top of the screen is darkened behind the toast (Figma 7352:1710) */
  .lav-toast-scrim {
    position: fixed; z-index: 10001; top: 0; left: 0; right: 0; height: 0; pointer-events: none; opacity: 0; transition: opacity .25s;
    background: linear-gradient(to bottom, var(--lav-toast-scrim) 38.943%, transparent);
  }
  .lav-toast.is-show ~ .lav-toast-scrim.is-pinned { opacity: 1; }
  .lav-toast__main { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .lav-toast__icon {
    width: 28px; height: 28px; box-sizing: border-box; border-radius: 9999px; background: var(--lav-primary); color: var(--lav-on-primary); flex: none;
    display: flex; align-items: center; justify-content: center; font-size: 15px;
  }
  .lav-toast__text { min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .lav-toast__title { font-family: 'Red Hat Display', Manrope, sans-serif; font-size: 14px; font-weight: 700; line-height: 19px; color: var(--lav-toast-title); white-space: nowrap; }
  .lav-toast__desc { font-family: 'Red Hat Display', Manrope, sans-serif; font-size: 12px; font-weight: 400; line-height: 17px; color: var(--lav-toast-desc); white-space: nowrap; }
  .lav-toast__thumbs { display: flex; align-items: center; padding-left: 8px; margin-left: 4px; }
  .lav-toast__thumbs img {
    width: 57px; height: 40px; object-fit: cover; border-radius: 4px; border: 1px solid var(--lav-link); box-sizing: border-box;
    box-shadow: 4px 0 14px var(--lav-thumb-shadow); margin-right: -25px; background: var(--lav-surface-2); position: relative;
  }
  .lav-toast__thumbs img:last-child { margin-right: 0; }
  .lav-toast__link {
    display: inline-flex; align-items: center; gap: 9px; font-family: 'Red Hat Display', Manrope, sans-serif; font-size: 12px; line-height: 17px; font-weight: 700; color: var(--lav-link) !important;
    text-decoration: none !important; white-space: nowrap; margin-left: 12px;
  }
  .lav-toast__link .lav-ico { width: 12.92px; height: 11.6px; margin: 0 -1.12px 0 -.8px; } /* Figma: the arrow's layout box is 11x10 */
  .lav-toast.is-warn { border-color: #f59e0b; background: linear-gradient(rgba(245,158,11,.12), rgba(245,158,11,.12)), linear-gradient(var(--lav-float-bg), var(--lav-float-bg)), var(--lav-toast-under); }
  .lav-toast.is-warn::before { background: #f59e0b; }
  .lav-toast.is-warn .lav-toast__icon { background: #f59e0b; color: #1a1306; }
  .lav-toast.is-warn .lav-toast__link { color: var(--lav-warn-fg) !important; }
  @media (max-width: 639px) {
    /* Figma 7352:1711: 358px wide at 390, 12px side padding, 12px / 9px gaps, 12px link */
    .lav-toast { left: 16px; right: 16px; gap: 8px; padding: 8px 12px; justify-content: space-between; } /* the gap grows to the design's 24px when there is room */
    .lav-toast__close { display: flex; }
    .lav-toast__main { flex: 1 1 auto; min-width: 0; }
    .lav-toast__thumbs { display: none; }
    .lav-toast__link { margin-left: 0; flex: none; }
    /* one line each, as in the design; the text column gives way before the link does */
    .lav-toast__title, .lav-toast__desc { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  }
  /* phones narrower than ~385px: the design sizes no longer fit one line next to the link, tighten them */
  @media (max-width: 384px) {
    .lav-toast { gap: 8px; padding: 8px 10px; }
    .lav-toast__main { gap: 10px; }
    .lav-toast__link { gap: 6px; font-size: 11px; }
  }
  /* below ~360px the one-line text cannot fit next to the link: let it wrap instead of cutting it off */
  @media (max-width: 359px) {
    .lav-toast__desc { white-space: normal; }
  }

  /* ---------- Compare view ---------- */
  body.lav-compare-open #app main,
  body.lav-compare-open #app footer { display: none !important; }
  body.lav-compare-open #app, body.lav-compare-open #app > div { min-height: 0 !important; height: auto !important; }
  .lav-view { display: none; position: relative; z-index: 1; min-height: 100vh; background: var(--lav-bg); padding-top: var(--lav-pt, 88px); padding-bottom: 80px; }
  body.lav-compare-open .lav-view { display: block; }
  .lav-view::before {
    content: ''; position: absolute; left: 0; right: 0; top: 0; height: 520px; pointer-events: none;
    background: radial-gradient(ellipse at 50% 0, var(--lav-primary-16), transparent 70%);
  }
  .lav-wrap { position: relative; max-width: 1630px; margin: 0 auto; padding: 0 40px; box-sizing: border-box; }
  .lav-head { display: flex; align-items: center; gap: 16px; margin-bottom: 36px; padding-top: 14px; }
  .lav-head__icon { width: 62px; height: 62px; flex: none; color: var(--lav-fg); }
  .lav-head h1 { margin: 0; font-size: 26px; line-height: 1.35; font-weight: 800; color: var(--lav-fg); }
  .lav-head p { margin: 2px 0 0; font-size: 16px; line-height: 1.35; font-weight: 500; color: var(--lav-fg-2); }

  .lav-controls { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; }
  .lav-sels { display: flex; gap: 8px; }
  .lav-selwrap { position: relative; }
  .lav-select {
    display: flex; align-items: center; gap: 9px; height: 48px; padding: 0 14px; box-sizing: border-box;
    background: var(--lav-field); border: 1px solid var(--lav-line-2); border-radius: 6px; color: var(--lav-fg);
    font-family: inherit; font-size: 16px; font-weight: 500; cursor: pointer; white-space: nowrap; width: 100%;
  }
  .lav-select b { font-size: 17px; font-weight: 700; }
  .lav-select__logo { width: 29px; height: 31px; border-radius: 6px; object-fit: cover; background: var(--lav-surface-2); flex: none; }
  .lav-select .lav-chev { font-size: 15px; margin-left: auto; }
  .lav-select .lav-ico:first-child { font-size: 20px; }
  .lav-menu {
    display: none; position: absolute; z-index: 20; top: calc(100% + 6px); left: 0; min-width: 100%; box-sizing: border-box;
    background: var(--lav-field); border: 1px solid var(--lav-line-2); border-radius: 8px; padding: 6px; box-shadow: 0 16px 30px rgba(0,0,0,.45);
  }
  .lav-selwrap.is-open .lav-menu { display: block; }
  .lav-menu__item {
    display: flex; align-items: center; gap: 9px; width: 100%; padding: 8px 10px; box-sizing: border-box; border: 0; border-radius: 6px;
    background: transparent; color: var(--lav-fg); font-family: inherit; font-size: 15px; cursor: pointer; text-align: left; white-space: nowrap;
  }
  .lav-menu__item img { width: 26px; height: 26px; border-radius: 5px; object-fit: cover; background: var(--lav-surface-2); }
  .lav-menu__item .lav-chip { margin-left: auto; }
  .lav-menu__item.is-current { background: var(--lav-primary-20); }
  @media (hover: hover) { .lav-menu__item:hover { background: rgba(156,163,175,.12); } }
  .lav-actions { display: flex; align-items: center; gap: 16px; }
  .lav-toggle { display: flex; align-items: center; gap: 16px; background: none; border: 0; padding: 0; color: var(--lav-fg); font-family: inherit; font-size: 14px; font-weight: 500; cursor: pointer; }
  .lav-switch { position: relative; width: 49px; height: 28px; border-radius: 9999px; background: var(--lav-line-2); transition: background .2s; flex: none; }
  .lav-switch::after { content: ''; position: absolute; top: 3px; left: 3px; width: 22px; height: 22px; border-radius: 50%; background: #f4f6fa; box-shadow: 0 1px 2px rgba(0,0,0,.25); transition: transform .2s; }
  .lav-toggle[aria-checked="true"] .lav-switch { background: var(--lav-primary); }
  .lav-toggle[aria-checked="true"] .lav-switch::after { transform: translateX(21px); }
  .lav-clear {
    height: 48px; padding: 0 14px; background: var(--lav-field); border: 1px solid var(--lav-line-2); border-radius: 6px; color: var(--lav-fg);
    font-family: inherit; font-size: 14px; font-weight: 600; cursor: pointer;
  }
  @media (hover: hover) { .lav-clear:hover, .lav-select:hover { border-color: var(--lav-line-3); } }
  .lav-plus { display: none; width: 40px; height: 40px; flex: none; border-radius: 6px; background: var(--lav-primary); color: var(--lav-on-primary) !important; align-items: center; justify-content: center; text-decoration: none !important; font-size: 18px; }

  /* accounts row (cards) */
  .lav-cards { display: grid; grid-template-columns: 264px repeat(var(--m, 4), minmax(0, calc((100% - 264px) / 4))); padding: 20px 0 19px; }
  .lav-cardslot { padding: 0 10px; display: flex; min-width: 0; box-sizing: border-box; }
  .lav-cardslot > * { flex: 1; min-width: 0; }
  .lav-card {
    position: relative; display: flex; flex-direction: column; gap: 8px; padding: 16px; box-sizing: border-box;
    background: var(--lav-surface); border: 1px solid var(--lav-line-2); border-radius: 12px; height: 100%;
  }
  .lav-cinfo { display: flex; flex-direction: column; gap: 8px; flex: 1; min-width: 0; }
  .lav-card__media { position: relative; height: 110px; border-radius: 4px; overflow: hidden; background: var(--lav-surface-2); flex: none; }
  .lav-card__media img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .lav-card__media[data-lav="zoom"], .lav-hthumb[data-lav="zoom"] { cursor: zoom-in; }

  /* image lightbox */
  .lav-lb { position: fixed; inset: 0; z-index: 10003; display: flex; align-items: center; justify-content: center; }
  .lav-lb__bg { position: absolute; inset: 0; background: rgba(0,0,0,.85); }
  .lav-lb__img {
    position: relative; max-width: calc(100% - 152px); max-height: calc(100% - 112px); object-fit: contain; border-radius: 4px;
    user-select: none; -webkit-user-drag: none;
  }
  .lav-lb__btn {
    position: absolute; z-index: 1; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 9999px; cursor: pointer;
    display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,.14); color: #fff; font-size: 22px;
  }
  @media (hover: hover) { .lav-lb__btn:hover { background: rgba(255,255,255,.26); } }
  .lav-lb__close { top: 16px; right: 16px; }
  .lav-lb__nav { top: 50%; margin-top: -22px; }
  .lav-lb__prev { left: 16px; }
  .lav-lb__next { right: 16px; }
  .lav-lb__prev .lav-ico { transform: rotate(90deg); }
  .lav-lb__next .lav-ico { transform: rotate(-90deg); }
  .lav-lb__count { position: absolute; z-index: 1; top: 26px; left: 0; right: 0; text-align: center; color: #fff; font-size: 14px; line-height: 20px; font-weight: 500; pointer-events: none; }
  .lav-lb.is-single .lav-lb__nav, .lav-lb.is-single .lav-lb__count { display: none; }
  @media (max-width: 767px) {
    .lav-lb__img { max-width: 100%; max-height: calc(100% - 136px); border-radius: 0; }
    .lav-lb__nav { top: auto; bottom: 24px; margin-top: 0; }
    .lav-lb__prev { left: calc(50% - 56px); }
    .lav-lb__next { right: calc(50% - 56px); }
  }
  .lav-x {
    position: absolute; top: 4px; right: 4px; z-index: 2; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 4px;
    display: flex; align-items: center; justify-content: center; background: var(--lav-surface-2); color: var(--lav-fg); cursor: pointer; font-size: 18px;
  }
  @media (hover: hover) { .lav-x:hover { background: var(--lav-surface-3); } }
  .lav-card__title {
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 44px;
    font-size: 16px; line-height: 22px; font-weight: 700; color: var(--lav-fg) !important; text-decoration: none !important; word-break: break-word;
  }
  .lav-card__seller { display: flex; flex-direction: column; gap: 5px; font-size: 16px; line-height: 1.35; font-weight: 500; min-width: 0; }
  .lav-card__seller > span:first-child { color: var(--lav-fg-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .lav-val .lav-star { color: var(--lav-star); display: inline-flex; }
  .lav-star, .lav-card__seller .lav-star { color: var(--lav-star); }
  .lav-card__seller .lav-star .lav-ico { font-size: 15px; vertical-align: -2px; }
  .lav-card__buy { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; }
  .lav-price { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 3px; white-space: nowrap; min-width: 0; }
  .lav-card .lav-price b {
    font-size: 22px; line-height: 28px; font-weight: 700; letter-spacing: -.75px;
    background: linear-gradient(to left, var(--lav-fg), var(--lav-fg-3)); -webkit-background-clip: text; background-clip: text; color: transparent;
  }
  .lav-price i { font-style: normal; font-size: 14px; line-height: 24px; font-weight: 600; color: var(--lav-fg-3); }
  .lav-buy-btn {
    display: inline-flex; align-items: center; justify-content: center; height: 36px; padding: 0 16px; box-sizing: border-box; border-radius: 9999px;
    background: var(--lav-primary); color: var(--lav-on-primary) !important; font-size: 14px; line-height: 20px; font-weight: 500; text-decoration: none !important; white-space: nowrap; flex: none;
  }
  @media (hover: hover) { .lav-buy-btn:hover { background: var(--lav-primary-hover); } }
  .lav-buy-btn { margin-left: auto; }
  /* Laptop widths: four cards are narrow, so price and Buy Now no longer fit side by side (long prices like €2.201,00 pushed the
     button out of the card). Stack them like the mobile design: price on top, full-width button. */
  @media (min-width: 900px) and (max-width: 1399px) {
    .lav-card:not(.lav-card--compact) .lav-card__buy { flex-direction: column; align-items: stretch; gap: 8px; }
    .lav-card:not(.lav-card--compact) .lav-buy-btn { width: 100%; margin-left: 0; }
  }
  @media (min-width: 900px) and (max-width: 1099px) {
    .lav-card { padding: 12px; }
    .lav-card .lav-price b { font-size: 18px; letter-spacing: -.5px; }
  }
  .lav-addslot {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; box-sizing: border-box; min-height: 268px;
    border: 1.5px dashed var(--lav-line-2); border-radius: 12px; text-decoration: none !important; color: var(--lav-fg) !important;
  }
  .lav-addslot .lav-ico { font-size: 32px; }
  .lav-addslot b { font-size: 20px; font-weight: 700; line-height: 1.35; }
  .lav-addslot span { font-size: 14px; font-weight: 500; color: var(--lav-fg-2); }
  @media (hover: hover) { .lav-addslot:hover { border-color: var(--lav-primary); } }
  .lav-dots { display: none; justify-content: center; gap: 8px; padding: 14px 0 6px; }
  .lav-dots span { width: 8px; height: 8px; border-radius: 50%; background: var(--lav-line-2); transition: background .2s; }
  .lav-dots span.is-on { background: var(--lav-fg); }

  /* table */
  .lav-tablewrap { position: relative; }
  .lav-table { display: flex; flex-direction: column; gap: 26px; }
  .lav-sec { border: 1.5px solid var(--lav-line); border-radius: 12px; overflow: clip; }
  .lav-row {
    --rowbg: var(--lav-row); display: grid; grid-template-columns: 264px repeat(var(--m, 4), minmax(0, calc((100% - 264px) / 4))); align-items: stretch;
    min-height: 50.4px; background: var(--rowbg); border-top: 1px solid var(--lav-line);
  }
  .lav-row.is-alt { --rowbg: var(--lav-row-alt); }
  .lav-row--head { --rowbg: var(--lav-head); min-height: 53px; border-top: 0; align-items: center; }
  .lav-lbl { display: flex; align-items: center; padding: 8px 8px 8px 28px; font-size: 18px; line-height: 24px; color: var(--lav-fg); background: var(--rowbg); min-width: 0; }
  .lav-row--head .lav-lbl { padding: 0 25px; gap: 19px; font-size: 19px; font-weight: 700; color: var(--lav-fg); grid-column: 1 / -1; height: 100%; }
  .lav-row--head .lav-lbl .lav-ico { font-size: 22px; }
  .lav-hthumb { display: none; }
  .lav-cell { display: flex; align-items: center; padding: 8px 12px 8px 32px; border-left: 1px solid var(--lav-line); min-width: 0; font-size: 19px; font-weight: 500; color: var(--lav-fg); }
  .lav-val { display: inline-flex; align-items: center; gap: 10px; border-radius: 6px; line-height: 1.35; min-width: 0; word-break: break-word; }
  .lav-val.is-best { background: var(--lav-best); color: var(--lav-on-best); padding: 4px 13px; font-weight: 800; margin-left: -13px; }
  .lav-vlink { color: var(--lav-link) !important; text-decoration: none !important; font-weight: 600; }
  @media (hover: hover) { .lav-vlink:hover { text-decoration: underline !important; } }
  .lav-val--na { color: var(--lav-fg-mute); font-size: .85em; }
  .lav-val .lav-ico { font-size: 22px; }
  .lav-val .lav-ok { color: var(--lav-ok); display: inline-flex; }
  .lav-val .lav-ico[viewBox] + span { min-width: 0; }
  .lav-val svg.lav-ico:first-child { color: inherit; }
  .lav-cell--empty { justify-content: center; padding: 8px 12px; font-weight: 400; color: var(--lav-fg); }
  .lav-note { padding: 40px 20px; text-align: center; font-size: 16px; color: var(--lav-fg-2); border: 1.5px dashed var(--lav-line-2); border-radius: 12px; }

  .lav-empty { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; margin: 56px auto 0; max-width: 460px; padding: 40px 24px; border: 1.5px dashed var(--lav-line-2); border-radius: 12px; }
  .lav-empty > .lav-ico { font-size: 44px; color: var(--lav-fg-2); }
  .lav-empty b { font-size: 22px; font-weight: 700; }
  .lav-empty p { margin: 0 0 8px; font-size: 15px; line-height: 1.5; color: var(--lav-fg-2); }

  /* compact sticky header */
  .lav-compact {
    position: fixed; left: 0; right: 0; top: var(--lav-top, 64px); z-index: 30; padding: 33px 0 60px;
    /* Figma mask: rows are fully hidden behind the cards and fade in over ~87px, starting 27px above the cards' bottom edge */
    background: linear-gradient(to bottom, var(--lav-bg) 0, var(--lav-bg) 200px, transparent 287px);
    opacity: 0; visibility: hidden; transform: translateY(-6px); pointer-events: none; transition: opacity .2s, transform .2s;
  }
  .lav-compact.is-on { opacity: 1; visibility: visible; transform: none; }
  .lav-compact.is-on .lav-cardslot > * { pointer-events: auto; } /* the fade area itself must not block clicks on the rows */
  .lav-compact .lav-cards { padding: 0; }
  .lav-card--compact { padding: 16px; gap: 8px; }
  .lav-card--compact .lav-card__media { height: 86px; }
  .lav-card--compact .lav-card__title { min-height: 0; -webkit-line-clamp: 1; font-size: 16px; }
  .lav-card--compact .lav-card__seller { display: none; }
  .lav-card--compact .lav-card__buy { margin-top: 0; }
  .lav-compact .lav-addslot { min-height: 0; height: 100%; }
  .lav-compact .lav-addslot .lav-ico { font-size: 28px; }

  /* ---------- Mobile layout ---------- */
  @media ${MOBILE_VIEW_QUERY} {
    .lav-wrap { padding: 0 16px; }
    .lav-view { --colw: 120px; --cardw: 148px; padding-bottom: 48px; } /* fixed widths from Figma: the next account peeks in */
    .lav-head { gap: 10px; margin-bottom: 20px; padding-top: 4px; }
    .lav-head__icon { width: 32px; height: 32px; }
    .lav-head h1 { font-size: 20px; }
    .lav-head p { display: none; }
    .lav-controls { flex-direction: column; align-items: stretch; gap: 14px; }
    .lav-sels { gap: 7px; }
    .lav-selwrap { flex: 1; min-width: 0; }
    .lav-select { height: 40px; gap: 9px; font-size: 12px; padding: 0 12px; }
    .lav-select b { font-size: 12px; overflow: hidden; text-overflow: ellipsis; }
    .lav-select__logo { width: 26px; height: 27px; }
    .lav-select .lav-ico:first-child { font-size: 16px; }
    .lav-select .lav-chev { font-size: 13px; }
    .lav-plus { display: flex; }
    .lav-actions { justify-content: space-between; }
    .lav-clear { height: 40px; }

    .lav-cards { display: flex; overflow-x: auto; scrollbar-width: none; gap: 8px; padding: 18px 0 0; }
    .lav-cards::-webkit-scrollbar { display: none; }
    .lav-cards > .lav-spacer { display: none; }
    .lav-cardslot { padding: 0; flex: 0 0 var(--cardw); width: var(--cardw); }
    .lav-cardslot.is-hidden-m { display: none; }
    .lav-card { padding: 10px; gap: 10px; border-radius: 6px; }
    .lav-cinfo { gap: 10px; }
    .lav-card__media { height: 70px; }
    .lav-card__seller { display: none; }
    .lav-card__buy { flex-direction: column; align-items: stretch; gap: 7px; }
    .lav-card .lav-price b { font-size: 18px; }
    .lav-buy-btn { width: 100%; }
    .lav-addslot { min-height: 0; height: 100%; }
    .lav-addslot b { font-size: 16px; }
    .lav-dots { display: flex; }

    .lav-tablewrap { margin: 0 -16px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x mandatory; scroll-padding-left: 120px; }
    .lav-tablewrap::-webkit-scrollbar { display: none; }
    .lav-table { gap: 34px; width: max-content; min-width: 100%; }
    .lav-sec { border-radius: 0; border-width: 1px 0; overflow: visible; }
    .lav-row { grid-template-columns: 120px repeat(var(--m, 3), var(--colw)); min-height: 50px; }
    .lav-row--head { min-height: 48px; }
    .lav-lbl { position: sticky; left: 0; z-index: 2; padding: 6px 8px 6px 26px; font-size: 12px; line-height: 16px; width: 120px; box-sizing: border-box; }
    .lav-row--head .lav-lbl { padding: 0 16px; gap: 8px; font-size: 12px; grid-column: 1; width: 120px; }
    .lav-row--head .lav-lbl .lav-ico { font-size: 14px; }
    .lav-hthumb { display: flex; align-items: center; justify-content: center; }
    .lav-hthumb img { width: 67px; height: 35px; object-fit: cover; border-radius: 2px; display: block; }
    .lav-cell { padding: 6px 8px 6px 12px; font-size: 12px; font-weight: 700; scroll-snap-align: start; }
    .lav-val.is-best { background: var(--lav-best); padding: 3px 6px; margin-left: -6px; }
    .lav-val .lav-ico { font-size: 18px; }
    .lav-val { gap: 6px; }
    .lav-cell--empty { justify-content: center; padding: 6px 8px; }
    .lav-cell--more { display: none; }
    .lav-row--head .lav-fill { display: none; }

    .lav-compact .lav-wrap { padding: 0; }
    .lav-compact { padding: 0; background: var(--lav-bg); border-bottom: 1px solid var(--lav-line); }
    .lav-compact .lav-cards { padding: 8px 0; gap: 0; overflow-x: hidden; }
    .lav-compact .lav-spacer { display: block; flex: 0 0 120px; }
    .lav-compact .lav-cardslot { flex: 0 0 var(--colw); width: var(--colw); padding: 0 6px 0 2px; box-sizing: border-box; }
    .lav-card--compact { flex-direction: row; align-items: center; gap: 8px; padding: 0; background: transparent; border: 0; border-radius: 0; }
    .lav-card--compact .lav-card__media { width: 40px; height: 35px; flex: none; border-radius: 2px; }
    .lav-card--compact .lav-x { display: none; }
    .lav-card--compact .lav-card__title { display: none; }
    .lav-card--compact .lav-card__buy { margin: 0; }
    .lav-card--compact .lav-buy-btn { display: none; }
    .lav-card--compact .lav-price b { font-size: 12px; line-height: 16px; background: none; color: var(--lav-fg); -webkit-text-fill-color: var(--lav-fg); }
    .lav-card--compact .lav-price i { display: none; }
    .lav-ctitle { display: block; }
    .lav-compact .lav-addslot { border: 0; flex-direction: row; justify-content: center; margin-left: 4px; } /* 4px evens out the slot's 2px / 6px side padding */
    .lav-compact .lav-addslot b, .lav-compact .lav-addslot span { display: none; }
  }
  .lav-toggle > span:first-child, .lav-clear { white-space: nowrap; }
  @media (max-width: 360px) {
    .lav-actions { gap: 8px; }
    .lav-toggle { gap: 8px; font-size: 12px; }
    .lav-switch { width: 40px; height: 23px; }
    .lav-switch::after { top: 3px; left: 3px; width: 17px; height: 17px; }
    .lav-toggle[aria-checked="true"] .lav-switch::after { transform: translateX(17px); }
    .lav-clear { padding: 0 10px; font-size: 12px; }
  }
  .lav-ctitle { display: none; }
  @media ${MOBILE_VIEW_QUERY} {
    .lav-card--compact .lav-cinfo { gap: 1px; }
    .lav-ctitle { display: block; font-size: 10px; line-height: 1.35; font-weight: 700; color: var(--lav-fg); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  }
`

const stylesEl = document.createElement('style')
stylesEl.classList.add('exp-styles')
stylesEl.innerHTML = styles

// *** Logic *** //
const lav = {
  state: { groups: {}, last: null }, // persisted comparison store
  root: null, // toast / popup / backdrop container
  view: null, // comparison page container
  viewSlug: null,
  diffOnly: false,
  toastTimer: null,
  toastSticky: false, // the visible toast stays until closed (mobile "Added to compare" only)
  popTimer: null,
  syncTimer: null,
  savedScrollY: 0,
  pendingScroll: null,
  syncSrc: null,
  syncTs: 0,
  viewCur: null, // currency the comparison was last rendered in
  viewTracked: null, // game slug the comparison-page view event was sent for
  seenSections: new Set(), // sections already reported as viewed
  seenBtnViews: new Set(), // "<path>|<location>" of Compare buttons already reported as viewed
  btnObserver: null,
  secObserver: null,
  popByHover: false, // the dropdown was opened by hovering the nav icon
  accountCache: {}, // id -> raw account objects seen on PLP/PDP
  lb: null, // open image lightbox: { el, id, urls, i, bodyOverflow }
  galleryLoads: {}, // account id -> pending / finished gallery request
  galleryTried: new Set() // accounts whose gallery was already prefetched in the background
}

initExp()

async function initExp() {
  if (window.__lavCompareInit) return
  window.__lavCompareInit = true

  await waitFor(() => document.head && document.body, false, { ms: 20 })

  document.head.appendChild(stylesEl)

  console.debug('** InitExp **')

  loadState()
  ensureRoot()

  // Delegated listeners are attached exactly once per page load
  document.addEventListener('click', onDocClick, true)
  document.addEventListener('keydown', (e) => {
    if (lav.lb && ['Escape', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      if (e.key === 'Escape') closeLightbox()
      else stepLightbox(e.key === 'ArrowRight' ? 1 : -1)
      return
    }
    if (e.key === 'Escape') {
      closePop()
      closeMenus()
    }
  })
  let toastRaf = 0
  const followToast = () => {
    if (toastRaf || !lav.root || !_$('.lav-toast.is-show', lav.root)) return
    toastRaf = requestAnimationFrame(() => {
      toastRaf = 0
      positionToast()
    })
  }
  window.addEventListener('scroll', followToast, { passive: true })
  window.addEventListener('resize', followToast)
  window.addEventListener('hashchange', scheduleSync)
  window.addEventListener('popstate', scheduleSync)
  window.addEventListener('hashchange', closeLightbox)
  window.addEventListener('popstate', closeLightbox)
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY) return
    loadState()
    refreshAll()
  })
  window.addEventListener('resize', () => {
    updateOffsets()
    closePop()
  })
  window.addEventListener('scroll', onWindowScroll, { passive: true })
  // Inertia (SPA) navigation events. Never react to `inertia:start`, it also fires for background visits
  document.addEventListener('inertia:navigate', scheduleSync)
  document.addEventListener('inertia:finish', scheduleSync)

  // DOM is re-rendered by Vue on filter / sort / pagination / navigation
  initMutation(document.body, scheduleSync, scheduleSync)

  syncAll()
}

function scheduleSync() {
  if (lav.syncTimer) return
  lav.syncTimer = setTimeout(() => {
    lav.syncTimer = null
    syncAll()
  }, 120)
}

// Idempotent: safe to run any number of times
// The experiment is English only (all its copy is English): on any other site language it stays off
function isActiveLocale() {
  const locale = getPage()?.props?.locale
  return !locale || locale === 'en'
}

// Switching the language can happen without a reload (SPA): detach everything the test added
function disableExp() {
  if (!stylesEl.isConnected && !lav.root) return
  if (lav.viewSlug) closeView()
  clearTimeout(lav.toastTimer)
  stylesEl.remove() // all test styling lives here, the lav-* classes left on site elements become inert
  _$$('.lav-compare-btn, .lav-nav-compare').forEach((el) => el.remove())
  if (lav.view) lav.view.remove()
  lav.view = null
  if (lav.root) lav.root.remove()
  lav.root = null
  document.body.classList.remove('lav-compare-open')
}

function syncAll() {
  try {
    if (!isActiveLocale()) return disableExp()
    if (!stylesEl.isConnected) document.head.appendChild(stylesEl)
    ensureRoot()
    syncNav()
    syncPage()
    syncView()
    refreshButtons()
    hideToastOutsideScope()
  } catch (e) {
    console.error('** Compare sync error **', e)
  }
}

/* ===================== Store ===================== */
function loadState() {
  let data = null
  try {
    data = JSON.parse(localStorage.getItem(STORAGE_KEY))
  } catch (e) {}
  lav.state =
    data && typeof data === 'object' && data.groups
      ? { groups: data.groups, last: data.last || null }
      : { groups: {}, last: null }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lav.state))
  } catch (e) {
    console.warn('** Compare: localStorage unavailable **', e)
  }
}

function getGroup(slug) {
  return lav.state.groups[slug]
}

function hasItem(slug, id) {
  const g = getGroup(slug)
  return !!g && g.items.some((i) => String(i.id) === String(id))
}

function totalCount() {
  return Object.values(lav.state.groups).reduce((n, g) => n + g.items.length, 0)
}

// -> 'added' | 'full'
function addItem(snap) {
  const slug = snap.game.slug
  const g = (lav.state.groups[slug] = lav.state.groups[slug] || {
    slug,
    name: snap.game.name,
    items: [],
    ts: 0
  })
  g.name = snap.game.name || g.name
  if (g.items.length >= MAX_ITEMS) return 'full'
  g.items.push(snap)
  g.ts = Date.now()
  lav.state.last = slug
  saveState()
  return 'added'
}

function removeItem(slug, id) {
  const g = getGroup(slug)
  if (!g) return
  g.items = g.items.filter((i) => String(i.id) !== String(id))
  g.ts = Date.now()
  saveState()
}

function clearGroup(slug) {
  const g = getGroup(slug)
  if (!g) return
  g.items = []
  saveState()
}

function groupsList() {
  return Object.values(lav.state.groups)
    .filter((g) => g.items.length && GAMES[g.slug])
    .sort((a, b) => b.ts - a.ts)
}

/* ===================== Site data helpers ===================== */
function getPage() {
  try {
    return _$('#app').__vue_app__.config.globalProperties.$page
  } catch (e) {
    return null
  }
}

function gameLogo(slug) {
  return `https://cdn.gameboost.com/cdn-cgi/image/format=auto,width=128/games/logos/${slug}.png`
}

function optimizeImg(url, w = 400, h = 300) {
  if (!url) return ''
  const m = url.match(/^https:\/\/cdn\.gameboost\.com\/(?!cdn-cgi)(.+)$/)
  return m
    ? `https://cdn.gameboost.com/cdn-cgi/image/fit=cover,format=auto,height=${h},width=${w}/${m[1]}`
    : url
}

function parsePrice(text) {
  const m = String(text || '').replace(/[^\d.,]/g, '')
  if (!m) return null
  const lc = m.lastIndexOf(',')
  const ld = m.lastIndexOf('.')
  let s = m
  if (lc > -1 && ld > -1) {
    s = lc > ld ? m.replace(/\./g, '').replace(',', '.') : m.replace(/,/g, '')
  } else if (lc > -1) {
    s = /,\d{1,2}$/.test(m) ? m.replace(',', '.') : m.replace(/,/g, '')
  } else if (ld > -1 && (m.match(/\./g) || []).length > 1) {
    s = m.replace(/\./g, '')
  }
  const n = parseFloat(s)
  return isNaN(n) ? null : n
}

// Prices are stored as they were when the account was added. The site can switch its display
// currency afterwards (Site Settings), so they are converted with the site's own rates
// (`exchange_rates`, the same ones it uses for `local_price`) when the comparison renders.
function currentCurrency() {
  return getPage()?.props?.display_currency || null
}

function convertAmount(amount, from, to) {
  const rates = getPage()?.props?.exchange_rates
  if (!rates) return null
  if (from === 'EUR' && to === 'USD') return amount * rates.eur_to_usd
  if (from === 'USD' && to === 'EUR') return amount * rates.usd_to_eur
  return null
}

// Same formats as the site: "€2.201,00" / "$2,201.00"
function formatMoney(amount, code) {
  const opts = { minimumFractionDigits: 2, maximumFractionDigits: 2 }
  return code === 'EUR' ? '€' + amount.toLocaleString('de-DE', opts) : '$' + amount.toLocaleString('en-US', opts)
}

function withCurrentPrice(acc) {
  const to = currentCurrency()
  const from = acc.curCode
  if (!to || !from || from === to || acc.priceNum == null) return acc
  const converted = convertAmount(acc.priceNum, from, to)
  if (converted === null) return acc
  const num = Math.round(converted * 100) / 100
  const text = formatMoney(num, to)
  return { ...acc, price: text, priceNum: num, cur: text.replace(/[\d.,\s]/g, ''), curCode: to }
}

function esc(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  )
}

async function fetchAccount(href) {
  const page = getPage()
  const res = await fetch(href, {
    headers: {
      'X-Inertia': 'true',
      'X-Inertia-Version': page?.version || '',
      'X-Requested-With': 'XMLHttpRequest',
      Accept: 'text/html, application/xhtml+xml'
    },
    credentials: 'same-origin'
  })
  const json = await res.json()
  return json?.props?.account || null
}

function galleryUrls(account) {
  const g = ((account && account.gallery) || []).map((x) => x && x.url).filter(Boolean)
  if (g.length) return g
  return ((account && account.media) || []).filter((x) => typeof x === 'string' && x)
}

// Compact, storable representation of a listing
function buildSnapshot(account, dom = {}, game) {
  game = game || account.game
  const seller = account.seller || {}
  const lp = account.local_price || account.price || {}
  const priceText = dom.priceText || lp.format || ''
  const first = (account.gallery && account.gallery[0] && account.gallery[0].url) || (account.media && account.media[0]) || ''
  return {
    id: account.id,
    url: `/${game.slug}/accounts/${account.slug}`,
    game: { slug: game.slug, name: game.name },
    title: account.title || '',
    img: dom.img || optimizeImg(first, 520, 300),
    gallery: galleryUrls(account), // full-size images for the lightbox
    price: priceText,
    priceNum: parsePrice(priceText),
    cur: String(priceText).replace(/[\d.,\s]/g, ''),
    curCode: dom.curCode || (lp.currency && lp.currency.code) || '',
    seller: {
      name: seller.username || '',
      rating: seller.rating ? seller.rating.format : null,
      ratingValue: seller.rating ? seller.rating.value : null,
      ratings: seller.total_ratings ?? null,
      sales: seller.total_sales ?? null
    },
    delivery: account.delivery_time
      ? { text: account.delivery_time.format, seconds: account.delivery_time.seconds }
      : null,
    data: JSON.parse(JSON.stringify(account.data || {}))
  }
}

/* ===================== Page integration (PLP / PDP) ===================== */
// The toast can outlive a page change when it is sticky: drop it on pages the experiment does not run on (checkout etc.)
function hideToastOutsideScope() {
  const page = getPage()
  if (!page) return
  const comp = String(page.component || '')
  if (comp === PLP_COMPONENT || comp === PDP_COMPONENT || comp.startsWith(GAME_HOME_PREFIX)) return
  if (lav.root && _$('.lav-toast.is-show', lav.root)) hideToast(0)
}

function syncPage() {
  const page = getPage()
  if (!page) return
  // Account cards: listing, game main page ("Buy <game> Accounts") and the product page upsell blocks
  const comp = String(page.component || '')
  if (comp === PLP_COMPONENT || comp === PDP_COMPONENT || comp.startsWith(GAME_HOME_PREFIX)) syncCards(page)
  if (comp === PDP_COMPONENT) syncPdp(page)
}

function isScope(slug) {
  return !!(slug && GAMES[slug])
}

// "/<game-slug>/accounts/<account-slug>" -> game slug
function slugFromHref(href) {
  const parts = String(href || '')
    .replace(/^https?:\/\/[^/]+/i, '')
    .split('/')
  return parts[2] === 'accounts' && parts[3] ? parts[1] : null
}

function syncCards(page) {
  // every list of accounts the page carries (listing, game main page, "You may also like", "From the same seller")
  ;['accounts', 'similarAccounts', 'sellerAccounts'].forEach((key) => {
    const v = page.props[key]
    const list = Array.isArray(v) ? v : v && Array.isArray(v.data) ? v.data : null
    if (list) list.forEach((a) => a && a.id && (lav.accountCache[a.id] = a))
  })

  _$$('img[id^="account-media-"]').forEach((img) => {
    const card = img.closest('a[href*="/accounts/"]')
    if (!card) return
    const slug = slugFromHref(card.getAttribute('href'))
    if (!isScope(slug)) return
    const id = img.id.replace('account-media-', '')
    const priceEl = _$('span.text-3xl', card)
    let row = priceEl && priceEl.parentElement && priceEl.parentElement.parentElement
    if (!row) return
    if (_$(':scope > .lav-compare-btn', row)) return

    const buy = [...row.children].find((c) => c.tagName === 'BUTTON')
    if (!buy) return
    keepClass(row, 'lav-card-row')
    if (row.parentElement) keepClass(row.parentElement, 'lav-card-body') // size container: the price / Buy compaction follows the card width
    keepClass(priceEl.parentElement, 'lav-plp-price')
    keepClass(buy, 'lav-buy')
    const btn = createCompareBtn({ id, ctx: 'plp', slug })
    buy.insertAdjacentElement('afterend', btn)
  })
}

function syncPdp(page) {
  const acc = page.props.account
  if (!acc || !isScope(currentGameSlug())) return
  lav.accountCache[acc.id] = acc

  const buys = _$$('main button', document, true).filter(
    (b) => !b.closest('.lav-root') && /buy account/i.test(b.textContent)
  )
  buys.forEach((bb) => {
    const parent = bb.parentElement
    if (!parent) return
    const isBar = getComputedStyle(parent).position === 'fixed'
    const next = bb.nextElementSibling
    const chat = next && next.tagName === 'BUTTON' && !next.classList.contains('lav-compare-btn') ? next : null

    // Restyle the site's own buttons to the design (re-applied if Vue re-renders them)
    keepClass(bb, 'lav-pdp-buy')
    if (isBar) keepClass(parent, 'lav-pdp-bar')
    if (chat) {
      keepClass(chat, 'lav-pdp-chat')
      if (isBar) {
        // the site sizes this button with an !important utility inside a cascade layer; only inline !important wins
        chat.style.setProperty('height', '40px', 'important')
        chat.style.setProperty('width', '40px', 'important')
        chat.setAttribute('aria-label', 'Chat with seller') // icon-only in the bar
      }
      if (!_$('.lav-ico', chat)) chat.insertAdjacentHTML('beforeend', getSvg('chat'))
    }

    if (_$(':scope > .lav-compare-btn', parent)) return
    const btn = createCompareBtn({ id: acc.id, ctx: 'pdp' })
    btn.classList.add('lav-pdp-cmp')
    if (!chat) btn.classList.add('lav-pdp-full')
    ;(chat || bb).insertAdjacentElement('afterend', btn)
  })
}

// Vue rewrites the whole class attribute of its own elements when a bound class changes
// (e.g. the mobile buy bar toggles bottom-0 / bottom-[70px] on scroll), which drops classes we added.
// Watch the element and put ours back.
const keptClassEls = new WeakSet()
function keepClass(el, cls) {
  el.classList.add(cls)
  if (keptClassEls.has(el)) return
  keptClassEls.add(el)
  new MutationObserver(() => {
    if (!el.classList.contains(cls)) el.classList.add(cls)
  }).observe(el, { attributes: true, attributeFilter: ['class'] })
}

function createCompareBtn({ id, ctx, slug }) {
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.className = 'lav-compare-btn'
  btn.dataset.lav = 'toggle'
  btn.dataset.lavId = id
  btn.dataset.lavCtx = ctx
  if (slug) btn.dataset.lavSlug = slug // cards carry their own game; the PDP button uses the page's
  setBtnState(btn, false)
  return btn
}

function setBtnState(btn, active) {
  const state = active ? 'on' : 'off'
  if (btn.dataset.state === state) return
  btn.dataset.state = state
  btn.classList.toggle('is-active', active)
  btn.setAttribute('aria-pressed', active ? 'true' : 'false')
  btn.setAttribute('aria-label', active ? 'Added to compare' : 'Compare') // icon-only in the mobile PDP bar
  btn.innerHTML = `<span>${active ? 'Added' : 'Compare'}</span>${getSvg(active ? 'check' : 'scale')}`
}

function currentGameSlug() {
  const page = getPage()
  if (!page) return null
  return (
    (page.props.account && page.props.account.game && page.props.account.game.slug) ||
    (page.props.game && page.props.game.slug) ||
    null
  )
}

function refreshButtons() {
  const pageSlug = currentGameSlug()
  _$$('.lav-compare-btn[data-lav-id]').forEach((btn) => {
    const slug = btn.dataset.lavSlug || pageSlug
    setBtnState(btn, !!slug && hasItem(slug, btn.dataset.lavId))
    observeBtnView(btn)
  })
}

// Reports the Compare feature as viewed: once per button location (and page) when a button is on screen
const observedBtns = new WeakSet()
function observeBtnView(btn) {
  if (observedBtns.has(btn) || !('IntersectionObserver' in window)) return
  observedBtns.add(btn)
  if (!lav.btnObserver) {
    lav.btnObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          lav.btnObserver.unobserve(entry.target)
          const loc = compareBtnLoc(entry.target)
          const key = location.pathname + '|' + loc
          if (lav.seenBtnViews.has(key)) return
          lav.seenBtnViews.add(key)
          pushDataLayer('exp_comparison_feature_view', 'Compare', 'view', loc)
        })
      },
      { threshold: 0.5 }
    )
  }
  lav.btnObserver.observe(btn)
}

// Read what the user sees (another experiment rewrites prices in the DOM)
function readDomContext(btn) {
  if (btn.dataset.lavCtx === 'plp') {
    const card = btn.closest('a[href*="/accounts/"]')
    const priceBox = card && _$('.lav-plp-price', card)
    const spans = priceBox ? _$$('span', priceBox, true) : []
    const img = card && _$('img[id^="account-media-"]', card)
    return {
      card,
      href: card && card.href,
      priceText: spans[0] ? spans[0].textContent.trim() : '',
      curCode: spans[1] ? spans[1].textContent.trim() : '',
      img: img && img.src
    }
  }
  // PDP: price shown near the buy button (for quantity 1 only; otherwise it is a total)
  // The page has hidden duplicates (mobile / desktop blocks), so only visible elements count
  const visible = (el) => el.getClientRects().length > 0
  const qty = _$$('main input[role="spinbutton"]', document, true).find(visible)
  const priceEl = _$$('main span.text-4xl', document, true).find(visible)
  // with quantity > 1 the page shows a total: the snapshot then falls back to the account's unit price
  const qtyOk = !qty || Number(qty.value) === 1
  return {
    priceText: priceEl && qtyOk ? priceEl.textContent.trim() : '',
    curCode: priceEl && qtyOk && priceEl.nextElementSibling ? priceEl.nextElementSibling.textContent.trim() : ''
  }
}

/* ===================== Tracking helpers ===================== */
// Where a Compare button lives, for the GA4 event location
function compareBtnLoc(btn) {
  if (btn.dataset.lavCtx === 'pdp') return 'PDP Main Offer'
  const comp = String(getPage()?.component || '')
  if (comp === PDP_COMPONENT) return 'PDP Carousel Product Card'
  if (comp.startsWith(GAME_HOME_PREFIX)) return 'Game Hub Product Card'
  return 'PLP Product Card'
}

// Plain links inside the comparison page (they carry no data-lav, the site / browser handles them)
function trackViewLink(t) {
  const a = t.closest('a')
  if (!a || !lav.view || !lav.view.contains(a)) return
  const sticky = !!a.closest('.lav-compact')
  const cardLoc = sticky ? 'Sticky Comparison Card' : 'Comparison Card'
  // `href` property = the resolved absolute URL
  if (a.classList.contains('lav-addslot')) {
    pushDataLayer('exp_comparison_add_more_click', a.href, 'click', sticky ? 'Sticky Add Account Tile' : 'Add Account Tile')
  } else if (a.classList.contains('lav-plus')) {
    pushDataLayer('exp_comparison_add_more_click', a.href, 'click', 'Comparison Toolbar')
  } else if (a.closest('.lav-empty')) {
    pushDataLayer('exp_comparison_browse_accounts_click', a.href, 'click', 'Empty Comparison')
  } else if (a.classList.contains('lav-card__title')) {
    pushDataLayer('exp_comparison_card_link_click', a.href, 'click', cardLoc)
  } else if (a.classList.contains('lav-buy-btn')) {
    pushDataLayer('exp_comparison_buy_click', a.href, 'click', cardLoc)
  } else if (a.classList.contains('lav-vlink')) {
    const label = _$('.lav-lbl', a.closest('.lav-row'))
    pushDataLayer('exp_comparison_attribute_details_click', a.href, 'click', label ? label.textContent.trim() : '')
  }
}

// Reports each table section once per opened comparison, when it scrolls into view
function trackSections() {
  if (lav.secObserver) lav.secObserver.disconnect()
  if (!lav.view || !('IntersectionObserver' in window)) return
  lav.secObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const id = entry.target.dataset.sec
        if (!entry.isIntersecting || lav.seenSections.has(id)) return
        lav.seenSections.add(id)
        const title = _$('.lav-row--head .lav-lbl span', entry.target)
        pushDataLayer('exp_comparison_section_view', title ? title.textContent.trim() : id, 'view', 'Comparison Table')
      })
    },
    { threshold: 0.3 }
  )
  _$$('.lav-sec', lav.view).forEach((sec) => lav.secObserver.observe(sec))
}

async function onToggle(btn) {
  if (btn.dataset.busy) return
  const id = btn.dataset.lavId
  const slug = btn.dataset.lavSlug || currentGameSlug()
  if (!slug) return

  if (hasItem(slug, id)) {
    pushDataLayer('exp_comparison_remove_click', 'Added', 'click', compareBtnLoc(btn))
    removeItem(slug, id)
    refreshAll()
    // keep the header toast in sync: count and thumbnails must not show the removed account
    showToast('removed', slug)
    return
  }

  pushDataLayer('exp_comparison_add_click', 'Compare', 'click', compareBtnLoc(btn))
  // Clarity segmentation workaround: tag sessions that clicked Compare
  if (typeof clarity === 'function') clarity('set', 'exp_account_total_pricing', 'exp_comparison_add_click')

  const g = getGroup(slug)
  const dom = readDomContext(btn)
  if (g && g.items.length >= MAX_ITEMS) {
    lav.state.last = slug
    showToast('full', slug)
    return
  }

  btn.dataset.busy = '1'
  try {
    let account = lav.accountCache[id]
    if (!account) account = await fetchAccount(dom.href)
    if (!account) throw new Error('account not found')
    const pageGame = getPage().props.game
    const game =
      (pageGame && pageGame.slug === slug && pageGame) || (account.game && account.game.slug === slug && account.game) || { slug }
    const res = addItem(buildSnapshot(account, dom, { slug, name: game.name || GAMES[slug].name }))
    refreshAll()
    showToast(res === 'full' ? 'full' : 'added', slug)
  } catch (e) {
    console.error('** Compare add error **', e)
  } finally {
    delete btn.dataset.busy
  }
}

/* ===================== Root (toast, popup) ===================== */
function ensureRoot() {
  if (lav.root && lav.root.isConnected) return
  lav.root = document.createElement('div')
  lav.root.className = 'lav-root'
  lav.root.innerHTML = /* html */ `
    <div class="lav-backdrop" data-lav="close-pop"></div>
    <div class="lav-pop" role="dialog" aria-label="Your comparisons"></div>
    <div class="lav-toast" role="status"></div>
    <div class="lav-toast-scrim"></div>`
  document.body.appendChild(lav.root)
  _$('.lav-pop', lav.root).addEventListener('mouseenter', () => clearTimeout(lav.popTimer))
  _$('.lav-pop', lav.root).addEventListener('mouseleave', hoverClosePop)
  // desktop: the toast waits while the pointer is over it (mobile: it is sticky, see showToast)
  _$('.lav-toast', lav.root).addEventListener('mouseenter', () => !lav.toastSticky && clearTimeout(lav.toastTimer))
  _$('.lav-toast', lav.root).addEventListener('mouseleave', () => !lav.toastSticky && hideToast(1500))
}

function isMobileToast() {
  return window.matchMedia('(max-width: 639px)').matches
}

function navBottom() {
  const nav = _$('header > nav')
  if (!nav) return 64
  return Math.max(0, nav.getBoundingClientRect().bottom)
}

// Bottom edge of whatever the site pins to the top of the viewport at the moment
function pinnedTopBottom() {
  const nb = navBottom()
  if (nb > 0) return nb
  // nav scrolled away (it is not fixed on mobile): the site may pin another bar, e.g. Search / Filters on listings
  let bottom = 0
  const hit = document.elementsFromPoint(Math.min(40, window.innerWidth / 2), 10)
  for (let el of hit) {
    if (el.closest('.lav-root, .lav-view')) continue
    for (; el && el !== document.body; el = el.parentElement) {
      const pos = getComputedStyle(el).position
      if (pos !== 'fixed' && pos !== 'sticky') continue
      const r = el.getBoundingClientRect()
      if (r.top <= 10 && r.height < 200 && r.width > window.innerWidth * 0.6) bottom = Math.max(bottom, r.bottom)
    }
  }
  return bottom
}

// Under the header, pointer aimed at the compare icon. Re-run while the toast is visible (scroll / resize)
function positionToast() {
  const toast = lav.root && _$('.lav-toast', lav.root)
  if (!toast) return
  const icon = _$('.lav-nav-btn')
  const navVisible = navBottom() > 0
  const pinned = pinnedTopBottom()
  toast.style.top = Math.max(17, pinned + 12) + 'px'
  const ir = icon && icon.getBoundingClientRect()
  if (ir && ir.width && navVisible) {
    const cx = ir.left + ir.width / 2
    if (window.innerWidth >= 640) {
      toast.style.right = Math.max(16, window.innerWidth - cx - 67) + 'px'
      toast.style.left = 'auto'
    } else {
      toast.style.right = ''
      toast.style.left = ''
    }
    const tr = toast.getBoundingClientRect()
    toast.style.setProperty('--lav-arrow', Math.max(14, tr.right - cx - 9) + 'px')
    toast.classList.remove('no-arrow')
  } else {
    if (window.innerWidth < 640) toast.style.right = toast.style.left = ''
    toast.classList.add('no-arrow')
  }
  // darken the top of the screen behind a sticky (mobile) toast once the header has scrolled away
  const scrim = _$('.lav-toast-scrim', lav.root)
  if (scrim) {
    scrim.classList.toggle('is-pinned', isMobileToast() && !navVisible)
    // start under a bar the site pins to the top (Search / Filters): it must stay visible and usable
    const from = navVisible ? 0 : Math.round(pinned)
    scrim.style.top = from + 'px'
    scrim.style.height = Math.max(0, (parseFloat(toast.style.top) || 0) + toast.offsetHeight - from) + 'px'
  }
}

function showToast(kind, slug) {
  const g = getGroup(slug)
  if (!g) return
  const toast = _$('.lav-toast', lav.root)
  const full = kind === 'full'
  const removed = kind === 'removed'
  const n = g.items.length
  const items = `${n} item${n === 1 ? '' : 's'}`
  const title = full ? `You can compare up to ${MAX_ITEMS} accounts` : removed ? 'Removed from compare' : 'Added to compare'
  const desc = full
    ? 'Remove an account to add another'
    : removed
      ? n ? `${items} left in comparison` : 'No accounts left to compare'
      : `${items} added to comparison`
  closePop()
  if (full) pushDataLayer('exp_comparison_limit_view', title, 'view', 'Comparison Limit Toast')
  toast.className = 'lav-toast' + (full ? ' is-warn' : '')
  toast.innerHTML = /* html */ `
    <div class="lav-toast__main">
      <span class="lav-toast__icon">${getSvg(full ? 'info' : 'toast-check')}</span>
      <div class="lav-toast__text">
        <span class="lav-toast__title">${title}</span>
        <span class="lav-toast__desc">${desc}</span>
      </div>
      <div class="lav-toast__thumbs">${g.items
        .slice()
        .reverse()
        .map((i, idx) => `<img src="${esc(i.img)}" alt="" style="z-index:${idx + 1}">`)
        .join('')}</div>
    </div>
    ${n ? `<a class="lav-toast__link" data-lav="link" href="#compare/${esc(slug)}">Open comparison ${getSvg('toast-arrow')}</a>` : ''}
    <button type="button" class="lav-toast__close" data-lav="toast-close" aria-label="Close">${getSvg('close-thin')}</button>`

  positionToast()
  requestAnimationFrame(() => toast.classList.add('is-show'))
  // mobile "Added to compare": stays until closed with the × button; everything else (removed, limit, desktop) hides after 5s
  lav.toastSticky = kind === 'added' && isMobileToast()
  clearTimeout(lav.toastTimer)
  if (!lav.toastSticky) hideToast(5000)
}

function hideToast(delayMs = 0) {
  clearTimeout(lav.toastTimer)
  lav.toastTimer = setTimeout(() => {
    const toast = _$('.lav-toast', lav.root)
    toast && toast.classList.remove('is-show')
  }, delayMs)
}

/* ===================== Nav icon + "Your comparisons" ===================== */
function syncNav() {
  let wrap = _$('.lav-nav-compare')
  const group = _$('header > nav > div > div:last-child')
  if (!group) return
  if (wrap && wrap.parentElement === group) {
    updateBadge()
    return
  }
  if (wrap) wrap.remove()

  wrap = document.createElement('div')
  wrap.className = 'lav-nav-compare'
  wrap.innerHTML = /* html */ `
    <button type="button" class="lav-nav-btn" data-lav="nav-btn" aria-label="Your comparisons">
      ${getSvg('scale')}<span class="lav-nav-badge" data-n="0"></span>
    </button>`
  const lang = [...group.children].find((c) => _$('img[src*="/static/languages/"]', c))
  const ref = lang || group.lastElementChild
  ref ? ref.insertAdjacentElement('beforebegin', wrap) : group.appendChild(wrap)

  wrap.addEventListener('mouseenter', () => {
    if (!canHoverOpen()) return
    lav.popByHover = !popIsOpen()
    openPop()
  })
  wrap.addEventListener('mouseleave', hoverClosePop)
  updateBadge()
}

function canHoverOpen() {
  return window.matchMedia('(min-width: 1024px) and (hover: hover)').matches
}

function updateBadge() {
  const badge = _$('.lav-nav-badge')
  if (!badge) return
  const n = totalCount()
  if (badge.dataset.n !== String(n)) {
    badge.dataset.n = n
    badge.textContent = n ? n : ''
  }
}

function renderPop() {
  const pop = _$('.lav-pop', lav.root)
  const groups = groupsList()
  pop.innerHTML = /* html */ `
    <div class="lav-pop__head">
      <span class="lav-pop__title">Your comparisons</span>
      <button type="button" class="lav-pop__close" data-lav="close-pop" aria-label="Close">${getSvg('close-thin')}</button>
    </div>
    ${
      groups.length
        ? `<div class="lav-pop__list">${groups
            .map(
              (g) => /* html */ `
        <div class="lav-pop__row">
          <img class="lav-pop__logo" src="${gameLogo(esc(g.slug))}" alt="">
          <div class="lav-pop__name"><b>${esc(GAMES[g.slug].name)}</b><span class="lav-pop__sub">Accounts</span></div>
          <span class="lav-chip lav-pop__tag">Accounts</span>
          <span class="lav-chip lav-chip--n">${g.items.length}</span>
          <a class="lav-pill" data-lav="link" href="#compare/${esc(g.slug)}">View <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
        </div>`
            )
            .join('')}</div>`
        : '<div class="lav-pop__empty">No accounts to compare yet. Tap Compare on an account card to start a comparison.</div>'
    }`
}

function openPop() {
  const wasOpen = popIsOpen()
  clearTimeout(lav.popTimer)
  const pop = _$('.lav-pop', lav.root)
  const btn = _$('.lav-nav-btn')
  if (!pop || !btn) return
  renderPop()
  hideToast(0)
  const r = btn.getBoundingClientRect()
  if (window.innerWidth >= 1024) {
    pop.style.top = r.bottom + 12 + 'px'
    const right = Math.max(12, window.innerWidth - r.right - 20)
    pop.style.right = right + 'px'
    pop.style.left = 'auto'
    pop.style.setProperty('--lav-arrow', window.innerWidth - right - (r.left + r.width / 2) - 9 + 'px')
  } else {
    pop.style.top = pop.style.right = pop.style.left = ''
  }
  pop.classList.add('is-open')
  _$('.lav-backdrop', lav.root).classList.add('is-open')
  btn.classList.add('is-open')
  if (!wasOpen) {
    pushDataLayer('exp_comparison_menu_view', groupsList().length ? 'Your comparisons' : 'No accounts to compare yet', 'view', 'Header')
  }
}

function closePop() {
  lav.popByHover = false
  if (!lav.root) return
  _$('.lav-pop', lav.root)?.classList.remove('is-open')
  _$('.lav-backdrop', lav.root)?.classList.remove('is-open')
  _$('.lav-nav-btn')?.classList.remove('is-open')
}

function hoverClosePop() {
  if (!canHoverOpen()) return
  clearTimeout(lav.popTimer)
  lav.popTimer = setTimeout(closePop, 250)
}

function popIsOpen() {
  return !!lav.root && _$('.lav-pop', lav.root).classList.contains('is-open')
}

/* ===================== Global click delegation ===================== */
function onDocClick(e) {
  const t = e.target
  if (!(t instanceof Element)) return
  trackViewLink(t)
  const el = t.closest('[data-lav]')

  if (!el) {
    if (!t.closest('.lav-selwrap')) closeMenus()
    if (popIsOpen() && !t.closest('.lav-pop') && !t.closest('.lav-nav-compare')) closePop()
    return
  }

  const act = el.dataset.lav
  if (act !== 'link') {
    // Compare controls live inside links/cards: do not let the site react to the click
    e.preventDefault()
    e.stopPropagation()
    e.stopImmediatePropagation()
  }

  switch (act) {
    case 'toggle':
      onToggle(el)
      break
    case 'nav-btn':
      pushDataLayer('exp_comparison_header_click', 'Compare', 'click', 'Header')
      // Hovering already opened the dropdown: the natural click on the icon keeps it open
      // (a later click closes it)
      if (popIsOpen() && !lav.popByHover) closePop()
      else openPop()
      lav.popByHover = false
      break
    case 'close-pop':
      if (el.classList.contains('lav-pop__close')) pushDataLayer('exp_comparison_menu_close_click', 'Close button', 'click', 'Your Comparisons Menu')
      closePop()
      break
    case 'toast-close':
      pushDataLayer('exp_comparison_toast_close_click', 'Close button', 'click', el.closest('.lav-toast.is-warn') ? 'Comparison Limit Toast' : 'Added to Compare Toast')
      hideToast(0)
      break
    case 'link':
      pushDataLayer(
        'exp_comparison_open_click',
        el.href,
        'click',
        el.closest('.lav-pop') ? 'Your Comparisons Menu' : el.closest('.lav-toast.is-warn') ? 'Comparison Limit Toast' : 'Added to Compare Toast'
      )
      // Inertia resets the scroll position on hash changes, remember it for when the view is closed
      if (!lav.viewSlug) lav.pendingScroll = window.scrollY
      closePop()
      hideToast(0)
      break
    case 'menu': {
      const wrap = el.closest('.lav-selwrap')
      const open = wrap.classList.contains('is-open')
      closeMenus()
      wrap.classList.toggle('is-open', !open)
      break
    }
    case 'game':
      pushDataLayer('exp_comparison_game_select_click', GAMES[el.dataset.slug]?.name || el.dataset.slug, 'click', 'Game Selector')
      closeMenus()
      if (el.dataset.slug !== lav.viewSlug) location.hash = '#compare/' + el.dataset.slug
      break
    case 'remove':
      pushDataLayer('exp_comparison_remove_click', 'Remove account', 'click', el.closest('.lav-compact') ? 'Sticky Comparison Card' : 'Comparison Card')
      removeItem(lav.viewSlug, el.dataset.id)
      refreshAll()
      break
    case 'clear':
      pushDataLayer('exp_comparison_clear_all_click', 'Clear all', 'click', 'Comparison Page')
      clearGroup(lav.viewSlug)
      refreshAll()
      break
    case 'diff':
      lav.diffOnly = !lav.diffOnly
      pushDataLayer('exp_comparison_differences_toggle_click', lav.diffOnly ? 'On' : 'Off', 'click', 'Comparison Page')
      renderView()
      break
    case 'dot':
      scrollToDot(+el.dataset.i)
      break
    case 'zoom':
      pushDataLayer(
        'exp_comparison_image_click',
        'Account image',
        'click',
        el.closest('.lav-compact') ? 'Sticky Comparison Card' : el.classList.contains('lav-hthumb') ? 'Comparison Table Thumbnail' : 'Comparison Card'
      )
      openLightbox(el.dataset.id)
      break
    case 'lb-close':
      closeLightbox()
      break
    case 'lb-prev':
      stepLightbox(-1)
      break
    case 'lb-next':
      stepLightbox(1)
      break
  }
}

/* ===================== Image lightbox ===================== */
// Click on an account image opens its full gallery (like the listing does)
function openLightbox(id) {
  const g = getGroup(lav.viewSlug)
  const item = g && g.items.find((i) => String(i.id) === String(id))
  if (!item) return
  closeLightbox()

  const el = document.createElement('div')
  el.className = 'lav-lb'
  el.setAttribute('role', 'dialog')
  el.setAttribute('aria-modal', 'true')
  el.setAttribute('aria-label', 'Account images')
  el.innerHTML = /* html */ `
    <div class="lav-lb__bg" data-lav="lb-close"></div>
    <img class="lav-lb__img" alt="">
    <div class="lav-lb__count"></div>
    <button type="button" class="lav-lb__btn lav-lb__close" data-lav="lb-close" aria-label="Close">${getSvg('x')}</button>
    <button type="button" class="lav-lb__btn lav-lb__nav lav-lb__prev" data-lav="lb-prev" aria-label="Previous image">${getSvg('chevron')}</button>
    <button type="button" class="lav-lb__btn lav-lb__nav lav-lb__next" data-lav="lb-next" aria-label="Next image">${getSvg('chevron')}</button>`
  lav.root.appendChild(el)

  // swipe on touch devices
  let x0 = null
  el.addEventListener('touchstart', (e) => (x0 = e.touches[0].clientX), { passive: true })
  el.addEventListener(
    'touchend',
    (e) => {
      if (x0 === null) return
      const dx = e.changedTouches[0].clientX - x0
      x0 = null
      if (Math.abs(dx) > 50) stepLightbox(dx < 0 ? 1 : -1)
    },
    { passive: true }
  )

  lav.lb = {
    el,
    id: String(id),
    urls: item.gallery && item.gallery.length ? item.gallery : [item.img],
    i: 0,
    bodyOverflow: document.body.style.overflow
  }
  document.body.style.overflow = 'hidden'
  showLightboxSlide(0)

  // gallery not stored yet (still loading in the background, or the account was saved earlier): the slides update when it arrives
  if (!(item.gallery && item.gallery.length)) {
    loadGallery(item).catch((e) => console.warn('** Compare gallery error **', e))
  }
}

// Accounts saved before galleries were stored: load them as soon as the comparison opens,
// so the lightbox already has every image on the first click
function prefetchGalleries(slug) {
  const g = getGroup(slug)
  if (!g) return
  g.items.forEach((item) => {
    if ((item.gallery && item.gallery.length) || lav.galleryTried.has(item.id)) return
    lav.galleryTried.add(item.id)
    loadGallery(item).catch((e) => console.warn('** Compare gallery error **', e))
  })
}

// Resolves with the account's full-size image urls, stores them, and updates the lightbox if it is showing this account
function loadGallery(item) {
  const key = String(item.id)
  if (lav.galleryLoads[key]) return lav.galleryLoads[key]
  const p = (async () => {
    let acc = lav.accountCache[item.id]
    if (!acc || !acc.gallery) acc = await fetchAccount(item.url)
    const urls = galleryUrls(acc)
    if (urls.length) {
      item.gallery = urls
      saveState()
      if (lav.lb && lav.lb.id === key) {
        lav.lb.urls = urls
        showLightboxSlide(lav.lb.i)
      }
    }
    return urls
  })()
  lav.galleryLoads[key] = p
  // a failed or empty load can be retried (the next click on the image)
  p.then((urls) => urls.length || delete lav.galleryLoads[key], () => delete lav.galleryLoads[key])
  return p
}

function showLightboxSlide(i) {
  const lb = lav.lb
  if (!lb) return
  const n = lb.urls.length
  lb.i = ((i % n) + n) % n
  _$('.lav-lb__img', lb.el).src = lb.urls[lb.i]
  _$('.lav-lb__count', lb.el).textContent = `${lb.i + 1} / ${n}`
  lb.el.classList.toggle('is-single', n < 2)
  // warm up the neighbours so arrows feel instant
  ;[lb.i - 1, lb.i + 1].forEach((k) => {
    if (n > 1) new Image().src = lb.urls[((k % n) + n) % n]
  })
}

function stepLightbox(d) {
  if (lav.lb) showLightboxSlide(lav.lb.i + d)
}

function closeLightbox() {
  if (!lav.lb) return
  lav.lb.el.remove()
  document.body.style.overflow = lav.lb.bodyOverflow
  lav.lb = null
}

function closeMenus() {
  _$$('.lav-selwrap.is-open').forEach((w) => w.classList.remove('is-open'))
}

function refreshAll() {
  refreshButtons()
  updateBadge()
  if (popIsOpen()) renderPop()
  if (lav.viewSlug) renderView()
}

/* ===================== Comparison view ===================== */
function ensureView() {
  if (!lav.view) {
    lav.view = document.createElement('section')
    lav.view.className = 'lav-view'
    lav.view.addEventListener('scroll', onViewScroll, true)
  }
  // Must come right after #app (which may be mounted later than this script runs)
  const app = _$('#app')
  if (app) {
    if (lav.view.previousElementSibling !== app) app.insertAdjacentElement('afterend', lav.view)
  } else if (!lav.view.isConnected) {
    document.body.appendChild(lav.view)
  }
  return lav.view
}

function syncView() {
  const m = location.hash.match(HASH_RE)
  const slug = m && m[1].toLowerCase()
  if (slug && isScope(slug)) {
    if (lav.viewSlug !== slug || !document.body.classList.contains('lav-compare-open') || !lav.view?.isConnected) {
      openView(slug)
    } else {
      ensureView()
      updateOffsets()
      // the site's currency was switched while the comparison is open
      if (lav.viewCur !== currentCurrency()) renderView()
    }
  } else if (lav.viewSlug || document.body.classList.contains('lav-compare-open')) {
    closeView()
  }
}

function openView(slug) {
  if (!lav.viewSlug) {
    lav.savedScrollY = lav.pendingScroll != null ? lav.pendingScroll : window.scrollY
    lav.pendingScroll = null
  }
  lav.viewSlug = slug
  closePop()
  hideToast(0)
  ensureView()
  document.body.classList.add('lav-compare-open')
  if (lav.viewTracked !== slug) {
    lav.viewTracked = slug
    lav.seenSections = new Set()
    const n = getGroup(slug)?.items.length || 0
    pushDataLayer('exp_comparison_view', `${n} account${n === 1 ? '' : 's'}`, 'view', 'Comparison Page')
  }
  renderView()
  updateOffsets()
  window.scrollTo(0, 0)
}

function closeView() {
  lav.viewSlug = null
  lav.viewTracked = null
  lav.secObserver?.disconnect()
  document.body.classList.remove('lav-compare-open')
  if (lav.view) lav.view.innerHTML = ''
  window.scrollTo(0, lav.savedScrollY || 0)
}

function updateOffsets() {
  if (!lav.viewSlug || !lav.view) return
  const nav = _$('header > nav')
  let pt = 88
  let top = 0
  if (nav) {
    const r = nav.getBoundingClientRect()
    top = Math.max(0, r.bottom)
    pt = Math.round(getComputedStyle(nav).position === 'fixed' ? r.bottom : r.bottom + window.scrollY) + 24
  }
  lav.view.style.setProperty('--lav-pt', pt + 'px')
  lav.view.style.setProperty('--lav-top', Math.round(top) + 'px')
}

function isMobileView() {
  return window.matchMedia(MOBILE_VIEW_QUERY).matches
}

// ---- cell values ----
const isMissing = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)

function fmtNumber(n) {
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 })
}

// Returns { text, num?, icon? } or null when the account has no value
function cellValue(row, acc) {
  const d = acc.data || {}
  switch (row.type) {
    case 'price':
      return acc.price ? { text: acc.price, num: acc.priceNum, cur: acc.cur } : null
    case 'seller':
      return acc.seller && acc.seller.name ? { text: acc.seller.name } : null
    case 'rating': {
      const s = acc.seller || {}
      if (isMissing(s.rating)) return null
      return { text: s.ratings != null ? `${s.rating} (${fmtNumber(+s.ratings)})` : s.rating, icon: 'star-solid' }
    }
    case 'sales':
      return acc.seller && acc.seller.sales != null
        ? { text: fmtNumber(+acc.seller.sales), num: +acc.seller.sales }
        : null
    case 'warranty':
      return { text: '14 days', icon: 'shield' }
    case 'delivery': {
      if (!acc.delivery || isMissing(acc.delivery.text)) return null
      const instant = acc.delivery.seconds === 0 || /instant/i.test(acc.delivery.text)
      return { text: instant ? 'Instant' : 'Up to ' + acc.delivery.text, icon: instant ? 'bolt' : 'clock' }
    }
  }

  let v = d[row.field]
  if (isMissing(v) && row.type === 'count' && row.nullAsZero) v = 0
  if (isMissing(v)) return null
  switch (row.type) {
    case 'count': {
      const n = typeof v === 'number' ? v : Number(String(v).replace(/,/g, ''))
      if (!Number.isFinite(n)) return { text: String(v) }
      if (n === 0 && row.zeroMissing) return null
      return { text: (row.plain ? String(n) : fmtNumber(n)) + (row.suffix || ''), num: n }
    }
    case 'bool':
      return v === true || v === 'true' || v === 1
        ? { text: 'Yes', icon: 'ok' }
        : { text: 'No' }
    case 'list':
      return { text: [].concat(v).join(', ') }
    case 'link': {
      const n = Number(v)
      return Number.isFinite(n) && n > 0 ? { text: `View ${fmtNumber(n)} ${row.noun}`, href: acc.url } : null
    }
    case 'tag':
      // only the positive case is known from the data, a missing tag is not a "No"
      return [].concat(v).some((t) => String(t).toLowerCase() === row.tagName.toLowerCase()) ? { text: 'Yes', icon: 'ok' } : null
    case 'rank': {
      const div = d[row.divField]
      const unranked = /^unranked$/i.test(String(v))
      return { text: unranked || isMissing(div) ? String(v) : `${v} ${div}` }
    }
    default: {
      let text = String(v)
      if (/^[a-z]+(_[a-z]+)+$/.test(text)) {
        text = text.replace(/_/g, ' ')
        text = text.charAt(0).toUpperCase() + text.slice(1)
      }
      return { text }
    }
  }
}

// Indexes of the objectively better values; [] when there is no clear winner
function bestIndexes(row, vals) {
  if (!row.best) return []
  const nums = vals.map((v) => (v && Number.isFinite(v.num) ? v.num : null))
  const valid = nums.filter((n) => n !== null)
  if (valid.length < 2) return []
  if (row.type === 'price' && new Set(vals.filter(Boolean).map((v) => v.cur)).size > 1) return []
  const target = row.best === 'min' ? Math.min(...valid) : Math.max(...valid)
  if (valid.every((n) => n === target)) return []
  return nums.reduce((acc, n, i) => (n === target ? acc.concat(i) : acc), [])
}

function renderVal(v, isBest) {
  if (!v) return '<span class="lav-val lav-val--na">Not specified</span>'
  const icon =
    v.icon === 'ok'
      ? `<span class="lav-ok">${getSvg('check-circle')}</span>`
      : v.icon === 'star-solid'
        ? `<span class="lav-star">${getSvg('star-solid')}</span>`
      : v.icon
        ? getSvg(v.icon)
        : ''
  const text = v.href ? `<a class="lav-vlink" href="${esc(v.href)}">${esc(v.text)}</a>` : esc(v.text)
  return `<span class="lav-val${isBest ? ' is-best' : ''}">${icon}<span>${text}</span></span>`
}

function buildSections(slug, items) {
  const cfg = GAMES[slug]
  const out = []
  SECTIONS.forEach((sec) => {
    let rows = sec.id === 'seller' ? SELLER_ROWS : cfg[sec.id] || []
    if (sec.id === 'key') rows = [PRICE_ROW, ...rows]

    const built = []
    rows.forEach((row) => {
      const vals = items.map((a) => cellValue(row, a))
      if (vals.every((v) => !v)) return // no data on the site for any account
      const same = new Set(vals.map((v) => (v ? v.text : '\u0000'))).size === 1
      if (lav.diffOnly && items.length > 1 && same) return
      built.push({ row, vals, best: bestIndexes(row, vals) })
    })
    if (built.length) out.push({ sec, rows: built })
  })
  return out
}

function cardHtml(a, slug, compact) {
  const price = `<span class="lav-price"><b>${esc(a.price)}</b>${a.curCode ? `<i>${esc(a.curCode)}</i>` : ''}</span>`
  const s = a.seller || {}
  const ratingLine = s.rating ? `<span><span class="lav-star">${getSvg('star-solid')}</span> ${esc(s.rating)}${s.ratings != null ? ` (${fmtNumber(+s.ratings)})` : ''}</span>` : ''
  return /* html */ `
    <div class="lav-card${compact ? ' lav-card--compact' : ''}" data-id="${esc(a.id)}">
      <div class="lav-card__media" data-lav="zoom" data-id="${esc(a.id)}">
        <img src="${esc(a.img)}" alt="" loading="lazy">
        <button type="button" class="lav-x" data-lav="remove" data-id="${esc(a.id)}" aria-label="Remove account">${getSvg('x')}</button>
      </div>
      <div class="lav-cinfo">
        ${compact ? `<span class="lav-ctitle">${esc(a.title)}</span>` : ''}
        <a class="lav-card__title" href="${esc(a.url)}" title="${esc(a.title)}">${esc(a.title)}</a>
        ${compact ? '' : `<div class="lav-card__seller"><span>${esc(s.name)}</span>${ratingLine}</div>`}
        <div class="lav-card__buy">
          ${price}
          <a class="lav-buy-btn" href="/checkout/accounts/${esc(a.id)}">Buy Now</a>
        </div>
      </div>
    </div>`
}

function cardsRow(items, slug, compact) {
  const slots = items.map(
    (a) => `<div class="lav-cardslot">${cardHtml(a, slug, compact)}</div>`
  )
  if (items.length < MAX_ITEMS) {
    slots.push(
      `<div class="lav-cardslot"><a class="lav-addslot" href="/${esc(slug)}/accounts">${getSvg('plus')}<b>Add account</b><span>Up to ${MAX_ITEMS} accounts</span></a></div>`
    )
  }
  return `<div class="lav-cards"${compact ? '' : ' data-lav-scroll="cards"'}><div class="lav-spacer"></div>${slots.join('')}</div>`
}

function renderView() {
  const view = ensureView()
  const slug = lav.viewSlug
  if (!slug) return
  const cfg = GAMES[slug]
  const g = getGroup(slug)
  const items = g ? g.items.map(withCurrentPrice) : []
  const n = items.length
  lav.viewCur = currentCurrency()

  // keep horizontal position over re-renders
  const prevTable = _$('[data-lav-scroll="table"]', view)
  const prevLeft = prevTable ? prevTable.scrollLeft : 0

  const games = groupsList()
  if (!games.some((x) => x.slug === slug)) games.unshift({ slug, items: [] })

  const sections = n ? buildSections(slug, items) : []
  const cols = n + (n < MAX_ITEMS ? 1 : 0)

  const controls = /* html */ `
    <div class="lav-controls">
      <div class="lav-sels">
        <div class="lav-selwrap">
          <button type="button" class="lav-select" data-lav="menu" aria-haspopup="listbox">
            <img class="lav-select__logo" src="${gameLogo(esc(slug))}" alt=""><b>${esc(cfg.name)}</b>${getSvg('chevron', 'lav-chev')}
          </button>
          <div class="lav-menu" role="listbox">${games
            .map(
              (x) => `<button type="button" class="lav-menu__item${x.slug === slug ? ' is-current' : ''}" data-lav="game" data-slug="${esc(x.slug)}">
                <img src="${gameLogo(esc(x.slug))}" alt=""><span>${esc(GAMES[x.slug].name)}</span><span class="lav-chip lav-chip--n">${x.items.length}</span></button>`
            )
            .join('')}</div>
        </div>
        ${
          '' /* "Accounts (N)" product-type selector: hidden on request, kept for when more product types are compared
        <div class="lav-selwrap">
          <button type="button" class="lav-select" data-lav="menu" aria-haspopup="listbox">
            ${getSvg('helmet')}<span>Accounts (${n})</span>${getSvg('chevron', 'lav-chev')}
          </button>
          <div class="lav-menu" role="listbox"><button type="button" class="lav-menu__item is-current" data-lav="menu">${getSvg('helmet')}<span>Accounts (${n})</span></button></div>
        </div>
        */
        }
        ${n < MAX_ITEMS ? `<a class="lav-plus" href="/${esc(slug)}/accounts" aria-label="Add account">${getSvg('plus')}</a>` : ''}
      </div>
      ${
        n
          ? `<div class="lav-actions">
        <button type="button" class="lav-toggle" data-lav="diff" role="switch" aria-checked="${lav.diffOnly}"><span>Show differences only</span><span class="lav-switch"></span></button>
        <button type="button" class="lav-clear" data-lav="clear">Clear all</button>
      </div>`
          : ''
      }
    </div>`

  let body = ''
  if (!n) {
    body = /* html */ `
      <div class="lav-empty">
        ${getSvg('scale')}
        <b>No accounts to compare yet</b>
        <p>Add up to ${MAX_ITEMS} ${esc(cfg.name)} accounts to compare prices, contents and seller details side by side.</p>
        <a class="lav-pill" href="/${esc(slug)}/accounts">Browse accounts ${getSvg('arrow')}</a>
      </div>`
  } else {
    const dots = Math.max(cols - 1, 0)
    body = /* html */ `
      ${cardsRow(items, slug, false)}
      <div class="lav-dots">${dots > 1 ? Array.from({ length: dots }, (_, i) => `<span class="${i === 0 ? 'is-on' : ''}" data-lav="dot" data-i="${i}"></span>`).join('') : ''}</div>
      <div class="lav-tablewrap" data-lav-scroll="table"><div class="lav-table" style="--m:${cols}">${
        sections.length
          ? sections
              .map(
                ({ sec, rows }, secIdx) => /* html */ `
        <div class="lav-sec" data-sec="${sec.id}">
          <div class="lav-row lav-row--head"><div class="lav-lbl">${getSvg(sec.icon)}<span>${esc(sec.title)}</span></div>${
            // mobile only (Figma): account thumbnails in the first section heading, one per column
            secIdx === 0 ? items.map((a) => `<div class="lav-hthumb" data-lav="zoom" data-id="${esc(a.id)}"><img src="${esc(a.img)}" alt="" loading="lazy"></div>`).join('') : ''
          }</div>
          ${rows
            .map(({ row, vals, best }, idx) => {
              // one filler cell under the "Add account" slot, so the table has as many columns as the cards row
              const empties = n < MAX_ITEMS ? '<div class="lav-cell lav-cell--empty">—</div>' : ''
              return `<div class="lav-row${idx % 2 ? ' is-alt' : ''}"><div class="lav-lbl"><span>${esc(row.label)}</span></div>${vals
                .map((v, i) => `<div class="lav-cell">${renderVal(v, best.includes(i))}</div>`)
                .join('')}${empties}</div>`
            })
            .join('')}
        </div>`
              )
              .join('')
          : '<div class="lav-note">All attributes are identical across the selected accounts.</div>'
      }</div></div>`
  }

  view.style.setProperty('--m', cols)
  view.innerHTML = /* html */ `
    <div class="lav-wrap">
      <div class="lav-head">
        ${getSvg('scale', 'lav-head__icon')}
        <div><h1>Compare ${esc(cfg.name)} Accounts</h1><p>Compare up to ${MAX_ITEMS} accounts and choose the best option for you.</p></div>
      </div>
      ${controls}
      ${body}
    </div>
    ${n ? `<div class="lav-compact" style="--m:${cols}"><div class="lav-wrap">${cardsRow(items, slug, true).replace('class="lav-cards"', 'class="lav-cards" data-lav-scroll="compact"')}</div></div>` : ''}`

  const table = _$('[data-lav-scroll="table"]', view)
  if (table && prevLeft) table.scrollLeft = prevLeft
  updateOffsets()
  onWindowScroll()
  trackSections()
  prefetchGalleries(slug)
}

// ---- scroll behaviour ----
let scrollTicking = false
function onWindowScroll() {
  if (!lav.viewSlug || scrollTicking) return
  scrollTicking = true
  requestAnimationFrame(() => {
    scrollTicking = false
    if (!lav.viewSlug || !lav.view) return
    updateOffsets()
    const cards = _$('.lav-cards[data-lav-scroll="cards"]', lav.view)
    const compact = _$('.lav-compact', lav.view)
    if (!cards || !compact) return
    const top = parseFloat(lav.view.style.getPropertyValue('--lav-top')) || 0
    compact.classList.toggle('is-on', cards.getBoundingClientRect().bottom < top + 4)
  })
}

// Mobile: cards carousel, table and compact header scroll together
function onViewScroll(e) {
  const src = e.target
  if (!(src instanceof HTMLElement) || !src.dataset.lavScroll || !isMobileView()) return
  // The element the user is scrolling owns the position; scroll events caused by our own syncing are ignored
  if (lav.syncSrc && lav.syncSrc !== src && Date.now() - lav.syncTs < 200) return
  lav.syncSrc = src
  lav.syncTs = Date.now()
  const max = src.scrollWidth - src.clientWidth
  const p = max > 0 ? src.scrollLeft / max : 0
  _$$('[data-lav-scroll]', lav.view).forEach((other) => {
    if (other === src) return
    const want = p * (other.scrollWidth - other.clientWidth)
    if (Math.abs(other.scrollLeft - want) > 1.5) other.scrollLeft = want
  })
  const dots = _$$('.lav-dots span', lav.view)
  const active = Math.round(p * (dots.length - 1))
  dots.forEach((d, i) => d.classList.toggle('is-on', i === active))
}

function scrollToDot(i) {
  const table = _$('[data-lav-scroll="table"]', lav.view)
  const dots = _$$('.lav-dots span', lav.view).length
  if (!table || dots < 2) return
  const max = table.scrollWidth - table.clientWidth
  table.scrollTo({ left: (max * i) / (dots - 1), behavior: 'smooth' })
}

// *** Utils *** //
// *** HELPERS *** //

// Waiting for loading by condition
async function waitFor(condition, cb = false, customConfig = {}) {
  const config = {
    ms: 500, // repeat each 0.5 second if condition is false
    limit: 10, // limit in second seconds

    ...customConfig
  }

  if (typeof condition === 'function') {
    if (condition()) {
      if (typeof cb === 'function') cb()
      return
    }

    return new Promise((resolve) => {
      let limit = config.limit * 1000
      const interval = setInterval(function () {
        if (condition() || limit <= 0) {
          clearInterval(interval)
          if (limit > 0 && typeof cb === 'function') cb()
          resolve()
        }
        limit -= config.ms
      }, config.ms)
    })
  }

  if (condition.startsWith('.') || condition.startsWith('#')) {
    if (_$(condition)) {
      if (typeof cb === 'function') cb(_$(condition))
      return
    }

    return new Promise((resolve) => {
      const observer = new MutationObserver((mutations, observer) => {
        if (_$(condition)) {
          if (typeof cb === 'function') cb(_$(condition))
          observer.disconnect()
          resolve()
        }
      })

      observer.observe(document, { childList: true, subtree: true })
    })
  }
}

// Mutation Observer
function initMutation(observeEl = document.body, cbAdded, cbRemoved) {
  const el = typeof observeEl === 'string' ? _$(observeEl) : observeEl

  if (!el) return

  let observer = new MutationObserver((mutations, observer) => {
    for (let mutation of mutations) {
      if (typeof cbAdded === 'function') {
        for (let node of mutation.addedNodes) {
          if (!(node instanceof HTMLElement)) continue
          cbAdded(node, observer)
        }
      }

      if (typeof cbRemoved === 'function') {
        for (let node of mutation.removedNodes) {
          if (!(node instanceof HTMLElement)) continue
          cbRemoved(node, observer)
        }
      }
    }
  })

  observer.observe(el, { childList: true, subtree: true })

  return observer
}

// Shordcode for selectors
function _$(selector, context = document) {
  return context.querySelector(selector)
}
function _$$(selector, context = document, toSimpleArray = false) {
  const arr = context.querySelectorAll(selector)

  return toSimpleArray ? Array.from(arr) : arr
}

// GA 4 events
function pushDataLayer(name = '', desc = '', type = '', loc = '') {
  window.dataLayer = window.dataLayer || []

  try {
    const event = {
      event: 'event-to-ga4',
      event_name: name,
      event_desc: desc,
      event_type: type,
      event_loc: loc
    }

    console.debug('** GA4 Event **', event)

    if (!config.debug) {
      dataLayer.push(event)
    }
  } catch (e) {
    console.log('** GA4 Error **', e)
  }
}

// *** Exp BG process *** //

//Clarity
if (
  !config.debug &&
  Array.isArray(config.clarity) &&
  config.clarity.length === 3
) {
  waitFor(
    () => typeof clarity == 'function',
    () => {
      if (isActiveLocale()) clarity(...config.clarity)
    }
  )
}

// Svg objects (24x24 viewBox, stroke icons)
function getSvg(name, cls = '') {
  const stroke = (inner) =>
    `<svg class="lav-ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`
  const solid = (inner) =>
    `<svg class="lav-ico ${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${inner}</svg>`

  const raw = (viewBox, inner) =>
    `<svg class="lav-ico ${cls}" viewBox="${viewBox}" fill="none" aria-hidden="true">${inner}</svg>`

  const svgObj = {
    // Shapes below marked "Figma" are the exact paths exported from the design
    scale: raw(
      '0 0 21 21',
      '<path d="M6.125 17.5001H14.875" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.25 5.25L10.5 4.375L15.75 5.25" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.5 2.625V17.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.875 10.5L5.25 5.25L2.625 10.5C2.625 11.1962 2.90156 11.8639 3.39384 12.3562C3.88613 12.8484 4.55381 13.125 5.25 13.125C5.94619 13.125 6.61387 12.8484 7.10616 12.3562C7.59844 11.8639 7.875 11.1962 7.875 10.5Z" fill="currentColor"/><path d="M18.375 10.5L15.75 5.25L13.125 10.5C13.125 11.1962 13.4016 11.8639 13.8938 12.3562C14.3861 12.8484 15.0538 13.125 15.75 13.125C16.4462 13.125 17.1139 12.8484 17.6062 12.3562C18.0984 11.8639 18.375 11.1962 18.375 10.5Z" fill="currentColor"/>'
    ), // Figma
    'toast-check': raw(
      '0 0 15 15',
      '<path d="M2.99999 8.33301L6.33332 11.6663L13 4.99967" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'
    ), // Figma
    'toast-arrow': raw(
      '0 0 12.9189 11.6',
      '<path d="M0.8 5.8H11.8M6.91111 10.8L11.8 5.8L6.91111 0.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'
    ), // Figma
    'close-thin': raw(
      '0 0 11.7071 11.7071',
      '<path d="M0.353553 0.353553L5.85355 5.85355M5.85355 5.85355L11.3536 11.3536M5.85355 5.85355L11.3536 0.353553M5.85355 5.85355L0.353553 11.3536" stroke="currentColor"/>'
    ), // Figma
    chat: raw(
      '0 0 16.2361 16.9412',
      '<path d="M8.94198 4.94118H13.3185C15.2635 4.94118 16.2361 5.88235 16.2361 7.76471V12C16.2361 13.6471 15.2635 14.4706 13.3185 14.4706V16.9412L10.0361 14.4706H8.57727C6.38904 14.4706 5.29492 13.6471 5.29492 12V11.2941H7.84786C10.2792 11.2941 11.4949 10.1176 11.4949 7.76471V4.94118H8.94198Z" fill="currentColor"/><path d="M2.11765 0H8.11765C9.76471 0 10.5882 0.823529 10.5882 2.47059V7.41177C10.5882 9.05882 9.76471 9.88235 8.11765 9.88235H5.64706L2.82353 12.3529V9.88235H2.11765C0.705882 9.88235 0 9.17647 0 7.76471V2.47059C0 0.823529 0.705882 0 2.11765 0Z" fill="#797B81"/>'
    ), // Figma
    helmet: raw(
      '0 0 20 18.5185',
      '<path d="M11.1048 5.94259V1.24386C11.1279 0.921399 11.2661 0.679552 11.5194 0.518321C11.7958 0.380123 12.0837 0.380123 12.3832 0.518321L17.3583 3.55868C17.6808 3.78901 17.7959 4.11147 17.7038 4.52606C17.0589 6.59903 16.7018 8.72958 16.6328 10.9177C16.6097 11.9081 16.3218 12.8064 15.769 13.6126C15.1932 14.4187 14.5022 15.1443 13.696 15.7892C12.8899 16.4341 12.1068 16.9869 11.3467 17.4476C11.3006 17.4706 11.2545 17.5051 11.2085 17.5512C11.1855 17.5512 11.1624 17.5627 11.1394 17.5858C10.7709 17.8622 10.3908 18.0349 9.99925 18.104C9.60769 18.0349 9.22765 17.8622 8.85912 17.5858C8.83609 17.5627 8.81305 17.5512 8.79002 17.5512C8.74395 17.5051 8.69789 17.4706 8.65182 17.4476C7.89173 16.9869 7.10861 16.4341 6.30246 15.7892C5.4963 15.1443 4.80531 14.4187 4.22949 13.6126C3.6767 12.8064 3.38879 11.9081 3.36575 10.9177C3.29665 8.72958 2.93964 6.59903 2.29472 4.52606C2.20259 4.1345 2.32927 3.81204 2.67476 3.55868L7.64989 0.518321C7.92628 0.380123 8.20268 0.380123 8.47907 0.518321C8.73244 0.679552 8.87064 0.921399 8.89367 1.24386V7.87736V8.84475C8.87064 9.12114 8.74395 9.30541 8.51362 9.39754L6.02606 10.2267C5.74967 10.3189 5.59995 10.5146 5.57692 10.8141C5.62299 11.2056 5.8418 11.4244 6.23336 11.4705H13.7997C14.1913 11.4244 14.3986 11.2056 14.4216 10.8141C14.3986 10.5146 14.2488 10.3189 13.9724 10.2267L11.4849 9.39754C11.2545 9.30541 11.1279 9.12114 11.1048 8.84475V5.94259Z" fill="currentColor"/><path d="M0.0488281 10.2958C0.0488281 9.99633 0.152477 9.75449 0.359773 9.57022C0.544037 9.36293 0.785883 9.25928 1.08531 9.25928H1.18896C1.48839 9.25928 1.74175 9.36293 1.94905 9.57022C2.15635 9.75449 2.27151 9.99633 2.29454 10.2958L2.81279 17.5166C2.81279 17.8391 2.65155 18.0348 2.32909 18.1039C2.02966 18.127 1.82237 17.9888 1.7072 17.6894L0.0833776 10.5376C0.0603446 10.4685 0.0488281 10.3879 0.0488281 10.2958ZM17.1854 17.5166L17.7036 10.2958C17.7266 9.99633 17.8418 9.75449 18.0491 9.57022C18.2564 9.36293 18.5098 9.25928 18.8092 9.25928H18.9128C19.2123 9.25928 19.4541 9.36293 19.6384 9.57022C19.8457 9.77752 19.9493 10.0194 19.9493 10.2958C19.9493 10.3879 19.9378 10.4685 19.9148 10.5376L18.2909 17.6894C18.1758 17.9888 17.9685 18.127 17.6691 18.1039C17.3466 18.0348 17.1854 17.8391 17.1854 17.5166Z" fill="currentColor" opacity=".4"/>'
    ), // Figma
    check: stroke('<path d="M20 6 9 17l-5-5"/>'),
    'check-circle': solid(
      '<path fill-rule="evenodd" d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm4.7-12.3a1 1 0 0 0-1.4-1.4L10.5 13.1 8.7 11.3a1 1 0 0 0-1.4 1.4l2.5 2.5a1 1 0 0 0 1.4 0l5.5-5.5Z" clip-rule="evenodd"/>'
    ),
    x: stroke('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),
    plus: stroke('<path d="M5 12h14"/><path d="M12 5v14"/>'),
    chevron: stroke('<path d="m6 9 6 6 6-6"/>'),
    arrow: stroke('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>'),
    bolt: raw('0 0 18 18', '<path d="M12.9179 2.39398C13.1022 1.96587 12.9648 1.46589 12.5867 1.1909C12.2087 0.915911 11.6932 0.94091 11.3401 1.24715L3.34185 8.2469C3.02941 8.52189 2.91694 8.9625 3.06378 9.34999C3.21062 9.73747 3.58554 9.99996 4.00108 9.99996H7.4847L5.0821 15.606C4.89776 16.0341 5.03523 16.5341 5.41327 16.8091C5.79132 17.0841 6.30683 17.0591 6.65988 16.7529L14.6582 9.7531C14.9706 9.47811 15.0831 9.0375 14.9362 8.65001C14.7894 8.26253 14.4176 8.00316 13.9989 8.00316H10.5153L12.9179 2.39398Z" fill="currentColor"/>'), // Figma
    clock: stroke('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'),
    star: stroke(
      '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>'
    ),
    'star-solid': solid(
      '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>'
    ),
    shield: raw('0 0 22 22', '<path d="M11.612 1.22222C11.7877 1.22222 11.9634 1.25823 12.1238 1.32663L19.3158 4.20337C20.1561 4.53821 20.7824 5.3195 20.7786 6.26281C20.7595 9.83442 19.2012 16.3692 12.6203 19.3395C11.9825 19.6276 11.2415 19.6276 10.6036 19.3395C4.02276 16.3692 2.46443 9.83442 2.44533 6.26281C2.44151 5.3195 3.0679 4.53821 3.90817 4.20337L11.104 1.32663C11.2606 1.25823 11.4363 1.22222 11.612 1.22222ZM11.612 3.6273V17.2369C16.8828 14.8318 18.2998 9.50679 18.3342 6.31321L11.612 3.6273Z" fill="currentColor"/>'), // Figma
    layers: raw('0 0 22 22', '<path d="M10.1738 2.18174C10.6977 1.93916 11.3023 1.93916 11.8262 2.18174L19.5113 5.73252C19.8102 5.86963 20 6.16846 20 6.49893C20 6.82939 19.8102 7.12822 19.5113 7.26533L11.8262 10.8161C11.3023 11.0587 10.6977 11.0587 10.1738 10.8161L2.48867 7.26533C2.18984 7.12471 2 6.82588 2 6.49893C2 6.17197 2.18984 5.86963 2.48867 5.73252L10.1738 2.18174ZM17.641 9.36768L19.5113 10.2325C19.8102 10.3696 20 10.6685 20 10.9989C20 11.3294 19.8102 11.6282 19.5113 11.7653L11.8262 15.3161C11.3023 15.5587 10.6977 15.5587 10.1738 15.3161L2.48867 11.7653C2.18984 11.6247 2 11.3259 2 10.9989C2 10.672 2.18984 10.3696 2.48867 10.2325L4.35898 9.36768L9.70273 11.8356C10.5254 12.2153 11.4746 12.2153 12.2973 11.8356L17.641 9.36768ZM12.2973 16.3356L17.641 13.8677L19.5113 14.7325C19.8102 14.8696 20 15.1685 20 15.4989C20 15.8294 19.8102 16.1282 19.5113 16.2653L11.8262 19.8161C11.3023 20.0587 10.6977 20.0587 10.1738 19.8161L2.48867 16.2653C2.18984 16.1247 2 15.8259 2 15.4989C2 15.172 2.18984 14.8696 2.48867 14.7325L4.35898 13.8677L9.70273 16.3356C10.5254 16.7153 11.4746 16.7153 12.2973 16.3356Z" fill="currentColor"/>'), // Figma
    monitor: stroke('<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>'),
    info: stroke('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'),
  }

  return svgObj[name]
}
