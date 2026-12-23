/** What the linked charts show, and its own page (lib/linked.ts). */
export const page: { noun: string; href: ((name: string) => string) | null } = {
  noun: 'country',
  href: (name) => `#countries/${encodeURIComponent(name)}`,
};
