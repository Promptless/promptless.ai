/** Values and markers of the `access` frontmatter field. Dependency-free so every runtime can import it. */

/** The `access` value that restricts a page to signed-in users. */
export const SIGNED_IN = 'signed-in';

/** Every valid `access` value. `public` is the default. */
export const ACCESS_VALUES: readonly string[] = ['public', SIGNED_IN];

/** `<meta>` name the build adds to every signed-in page; the leak check finds gated HTML by it. */
export const ACCESS_META_NAME = 'starlight-access';
