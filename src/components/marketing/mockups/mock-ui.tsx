import type { CSSProperties } from "react";

/** Stagger index for the .mk-* entrance classes. */
export const d = (i: number) => ({ "--i": i }) as CSSProperties;
