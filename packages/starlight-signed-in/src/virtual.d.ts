declare module 'virtual:starlight-signed-in/config' {
  /** Route paths of signed-in pages, computed from frontmatter for this build. */
  export const gatedPaths: readonly string[];
  /** Astro `base` without a trailing slash (`''` for `/`). */
  export const base: string;
}
