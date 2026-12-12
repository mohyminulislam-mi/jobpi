/** Edit Profile sections, in nav order (server page + client app both use them). */
export const EDIT_SECTION_KEYS = ['basic', 'education', 'experience', 'skills', 'documents', 'preferences', 'privacy'] as const;
export type EditSection = (typeof EDIT_SECTION_KEYS)[number];

export const isEditSection = (s: unknown): s is EditSection => EDIT_SECTION_KEYS.includes(s as EditSection);
