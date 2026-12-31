/** Set by components/site/LookSwitch.astro and components/site/factory/ValleyHero.astro, before the page is drawn. */
interface Window {
  /** Where the pictures of the current color scheme are. */
  lookFolder: () => string;
  /** Puts the hero's picture and loops into the current color scheme. */
  valleyLook: () => void;
}
