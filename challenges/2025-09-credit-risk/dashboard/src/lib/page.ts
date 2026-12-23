/** What the linked charts show, and its own page (lib/linked.ts). No chart here links single names: only totals are published. */
export const page: { noun: string; href: ((name: string) => string) | null } = {
  noun: 'group',
  href: null,
};
