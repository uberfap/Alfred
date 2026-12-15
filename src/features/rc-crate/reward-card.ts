// SPDX-License-Identifier: AGPL-3.0-only
// Square-edged catalogue plate, matching the reel's visual tokens.
import sharp from 'sharp';
import { CARDS, DEFAULT_WHEEL, type Card } from './engine.ts';
import { CARD_EDGE, CARD_FACE, CARD_FONT, CARD_MUTED, CARD_TEXT, familyColor, TIER_COLORS } from './card-style.ts';
import { renderSpin, type RenderedSpin } from './spin-animation.ts';

const escapeXml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function rewardSvg(card: Card): string {
	const color = TIER_COLORS[card.tier];
	const ink = familyColor(card.set);
	const nameLength = Array.from(new Intl.Segmenter().segment(card.name)).length;
	const nameSize = Math.min(42, Math.floor(584 / (Math.max(1, nameLength) * 0.78)));
	const number = String(card.id + 1).padStart(3, '0');
	const familySize = CARDS.filter(c => c.set === card.set).length;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="190" viewBox="0 0 640 190">
	<rect width="640" height="190" fill="#111214"/>
	<rect x="6.5" y="6.5" width="627" height="177" fill="${CARD_FACE}" stroke="${CARD_EDGE}"/>
	<rect x="7" y="7" width="626" height="3" fill="${ink}"/>
	<g font-family="${CARD_FONT}">
		<text x="20" y="28" font-size="11" font-weight="bold" letter-spacing="1.7" fill="${CARD_TEXT}">RC CRATE</text>
		<text x="112" y="28" font-size="9" letter-spacing="1" fill="${CARD_MUTED}">SERIES 02 / REFERENCE CATALOGUE</text>
		<text x="619" y="28" font-size="12" font-weight="bold" text-anchor="end" letter-spacing="1.2" fill="${color}">${card.tier.toUpperCase()}</text>
		<rect x="19" y="37" width="601" height="20" fill="#13171c" stroke="${CARD_EDGE}" stroke-width=".5"/>
		<rect x="19" y="37" width="3" height="20" fill="${ink}"/>
		<text x="29" y="51" font-size="10" font-weight="bold" letter-spacing=".8" fill="${ink}">${escapeXml(card.set.toUpperCase())}</text>
		<text x="610" y="51" font-size="10" text-anchor="end" fill="${CARD_MUTED}">NO. ${number} / ${CARDS.length}</text>
		<text x="19" y="106" font-size="${nameSize}" font-weight="bold" fill="${CARD_TEXT}">${escapeXml(card.name)}</text>
		<path d="M19 119H620" stroke="${CARD_EDGE}"/>
		<text x="20" y="136" font-size="9" letter-spacing=".9" fill="${CARD_MUTED}">CATALOGUE INDEX</text>
		<text x="244" y="136" font-size="9" letter-spacing=".9" fill="${CARD_MUTED}">SET SIZE</text>
		<text x="20" y="153" font-size="14" font-weight="bold" fill="${CARD_TEXT}">${number} / ${CARDS.length}</text>
		<text x="244" y="153" font-size="14" font-weight="bold" fill="${CARD_TEXT}">${familySize} cards</text>
		<text x="619" y="153" text-anchor="end" font-size="10" fill="${CARD_MUTED}">FICTIONAL COLLECTIBLE</text>
		<path d="M19 163H620" stroke="${CARD_EDGE}" stroke-width=".7"/>
		<text x="20" y="176" font-size="9" letter-spacing="1.2" fill="${CARD_MUTED}">ALBERT THE DEALER</text>
	</g>
	<rect x="7" y="181" width="626" height="2" fill="${color}"/>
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
