// Private RC Crate development utility. Do not include in the upstream integration.
import { REST, Routes } from 'discord.js';
import { MongoClient } from 'mongodb';
import { loadConfig } from '../src/lib/config.ts';
import { parseEnv } from '../src/lib/env.ts';
import { COLLECTION } from '../src/features/rc-crate/economy-repository.ts';
import { playerKey, type PlayerState } from '../src/features/rc-crate/economy.ts';

const TEST_APP = '1582501862286950462';
const TEST_GUILD = '1161899207372853348';
const GRANT = 500;
const userId = process.argv[2];
if (!userId || process.argv.length !== 3) throw Error('Usage: node --env-file=.env scripts/rc-crate-refill.ts YOUR_DISCORD_USER_ID');
const key = playerKey({ guildId: TEST_GUILD, userId });
const env = parseEnv();
if (env.NODE_ENV === 'production' || env.DATABASE_NAME !== 'rc_crate_test')
	throw Error('Refill is restricted to the rc_crate_test development database');
const url = new URL(env.DATABASE_URL);
if (url.protocol !== 'mongodb:' || url.hostname !== '127.0.0.1' || url.port !== '10260' || url.pathname !== '/' || url.search || url.hash)
	throw Error('Expected the local DocumentDB development connection at 127.0.0.1:10260');
const config = await loadConfig(env.CONFIG_PATH);
if (config.guildId !== TEST_GUILD || !config.rcCrate) throw Error('Expected the private test guild configuration');
const rest = new REST({ version: '10' }).setToken(env.DISCORD_TOKEN);
const me = await rest.get(Routes.user()) as { id: string };
if (me.id !== TEST_APP) throw Error('Only Albert — RC Crate Test may use this utility');
const member = await rest.get(Routes.guildMember(TEST_GUILD, userId)) as { user?: { id: string; bot?: boolean } };
if (member.user?.id !== userId || member.user.bot) throw Error('Expected a human member of the private test guild');

const client = new MongoClient(env.DATABASE_URL, { serverSelectionTimeoutMS: 5000 });
try {
	await client.connect();
	const players = client.db(env.DATABASE_NAME).collection<PlayerState>(COLLECTION);
	const before = await players.findOne({ _id: key });
	if (!before) throw Error('Run /case balance once in the test server to initialize your wallet');
	if (before.schemaVersion !== 1 || !Number.isSafeInteger(before.balance) || before.balance < 0 ||
		!Number.isSafeInteger(before.version) || before.version < 0 ||
		!Number.isSafeInteger(before.balance + GRANT) || !Number.isSafeInteger(before.version + 1))
		throw Error('Unsupported or invalid player state; no change made');
	// Versioned atomic increment: concurrent game actions cannot overwrite the grant.
	// Inventory, claim dates and receipts are never edited.
	const result = await players.updateOne(
		{ _id: key, schemaVersion: 1, version: before.version, balance: before.balance },
		{ $inc: { balance: GRANT, version: 1 } },
	);
	if (result.modifiedCount !== 1) throw Error('Wallet changed concurrently; no grant applied. Retry the command.');
	console.log('TEST ONLY: +' + GRANT + ' RT. Balance: ' + before.balance + ' -> ' + (before.balance + GRANT) + ' RT.');
} finally {
	await client.close();
}
