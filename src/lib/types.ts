/** Inline text may contain [label](href) links, **bold**, _italic_ and \n line breaks. */
export type InlineText = string;

export interface Credit {
  role: string;
  name: string;
  href: string | null;
}

export interface Testimonial {
  quote: InlineText[];
  name: string;
  title?: string[];
  organisation?: string;
}

export interface ProjectSection {
  heading: string | null;
  body: InlineText[];
}

export interface Project {
  slug: string;
  sourceUrl: string;
  order: number;
  featuredOnHome: boolean;
  name: string;
  /** The source page heading, e.g. "Harford Manor, Holyport, Berkshire". */
  heading: string;
  /** The source H2 under "Project info". */
  tagline: string;
  card: { label: string; location: string; value: string };
  intro: InlineText[];
  sections: ProjectSection[];
  /** Image groups in source order (filenames). */
  galleries: string[][];
  credits: Credit[];
  value: string | null;
  testimonial: (Testimonial & { title: string[] }) | null;
  hero: string;
  heroFocus: string;
  cardImage: string;
  cardFocus: string;
  cta?: string;
  seo: { title: string; description: string };
}

export interface PolicyBlock {
  type: 'paragraph' | 'heading' | 'list';
  text?: InlineText;
  items?: InlineText[];
}

export interface Policy {
  slug: string;
  sourceUrl: string;
  title: string;
  sourceHeading: string;
  seo: { title: string; description: string };
  blocks: PolicyBlock[];
}
