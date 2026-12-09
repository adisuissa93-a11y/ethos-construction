/**
 * Content access. All copy lives in src/content/*.json, generated from the audited source
 * (scripts/audit/build-content.py), so presentation never hard-codes substantive wording and
 * the JSON can later be swapped for a CMS query with the same shapes.
 */
import type { Policy, Project, Testimonial } from './types';
import testimonialsJson from '../content/testimonials.json';

const projectModules = import.meta.glob<Project>('../content/projects/*.json', { eager: true, import: 'default' });
const policyModules = import.meta.glob<Policy>('../content/policies/*.json', { eager: true, import: 'default' });

export const projects: Project[] = Object.values(projectModules).sort((a, b) => a.order - b.order);
export const policies: Policy[] = Object.values(policyModules);
export const testimonials = testimonialsJson as Testimonial[];

export function getProject(slug: string): Project {
  const p = projects.find((x) => x.slug === slug);
  if (!p) throw new Error(`Unknown project: ${slug}`);
  return p;
}

/** Split "Harford Manor, Holyport, Berkshire" into the project name and its place. */
export function splitHeading(p: Project): { name: string; place: string } {
  const heading = p.heading;
  if (heading.startsWith(p.name + ', ')) return { name: p.name, place: heading.slice(p.name.length + 2) };
  const i = heading.indexOf(', ');
  return i > 0 ? { name: heading.slice(0, i), place: heading.slice(i + 2) } : { name: heading, place: '' };
}

/** Every image of a project once, hero first, in source order. */
export function projectImages(p: Project): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const name of [p.hero, ...p.galleries.flat()]) {
    if (!seen.has(name)) {
      seen.add(name);
      out.push(name);
    }
  }
  return out;
}

/**
 * The project a photograph belongs to (its opening, gallery or listing photograph), if any.
 * Used to caption photographs on the service pages: an association the source itself makes,
 * never an inferred one.
 */
export function projectForImage(file: string): Project | undefined {
  return projects.find((p) => p.hero === file || p.cardImage === file || p.galleries.some((g) => g.includes(file)));
}

/** The following projects in listing order (wrapping), excluding the current one. */
export function relatedProjects(p: Project, count = 3): Project[] {
  const i = projects.findIndex((x) => x.slug === p.slug);
  return Array.from({ length: Math.min(count, projects.length - 1) }, (_, k) => projects[(i + 1 + k) % projects.length]);
}

/** True when the H2 under "Project info" is just "<location> <value>" (the 2022 entries). */
export function taglineIsLabel(p: Project): boolean {
  return /£[\d.]+[mk]$/i.test(p.tagline);
}

/** "VALUE £8M" → "£8m": the source card label's form, used consistently in metadata. */
export function displayValue(p: Project): string {
  return p.card.value;
}
