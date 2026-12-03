export const WRAPPED_CHAPTER_THEMES = {
  intro: {
    colors: ['#4a3a9c', '#8eb2ea', '#6e8c3c', '#d6f2ef', '#bc932d'],
    source: 'bottom',
    tilt: 0,
    spacing: 1,
    spread: 1,
    heat: 1,
    speed: 1
  },
  consultations: {
    colors: ['#1F4E36', '#8eb2ea', '#6e8c3c', '#d6f2ef', '#F6841F'],
    source: 'left',
    tilt: -14,
    spacing: 0.95,
    spread: 1.15,
    heat: 1.08,
    speed: 1.1
  },
  articlesRead: {
    colors: ['#322675', '#4a3a9c', '#6e8c3c', '#d6f2ef', '#f2d48c'],
    source: 'right',
    tilt: 14,
    spacing: 0.9,
    spread: 1.2,
    heat: 1.1,
    speed: 1.15
  },
  articlesShared: {
    colors: ['#143A28', '#1F4E36', '#8eb2ea', '#d6f2ef', '#bc932d'],
    source: 'top',
    tilt: 0,
    spacing: 1.05,
    spread: 1.25,
    heat: 1.05,
    speed: 0.95
  },
  plansBought: {
    colors: ['#4a3a9c', '#8eb2ea', '#6e8c3c', '#F6841F', '#f2d48c'],
    source: 'bottom',
    tilt: -8,
    spacing: 0.92,
    spread: 1.3,
    heat: 1.18,
    speed: 1.2
  },
  receipt: {
    colors: ['#143A28', '#1F4E36', '#6e8c3c', '#f2d48c', '#F6841F'],
    source: 'center',
    tilt: 0,
    spacing: 1.1,
    spread: 1.45,
    heat: 1.05,
    speed: 0.9
  },
  outro: {
    colors: ['#1F4E36', '#6e8c3c', '#8eb2ea', '#d6f2ef', '#F6841F'],
    source: 'bottom',
    tilt: 0,
    spacing: 1,
    spread: 1.35,
    heat: 1.15,
    speed: 0.85
  }
};

export const getWrappedStatCards = (clientCount = 742) => [
  {
    id: 'consultations',
    eyebrow: 'CHAPTER 01 · 1-ON-1 CONSULTATIONS',
    stat: '0',
    headline: 'Consultations Booked',
    roast: `Out of our ${clientCount} clients, your name somehow missed the list. You hovered near Book a Session… and gently closed the tab.`,
    detailBadge: `${clientCount} clients helped  ·  Your bookings: 0`,
    accentColor: '#F6841F',
    primaryCta: {
      label: 'Book Your First Session',
      to: '/contactUs'
    },
    secondaryCta: {
      label: 'OnTrack Diabetes Care',
      to: '/ontrack'
    }
  },
  {
    id: 'articlesRead',
    eyebrow: 'CHAPTER 02 · NUTRITION READING LOG',
    stat: '0',
    headline: 'Articles Read',
    roast:
      'Waakye portion math, liquid sugar traps, blood pressure tips—Nana Ama wrote the blueprints while you kept promising “let me bookmark it for later.”',
    detailBadge: 'Curated nutrition reads waiting · Zero opened so far',
    accentColor: '#d6f2ef',
    primaryCta: {
      label: 'Read Articles',
      to: '/blog'
    },
    secondaryCta: {
      label: 'Explore Plans',
      to: '/plans'
    }
  },
  {
    id: 'articlesShared',
    eyebrow: 'CHAPTER 03 · THE GROUP CHAT TEST',
    stat: '0',
    headline: 'Articles Shared',
    roast:
      'Zero evidence-based guides forwarded to the family WhatsApp group. Not even for the uncle who insists cold water freezes body fat.',
    detailBadge: 'Group chat myths left unchallenged all year',
    accentColor: '#8eb2ea',
    primaryCta: {
      label: 'Pick an Article to Share',
      to: '/blog'
    },
    shareWrapped: true
  },
  {
    id: 'plansBought',
    eyebrow: 'CHAPTER 04 · THE “MONDAY” AGREEMENT',
    stat: '0',
    headline: 'Meal Plans Bought',
    roast:
      'We sold hundreds of meal plans this year, yet none of them reached you. You admired them from afar and whispered, “I’ll start on Monday.”',
    detailBadge: 'Hundreds of plans delivered  ·  Mondays promised: 52',
    accentColor: '#f2d48c',
    primaryCta: {
      label: 'Browse Meal Plans',
      to: '/plans'
    },
    secondaryCta: {
      label: 'Take KnowYourBody Test',
      to: '/knowYourBody'
    }
  }
];

export const RECEIPT_LINE_ITEMS = [
  { item: 'CONSULTATIONS BOOKED', qty: '00' },
  { item: 'ARTICLES READ', qty: '00' },
  { item: 'ARTICLES SHARED', qty: '00' },
  { item: 'MEAL PLANS BOUGHT', qty: '00' },
  { item: '“STARTING ON MONDAY” PLEDGES', qty: '52' },
  { item: 'VIBES & SILENT SUPPORT', qty: '100%' }
];
