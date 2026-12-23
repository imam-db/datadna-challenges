/** What the linked charts show, and its own page (lib/linked.ts). A store has none: it is too small to read on its own. */
export const page: { noun: string; href: ((name: string) => string) | null } = {
  noun: 'store',
  href: null,
};
