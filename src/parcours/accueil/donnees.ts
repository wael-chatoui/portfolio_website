// Data of the home (no copy here: names, descriptions and labels come from messages/<locale>/accueil.json).

export type Projet = {
  slug: string;
  /** Preview in the list: the website, or the tool as its presentation opens on it ({langue} = fr or en: these carry text). */
  vignette: { image: string; largeur: number; hauteur: number };
};

const outil = (slug: string): Projet => ({ slug, vignette: { image: `/parcours/projects/${slug}/apercu-{langue}.webp`, largeur: 704, hauteur: 440 } });

export const PROJETS: Projet[] = [
  { slug: 'notifai', vignette: { image: '/parcours/projects/notifai.jpg', largeur: 1440, hauteur: 900 } },
  { slug: 'phoenix', vignette: { image: '/parcours/projects/phoenix/hero-accueil.jpg', largeur: 1800, hauteur: 1125 } },
  outil('miria'),
  outil('leads'),
  outil('attio'),
  { slug: 'nikolife', vignette: { image: '/parcours/projects/nikolife.jpg', largeur: 1440, hauteur: 900 } },
  outil('flashscore'),
  outil('screen-ai-copilot'),
];

/** The four needs, in scene order: project shown by each, and whether its screen is a site (screenshot) or a tool (interface drawn by ecrans.tsx). */
export type Besoin = {
  n: 1 | 2 | 3 | 4;
  cle: '01' | '02' | '03' | '04';
  slug: string;
  type: 'site' | 'outil';
  image?: { src: string; largeur: number; hauteur: number };
  /** Service page of this need, when it has one. */
  offre?: string;
};

export const BESOINS: Besoin[] = [
  { n: 1, cle: '01', slug: 'leads', type: 'outil', offre: '/prestations/outils-metier-crm' },
  { n: 2, cle: '02', slug: 'notifai', type: 'site', image: { src: '/parcours/projects/notifai.jpg', largeur: 1440, hauteur: 900 } },
  { n: 3, cle: '03', slug: 'phoenix', type: 'site', image: { src: '/parcours/projects/phoenix/hero-accueil.jpg', largeur: 1800, hauteur: 1125 } },
  { n: 4, cle: '04', slug: 'attio', type: 'outil' },
];

export const CONTACT = {
  tel: '+33618704659',
  telAffiche: '+33 6 18 70 46 59',
  mail: 'chatoui.wael40@gmail.com',
  instagram: 'https://www.instagram.com/wchatoui/',
  github: 'https://github.com/wael-chatoui',
  linkedin: 'https://linkedin.com/in/wael-chatoui',
  portrait: '/parcours/portrait.jpg',
} as const;

/** Domain shown in the screen chip while the room is on standby (a name, not copy). */
export const SITES: Record<string, string> = {
  notifai: 'notifai.fr',
  phoenix: 'becomephoenix.com',
  miria: 'miria.ai',
  nikolife: 'nikolife-rent.com',
};
