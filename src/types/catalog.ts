export type CoverstockCategory = "Solid" | "Pearl" | "Hybrid" | "Urethane" | "Polyester";
export type CoreType = "Symmetric" | "Asymmetric";
export type Manufacturer =
  | "Storm" | "Roto Grip" | "900 Global" | "Motiv" | "Pyramid"
  // The Brunswick family (ADR-135)
  | "Brunswick" | "Hammer" | "Ebonite" | "Track" | "Radical" | "DV8" | "Columbia 300"
  | "Swag"; // ADR-287

/** Every brand, in the order the catalog's brand filter lists them. */
export const MANUFACTURERS: readonly Manufacturer[] = [
  "Storm", "Roto Grip", "900 Global", "Motiv", "Brunswick", "Hammer", "Ebonite",
  "Track", "Radical", "DV8", "Columbia 300", "Pyramid", "Swag"
];

export interface WeightSpec {
  weight: number;       // pounds, e.g. 15
  rg: number | null;
  diff: number | null;
  mbDiff: number | null;
}

export const DEFAULT_WEIGHT = 15;

/**
 * A single color variant of a ball. Specs are shared across colorways (same
 * core/coverstock), so colorways differ only by SKU, color name, and image.
 * colorways[0] is the default shown in the catalog. Image fields are optional
 * and populated by the image pipeline (Phase 6); null/undefined until then.
 */
export interface Colorway {
  sku: string;
  color: string | null;
  imageThumb?: string | null;   // "/catalog/img/<hash>-thumb.webp"
  imageFull?: string | null;    // "/catalog/img/<hash>-full.webp"
}

export interface CatalogBall {
  id: string;              // stable: slug(`${brand}-${name}-${releaseYear}`)
  brand: Manufacturer;
  name: string;
  releaseDate: string | null;   // yyyy, yyyy-mm or yyyy-mm-dd, as precise as the source (ADR-134); null if unknown
  releaseYear: number | null;
  coverstockRaw: string;        // exact source string, preserved
  coverstockCategory: CoverstockCategory | null; // null = unclassified (flag in PR)
  factoryFinish: string | null;
  coreName: string | null;
  coreType: CoreType | null;    // Asymmetric if MB Diff present & > 0, else Symmetric
  rg: number | null;
  diff: number | null;
  mbDiff: number | null;
  imageThumb: string | null;    // "/catalog/img/<hash>-thumb.webp"
  imageFull: string | null;     // "/catalog/img/<hash>-full.webp"
  sourceUrl: string;            // where the specs were read from
  /**
   * The manufacturer's own page for this ball, where one exists. Distinct from
   * sourceUrl, which records where the specs were read and is often a
   * third-party database. MOTIV's licence requires a link to theirs from any
   * ball that has one, so a row can cite one origin and link to another.
   */
  productUrl?: string | null;
  weights?: WeightSpec[];       // per-weight specs; top-level rg/diff/mbDiff = 15 lb default
  colorways?: Colorway[];       // color variants; colorways[0] is the default
}

export interface CatalogManifest {
  version: number;       // monotonically increasing
  generatedAt: string;   // ISO timestamp
  ballCount: number;
  hash: string;          // hash of catalog.json contents
}
