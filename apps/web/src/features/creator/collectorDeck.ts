import { CREATOR_LINKS } from './creatorLinks';

export const LIVE_GAME_URL = 'https://playbluffmaster.vercel.app/';

export interface CollectorCardActionLink {
  label: string;
  url: string;
  variant: 'gold' | 'emerald';
  testId: string;
}

export interface CollectorCardEntry {
  id: string;
  /** 'founder' unlocks Royal Emerald Founder styling (crown + laurel + filigree); 'house' uses standard House Series */
  tier: 'founder' | 'house';
  /** Edition subtitle under BLUFF MASTER (e.g. "FOUNDER'S EDITION" vs "COLLECTOR'S EDITION") */
  editionLabel: string;
  /** Single corner monogram or playing-card rank (e.g. J, K, M, P, R) */
  rank: string;
  suit: 'spades' | 'hearts' | 'clubs' | 'diamonds';
  name: string;
  handle: string;
  role: string;
  taglineLines: readonly [string, string];
  seriesLabel: string;
  fileSlug: string;
  footerAction:
    | {
        kind: 'links';
        links: readonly [CollectorCardActionLink, CollectorCardActionLink];
      }
    | {
        kind: 'qr';
        url: string;
        caption: string;
      };
}

export const DEFAULT_COLLECTOR_CARD: CollectorCardEntry = {
  id: 'jatin',
  tier: 'founder',
  editionLabel: "COLLECTOR'S EDITION",
  rank: 'J',
  suit: 'spades',
  name: 'JATIN',
  handle: CREATOR_LINKS.handle,
  role: 'THE HOUSE DEALER',
  taglineLines: ['At This Table,', 'Bluffing Is Legal.'],
  seriesLabel: 'CREATOR SERIES · 01',
  fileSlug: 'bluff-master-jatin-01',
  footerAction: {
    kind: 'links',
    links: [
      {
        label: 'Portfolio',
        url: CREATOR_LINKS.portfolioUrl,
        variant: 'gold',
        testId: 'creator-link-portfolio',
      },
      {
        label: 'GitHub',
        url: CREATOR_LINKS.githubUrl,
        variant: 'emerald',
        testId: 'creator-link-github',
      },
    ],
  },
};

/**
 * Collector's Edition Secret Deck — easily add more friends by appending entries here.
 * Card 01 is always Jatin (Royal Emerald Founder Edition), followed by House Series squad cards.
 */
export const COLLECTOR_DECK: readonly CollectorCardEntry[] = [
  DEFAULT_COLLECTOR_CARD,
  {
    id: 'kartik',
    tier: 'house',
    editionLabel: "COLLECTOR'S EDITION",
    rank: 'K',
    suit: 'spades',
    name: 'KARTIK',
    handle: '@kartik_fits',
    role: 'THE SILENT HAND',
    taglineLines: ['Silence plays', 'the strongest hand.'],
    seriesLabel: 'HOUSE SERIES · 02',
    fileSlug: 'bluff-master-kartik-02',
    footerAction: {
      kind: 'qr',
      url: LIVE_GAME_URL,
      caption: 'Scan to Connect',
    },
  },
  {
    id: 'mitesh',
    tier: 'house',
    editionLabel: "COLLECTOR'S EDITION",
    rank: 'M',
    suit: 'clubs',
    name: 'MITESH',
    handle: '@MiteshPrajapat',
    role: 'THE TECH WINGMAN',
    taglineLines: ['Logic in code.', 'Instinct at play.'],
    seriesLabel: 'HOUSE SERIES · 03',
    fileSlug: 'bluff-master-mitesh-03',
    footerAction: {
      kind: 'qr',
      url: LIVE_GAME_URL,
      caption: 'Scan to Connect',
    },
  },
  {
    id: 'pranav',
    tier: 'house',
    editionLabel: "COLLECTOR'S EDITION",
    rank: 'P',
    suit: 'hearts',
    name: 'PRANAV',
    handle: '@_pranavv04',
    role: 'THE MIND READER',
    taglineLines: ['Reads the player before', 'the cards speak.'],
    seriesLabel: 'HOUSE SERIES · 04',
    fileSlug: 'bluff-master-pranav-04',
    footerAction: {
      kind: 'qr',
      url: LIVE_GAME_URL,
      caption: 'Scan to Connect',
    },
  },
  {
    id: 'prateek',
    tier: 'house',
    editionLabel: "COLLECTOR'S EDITION",
    rank: 'P',
    suit: 'hearts',
    name: 'PRATEEK',
    handle: '@prateek.khandelwal_',
    role: 'THE WILD CARD',
    taglineLines: ['Unpredictable moves.', 'Dangerous charm.'],
    seriesLabel: 'HOUSE SERIES · 05',
    fileSlug: 'bluff-master-prateek-05',
    footerAction: {
      kind: 'qr',
      url: LIVE_GAME_URL,
      caption: 'Scan to Connect',
    },
  },
  {
    id: 'rajat',
    tier: 'house',
    editionLabel: "COLLECTOR'S EDITION",
    rank: 'R',
    suit: 'diamonds',
    name: 'RAJAT',
    handle: '@rajat_swami_11',
    role: 'THE ROYAL ACE',
    taglineLines: ['Play with confidence.', 'Bluff with class.'],
    seriesLabel: 'HOUSE SERIES · 06',
    fileSlug: 'bluff-master-rajat-06',
    footerAction: {
      kind: 'qr',
      url: LIVE_GAME_URL,
      caption: 'Scan to Connect',
    },
  },
] as const;
