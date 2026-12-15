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

export function rewardSvg(card: Card): string {
	const color = COLORS[card.tier];
	const nameLength = Array.from(new Intl.Segmenter().segment(card.name)).length;
	const nameSize = Math.min(42, Math.floor(400 / (Math.max(1, nameLength) * 0.72)));
	const number = String(card.id + 1).padStart(3, '0');
	return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="190" viewBox="0 0 640 190">
	<defs>
		<linearGradient id="bg"><stop stop-color="#161821"/><stop offset="1" stop-color="#101116"/></linearGradient>
		<radialGradient id="halo"><stop stop-color="${color}" stop-opacity=".2"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
		<linearGradient id="gem" x2="1" y2="1"><stop stop-color="#e7eaf1"/><stop offset=".45" stop-color="${color}"/><stop offset="1" stop-color="#151825"/></linearGradient>
		<pattern id="grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="${color}" stroke-opacity=".065"/></pattern>
	</defs>
	<rect x="1" y="1" width="638" height="188" rx="12" fill="url(#bg)" stroke="${color}" stroke-opacity=".85" stroke-width="2"/>
	<rect x="12" y="12" width="156" height="166" rx="8" fill="#12141b" stroke="${color}" stroke-opacity=".25"/>
	<rect x="13" y="13" width="154" height="164" rx="8" fill="url(#grid)"/>
	<circle cx="90" cy="94" r="79" fill="url(#halo)"/>
	<circle cx="90" cy="94" r="54" fill="none" stroke="${color}" stroke-opacity=".32" stroke-dasharray="3 5"/>
	<circle cx="90" cy="94" r="43" fill="none" stroke="${color}" stroke-opacity=".2"/>
	<g stroke="${color}" stroke-linejoin="round" stroke-width="1">
		<path d="M90 39 130 72 119 121 90 148 61 121 50 72Z" fill="url(#gem)" fill-opacity=".72"/>
		<path d="M90 39 90 91 50 72Z" fill="#f3f5ff" fill-opacity=".36"/>
		<path d="M90 39 130 72 90 91Z" fill="${color}" fill-opacity=".65"/>
		<path d="M50 72 90 91 61 121Z" fill="${color}" fill-opacity=".35"/>
		<path d="M130 72 119 121 90 91Z" fill="#12141b" fill-opacity=".55"/>
		<path d="M61 121 90 91 90 148Z" fill="${color}" fill-opacity=".78"/>
		<path d="M90 91 119 121 90 148Z" fill="#12141b" fill-opacity=".4"/>
	</g>
	<g font-family="DejaVu Sans, sans-serif">
		<text x="90" y="30" text-anchor="middle" fill="${color}" font-size="9" font-weight="bold" letter-spacing="2">RC CRATE</text>
		<text x="90" y="169" text-anchor="middle" fill="#a5a9b5" font-size="10">SERIES 02</text>
		<rect x="190" y="20" width="5" height="23" rx="2.5" fill="${color}"/>
		<text x="205" y="36" fill="${color}" font-size="13" font-weight="bold" letter-spacing="2">${card.tier.toUpperCase()}</text>
		<text x="615" y="36" text-anchor="end" fill="#a5a9b5" font-size="11">NO. ${number} / 464</text>
		<text x="190" y="94" font-size="${nameSize}" font-weight="bold" fill="#f5f6fa">${escapeXml(card.name)}</text>
		<text x="192" y="121" fill="#c1c5d0" font-size="16">${escapeXml(card.set)}</text>
		<path d="M190 138H615" stroke="${color}" stroke-opacity=".3"/>
		<text x="190" y="160" fill="#a5a9b5" font-size="11" letter-spacing="1">ALBERT THE DEALER</text>
		<text x="615" y="160" text-anchor="end" fill="${color}" font-size="11" font-weight="bold">COLLECTIBLE CARD</text>
	</g>
	<rect x="190" y="173" width="425" height="3" rx="1.5" fill="${color}" fill-opacity=".8"/>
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
