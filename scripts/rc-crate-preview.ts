// Private RC Crate Discord preview utility. No game state is loaded or changed.
// Only the known test application can post; never run against production Alfred.
import { REST, Routes, ContainerBuilder, MediaGalleryBuilder, MediaGalleryItemBuilder, TextDisplayBuilder, MessageFlags } from 'discord.js';
import { loadConfig } from '../src/lib/config.ts';
import { CARDS } from '../src/features/rc-crate/engine.ts';
import { renderRewardCard } from '../src/features/rc-crate/reward-card.ts';

const token = process.env.DISCORD_TOKEN;
if (!token) throw Error('DISCORD_TOKEN is missing');
const rest = new REST({ version: '10' }).setToken(token);
const me = await rest.get(Routes.user()) as { id: string };
if (me.id !== '1582501862286950462') throw Error('Only Albert — RC Crate Test may use this utility');
const config = await loadConfig(process.env.CONFIG_PATH ?? 'config.yaml');
if (config.guildId !== '1161899207372853348' || !config.rcCrate) throw Error('Expected the configured private test guild');
const channel = await rest.get(Routes.channel(config.rcCrate.channelId)) as { guild_id?: string };
if (channel.guild_id !== config.guildId) throw Error('Preview channel is not in the test guild');
const families = process.argv.includes('--all') ? [...new Set(CARDS.map(c => c.set))] : ['Pyros', 'Amphetamines & related', 'Benzodiazepines'];
for (const set of families) {
	const card = CARDS.find(c => c.set === set && c.tier === 'uncommon') ?? CARDS.find(c => c.set === set);
	if (!card) throw Error('Unknown family: ' + set);
	const image = await renderRewardCard(card);
	const container = new ContainerBuilder()
		.addTextDisplayComponents(new TextDisplayBuilder().setContent('**RC Crate · Design preview** — ' + set + '\n-# No opening or token charge.'))
		.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL('attachment://' + image.name)));
	await rest.post(Routes.channelMessages(config.rcCrate.channelId), {
		body: { components: [container.toJSON()], flags: MessageFlags.IsComponentsV2, allowed_mentions: { parse: [] } },
		files: [{ name: image.name, data: image.data }],
	});
	console.log('Posted:', set, card.name);
}
