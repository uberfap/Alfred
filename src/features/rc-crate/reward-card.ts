// SPDX-License-Identifier: AGPL-3.0-only
// Dedicated collectible artwork. The original Alfred reel remains unchanged.
import sharp from 'sharp';
import { CARDS, DEFAULT_WHEEL, TIERS, type Card, type Tier } from './engine.ts';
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

/** Dark catalogue plate. Family illustration is decorative; profile counts are real. */
export function rewardSvg(card: Card): string {
	const color = COLORS[card.tier];
	const theme = THEMES[card.set] ?? fallback;
	const nameLength = Array.from(new Intl.Segmenter().segment(card.name)).length;
	const nameSize = Math.min(37, Math.floor(385 / (Math.max(1, nameLength) * .78)));
	const number = String(card.id + 1).padStart(3, '0');
	const family = CARDS.filter(c => c.set === card.set);
	const familyNumber = String(Object.keys(THEMES).indexOf(card.set) + 1).padStart(2, '0');
	const tierIndex = TIERS.indexOf(card.tier);
	const counts = TIERS.map(t => family.filter(c => c.tier === t).length);
	const maxCount = Math.max(1, ...counts);
	const bars = counts.map((count, i) => {
		const x = 444 + i * 36;
		const h = count / maxCount * 17;
		const shade = COLORS[TIERS[i]!];
		return `<rect x="${x}" y="${163 - h}" width="19" height="${h}" rx="1" fill="${shade}" opacity=".72"/><text x="${x + 9.5}" y="174" text-anchor="middle" fill="#b4bbc5" font-size="8">${['C','U','R','E','L'][i]}</text><text x="${x + 9.5}" y="${159 - h}" text-anchor="middle" fill="#dce0e7" font-size="8">${count}</text>`;
	}).join('');
	const marks = TIERS.map((_, i) => `<rect x="${573 + i * 9}" y="20" width="6" height="3" rx="1" fill="${color}" opacity="${i <= tierIndex ? 1 : .22}"/>`).join('');
	return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="190" viewBox="0 0 640 190">
	<defs>
		<linearGradient id="paper" x2="1" y2="1"><stop stop-color="#181c22"/><stop offset="1" stop-color="#101318"/></linearGradient>
		<linearGradient id="family"><stop stop-color="${theme.paper}"/><stop offset="1" stop-color="#14171d"/></linearGradient>
		<radialGradient id="wash"><stop stop-color="${theme.ink}" stop-opacity=".2"/><stop offset="1" stop-color="${theme.ink}" stop-opacity="0"/></radialGradient>
		<pattern id="grain" width="17" height="13" patternUnits="userSpaceOnUse"><path d="M2 3h1m8 7h1m6 -5h1M5 11h1" stroke="#b3bfce" stroke-opacity=".07"/></pattern>
		<clipPath id="art"><rect x="427" y="58" width="201" height="65" rx="3"/></clipPath>
	</defs>
	<rect x="1" y="1" width="638" height="188" rx="8" fill="url(#paper)" stroke="#505965" stroke-width="1.5"/>
	<rect x="6" y="6" width="628" height="178" rx="5" fill="url(#grain)" stroke="#343c46"/>
	<path d="M10 10H52M10 10V32M630 180H588M630 180V158" fill="none" stroke="${color}" stroke-width="1.5"/>
	<g font-family="DejaVu Sans, sans-serif">
		<text x="19" y="24" font-size="11" font-weight="bold" letter-spacing="1.7" fill="#f3f0e9">RC CRATE</text>
		<text x="107" y="24" font-size="9" letter-spacing="1.1" fill="#9ea8b5">SERIES 02 / REFERENCE CATALOGUE</text>
		${marks}
		<rect x="12" y="34" width="404" height="20" rx="2" fill="url(#family)" stroke="${theme.ink}" stroke-opacity=".3"/>
		<rect x="12" y="34" width="3" height="20" fill="${theme.ink}"/>
		<text x="22" y="48" font-size="10" font-weight="bold" letter-spacing=".8" fill="${theme.ink}">${escapeXml(card.set.toUpperCase())}</text>
		<text x="407" y="48" font-size="9" text-anchor="end" fill="#c4cbd4">FAMILY ${familyNumber} / 12</text>
		<text x="428" y="44" font-size="9" letter-spacing="1" fill="#a5aeba">GAME RARITY</text>
		<text x="620" y="46" font-size="13" font-weight="bold" text-anchor="end" fill="${color}">${card.tier.toUpperCase()}</text>
		<text x="19" y="100" font-family="Georgia, DejaVu Serif, serif" font-size="${nameSize}" font-weight="bold" fill="#f1eee8">${escapeXml(card.name)}</text>
		<path d="M19 113H405" stroke="#4b5562" stroke-width=".8"/>
		<text x="19" y="127" font-size="9" letter-spacing="1.1" fill="#9ea8b5">CATALOGUE INDEX</text>
		<text x="219" y="127" font-size="9" letter-spacing="1.1" fill="#9ea8b5">SET SIZE</text>
		<text x="19" y="147" font-size="15" font-weight="bold" fill="#e1e4e9">NO. ${number} / 464</text>
		<text x="219" y="147" font-size="15" font-weight="bold" fill="#e1e4e9">${family.length} cards</text>
		<path d="M19 156H405" stroke="#4b5562" stroke-width=".8"/>
		<text x="19" y="171" font-size="9" letter-spacing="1.5" fill="#aeb7c2">ALBERT THE DEALER</text>
		<text x="405" y="171" text-anchor="end" font-size="9" letter-spacing=".5" fill="#aeb7c2">FICTIONAL COLLECTIBLE</text>
		<rect x="427" y="58" width="201" height="65" rx="3" fill="${theme.paper}"/>
		<g clip-path="url(#art)">
			<g transform="translate(427 30) scale(.86 .65)">
				<ellipse cx="118" cy="87" rx="155" ry="120" fill="url(#wash)"/>
				<g fill="none" stroke="${theme.ink}" stroke-width="1">${motifArt(theme, card.id)}</g>
			</g>
		</g>
		<rect x="427" y="58" width="201" height="65" rx="3" fill="none" stroke="${theme.ink}" stroke-opacity=".4"/>
		<text x="436" y="70" font-size="7" letter-spacing="1" fill="#f0f0eb">FAMILY ART</text>
		<text x="428" y="135" font-size="8" letter-spacing=".9" fill="#aeb7c2">SET PROFILE / CARD COUNTS</text>
		<path d="M436 163H620" stroke="#59616d" stroke-width=".7"/>
		${bars}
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
