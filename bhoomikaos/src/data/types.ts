/**
 * Strongly typed schema for every piece of portfolio content.
 * Components never hard-code content: they read from `portfolio.ts`,
 * which must satisfy these types.
 */

export type LinkKind = "email" | "linkedin" | "github" | "scholar" | "website" | "other";

export interface ProfileLink {
  id: string;
  kind: LinkKind;
  label: string;
  href: string;
  /** Short handle shown next to the label, e.g. "bhoomikahegde85". */
  handle?: string;
}

/** A reference from a skill (or anything else) to the place it was demonstrated. */
export interface EvidenceRef {
  type: "experience" | "project" | "research";
  id: string;
}

export interface Profile {
  name: string;
  shortName: string;
  initials: string;
  title: string;
  /** One-line positioning statement used in headers and SEO. */
  tagline: string;
  location: string;
  photo?: string;
  /** Professional summary for Recruiter Mode and About. Paragraphs. */
  summary: string[];
  /** Short personal introduction in the person's own words. */
  introduction: string[];
  interests: string[];
  careerInterests: string[];
  philosophy: { quote: string; note?: string };
  email: string;
  links: ProfileLink[];
  resume: { href: string; fileName: string; updated?: string };
  availability: { show: boolean; label: string };
  siteUrl: string;
  recruiterUrl: string;
}

export interface Experience {
  id: string;
  organisation: string;
  role: string;
  start: string; // "Aug 2026"
  end: string; // "Present" or "Jun 2026"
  location?: string;
  kind: "full-time" | "internship" | "teaching";
  /** One-sentence summary used in collapsed rows and search. */
  summary: string;
  /** Longer first-person write-up shown in the Experience editor. Facts only. */
  story?: string[];
  responsibilities: string[];
  contributions: string[];
  achievements: string[];
  technologies: string[];
  /** Where this entry is sourced from, for maintainers. Not rendered. */
  source?: string;
}

export type EvidenceLevel = "verified" | "exploratory" | "ongoing";

export type PublicationStatus = "published" | "accepted" | "preprint" | "in-progress";

export interface ResearchMetric {
  label: string;
  value: string;
  detail?: string;
  level: EvidenceLevel;
}

export interface ResearchFinding {
  text: string;
  level: EvidenceLevel;
}

export interface ResearchLink {
  label: string;
  href: string;
  kind: "pdf" | "dataset" | "paper" | "page" | "code";
}

export interface Research {
  id: string;
  title: string;
  shortTitle: string;
  year?: string;
  venue?: string;
  venueFull?: string;
  status: PublicationStatus;
  authors?: string;
  abstract: string;
  methodology: string[];
  findings: ResearchFinding[];
  metrics: ResearchMetric[];
  technologies: string[];
  links: ResearchLink[];
  /** Optional id of a data-backed figure component in the Research app. */
  figure?: "eeg-null" | "eeg-pipeline" | "defi-pipeline";
  /** True if the content is a placeholder awaiting real details. */
  placeholder?: boolean;
}

export type ProjectCategory =
  | "Machine Learning"
  | "Artificial Intelligence"
  | "Research"
  | "Software Engineering"
  | "Data Engineering";

export interface Project {
  id: string;
  title: string;
  year?: string;
  categories: ProjectCategory[];
  overview: string;
  problem?: string;
  approach: string[];
  /** Ordered stages rendered as a small architecture flow. */
  architecture?: string[];
  stack: string[];
  implementation?: string[];
  challenges?: string[];
  outcomes?: string[];
  links: { label: string; href: string }[];
  relatedResearch?: string;
}

export interface SkillCategory {
  id: string;
  name: string;
  description: string;
  skills: { name: string; evidence: EvidenceRef[] }[];
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  field: string;
  start: string;
  end: string;
  location?: string;
  highlights: string[];
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
  year?: string;
  href?: string;
}

export interface NoteSection {
  id: string;
  title: string;
  kicker: string;
  body: string[];
  items?: string[];
  /**
   * When true the section is an editable placeholder: the UI labels it
   * clearly as "still being written" instead of presenting it as fact.
   */
  placeholder?: boolean;
}

export interface Portfolio {
  profile: Profile;
  experience: Experience[];
  research: Research[];
  projects: Project[];
  skills: SkillCategory[];
  education: Education[];
  certifications: Certification[];
  notes: NoteSection[];
}
