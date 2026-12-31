// Boxes that open under a button (Menu.astro). They close on a press anywhere else, and on Escape. One that asks for
// something puts the cursor there.
document.querySelectorAll<HTMLDetailsElement>('[data-menu]').forEach((menu) => {
  document.addEventListener('click', ({ target }) => {
    if (menu.open && target instanceof Node && !menu.contains(target)) menu.open = false;
  });
  menu.addEventListener('keydown', ({ key }) => {
    if (key !== 'Escape' || !menu.open) return;
    menu.open = false;
    menu.querySelector('summary')?.focus();
  });
  menu.addEventListener('toggle', () => {
    if (menu.open) menu.querySelector<HTMLInputElement>('input[type="email"]')?.focus({ preventScroll: true });
  });
});
