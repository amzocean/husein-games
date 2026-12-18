// engine.js — Board generation and game logic for Fatema Tiles

const ROWS = 5;
const COLS = 5;
const TILE_COUNT = ROWS * COLS; // 25
const ACTIVE_TILES = 24;        // center tile is decorative
const CENTER_INDEX = 12;         // position [2,2] in 5x5 grid

// ── Theme Definitions ──
// Each theme: palette (bg 3, ring 4, shape 3, accent 3), bgPatterns 5, ringStyles 3, shapeNames 4, accentShapes 4
// Pool math: ring 4×3=12, shape 4×3=12, accent 4×3=12 (bg is board-level only, not matchable)

const ARCHIVED_THEMES = [
  {
    name: 'Auckland: A Chapter of You', emoji: '🥝',
    style: 'cute-light',
    showThemeName: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#C8E8AF', '#BCE7EE', '#FFDCBD'],
      ring:   ['#9C124E', '#075B35', '#1646B0', '#684000'],
      shape:  ['#9C124E', '#075B35', '#1646B0'],
      accent: ['#9C124E', '#1646B0', '#684000'],
    },
    bgPatterns:   ['auckland-harbour-currents', 'auckland-notebook-rules', 'auckland-volcanic-contours', 'auckland-fern-veins', 'auckland-sail-stitches'],
    ringStyles:   ['auckland-fern-fronds', 'auckland-study-pages', 'auckland-harbour-sails'],
    shapeNames:   ['auckland-kiwi', 'auckland-sky-tower', 'auckland-study-books', 'auckland-sailboat'],
    accentShapes: ['auckland-pencil', 'auckland-shell', 'auckland-bookmark', 'auckland-fern-tip'],
    boardBg:      { pattern: 'auckland-harbour-currents', color: '#075B35' },
  },
  {
    name: 'Seattle: My Side of the Map', emoji: '🌧️',
    showThemeName: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#BFD9FF', '#FFD5F8', '#FFF0B8'],
      ring:   ['#A40B42', '#035020', '#1646B0', '#614000'],
      shape:  ['#A40B42', '#035020', '#1646B0'],
      accent: ['#A40B42', '#1646B0', '#614000'],
    },
    bgPatterns:   ['seattle-slanting-rain', 'seattle-ferry-wakes', 'seattle-flight-trails', 'seattle-pier-planks', 'seattle-cloud-bands'],
    ringStyles:   ['seattle-needle-supports', 'seattle-pier-railings', 'seattle-umbrella-canopy'],
    shapeNames:   ['seattle-space-needle', 'seattle-ferry', 'seattle-umbrella', 'seattle-seaplane'],
    accentShapes: ['seattle-raindrop', 'seattle-boarding-pass', 'seattle-pine', 'seattle-mooring-cleat'],
    boardBg:      { pattern: 'seattle-slanting-rain', color: '#1646B0' },
  },
  {
    name: 'Mumbai: Your Side of the Map', emoji: '🌆',
    showThemeName: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#FFE0A0', '#C6E8D7', '#FBD4DE'],
      ring:   ['#9D164D', '#00513D', '#4334A8', '#6B4100'],
      shape:  ['#9D164D', '#00513D', '#4334A8'],
      accent: ['#9D164D', '#4334A8', '#6B4100'],
    },
    bgPatterns:   ['mumbai-seafront-breeze', 'mumbai-rail-routes', 'mumbai-paving-joints', 'mumbai-snack-paper', 'mumbai-monsoon-streaks'],
    ringStyles:   ['mumbai-gateway-arch', 'mumbai-train-handles', 'mumbai-seafront-parapet'],
    shapeNames:   ['mumbai-gateway', 'mumbai-local-train', 'mumbai-rickshaw', 'mumbai-vada-pav'],
    accentShapes: ['mumbai-train-ticket', 'mumbai-snack-plate', 'mumbai-direction-arrow', 'mumbai-seagull'],
    boardBg:      { pattern: 'mumbai-seafront-breeze', color: '#9D164D' },
  },
  {
    name: 'UK: Remember Us Here?', emoji: '🇬🇧',
    showThemeName: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#FFCCBF', '#C9DDF4', '#FFF0AC'],
      ring:   ['#9C1420', '#075B25', '#1646B0', '#604000'],
      shape:  ['#9C1420', '#075B25', '#1646B0'],
      accent: ['#9C1420', '#1646B0', '#604000'],
    },
    bgPatterns:   ['london-thames-flow', 'london-bus-route', 'london-stone-courses', 'london-clock-ticks', 'london-shop-awning'],
    ringStyles:   ['london-eye-arc', 'london-bridge-spans', 'london-shopfront'],
    shapeNames:   ['london-tour-bus', 'london-big-ben', 'london-harrods', 'london-london-bridge'],
    accentShapes: ['london-tour-ticket', 'london-shopping-bag', 'london-eye-capsule', 'london-clock-hands'],
    boardBg:      { pattern: 'london-thames-flow', color: '#1646B0' },
  },
  {
    name: 'Egypt: You, Me & Ancient Wonders', emoji: '🇪🇬',
    showThemeName: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#F6D69F', '#BFE5E4', '#FFD0D9'],
      ring:   ['#A40B42', '#035020', '#1646B0', '#614000'],
      shape:  ['#A40B42', '#035020', '#1646B0'],
      accent: ['#A40B42', '#1646B0', '#614000'],
    },
    bgPatterns:   ['egypt-nile-currents', 'egypt-sand-ridges', 'egypt-limestone-joints', 'egypt-courtyard-paving', 'egypt-museum-linen'],
    ringStyles:   ['egypt-zarih-lattice', 'egypt-anwar-arcade', 'egypt-museum-colonnade'],
    shapeNames:   ['egypt-pyramids', 'egypt-museum', 'egypt-river-boat', 'egypt-al-jami-anwar'],
    accentShapes: ['egypt-papyrus', 'egypt-museum-label', 'egypt-boat-pennant', 'egypt-arch-niche'],
    boardBg:      { pattern: 'egypt-nile-currents', color: '#614000' },
  },
  {
    name: 'Coffee & Quiet Mornings', emoji: '☕',
    style: 'cute-light',
    palette: {
      bg:     ['#D4915E', '#FFD966', '#A8C95F'],
      ring:   ['#C4741A', '#4FA35A', '#7C5BA8', '#DA3D52'],
      shape:  ['#D4691A', '#4FA35A', '#7C5BA8'],
      accent: ['#E8A836', '#2FA8A8', '#DA3D52'],
    },
    bgPatterns:   ['coffee-steam-wisps', 'coffee-bean-scatter', 'coffee-table-grain', 'coffee-sunrise-bands', 'coffee-shared-table-edge'],
    ringStyles:   ['coffee-cup-rim-frame', 'coffee-bead-border', 'coffee-table-corner-arch'],
    shapeNames:   ['coffee-paired-mugs', 'coffee-heart-steam', 'coffee-bean-heart', 'coffee-breakfast-for-two'],
    accentShapes: ['coffee-mini-beans', 'coffee-steam-curls', 'coffee-spoon-kisses', 'coffee-saucer-dots'],
    boardBg:      { pattern: 'coffee-steam-wisps', color: '#D4915E' },
  },
  {
    name: 'Moonlit Garden Path', emoji: '🌙',
    style: 'cute-light',
    palette: {
      bg:     ['#5A6BB8', '#D8D0E8', '#E8B0D0'],
      ring:   ['#1A9BC8', '#7C5BA8', '#FF4A6A', '#FFD43B'],
      shape:  ['#2A9FE8', '#FF3D5A', '#FFD63B'],
      accent: ['#1A9BC8', '#7C5BA8', '#FFD63B'],
    },
    bgPatterns:   ['moonlit-lantern-glow', 'moonlit-garden-arch', 'moonlit-vine-trails', 'moonlit-starlit-path', 'moonlit-moonflower-lattice'],
    ringStyles:   ['moonlit-arch-frame', 'moonlit-lantern-border', 'moonlit-vine-oval'],
    shapeNames:   ['moonlit-crescent-path', 'moonlit-garden-lantern', 'moonlit-moonflower-stem', 'moonlit-intertwined-vines'],
    accentShapes: ['moonlit-mini-lanterns', 'moonlit-small-stars', 'moonlit-flower-bursts', 'moonlit-vine-curls'],
    boardBg:      { pattern: 'moonlit-lantern-glow', color: '#5A6BB8' },
  },
  {
    name: 'Pressed Flowers & Letters', emoji: '💌',
    style: 'cute-light',
    palette: {
      bg:     ['#E8A8B8', '#E8D8A8', '#B8C890'],
      ring:   ['#A8D428', '#2A9BA8', '#7C5BA8', '#C85A5A'],
      shape:  ['#D4A838', '#2A9BA8', '#7C5BA8'],
      accent: ['#D4841A', '#4FA8A8', '#C85A7A'],
    },
    bgPatterns:   ['flowers-letter-lines', 'flowers-pressed-stems', 'flowers-ribbon-diagonals', 'flowers-seal-imprints', 'flowers-paper-grain'],
    ringStyles:   ['flowers-envelope-frame', 'flowers-ribbon-wrap-border', 'flowers-seal-medallion-arch'],
    shapeNames:   ['flowers-open-letter', 'flowers-pressed-bouquet', 'flowers-wax-seal-heart', 'flowers-ribbon-keepsake'],
    accentShapes: ['flowers-petal-sprigs', 'flowers-ribbon-ties', 'flowers-seal-dots', 'flowers-leaf-pairs'],
    boardBg:      { pattern: 'flowers-letter-lines', color: '#E8A8B8' },
  },
  {
    name: 'Velvet & Whispered Words', emoji: '🎀',
    style: 'cute-light',
    palette: {
      bg:     ['#D8A8C8', '#E8D8D0', '#A8D4BC'],
      ring:   ['#C85A98', '#4A7EC4', '#D4B836', '#5AB836'],
      shape:  ['#E85A5A', '#7C5BA8', '#2A9BA8'],
      accent: ['#DA5A7A', '#4FA35A', '#2A9BA8'],
    },
    bgPatterns:   ['velvet-plush-folds', 'velvet-pearl-scatter', 'velvet-ribbon-drape', 'velvet-whisper-lines', 'velvet-knot-lattice'],
    ringStyles:   ['velvet-locket-frame', 'velvet-bow-border', 'velvet-pearl-oval'],
    shapeNames:   ['velvet-heart-locket', 'velvet-ribbon-bow', 'velvet-pearl-knot', 'velvet-whisper-heart'],
    accentShapes: ['velvet-pearls', 'velvet-mini-bows', 'velvet-soft-knots', 'velvet-locket-sparks'],
    boardBg:      { pattern: 'velvet-plush-folds', color: '#D8A8C8' },
  },
  {
    name: 'Constellation of You', emoji: '⭐',
    style: 'cute-light',
    palette: {
      bg:     ['#6A7AC4', '#9AAAE8', '#C4B89A'],
      ring:   ['#E85A5A', '#2A9BA8', '#D4B836', '#4FA35A'],
      shape:  ['#4A7EC4', '#D4881A', '#9AD4A8'],
      accent: ['#C85A98', '#DA881A', '#4FA35A'],
    },
    bgPatterns:   ['constellation-starfield', 'constellation-comet-arcs', 'constellation-cluster-links', 'constellation-night-bands', 'constellation-golden-dust'],
    ringStyles:   ['constellation-star-link-frame', 'constellation-comet-border', 'constellation-orbit-oval'],
    shapeNames:   ['constellation-heart-map', 'constellation-shooting-star', 'constellation-cluster-heart', 'constellation-moon-medallion'],
    accentShapes: ['constellation-mini-stars', 'constellation-comet-tails', 'constellation-spark-crosses', 'constellation-link-dots'],
    boardBg:      { pattern: 'constellation-starfield', color: '#6A7AC4' },
  },
  {
    name: 'Roses & Ribbons', emoji: '🌹',
    style: 'cute-light',
    palette: {
      bg:     ['#E85A8A', '#E8C8C8', '#C8E8C8'],
      ring:   ['#C85A7A', '#4A7EC4', '#9AD4A8', '#D4881A'],
      shape:  ['#E85A5A', '#7C5BA8', '#4FA35A'],
      accent: ['#DA5A8A', '#2A9BA8', '#D4B836'],
    },
    bgPatterns:   ['roses-trailing-stems', 'roses-petal-rain', 'roses-silk-stripes', 'roses-garden-trellis', 'roses-perfume-mist'],
    ringStyles:   ['roses-vine-frame', 'roses-bow-corner-border', 'roses-arching-bloom'],
    shapeNames:   ['roses-paired-blooms', 'roses-bouquet-bow', 'roses-heart-petals', 'roses-stem-love-knot'],
    accentShapes: ['roses-mini-petals', 'roses-rosebuds', 'roses-silk-bows', 'roses-leaf-pairs'],
    boardBg:      { pattern: 'roses-trailing-stems', color: '#E85A8A' },
  },
  {
    name: 'Handwritten "I Love You"', emoji: '✍️',
    style: 'cute-light',
    palette: {
      bg:     ['#DA5A8A', '#F0E8D8', '#D8E8D8'],
      ring:   ['#C85A7A', '#4A7EC4', '#D4B836', '#4FA35A'],
      shape:  ['#E85A5A', '#7C5BA8', '#9AD4A8'],
      accent: ['#DA5A7A', '#2A9BA8', '#D4881A'],
    },
    bgPatterns:   ['handwritten-paper-lines', 'handwritten-ink-flourishes', 'handwritten-margin-curls', 'handwritten-heart-words', 'handwritten-folded-page'],
    ringStyles:   ['handwritten-script-frame', 'handwritten-flourish-border', 'handwritten-pen-arch'],
    shapeNames:   ['handwritten-ily-heart', 'handwritten-pen-nib', 'handwritten-love-note', 'handwritten-heart-script'],
    accentShapes: ['handwritten-ink-dots', 'handwritten-mini-hearts', 'handwritten-pen-flicks', 'handwritten-comma-curls'],
    boardBg:      { pattern: 'handwritten-paper-lines', color: '#DA5A8A' },
  },
  {
    name: 'Italian Dolce Vita', emoji: '🍝',
    style: 'cute-light',
    highContrast: true,
    palette: {
      bg:     ['#FFE0C2', '#D8D0FF', '#C2EBFF'],
      ring:   ['#B01820', '#075B25', '#1646B0', '#604000'],
      shape:  ['#B01820', '#075B25', '#604000'],
      accent: ['#B01820', '#075B25', '#604000'],
    },
    bgPatterns:   ['italian-grape-vine', 'italian-pasta-frame', 'italian-tomato-vine', 'italian-oil-drip', 'italian-basil-scatter'],
    ringStyles:   ['italian-olive-rim', 'italian-vine-spiral', 'italian-pasta-loop'],
    shapeNames:   ['italian-wine-glass', 'italian-pasta-fork', 'italian-tomato-slice', 'italian-olive-spray'],
    accentShapes: ['italian-basil-leaf', 'italian-wine-drop', 'italian-olive-cluster', 'italian-pasta-dot'],
    boardBg:      { pattern: 'italian-grape-vine', color: '#C85A2A' },
  },

  {
    name: 'Indian Masala Magic', emoji: '🌶️',
    style: 'cute-light',
    highContrast: true,
    palette: {
      bg:     ['#FFDAC8', '#DDD0FF', '#C4E8FF'],
      ring:   ['#B01820', '#075B25', '#604000', '#1646B0'],
      shape:  ['#B01820', '#075B25', '#604000'],
      accent: ['#B01820', '#075B25', '#604000'],
    },
    bgPatterns:   ['indian-chai-steam', 'indian-spice-dust', 'indian-mandala-circles', 'indian-naan-texture', 'indian-saffron-strands'],
    ringStyles:   ['indian-chai-rim', 'indian-spice-border', 'indian-mandala-frame'],
    shapeNames:   ['indian-chai-cup', 'indian-naan-tear', 'indian-spice-burst', 'indian-cardamom-cluster'],
    accentShapes: ['indian-cardamom-seed', 'indian-chai-drop', 'indian-saffron-strand', 'indian-spice-dot'],
    boardBg:      { pattern: 'indian-chai-steam', color: '#D4411A' },
  },

  {
    name: 'Mediterranean Grace', emoji: '🫒',
    style: 'cute-light',
    highContrast: true,
    palette: {
      bg:     ['#BDE8FF', '#FFDFC5', '#D8D0FF'],
      ring:   ['#B01820', '#075B25', '#604000', '#1646B0'],
      shape:  ['#1646B0', '#604000', '#075B25'],
      accent: ['#1646B0', '#604000', '#075B25'],
    },
    bgPatterns:   ['med-olive-oil-pour', 'med-lemon-grove', 'med-sea-waves', 'med-feta-crumble', 'med-branch-scatter'],
    ringStyles:   ['med-olive-rim', 'med-lemon-border', 'med-wave-spiral'],
    shapeNames:   ['med-olive-oil-bottle', 'med-lemon-slice', 'med-feta-cube', 'med-octopus-tentacle'],
    accentShapes: ['med-olive-berry', 'med-lemon-drop', 'med-feta-speck', 'med-branch-leaf'],
    boardBg:      { pattern: 'med-olive-oil-pour', color: '#2A7A8A' },
  },

  {
    name: 'Mexican Fiesta', emoji: '🌮',
    style: 'cute-light',
    highContrast: true,
    palette: {
      bg:     ['#FFD8C2', '#E4D5FF', '#C2EAFF'],
      ring:   ['#B01820', '#075B25', '#604000', '#1646B0'],
      shape:  ['#B01820', '#075B25', '#604000'],
      accent: ['#B01820', '#075B25', '#604000'],
    },
    bgPatterns:   ['mexican-chili-scatter', 'mexican-lime-burst', 'mexican-cilantro-weave', 'mexican-avocado-halves', 'mexican-folk-zigzag'],
    ringStyles:   ['mexican-chili-rim', 'mexican-lime-border', 'mexican-tile-spiral'],
    shapeNames:   ['mexican-chili-pepper', 'mexican-lime-splash', 'mexican-cilantro-bunch', 'mexican-avocado-half'],
    accentShapes: ['mexican-chili-seed', 'mexican-lime-drop', 'mexican-cilantro-sprig', 'mexican-avocado-pit'],
    boardBg:      { pattern: 'mexican-chili-scatter', color: '#D41A1A' },
  },

  {
    name: 'Middle Eastern Spice Route', emoji: '🫐',
    style: 'cute-light',
    highContrast: true,
    palette: {
      bg:     ['#DFD0FF', '#FFE0C8', '#C4E6FF'],
      ring:   ['#B01820', '#075B25', '#604000', '#1646B0'],
      shape:  ['#B01820', '#075B25', '#604000'],
      accent: ['#B01820', '#075B25', '#604000'],
    },
    bgPatterns:   ['me-pomegranate-scatter', 'me-pistachio-pair', 'me-zaatar-dust', 'me-date-palm', 'me-arabic-pattern'],
    ringStyles:   ['me-pomegranate-rim', 'me-pistachio-border', 'me-arabesque-spiral'],
    shapeNames:   ['me-pomegranate-arils', 'me-pistachio-pair', 'me-zaatar-burst', 'me-date-pit'],
    accentShapes: ['me-pomegranate-seed', 'me-pistachio-shell', 'me-zaatar-speck', 'me-date-drop'],
    boardBg:      { pattern: 'me-pomegranate-scatter', color: '#8A4A2A' },
  },
  {
    name: 'Bigg Boss: H/F House', emoji: '👁️',
    style: 'bold-sticker',
    highContrast: true,
    palette: {
      bg:     ['#EBCCFF', '#FFD080', '#99ECF0'],
      ring:   ['#A40B42', '#075B25', '#1646B0', '#614000'],
      shape:  ['#A40B42', '#075B25', '#1646B0'],
      accent: ['#A40B42', '#075B25', '#614000'],
    },
    bgPatterns:   ['hfhouse-scan-lines', 'hfhouse-stage-rays', 'hfhouse-audio-tracks', 'hfhouse-wall-panels', 'hfhouse-signal-hatch'],
    ringStyles:   ['hfhouse-doorway', 'hfhouse-viewfinder', 'hfhouse-stage-marquee'],
    shapeNames:   ['hfhouse-confession-chair', 'hfhouse-camera', 'hfhouse-buzzer', 'hfhouse-trophy'],
    accentShapes: ['hfhouse-microphone', 'hfhouse-vote-slip', 'hfhouse-key', 'hfhouse-warning-bolt'],
    boardBg:      { pattern: 'hfhouse-scan-lines', color: '#8319C6' },
  },
  {
    name: 'Netflix & Never Leave', emoji: '📺',
    style: 'bold-sticker',
    highContrast: true,
    palette: {
      bg:     ['#FFD3DA', '#BCDCFF', '#FFE578'],
      ring:   ['#B01820', '#075B25', '#1646B0', '#604000'],
      shape:  ['#B01820', '#075B25', '#1646B0'],
      accent: ['#B01820', '#1646B0', '#604000'],
    },
    bgPatterns:   ['watchdate-screen-scan', 'watchdate-blanket-weave', 'watchdate-rewind-trails', 'watchdate-credit-lines', 'watchdate-cushion-seams'],
    ringStyles:   ['watchdate-tv-bezel', 'watchdate-progress-surround', 'watchdate-blanket-wrap'],
    shapeNames:   ['watchdate-two-profiles', 'watchdate-popcorn', 'watchdate-remote', 'watchdate-shared-blanket'],
    accentShapes: ['watchdate-play', 'watchdate-pause', 'watchdate-kernel', 'watchdate-episode-ticket'],
    boardBg:      { pattern: 'watchdate-screen-scan', color: '#CE2346' },
  },
  {
    name: 'Pakistani Drama: Bas Ek Aur Episode', emoji: '😭',
    highContrast: true,
    palette: {
      bg:     ['#CDF2EA', '#FFE0C5', '#EFE2FF'],
      ring:   ['#9D164D', '#006450', '#4334A8', '#6B4100'],
      shape:  ['#9D164D', '#006450', '#4334A8'],
      accent: ['#9D164D', '#4334A8', '#6B4100'],
    },
    bgPatterns:   ['soapduet-curtain-falls', 'soapduet-courtyard-tiles', 'soapduet-dupatta-weave', 'soapduet-rain-streaks', 'soapduet-script-lines'],
    ringStyles:   ['soapduet-haveli-arch', 'soapduet-parted-curtains', 'soapduet-split-screen'],
    shapeNames:   ['soapduet-tearful-heroine', 'soapduet-shocked-hero', 'soapduet-mansion-door', 'soapduet-abandoned-phone'],
    accentShapes: ['soapduet-teardrop', 'soapduet-broken-dialogue', 'soapduet-phone-ring', 'soapduet-exclamation'],
    boardBg:      { pattern: 'soapduet-curtain-falls', color: '#137A73' },
  },
  {
    name: 'Koffee, Controversy & Us', emoji: '☕',
    style: 'bold-sticker',
    highContrast: true,
    palette: {
      bg:     ['#FFC0E9', '#AEEDC4', '#FFD36B'],
      ring:   ['#9C124E', '#075B35', '#1646B0', '#684000'],
      shape:  ['#9C124E', '#075B35', '#1646B0'],
      accent: ['#9C124E', '#1646B0', '#684000'],
    },
    bgPatterns:   ['koffeeduet-upholstery', 'koffeeduet-spotlight-fans', 'koffeeduet-cue-lines', 'koffeeduet-studio-slats', 'koffeeduet-speed-streaks'],
    ringStyles:   ['koffeeduet-studio-arch', 'koffeeduet-spotlight-wings', 'koffeeduet-couch-outline'],
    shapeNames:   ['koffeeduet-couch-for-two', 'koffeeduet-rapid-buzzer', 'koffeeduet-prize-hamper', 'koffeeduet-cue-card-fan'],
    accentShapes: ['koffeeduet-quotation', 'koffeeduet-rating-paddle', 'koffeeduet-mic-head', 'koffeeduet-gossip-burst'],
    boardBg:      { pattern: 'koffeeduet-upholstery', color: '#B91B82' },
  },
  {
    name: 'Kabhi Main Kabhi Tum', emoji: '🏍️',
    style: 'cute-light',
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#BED6F0', '#FFE0C9', '#FFF0AD'],
      ring:   ['#A40B42', '#035020', '#1646B0', '#614000'],
      shape:  ['#A40B42', '#035020', '#1646B0'],
      accent: ['#A40B42', '#1646B0', '#614000'],
    },
    bgPatterns:   ['kmkt-road-sweeps', 'kmkt-book-lines', 'kmkt-game-traces', 'kmkt-denim-seams', 'kmkt-keyboard-rows'],
    ringStyles:   ['kmkt-game-bezel', 'kmkt-open-book', 'kmkt-road-bends'],
    shapeNames:   ['kmkt-motorcycle', 'kmkt-controller', 'kmkt-sharjeena-books', 'kmkt-gaming-desk'],
    accentShapes: ['kmkt-bike-key', 'kmkt-wheel', 'kmkt-game-buttons', 'kmkt-bookmark'],
    boardBg:      { pattern: 'kmkt-road-sweeps', color: '#426894' },
  },
  {
    name: 'Meri Zindagi Hai Tu', emoji: '🩺',
    style: 'cute-light',
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#BFE9E5', '#FAD3DE', '#D6CEFA'],
      ring:   ['#9D164D', '#00513D', '#4334A8', '#6B4100'],
      shape:  ['#9D164D', '#00513D', '#4334A8'],
      accent: ['#9D164D', '#4334A8', '#6B4100'],
    },
    bgPatterns:   ['mzht-pulse-lines', 'mzht-coat-weave', 'mzht-chart-rules', 'mzht-window-reflections', 'mzht-key-trails'],
    ringStyles:   ['mzht-stethoscope-loop', 'mzht-car-window', 'mzht-chart-clip'],
    shapeNames:   ['mzht-stethoscope', 'mzht-car-keys', 'mzht-kamyar-car', 'mzht-ayra-coat'],
    accentShapes: ['mzht-key-fob', 'mzht-pulse', 'mzht-coat-button', 'mzht-medical-cross'],
    boardBg:      { pattern: 'mzht-coat-weave', color: '#317D78' },
  },
  {
    name: 'Tere Bin', emoji: '🧣',
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#C7E4D2', '#FFF0C2', '#F2C6D5'],
      ring:   ['#9C1420', '#075B25', '#1646B0', '#604000'],
      shape:  ['#9C1420', '#075B25', '#1646B0'],
      accent: ['#9C1420', '#1646B0', '#604000'],
    },
    bgPatterns:   ['terebin-shawl-weave', 'terebin-pool-caustics', 'terebin-contract-lines', 'terebin-stone-joints', 'terebin-fringe-trails'],
    ringStyles:   ['terebin-draped-shawl', 'terebin-pool-edge', 'terebin-carved-arch'],
    shapeNames:   ['terebin-murtasim-shawl', 'terebin-meerab-contract', 'terebin-swimming-pool', 'terebin-haveli-door'],
    accentShapes: ['terebin-tassel', 'terebin-pen-nib', 'terebin-pool-ripple', 'terebin-carving'],
    boardBg:      { pattern: 'terebin-shawl-weave', color: '#65804E' },
  },
  {
    name: 'Dar-e-Nijaat', emoji: '📱',
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#C6DCCF', '#E0D2F5', '#F0D1AF'],
      ring:   ['#9C124E', '#075B35', '#1646B0', '#684000'],
      shape:  ['#9C124E', '#075B35', '#1646B0'],
      accent: ['#9C124E', '#1646B0', '#684000'],
    },
    // Episode-15-safe, character-inspired objects; no later gifts or wedding imagery.
    bgPatterns:   ['den-linen-strands', 'den-folded-cloth', 'den-message-lines', 'den-window-light', 'den-woven-selvedge'],
    ringStyles:   ['den-chadar-drape', 'den-phone-surround', 'den-woven-cloth-edge'],
    shapeNames:   ['den-everyday-phone', 'den-flowing-chadar', 'den-reading-lamp', 'den-kind-hands'],
    accentShapes: ['den-message-bubble', 'den-cloth-fringe', 'den-lamp-glow', 'den-cuff'],
    boardBg:      { pattern: 'den-linen-strands', color: '#607A6A' },
  },
  {
    name: 'Our Little Game Dates', emoji: '🧩',
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#F5BFD6', '#C7D1F3', '#D8EDC7'],
      ring:   ['#A40B42', '#035020', '#123E9C', '#614000'],
      shape:  ['#A40B42', '#035020', '#123E9C'],
      accent: ['#A40B42', '#123E9C', '#614000'],
    },
    bgPatterns:   ['gamedates-word-trails', 'gamedates-guess-rows', 'gamedates-four-groups', 'gamedates-domino-trails', 'gamedates-photo-grid'],
    ringStyles:   ['gamedates-photo-corners', 'gamedates-halfway-letters', 'gamedates-distance-link'],
    shapeNames:   ['gamedates-five-letter-guess', 'gamedates-winding-word', 'gamedates-connected-groups', 'gamedates-domino-pair'],
    accentShapes: ['gamedates-photo-pair', 'gamedates-halfway-heart', 'gamedates-ludo-pawn', 'gamedates-cipher-letters'],
    boardBg:      { pattern: 'gamedates-word-trails', color: '#A64E76' },
  },
  {
    name: 'Now Showing: Husein & Fatema', emoji: '🎬',
    showCoupleNames: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#FFD0CF', '#FFE7A3', '#C6E2FF'],
      ring:   ['#A40B42', '#035020', '#1646B0', '#614000'],
      shape:  ['#A40B42', '#035020', '#1646B0'],
      accent: ['#A40B42', '#1646B0', '#614000'],
    },
    bgPatterns:   ['cinemadate-projector-rays', 'cinemadate-screen-folds', 'cinemadate-credit-lines', 'cinemadate-film-trails', 'cinemadate-velvet-nap'],
    ringStyles:   ['cinemadate-ticket-edge', 'cinemadate-filmstrip', 'cinemadate-screen-curtains'],
    shapeNames:   ['cinemadate-popcorn', 'cinemadate-clapperboard', 'cinemadate-seat-pair', 'cinemadate-film-reel'],
    accentShapes: ['cinemadate-glasses', 'cinemadate-kernel', 'cinemadate-ticket-stub', 'cinemadate-projector'],
    boardBg:      { pattern: 'cinemadate-projector-rays', color: '#A40B42' },
  },
  {
    name: 'Dinner\'s on Husein', emoji: '🍽️',
    showCoupleNames: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#FFCAB5', '#FFF0BB', '#BEE4A2'],
      ring:   ['#9C1420', '#035020', '#1646B0', '#604000'],
      shape:  ['#9C1420', '#035020', '#1646B0'],
      accent: ['#9C1420', '#035020', '#604000'],
    },
    bgPatterns:   ['bistrodate-table-linen', 'bistrodate-awning-stripes', 'bistrodate-menu-rules', 'bistrodate-pasta-curls', 'bistrodate-candle-drift'],
    ringStyles:   ['bistrodate-scalloped-plate', 'bistrodate-awning', 'bistrodate-place-setting'],
    shapeNames:   ['bistrodate-spaghetti-fork', 'bistrodate-cloche', 'bistrodate-bottle-candle', 'bistrodate-sundae'],
    accentShapes: ['bistrodate-fork', 'bistrodate-napkin', 'bistrodate-menu', 'bistrodate-spoon'],
    boardBg:      { pattern: 'bistrodate-table-linen', color: '#9C1420' },
  },
  {
    name: 'Swings Before Sunset', emoji: '🛝',
    showCoupleNames: true,
    style: 'cute-light',
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#CBE8A7', '#FFE5B5', '#C5E5F5'],
      ring:   ['#9D164D', '#00513D', '#4334A8', '#6B4100'],
      shape:  ['#9D164D', '#00513D', '#4334A8'],
      accent: ['#9D164D', '#4334A8', '#6B4100'],
    },
    bgPatterns:   ['parkdate-winding-path', 'parkdate-grass-hatching', 'parkdate-breeze-trails', 'parkdate-sandy-rake', 'parkdate-kite-streams'],
    ringStyles:   ['parkdate-swing-set', 'parkdate-winding-rails', 'parkdate-picket-gate'],
    shapeNames:   ['parkdate-swing', 'parkdate-slide', 'parkdate-seesaw', 'parkdate-duck'],
    accentShapes: ['parkdate-footprints', 'parkdate-acorn', 'parkdate-kite-tail', 'parkdate-leaf'],
    boardBg:      { pattern: 'parkdate-winding-path', color: '#36724A' },
  },
  {
    name: 'Meet Me at the Ferris Wheel', emoji: '🎡',
    showCoupleNames: true,
    style: 'cute-light',
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#FBCBE2', '#BDEDEA', '#FFE4A1'],
      ring:   ['#9C124E', '#075B35', '#1646B0', '#684000'],
      shape:  ['#9C124E', '#075B35', '#1646B0'],
      accent: ['#9C124E', '#1646B0', '#684000'],
    },
    bgPatterns:   ['fairdate-canopy-fans', 'fairdate-ride-tracks', 'fairdate-streamer-falls', 'fairdate-carousel-flutes', 'fairdate-queue-zigzags'],
    ringStyles:   ['fairdate-striped-canopy', 'fairdate-coaster-track', 'fairdate-ferris-supports'],
    shapeNames:   ['fairdate-ferris-wheel', 'fairdate-carousel-horse', 'fairdate-bumper-car', 'fairdate-cotton-candy'],
    accentShapes: ['fairdate-wristband', 'fairdate-pennant', 'fairdate-admit-ticket', 'fairdate-carousel-pole'],
    boardBg:      { pattern: 'fairdate-canopy-fans', color: '#A32069' },
  },
  {
    name: 'A Little Paint, A Lot of Us', emoji: '🎨',
    showCoupleNames: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#DED6FF', '#FFD2B4', '#F3ECA7'],
      ring:   ['#9C1420', '#075B25', '#1646B0', '#604000'],
      shape:  ['#9C1420', '#075B25', '#1646B0'],
      accent: ['#9C1420', '#1646B0', '#604000'],
    },
    bgPatterns:   ['paintdate-brush-sweeps', 'paintdate-canvas-weft', 'paintdate-palette-scrapes', 'paintdate-wet-drags', 'paintdate-pencil-hatching'],
    ringStyles:   ['paintdate-brushstroke', 'paintdate-canvas-stretchers', 'paintdate-taped-paper'],
    shapeNames:   ['paintdate-palette', 'paintdate-easel', 'paintdate-swoosh-brush', 'paintdate-paint-tube'],
    accentShapes: ['paintdate-paint-blob', 'paintdate-tape-tab', 'paintdate-pencil', 'paintdate-bristle-fan'],
    boardBg:      { pattern: 'paintdate-brush-sweeps', color: '#6650A4' },
  },
];

const THEMES = [
  {
    name: 'Window Seat Beside You', emoji: '✈️',
    showThemeName: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#CBEAFB', '#FFF1C2', '#E6D1F8'],
      ring:   ['#90294D', '#24583E', '#2D4D86', '#70460D'],
      shape:  ['#90294D', '#24583E', '#2D4D86'],
      accent: ['#90294D', '#2D4D86', '#70460D'],
    },
    bgPatterns:   ['windowseat-runway-dashes', 'windowseat-cabin-seams', 'windowseat-wing-rivets', 'windowseat-baggage-belt', 'windowseat-altitude-trails'],
    ringStyles:   ['windowseat-fuselage-window', 'windowseat-overhead-bins', 'windowseat-terminal-mullions'],
    shapeNames:   ['windowseat-window-view', 'windowseat-seat-pair', 'windowseat-travel-pillow', 'windowseat-rolling-case'],
    accentShapes: ['windowseat-seatbelt', 'windowseat-wingtip', 'windowseat-bag-tag', 'windowseat-cabin-vent'],
    boardBg:      { pattern: 'windowseat-runway-dashes', color: '#A9BBCD' },
  },
  {
    name: 'There\'s Always Room for Dessert', emoji: '🍦',
    showThemeName: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#F8D0E3', '#C9ECC0', '#FBE6C5'],
      ring:   ['#98284C', '#24583E', '#49358A', '#70460D'],
      shape:  ['#98284C', '#24583E', '#49358A'],
      accent: ['#98284C', '#49358A', '#70460D'],
    },
    bgPatterns:   ['sweetstops-waffle-weave', 'sweetstops-chocolate-drizzle', 'sweetstops-cake-layers', 'sweetstops-cream-ridges', 'sweetstops-counter-flutes'],
    ringStyles:   ['sweetstops-waffle-rim', 'sweetstops-display-case', 'sweetstops-piped-edge'],
    shapeNames:   ['sweetstops-cup-and-cone', 'sweetstops-chocolate-cake', 'sweetstops-plated-dessert', 'sweetstops-dessert-counter'],
    accentShapes: ['sweetstops-spoon-pair', 'sweetstops-chocolate-shard', 'sweetstops-waffle-fan', 'sweetstops-cream-dollop'],
    boardBg:      { pattern: 'sweetstops-waffle-weave', color: '#C1ADB8' },
  },
  {
    name: 'No Plans, Just Us', emoji: '🌴',
    style: 'cute-light',
    showThemeName: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#BFE9E2', '#F9D0C7', '#FFF0BE'],
      ring:   ['#90294D', '#24583E', '#2D4D86', '#70460D'],
      shape:  ['#90294D', '#24583E', '#2D4D86'],
      accent: ['#90294D', '#2D4D86', '#70460D'],
    },
    bgPatterns:   ['slowholiday-water-refractions', 'slowholiday-reed-shade', 'slowholiday-deck-joints', 'slowholiday-path-perspective', 'slowholiday-lounger-webbing'],
    ringStyles:   ['slowholiday-woven-parasol', 'slowholiday-pool-coping', 'slowholiday-lounger-arms'],
    shapeNames:   ['slowholiday-lounger-pair', 'slowholiday-straw-parasol', 'slowholiday-curved-pool', 'slowholiday-palm-walk'],
    accentShapes: ['slowholiday-sunglasses', 'slowholiday-rolled-towel', 'slowholiday-pool-ladder', 'slowholiday-parasol-fringe'],
    boardBg:      { pattern: 'slowholiday-water-refractions', color: '#AAC5BD' },
  },
  {
    name: 'Five More Minutes', emoji: '😴',
    style: 'cute-light',
    showThemeName: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#E6D3F8', '#F9E3C5', '#C6E5F4'],
      ring:   ['#98284C', '#24583E', '#49358A', '#70460D'],
      shape:  ['#98284C', '#24583E', '#49358A'],
      accent: ['#98284C', '#49358A', '#70460D'],
    },
    bgPatterns:   ['fivemore-quilt-stitches', 'fivemore-pillow-creases', 'fivemore-upholstery-tucks', 'fivemore-blanket-folds', 'fivemore-curtain-pleats'],
    ringStyles:   ['fivemore-pillow-piping', 'fivemore-turned-duvet', 'fivemore-recliner-wings'],
    shapeNames:   ['fivemore-shoulder-rest', 'fivemore-floral-duvet', 'fivemore-cushion-stack', 'fivemore-reclining-seat'],
    accentShapes: ['fivemore-closed-lashes', 'fivemore-fabric-flower', 'fivemore-seam-tab', 'fivemore-recline-lever'],
    boardBg:      { pattern: 'fivemore-quilt-stitches', color: '#B8ADBC' },
  },
  {
    name: 'Shall We Take a Little Detour?', emoji: '🛍️',
    showThemeName: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#F7D3C4', '#CAE6C9', '#FFF0BD'],
      ring:   ['#90294D', '#24583E', '#2D4D86', '#70460D'],
      shape:  ['#90294D', '#24583E', '#2D4D86'],
      accent: ['#90294D', '#2D4D86', '#70460D'],
    },
    bgPatterns:   ['littledetour-cobble-fans', 'littledetour-roof-ribs', 'littledetour-lock-timber', 'littledetour-paving-herringbone', 'littledetour-shop-shutters'],
    ringStyles:   ['littledetour-glass-arcade', 'littledetour-lock-beams', 'littledetour-shop-sign-bracket'],
    shapeNames:   ['littledetour-lock-gates', 'littledetour-market-roof', 'littledetour-flower-display', 'littledetour-hanging-sign'],
    accentShapes: ['littledetour-lock-handle', 'littledetour-price-tag', 'littledetour-roof-pane', 'littledetour-flower-wrap'],
    boardBg:      { pattern: 'littledetour-cobble-fans', color: '#C8B3A0' },
  },
  {
    name: 'Pull Up a Chair', emoji: '🍲',
    style: 'cute-light',
    showThemeName: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#FAD0BC', '#DCE7BB', '#CFDDEA'],
      ring:   ['#90294D', '#24583E', '#2D4D86', '#70460D'],
      shape:  ['#90294D', '#24583E', '#2D4D86'],
      accent: ['#90294D', '#2D4D86', '#70460D'],
    },
    bgPatterns:   ['sharedtable-mat-strands', 'sharedtable-grain-joins', 'sharedtable-runner-darts', 'sharedtable-woven-checks', 'sharedtable-serving-ribs'],
    ringStyles:   ['sharedtable-chair-backs', 'sharedtable-mat-fringe', 'sharedtable-serving-handles'],
    shapeNames:   ['sharedtable-serving-platter', 'sharedtable-floor-spread', 'sharedtable-bowl-stack', 'sharedtable-long-table'],
    accentShapes: ['sharedtable-ladle', 'sharedtable-serving-tongs', 'sharedtable-bowl-lid', 'sharedtable-chair-stool'],
    boardBg:      { pattern: 'sharedtable-mat-strands', color: '#B89D85' },
  },
  {
    name: 'The View Is Better With You', emoji: '🏙️',
    showThemeName: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#BFE3E6', '#E0D4F1', '#F1DEBA'],
      ring:   ['#90294D', '#24583E', '#2D4D86', '#70460D'],
      shape:  ['#90294D', '#24583E', '#2D4D86'],
      accent: ['#90294D', '#2D4D86', '#70460D'],
    },
    bgPatterns:   ['betterview-facade-folds', 'betterview-horizon-levels', 'betterview-pane-parallax', 'betterview-lift-tracks', 'betterview-street-offsets'],
    ringStyles:   ['betterview-canted-glazing', 'betterview-stepped-parapet', 'betterview-facade-fins'],
    shapeNames:   ['betterview-panorama', 'betterview-stepped-skyline', 'betterview-reflective-building', 'betterview-viewing-terrace'],
    accentShapes: ['betterview-window-latch', 'betterview-lift-buttons', 'betterview-facade-bracket', 'betterview-direction-marker'],
    boardBg:      { pattern: 'betterview-facade-folds', color: '#9BAFB5' },
  },
  {
    name: 'You Wear It Best', emoji: '🧵',
    style: 'cute-light',
    showThemeName: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#F2D1E6', '#C7E4D2', '#F1E6B9'],
      ring:   ['#98284C', '#24583E', '#49358A', '#70460D'],
      shape:  ['#98284C', '#24583E', '#49358A'],
      accent: ['#98284C', '#49358A', '#70460D'],
    },
    bgPatterns:   ['wearit-scallop-seams', 'wearit-diagonal-stitches', 'wearit-running-hems', 'wearit-cap-gores', 'wearit-pleat-darts'],
    ringStyles:   ['wearit-scalloped-trim', 'wearit-visor-sweep', 'wearit-embroidered-bands'],
    shapeNames:   ['wearit-rida', 'wearit-embroidered-topi', 'wearit-everyday-cap', 'wearit-clear-glasses'],
    accentShapes: ['wearit-stitch-fan', 'wearit-cap-peak', 'wearit-eyelet-pair', 'wearit-thread-cross'],
    boardBg:      { pattern: 'wearit-scallop-seams', color: '#BAA1B3' },
  },
  {
    name: 'After Sunset, Still You', emoji: '🌆',
    showThemeName: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#CBD2EE', '#F1D1AC', '#CBE6DC'],
      ring:   ['#90294D', '#24583E', '#2D4D86', '#70460D'],
      shape:  ['#90294D', '#24583E', '#2D4D86'],
      accent: ['#90294D', '#2D4D86', '#70460D'],
    },
    bgPatterns:   ['aftersunset-broken-reflections', 'aftersunset-wire-sags', 'aftersunset-lit-ledges', 'aftersunset-glass-streaks', 'aftersunset-dusk-hatching'],
    ringStyles:   ['aftersunset-festoon-wire', 'aftersunset-lit-balcony', 'aftersunset-shutter-wings'],
    shapeNames:   ['aftersunset-bulb-string', 'aftersunset-night-window', 'aftersunset-light-cluster', 'aftersunset-water-glow'],
    accentShapes: ['aftersunset-filament-bulb', 'aftersunset-pull-switch', 'aftersunset-light-socket', 'aftersunset-reflection-dashes'],
    boardBg:      { pattern: 'aftersunset-broken-reflections', color: '#A4AAC4' },
  },
  {
    name: 'One More for the Album', emoji: '📒',
    showThemeName: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#F3E4AC', '#D3D0F4', '#F0CECC'],
      ring:   ['#98284C', '#24583E', '#49358A', '#70460D'],
      shape:  ['#98284C', '#24583E', '#49358A'],
      accent: ['#98284C', '#49358A', '#70460D'],
    },
    bgPatterns:   ['morealbum-paper-hinges', 'morealbum-proof-marks', 'morealbum-page-curls', 'morealbum-trim-guides', 'morealbum-negative-gutters'],
    ringStyles:   ['morealbum-sleeve-flaps', 'morealbum-concertina-edges', 'morealbum-binder-spine'],
    shapeNames:   ['morealbum-foldout-album', 'morealbum-contact-sheet', 'morealbum-overlapping-prints', 'morealbum-selfie-phone'],
    accentShapes: ['morealbum-mounting-tab', 'morealbum-binder-clip', 'morealbum-page-number', 'morealbum-self-timer'],
    boardBg:      { pattern: 'morealbum-paper-hinges', color: '#BCAE88' },
  },
];

// ── Birthday Countdown Themes ──
// Scheduled, date-locked themes for Fatema's birthday countdown (Sept 2–6, 2026).
// NOT part of THEMES — never enter the random rotation. generateBoard() checks
// BIRTHDAY_THEMES first (by UTC calendar date) before falling back to THEMES.
// Each entry carries activeDate (YYYY-MM-DD, UTC) and countdownMessage shown in the toast.
const BIRTHDAY_THEMES = [
  {
    name: 'September Sparkle', emoji: '✨',
    activeDate: '2026-09-02',
    countdownMessage: '4 days until Fatema’s birthday',
    palette: {
      bg:     ['#ff4f9c', '#ffce3d', '#22c1c9'],
      ring:   ['#9c1257', '#8a6a00', '#0b7b81', '#5b21b6'],
      shape:  ['#a81261', '#8f5f00', '#0e6b70'],
      accent: ['#c2185b', '#00838f', '#6a1fb5'],
    },
    bgPatterns:   ['septspark-confetti-shower', 'septspark-glitter-drift', 'septspark-firework-trails', 'septspark-ribbon-swirls', 'septspark-star-scatter'],
    ringStyles:   ['septspark-sequin-frame', 'septspark-sparkle-dash', 'septspark-starlight-arch'],
    shapeNames:   ['septspark-cupcake', 'septspark-sparkler', 'septspark-gift-star', 'septspark-party-hat'],
    accentShapes: ['septspark-stars', 'septspark-confetti', 'septspark-sparkle-bursts', 'septspark-ribbons'],
    boardBg:      { pattern: 'septspark-confetti-shower', color: '#ff4f9c' },
  },
  {
    name: 'Wrapped With Love', emoji: '🎁',
    activeDate: '2026-09-03',
    countdownMessage: '3 days until Fatema’s birthday',
    palette: {
      bg:     ['#e8385f', '#f2a541', '#7d5fff'],
      ring:   ['#9c1030', '#8a5a06', '#4a35b0', '#7a1150'],
      shape:  ['#a3123a', '#8f5c08', '#4433ad'],
      accent: ['#b5123f', '#a5660a', '#4f35b3'],
    },
    bgPatterns:   ['wraplove-gift-tags', 'wraplove-ribbon-weave', 'wraplove-paper-folds', 'wraplove-bow-trails', 'wraplove-heart-wrap'],
    ringStyles:   ['wraplove-ribbon-frame', 'wraplove-bow-corners', 'wraplove-tag-string-border'],
    shapeNames:   ['wraplove-gift-box', 'wraplove-bow', 'wraplove-heart-tag', 'wraplove-wrapped-heart'],
    accentShapes: ['wraplove-bows', 'wraplove-tags', 'wraplove-hearts', 'wraplove-ribbon-curls'],
    boardBg:      { pattern: 'wraplove-gift-tags', color: '#e8385f' },
  },
  {
    name: 'Balloons & Kisses', emoji: '🎈',
    style: 'bold-sticker',
    activeDate: '2026-09-04',
    countdownMessage: '2 days until Fatema’s birthday',
    palette: {
      bg:     ['#ff2e7e', '#ffb100', '#2f6fed'],
      ring:   ['#8a0f42', '#8a5a00', '#123f8a', '#146356'],
      shape:  ['#9c1049', '#8a5c05', '#163f8a'],
      accent: ['#a3124f', '#956008', '#1c4a95'],
    },
    bgPatterns:   ['balloonkiss-confetti-pop', 'balloonkiss-balloon-strings', 'balloonkiss-lipstick-marks', 'balloonkiss-streamer-waves', 'balloonkiss-polka-scatter'],
    ringStyles:   ['balloonkiss-patch-frame', 'balloonkiss-varsity-double', 'balloonkiss-ticket-patch'],
    shapeNames:   ['balloonkiss-balloon-bunch', 'balloonkiss-kiss-lips', 'balloonkiss-party-popper', 'balloonkiss-cupcake-sticker'],
    accentShapes: ['balloonkiss-kiss-marks', 'balloonkiss-balloon-dots', 'balloonkiss-confetti-badges', 'balloonkiss-star-badges'],
    boardBg:      { pattern: 'balloonkiss-confetti-pop', color: '#ff2e7e' },
  },
  {
    name: 'Birthday Eve Wishes', emoji: '🕯️',
    activeDate: '2026-09-05',
    countdownMessage: 'Tomorrow is Fatema’s birthday',
    palette: {
      bg:     ['#6c3ce8', '#ff8a3d', '#ff6f91'],
      ring:   ['#4a1fae', '#a4470a', '#8a1246', '#6d2e8f'],
      shape:  ['#551fb8', '#a84e0d', '#93144c'],
      accent: ['#5f2ac2', '#b9560f', '#9c1552'],
    },
    bgPatterns:   ['candleeve-candle-glow', 'candleeve-starlit-sky', 'candleeve-wish-ribbons', 'candleeve-melting-wax', 'candleeve-nightfall-bands'],
    ringStyles:   ['candleeve-flame-frame', 'candleeve-wish-dash', 'candleeve-glow-arch'],
    shapeNames:   ['candleeve-lit-candle', 'candleeve-wish-star', 'candleeve-crescent-moon', 'candleeve-cake-silhouette'],
    accentShapes: ['candleeve-flames', 'candleeve-stars', 'candleeve-wish-sparkles', 'candleeve-moons'],
    boardBg:      { pattern: 'candleeve-nightfall-bands', color: '#6c3ce8' },
  },
  {
    name: 'Fatema\'s Birthday', emoji: '🎂',
    style: 'bold-sticker',
    activeDate: '2026-09-06',
    countdownMessage: 'Happy Birthday, Fatema! 💖',
    palette: {
      bg:     ['#ff1f7a', '#ffd400', '#00c853'],
      ring:   ['#8a0f45', '#8a6a00', '#0b7a3a', '#4a1470'],
      shape:  ['#9c1049', '#8f6d02', '#0e8241'],
      accent: ['#a3124f', '#a6790a', '#127a45'],
    },
    bgPatterns:   ['fbday-cake-confetti', 'fbday-candle-flicker', 'fbday-balloon-parade', 'fbday-cake-frosting-swirls', 'fbday-celebration-burst'],
    ringStyles:   ['fbday-patch-frame', 'fbday-varsity-double', 'fbday-ticket-patch'],
    shapeNames:   ['fbday-birthday-cake', 'fbday-crown-sticker', 'fbday-gift-sticker', 'fbday-number-candle'],
    accentShapes: ['fbday-confetti-badges', 'fbday-star-badges', 'fbday-heart-badges', 'fbday-candle-badges'],
    boardBg:      { pattern: 'fbday-cake-confetti', color: '#ff1f7a' },
  },
  // 4th anniversary (Dec 18, 2026): drawn from the two-thrones photo, which is also that day's reveal.
  {
    name: 'Where Our Forever Began', emoji: '💍',
    activeDate: '2026-12-18',
    countdownMessage: 'Happy 4th Anniversary, Fatema 🤍',
    revealPhoto: 'special/anniversary-2026-12-18.jpg',
    showThemeName: true,
    highContrast: true,
    softIllustration: true,
    palette: {
      bg:     ['#F3CDD6', '#CED7EA', '#F1E3BD'],
      ring:   ['#A3172C', '#2D4D86', '#7A5A00', '#24583E'],
      shape:  ['#A3172C', '#2D4D86', '#7A5A00'],
      accent: ['#A3172C', '#2D4D86', '#24583E'],
    },
    bgPatterns:   ['foreverbegan-wall-lattice', 'foreverbegan-velvet-pile', 'foreverbegan-carpet-chevrons', 'foreverbegan-sequin-zigzag', 'foreverbegan-filigree-vines'],
    ringStyles:   ['foreverbegan-throne-arch', 'foreverbegan-collar-band', 'foreverbegan-scallop-hem'],
    shapeNames:   ['foreverbegan-twin-thrones', 'foreverbegan-maang-tikka', 'foreverbegan-mehndi-hand', 'foreverbegan-number-four'],
    accentShapes: ['foreverbegan-wall-star', 'foreverbegan-sequin-chevron', 'foreverbegan-filigree-scroll', 'foreverbegan-henna-dots'],
    boardBg:      { pattern: 'foreverbegan-wall-lattice', color: '#8E99AE' },
  },
];


// Build 3 independent pools of 12 attributes each (total 36, ids 0-35)
function buildPools(theme) {
  let id = 0;
  const p = theme.palette;

  const ring = [];
  for (const color of p.ring) {
    for (const style of theme.ringStyles) {
      ring.push({ id: id++, type: 'ring', color, style });
    }
  }

  const shape = [];
  for (const shapeName of theme.shapeNames) {
    for (const color of p.shape) {
      shape.push({ id: id++, type: 'shape', color, shape: shapeName });
    }
  }

  const accent = [];
  for (const accentShape of theme.accentShapes) {
    for (const color of p.accent) {
      accent.push({ id: id++, type: 'accent', color, accentShape });
    }
  }

  return { ring, shape, accent };
}

// Shuffle array in-place (Fisher-Yates)
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Returns today's scheduled birthday theme, or null outside the countdown window.
// Uses the same simple browser UTC date convention as the daily photo picker:
// new Date().toISOString().slice(0, 10) — no timezone library or conversion.
function getScheduledBirthdayTheme() {
  const today = new Date().toISOString().slice(0, 10);
  return BIRTHDAY_THEMES.find(theme => theme.activeDate === today) || null;
}

// Generate board: per-type pair-and-shuffle guarantees solvability by construction
function generateBoard() {
  // Sept 2–6, 2026 (UTC): always the scheduled countdown theme, every New Board press.
  // Outside that window: random selection among the active THEMES.
  const theme = getScheduledBirthdayTheme() || THEMES[Math.floor(Math.random() * THEMES.length)];
  const pools = buildPools(theme);

  const bgColors = theme.palette.bg;
  const tiles = Array.from({ length: TILE_COUNT }, (_, i) => ({
    index: i,
    row: Math.floor(i / COLS),
    col: i % COLS,
    attributes: new Map(),
    cleared: i === CENTER_INDEX,
    isCenter: i === CENTER_INDEX,
    bgColor: bgColors[Math.floor(Math.random() * bgColors.length)],
  }));

  // Collect active tile indices (excluding center)
  const activeIndices = [];
  for (let i = 0; i < TILE_COUNT; i++) {
    if (i !== CENTER_INDEX) activeIndices.push(i);
  }

  // For each type independently: duplicate 12 → 24, shuffle, assign to active tiles
  for (const typePool of [pools.ring, pools.shape, pools.accent]) {
    const paired = [...typePool, ...typePool]; // each attr appears exactly twice
    shuffle(paired);
    for (let i = 0; i < ACTIVE_TILES; i++) {
      const attr = paired[i];
      tiles[activeIndices[i]].attributes.set(attr.id, { ...attr });
    }
  }

  return { tiles, rows: ROWS, cols: COLS, theme };
}

// Game state management
class GameState {
  constructor() {
    this.board = null;
    this.currentTheme = null;
    this.selectedTile = null;
    this.currentCombo = 0;
    this.longestCombo = 0;
    this.tilesCleared = 0;
    this.totalTiles = ACTIVE_TILES;
    this.moveCount = 0;
  }

  newGame() {
    this.board = generateBoard();
    this.currentTheme = this.board.theme;
    this.selectedTile = null;
    this.currentCombo = 0;
    this.longestCombo = 0;
    this.tilesCleared = 0;
    this.totalTiles = ACTIVE_TILES;
    this.moveCount = 0;
    return this.board;
  }

  selectTile(index) {
    const tile = this.board.tiles[index];
    if (!tile || tile.cleared || tile.isCenter || tile.attributes.size === 0) return { action: 'invalid' };

    if (this.selectedTile === null) {
      // First selection
      this.selectedTile = index;
      return { action: 'selected', tileIndex: index };
    }

    if (this.selectedTile === index) {
      // Deselect
      this.selectedTile = null;
      return { action: 'deselected', tileIndex: index };
    }

    // Second selection — attempt match
    const tile1 = this.board.tiles[this.selectedTile];
    const tile2 = tile;
    const firstIndex = this.selectedTile;
    this.selectedTile = null;

    // Find shared attributes
    const shared = [];
    for (const [id] of tile1.attributes) {
      if (tile2.attributes.has(id)) {
        shared.push(id);
      }
    }

    if (shared.length === 0) {
      // No match — break combo
      this.currentCombo = 0;
      return {
        action: 'no-match',
        tile1Index: firstIndex,
        tile2Index: index,
      };
    }

    // Match found — remove shared attributes from both tiles
    this.moveCount++;
    this.currentCombo++;
    if (this.currentCombo > this.longestCombo) {
      this.longestCombo = this.currentCombo;
    }

    const removedFromTile1 = [];
    const removedFromTile2 = [];

    for (const id of shared) {
      removedFromTile1.push(tile1.attributes.get(id));
      removedFromTile2.push(tile2.attributes.get(id));
      tile1.attributes.delete(id);
      tile2.attributes.delete(id);
    }

    // Check if tiles are now cleared
    const tile1Cleared = tile1.attributes.size === 0;
    const tile2Cleared = tile2.attributes.size === 0;

    if (tile1Cleared) {
      tile1.cleared = true;
      this.tilesCleared++;
    }
    if (tile2Cleared) {
      tile2.cleared = true;
      this.tilesCleared++;
    }

    // Streak mechanic: tile2 stays selected if it still has attributes
    if (!tile2Cleared) {
      this.selectedTile = index;
    }

    const isWin = this.tilesCleared === this.totalTiles;

    return {
      action: 'match',
      tile1Index: firstIndex,
      tile2Index: index,
      shared,
      removedFromTile1,
      removedFromTile2,
      tile1Cleared,
      tile2Cleared,
      currentCombo: this.currentCombo,
      longestCombo: this.longestCombo,
      tilesCleared: this.tilesCleared,
      totalTiles: this.totalTiles,
      isWin,
    };
  }

  // Check if any valid moves remain
  hasValidMoves() {
    const activeTiles = this.board.tiles.filter(t => !t.cleared && !t.isCenter && t.attributes.size > 0);
    for (let i = 0; i < activeTiles.length; i++) {
      for (let j = i + 1; j < activeTiles.length; j++) {
        for (const [id] of activeTiles[i].attributes) {
          if (activeTiles[j].attributes.has(id)) {
            return true;
          }
        }
      }
    }
    return false;
  }

}

export { GameState, ROWS, COLS, TILE_COUNT, ACTIVE_TILES, CENTER_INDEX, THEMES, BIRTHDAY_THEMES };
