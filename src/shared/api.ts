/**
 * The types of the bodies the `/api` routes answer with, shared by the backend that produces
 * them and the web app that reads them. Types only. `HealthResponse` lives in `health.ts`.
 */

/** A structured, renderable error: identity and category without a raw stack or leaked stderr. */
export interface StructuredError {
  kind: "validation" | "tool" | "unknown";
  message: string;
  /** Individual validation messages, when the failure was a validation error. */
  details?: string[];
}

/** The completed and total checkbox counts for one or more task files. */
export interface Progress {
  completed: number;
  total: number;
}

/** A resolved schema name and whether it was declared or inferred from the fallback. */
export interface ResolvedSchema {
  name: string;
  /** True when no `.openspec.yaml` declared the schema and the project default was assumed. */
  inferred: boolean;
}

export interface ArtifactFile {
  /** Absolute path on disk. */
  path: string;
  /** Path relative to the project root, for display. */
  relPath: string;
  /**
   * Display label: the basename without extension when unique among the artifact's files,
   * else the distinguishing parent directory name.
   */
  label: string;
  markdown: string;
}

/** One artifact in schema order, with its files. `status` is absent for archived changes. */
export interface ResolvedArtifact {
  id: string;
  status?: string;
  /**
   * Whether the schema permits many files, not whether there are many: `specs` is a
   * collection even with one file; `proposal`, `design` and `tasks` never are.
   */
  collection: boolean;
  /** The ids of dependency artifacts still missing; present only for a `blocked` binary artifact. */
  missingDeps?: string[];
  /** Set by the archived detail route on spec-delta artifacts, to frame them as history. */
  historical?: boolean;
  files: ArtifactFile[];
  /**
   * Present only when this artifact's files could not be read. `files` is then empty and the
   * artifact's siblings are unaffected.
   */
  error?: StructuredError;
}

/** One entry in a changes list: either a resolved change or, on failure, one carrying an `error`. */
export interface ChangeListItem {
  name: string;
  archived: boolean;
  /** The binary's list status for an active change; absent for archived changes. */
  status?: string;
  completedTasks: number;
  totalTasks: number;
  lastModified?: string;
  schema?: ResolvedSchema;
  /**
   * The change's current directory (the archived one once archived), absent if it failed to
   * resolve. Relative to the project root, so the tooltip never leaks the local filesystem.
   */
  path?: string;
  /** Present only when this change failed to resolve; its other fields are then best-effort. */
  error?: StructuredError;
}

/**
 * The result of `GET /api/changes`. Archived changes come from the filesystem, so a broken or
 * missing binary yields a partial list rather than none.
 */
export interface ChangeListResult {
  changes: ChangeListItem[];
  /** Present only when the active-change list failed; `changes` then holds archived changes only. */
  error?: StructuredError;
}

/** A change's full detail: its artifacts and recomputed progress, in one uniform shape. */
export interface ResolvedChange {
  name: string;
  archived: boolean;
  schema: ResolvedSchema;
  artifacts: ResolvedArtifact[];
  /** Progress recomputed from the change's task files — independent of the `list --json` count. */
  progress: Progress;
  /**
   * Present only when the tasks could not be read: the zeroes in `progress` mean "unknown".
   * Set server-side because which artifact carries the tasks is a schema concern.
   */
  progressUnknown?: boolean;
  /** The binary's suggested next steps; present only for the binary source. */
  nextSteps?: string[];
}

/** One archived change discovered on the filesystem, with its name and archived date. */
export interface ArchivedChangeSummary {
  name: string;
  /** The `YYYY-MM-DD` date recovered from the archive directory's name prefix. */
  archivedDate: string;
  /** The change's archived directory, relative to the project root, for the row tooltip. */
  path: string;
}

/** One spec as reported by `list --specs --json`. */
export interface SpecSummary {
  id: string;
  requirementCount: number;
}

/** A spec body, as reported by `show <id> --type spec --json`. */
export interface SpecDetail {
  id: string;
  title: string;
  overview?: string;
  requirementCount: number;
  requirements: Array<{ text: string; scenarios: Array<{ rawText: string }> }>;
}

/**
 * The result of `GET /api/specs/:id`. The raw markdown is always present; `index` and `error`
 * are mutually exclusive, and a malformed spec carries only `error`.
 */
export interface ResolvedSpec {
  id: string;
  index?: SpecDetail;
  markdown: string;
  error?: StructuredError;
}
