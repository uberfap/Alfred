// SPDX-License-Identifier: AGPL-3.0-only
// Dedicated collectible artwork. The original Alfred reel remains unchanged.
import sharp from 'sharp';
import { DEFAULT_WHEEL, type Card, type Tier } from './engine.ts';
import { renderSpin, type RenderedSpin } from './spin-animation.ts';

const COLORS: Record<Tier, string> = {
	common: '#8b98ad',
	uncommon: '#4f8cff',
	rare: '#b45cff',
	epic: '#ff6abe',
	legendary: '#f7d04a',
};
const escapeXml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// Family artwork is an abstract editorial illustration, not a chemical diagram.
// Each family has a deliberately distinct visual grammar and background palette.
type Theme = { ink: string; paper: string; motif: string; align: 'left' | 'right' };
const THEMES: Record<string, Theme> = {
	Pyros: { ink: '#e7aa7a', paper: '#291c22', motif: 'strata', align: 'right' },
	Tryptamines: { ink: '#a8d1c7', paper: '#132d35', motif: 'engraving', align: 'right' },
	Nitazenes: { ink: '#cfb9da', paper: '#252334', motif: 'lattice', align: 'left' },
	Cathinones: { ink: '#d9a1a0', paper: '#39272f', motif: 'contour', align: 'right' },
	Dissociatives: { ink: '#98cddd', paper: '#102d3a', motif: 'interference', align: 'left' },
	Phenethylamines: { ink: '#ead1a0', paper: '#343127', motif: 'orbit', align: 'right' },
	Lysergamides: { ink: '#d0b1e6', paper: '#2a2344', motif: 'prism', align: 'left' },
	'Amphetamines & related': { ink: '#c4d9ef', paper: '#172d46', motif: 'spectral', align: 'right' },
	Benzodiazepines: { ink: '#b8cdb5', paper: '#233931', motif: 'waves', align: 'left' },
	Stimulants: { ink: '#e4ce8d', paper: '#343023', motif: 'rays', align: 'right' },
	Cannabinoids: { ink: '#b8cf99', paper: '#203b2e', motif: 'veins', align: 'left' },
	Classics: { ink: '#ddc5a9', paper: '#3a302a', motif: 'archive', align: 'right' },
};
const fallback: Theme = { ink: '#c3cdd5', paper: '#1e2833', motif: 'archive', align: 'right' };

function motifArt(theme: Theme, id: number): string {
	const shift = id % 17;
	const lines = (count: number, draw: (i: number) => string) => Array.from({ length: count }, (_, i) => draw(i)).join('');
	switch (theme.motif) {
		case 'strata':
			return lines(22, (i) => `<path d="M-20 ${i * 12 - 90} L75 ${i * 12 - 33} L130 ${i * 12 - 70} L235 ${i * 12 - 12} L300 ${i * 12 - 45}" stroke-width="${i % 5 === 0 ? 2 : 0.8}" opacity="${i % 5 === 0 ? .9 : .5}"/>`);
		case 'engraving':
			return lines(48, (i) => {
				const a = i * Math.PI / 24;
				return `<path d="M118 180 Q${118 + Math.cos(a) * 55} ${90 + Math.sin(a) * 30} ${118 + Math.cos(a) * 146} ${88 + Math.sin(a) * 146}" opacity=".72"/>`;
			});
		case 'lattice':
			return lines(36, (i) => `<rect x="${(i % 6) * 41 - 8}" y="${Math.floor(i / 6) * 35 - 8}" width="28" height="28" transform="rotate(45 112 90)" opacity="${i % 4 === 0 ? .9 : .35}"/>`);
		case 'contour':
			return lines(23, (i) => `<ellipse cx="${116 + Math.sin(i / 4) * 13}" cy="92" rx="${10 + i * 6}" ry="${8 + i * 4}" transform="rotate(-32 116 92)" opacity=".67"/>`);
		case 'interference':
			return lines(18, (i) => `<circle cx="65" cy="85" r="${i * 8 + 5}" opacity=".48"/><circle cx="166" cy="105" r="${i * 8 + 5}" opacity=".48"/>`);
		case 'orbit':
			return lines(12, (i) => `<ellipse cx="115" cy="95" rx="98" ry="37" transform="rotate(${i * 15 + shift} 115 95)" opacity=".52"/>`);
		case 'prism':
			return lines(18, (i) => `<path d="M-10 ${i * 12 - 25} L105 ${i * 12 + 7} L160 ${i * 12 - 40} L260 ${i * 12 + 38}" opacity=".7"/>`);
		case 'spectral':
			return lines(47, (i) => {
				const h = 16 + Math.abs(Math.sin(i * 1.71 + shift) * Math.cos(i * .49)) * 118;
				return `<path d="M${i * 5} 155 V${155 - h}" stroke-width="${i % 7 === 0 ? 2.8 : 1.2}" opacity=".83"/>`;
			});
		case 'waves':
			return lines(24, (i) => `<path d="M-15 ${i * 9 - 18} C50 ${i * 9 - 65} 145 ${i * 9 + 32} 250 ${i * 9 - 18}" opacity=".62"/>`);
		case 'rays':
			return lines(48, (i) => {
				const a = i * Math.PI / 24;
				return `<path d="M${115 + Math.cos(a) * 17} ${90 + Math.sin(a) * 17} L${115 + Math.cos(a) * 160} ${90 + Math.sin(a) * 160}" opacity="${i % 4 === 0 ? .95 : .45}"/>`;
			});
		case 'veins':
			return lines(16, (i) => `<path d="M118 184 Q${70 + i * 5} 75 ${-45 + i * 22} -8 M118 184 Q${160 - i * 5} 98 ${-35 + i * 22} 22" opacity=".58"/>`);
		default:
			return lines(17, (i) => `<path d="M${i * 16 - 16} 0 V190 M0 ${i * 12} H240" opacity="${i % 4 === 0 ? .65 : .18}"/>`);
	}
}

/** Stable family identity, with the original catalog as the only source of metadata. */
export function rewardSvg(card: Card): string {
	const color = COLORS[card.tier];
	const theme = THEMES[card.set] ?? fallback;
	const nameLength = Array.from(new Intl.Segmenter().segment(card.name)).length;
	const nameSize = Math.min(42, Math.floor(358 / (Math.max(1, nameLength) * .75)));
	const number = String(card.id + 1).padStart(3, '0');
	const artX = theme.align === 'left' ? 8 : 395;
	const textX = theme.align === 'left' ? 263 : 24;
	const textEnd = textX + 352;
	const tierIndex = Object.keys(COLORS).indexOf(card.tier);
	const marks = Array.from({ length: 5 }, (_, i) => `<rect x="${textEnd - 48 + i * 10}" y="27" width="7" height="3" rx="1" fill="${color}" opacity="${i <= tierIndex ? 1 : .22}"/>`).join('');
	return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="190" viewBox="0 0 640 190">
	<defs>
		<linearGradient id="paper" x2="1" y2="1"><stop stop-color="${theme.paper}"/><stop offset="1" stop-color="#111820"/></linearGradient>
		<radialGradient id="wash"><stop stop-color="${theme.ink}" stop-opacity=".19"/><stop offset="1" stop-color="${theme.ink}" stop-opacity="0"/></radialGradient>
		<pattern id="grain" width="19" height="13" patternUnits="userSpaceOnUse"><path d="M2 3h1m8 7h1m6 -5h1M5 11h1" stroke="${theme.ink}" stroke-opacity=".14"/></pattern>
		<clipPath id="art"><rect x="0" y="0" width="237" height="174" rx="5"/></clipPath>
	</defs>
	<rect x="1" y="1" width="638" height="188" rx="9" fill="url(#paper)" stroke="${color}" stroke-width="2"/>
	<rect x="7" y="7" width="626" height="176" rx="6" fill="url(#grain)" stroke="${theme.ink}" stroke-opacity=".3"/>
	<g transform="translate(${artX} 8)" clip-path="url(#art)">
		<rect width="237" height="174" fill="${theme.paper}"/>
		<ellipse cx="118" cy="87" rx="155" ry="120" fill="url(#wash)"/>
		<g fill="none" stroke="${theme.ink}" stroke-width="1">${motifArt(theme, card.id)}</g>
		<rect x=".5" y=".5" width="236" height="173" rx="5" fill="none" stroke="${theme.ink}" stroke-opacity=".5"/>
	</g>
	<g font-family="DejaVu Sans, sans-serif">
		<text x="${textX}" y="30" fill="${theme.ink}" font-size="10" letter-spacing="2">RC CRATE / SERIES 02</text>
		${marks}
		<path d="M${textX} 40H${textEnd}" stroke="${theme.ink}" stroke-opacity=".55"/>
		<text x="${textX}" y="57" fill="${color}" font-size="11" font-weight="bold" letter-spacing="2">${card.tier.toUpperCase()}</text>
		<text x="${textEnd}" y="57" text-anchor="end" fill="#d0d2d1" font-size="10">NO. ${number} / 464</text>
		<text x="${textX}" y="103" font-family="Georgia, DejaVu Serif, serif" font-size="${nameSize}" font-weight="bold" fill="#f3efe6">${escapeXml(card.name)}</text>
		<text x="${textX}" y="130" fill="${theme.ink}" font-size="15">${escapeXml(card.set)}</text>
		<path d="M${textX} 144H${textEnd}" stroke="${theme.ink}" stroke-opacity=".55"/>
		<text x="${textX}" y="164" fill="#d0d2d1" font-size="10" letter-spacing="1.5">ALBERT THE DEALER</text>
		<text x="${textEnd}" y="164" text-anchor="end" fill="${theme.ink}" font-size="10">COLLECTIBLE / 02</text>
	</g>
</svg>`;
}

export async function renderRewardCard(card: Card): Promise<RenderedSpin['result']> {
	return { name: 'card.png', data: await sharp(Buffer.from(rewardSvg(card))).png().toBuffer() };
}

export async function renderCaseOpening(card: Card): Promise<RenderedSpin> {
	const spin = await renderSpin(DEFAULT_WHEEL, card);
	try {
		return { ...spin, result: await renderRewardCard(card) };
	} catch {
		// If the dedicated artwork fails, retain Alfred's original result attachment.
		return spin;
	}
}
