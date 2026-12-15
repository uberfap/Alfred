// SPDX-License-Identifier: AGPL-3.0-only
// Shared visual tokens for the opening reel and the final catalogue plate.
import type { Tier } from './engine.ts';

export const CARD_FACE = '#181c22';
export const CARD_EDGE = '#424a54';
export const CARD_TEXT = '#f1eee8';
export const CARD_MUTED = '#aeb7c2';
export const CARD_FONT = 'DejaVu Sans, sans-serif';
export const TIER_COLORS: Record<Tier, string> = {
	common: '#8b98ad',
	uncommon: '#4f8cff',
	rare: '#b45cff',
	epic: '#ff6abe',
	legendary: '#f7d04a',
};
const FAMILY_COLORS: Record<string, string> = {
	Pyros: '#c89777',
	Tryptamines: '#9abfb7',
	Nitazenes: '#b5a4c6',
	Cathinones: '#c39a9d',
	Dissociatives: '#8eb8cd',
	Phenethylamines: '#d3bd8e',
	Lysergamides: '#b7a3d4',
	'Amphetamines & related': '#9cb8d8',
	Benzodiazepines: '#a5bba0',
	Stimulants: '#cabb88',
	Cannabinoids: '#a5be8c',
	Classics: '#cbb49d',
};
export const familyColor = (set: string): string => FAMILY_COLORS[set] ?? '#b4bdc8';
