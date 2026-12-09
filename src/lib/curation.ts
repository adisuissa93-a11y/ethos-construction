/**
 * Art direction for the project pages: which of a project's own photographs sit within its
 * story, and beside which part of it. Everything not chosen here still appears, with the rest,
 * in the project's full gallery (and the viewer), so nothing is lost; this only decides what
 * the narrative shows at a readable size.
 *
 * Choices follow the source text: a photograph goes beside the passage it helps explain (the
 * Winchester Palace ruins beside Victor Wharf's site complexities, the meranti frames beside
 * its materials), and no space is shown twice in a row (Harford Manor's kitchen appears once).
 * A section with no photograph that explains it gets none. Projects with a single photograph
 * need no entry.
 */
import type { Project } from './types';

export interface Curation {
  /** Supporting photograph beside the introduction. */
  intro?: string;
  /** The one expansive photograph, between the introduction and the sections. */
  feature?: string;
  /** Photographs beside each source section, in section order (zero, one or two each). */
  sections?: string[][];
}

const f = (slug: string, n: string) => `Ethos-Construction-${slug}-${n}.jpg`;

const curation: Record<string, Curation> = {
  'harford-manor': {
    intro: f('Harford', '01'),
    feature: f('Harford', '15'),
    sections: [[f('Harford', '06')], [f('Harford', '14'), f('Harford', '13')], [f('Harford', '04'), f('Harford', '10')]],
  },
  'kingstown-street': {
    intro: f('Kingstown', '02'),
    sections: [[f('Kingstown', '04')], [f('Kingstown', '06'), f('Kingstown', '01')], [f('Kingstown', '10')]],
  },
  'newspaper-house': {
    intro: f('Newspaper', '07'),
    sections: [[], [f('Newspaper', '04'), f('Newspaper', '03')], [f('Newspaper', '05')]],
  },
  'victor-wharf': {
    intro: f('Clink', '06'),
    feature: f('Clink', '11'),
    sections: [[f('Clink', '14'), f('Clink', '04')], [f('Clink', '08'), f('Clink', '02')], [f('Clink', '07'), f('Clink', '10')]],
  },
  'waterloo-road': {
    intro: f('Waterloo-Rd', '02'),
    feature: f('Waterloo-Rd', '05'),
    sections: [[f('Waterloo-Rd', '04')], [f('Waterloo-Rd', '06')], [f('Waterloo-Rd', '03'), f('Waterloo-Rd', '10')]],
  },
};

/** The project's curation, checked against its own photographs (the build fails otherwise). */
export function curationFor(p: Project, images: string[]): Required<Curation> {
  const c = curation[p.slug] ?? {};
  const sections = p.sections.map((_, i) => c.sections?.[i] ?? []);
  const chosen = [c.intro, c.feature, ...sections.flat()].filter((n): n is string => !!n);
  for (const name of chosen) {
    if (!images.includes(name)) throw new Error(`Curation for ${p.slug}: ${name} is not one of its photographs`);
    if (name === p.hero) throw new Error(`Curation for ${p.slug}: ${name} already opens the page`);
  }
  if (new Set(chosen).size !== chosen.length) throw new Error(`Curation for ${p.slug}: a photograph is used twice`);
  return { intro: c.intro ?? '', feature: c.feature ?? '', sections };
}
