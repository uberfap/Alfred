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

/** Stable abstract artwork keyed to the collectible ID, never the game RNG. */
export function crystalArt(id: number, color: string): string {
	const seed = (Math.imul(id + 1, 2654435761) >>> 0);
	const sides = 5 + (seed % 4);
	const rotation = ((seed >>> 8) % 360) * Math.PI / 180;
	const outline = Array.from({ length: sides }, (_, i) => {
		const angle = rotation + i * Math.PI * 2 / sides;
		const radius = 43 + ((seed >>> (i * 3)) & 15);
		return [Math.round(109 + Math.cos(angle) * radius), Math.round(92 + Math.sin(angle) * radius)] as const;
	});
	const center = [100 + ((seed >>> 16) % 19), 83 + ((seed >>> 24) % 19)] as const;
	const facets = outline.map((point, i) => {
		const next = outline[(i + 1) % outline.length]!;
		const opacity = [0.2, 0.65, 0.35, 0.85][(i + seed) % 4]!;
		return `<polygon points="${center.join(',')} ${point.join(',')} ${next.join(',')}" fill="${i % 3 === 0 ? '#e5e9f2' : color}" fill-opacity="${opacity}" stroke="${color}" stroke-opacity=".65"/>`;
	}).join('');
	const ring = outline.map(point => point.join(',')).join(' ');
	return `<polygon points="${ring}" fill="#10131b" stroke="${color}" stroke-width="2"/>${facets}<polygon points="${ring}" fill="none" stroke="#edf0f9" stroke-opacity=".45"/>`;
}

export function rewardSvg(card: Card): string {
	const color = COLORS[card.tier];
	const nameLength = Array.from(new Intl.Segmenter().segment(card.name)).length;
	const nameSize = Math.min(42, Math.floor(385 / (Math.max(1, nameLength) * 0.76)));
	const number = String(card.id + 1).padStart(3, '0');
	const tierIndex = Object.keys(COLORS).indexOf(card.tier);
	const marks = Array.from({ length: 5 }, (_, i) => `<rect x="${234 + i * 13}" y="29" width="9" height="3" rx="1.5" fill="${color}" opacity="${i <= tierIndex ? 1 : .16}"/>`).join('');
	return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="190" viewBox="0 0 640 190">
	<defs>
		<linearGradient id="bg" x2="1" y2="1"><stop stop-color="#181c27"/><stop offset="1" stop-color="#101117"/></linearGradient>
		<radialGradient id="halo"><stop stop-color="${color}" stop-opacity=".18"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
		<pattern id="grid" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M14 0H0V14" fill="none" stroke="${color}" stroke-opacity=".09"/></pattern>
		<clipPath id="panel"><rect x="10" y="10" width="198" height="170" rx="7"/></clipPath>
	</defs>
	<rect x="1" y="1" width="638" height="188" rx="10" fill="url(#bg)" stroke="${color}" stroke-opacity=".7" stroke-width="2"/>
	<g clip-path="url(#panel)">
		<rect x="10" y="10" width="198" height="170" fill="#12151e"/>
		<rect x="10" y="10" width="198" height="170" fill="url(#grid)"/>
		<circle cx="109" cy="92" r="95" fill="url(#halo)"/>
		<circle cx="109" cy="92" r="68" fill="none" stroke="${color}" stroke-opacity=".25"/>
		<circle cx="109" cy="92" r="60" fill="none" stroke="${color}" stroke-opacity=".23" stroke-dasharray="2 7"/>
		<path d="M24 92H194M109 15V169" stroke="${color}" stroke-opacity=".13"/>
		${crystalArt(card.id, color)}
	</g>
	<rect x="10" y="10" width="198" height="170" rx="7" fill="none" stroke="${color}" stroke-opacity=".35"/>
	<g font-family="DejaVu Sans, sans-serif">
		<text x="23" y="26" fill="#b9bfcc" font-size="9" letter-spacing="1.8">RC / 02</text>
		<text x="195" y="169" text-anchor="end" fill="#a5a9b5" font-size="9">SPECIMEN ${number}</text>
		${marks}
		<text x="234" y="51" fill="${color}" font-size="13" font-weight="bold" letter-spacing="2">${card.tier.toUpperCase()}</text>
		<text x="615" y="33" text-anchor="end" fill="#a5a9b5" font-size="11">NO. ${number} / 464</text>
		<text x="231" y="101" font-size="${nameSize}" font-weight="bold" fill="#f5f6fa">${escapeXml(card.name)}</text>
		<text x="234" y="126" fill="#b9bfcc" font-size="15">${escapeXml(card.set)}</text>
		<path d="M234 143H615" stroke="${color}" stroke-opacity=".3"/>
		<text x="234" y="165" fill="#a5a9b5" font-size="11" letter-spacing=".8">ALBERT THE DEALER</text>
		<text x="615" y="165" text-anchor="end" fill="${color}" font-size="11" font-weight="bold">RC CRATE</text>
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
