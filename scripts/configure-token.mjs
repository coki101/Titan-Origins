import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { token as existing } from '../public/token.mjs';

// Admin-only CLI. Updates the public launch configuration checked into GitHub.
// No server endpoint is exposed for modifying the contract address.
const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const mintBytes = (s) => {
  if (typeof s !== 'string' || s.length < 32 || s.length > 44) return 0;
  let n = 0n;
  for (const c of s) {
    const digit = ALPHABET.indexOf(c);
    if (digit < 0) return 0;
    n = n * 58n + BigInt(digit);
  }
  const bytes = n === 0n ? 0 : Math.ceil(n.toString(16).length / 2);
  return (s.match(/^1*/) ?? [''])[0].length + bytes;
};

export function validateLaunchSettings(value) {
  if (value.network !== 'mainnet-beta') throw Error('Only Solana Mainnet is supported');
  if (value.ca && mintBytes(value.ca) !== 32) throw Error('CA must be a 32-byte Solana address');
  if (value.ticker && !/^[A-Za-z0-9]{1,15}$/.test(value.ticker)) throw Error('Ticker must be 1-15 letters or digits');
  if (value.buyUrl) {
    if (!value.ca) throw Error('Set --ca before setting --pumpfun');
    let url;
    try { url = new URL(value.buyUrl); } catch { throw Error('Invalid Pump.fun URL'); }
    if (url.protocol !== 'https:' || url.hostname !== 'pump.fun' ||
        url.username || url.password || url.port || url.pathname !== '/coin/' + value.ca)
      throw Error('Pump.fun URL must point to the exact configured CA');
  }
  if (value.xUrl && !/^https:\/\/x\.com\/[A-Za-z0-9_]{1,15}\/?$/.test(value.xUrl))
    throw Error('X URL must be a valid x.com profile');
  return value;
}

function readArgs(argv) {
  if (argv.includes('--help') || argv.includes('-h')) return null;
  if (!argv.length) throw Error('No arguments provided. Use --help');
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const argument = argv[i];
    if (argument === '--clear') { args.clear = true; continue; }
    const [flag, inline] = argument.split(/=(.*)/s, 2);
    if (!['--ca', '--pumpfun', '--ticker', '--x'].includes(flag))
      throw Error('Unknown option: ' + argument);
    const value = inline === undefined ? argv[++i] : inline;
    if (value === undefined || value.startsWith('--')) throw Error('Missing value for ' + flag);
    args[flag.slice(2)] = value;
  }
  return args;
}

export async function main(argv = process.argv.slice(2)) {
  const args = readArgs(argv);
  if (!args) {
    console.log('Usage: node scripts/configure-token.mjs --ca ADDRESS --pumpfun https://pump.fun/coin/ADDRESS [--ticker TITAN] [--x https://x.com/handle]\n       node scripts/configure-token.mjs --clear');
    return;
  }
  const next = args.clear
    ? { network: 'mainnet-beta', ca: '', ticker: '', buyUrl: '', xUrl: '' }
    : {
        network: 'mainnet-beta',
        ca: args.ca ?? existing.ca,
        ticker: args.ticker ?? existing.ticker,
        buyUrl: args.pumpfun ?? existing.buyUrl,
        xUrl: args.x ?? existing.xUrl,
      };
  validateLaunchSettings(next);
  const target = fileURLToPath(new URL('../public/token.mjs', import.meta.url));
  // Stable, declarative module readable by the browser and the server.
  const text = '// Official public launch configuration. Edit via GitHub or scripts/configure-token.mjs.\n' +
    'export const token = ' + JSON.stringify(next, null, 2) + ';\n';
  await writeFile(target, text, 'utf8');
  console.log('Updated public/token.mjs. Commit this file to GitHub for Render deployment.');
  console.log(next.ca ? 'CA: ' + next.ca : 'CA: not announced');
  console.log(next.buyUrl ? 'Pump.fun: configured (mint must still pass Mainnet verification)' : 'Pump.fun: not configured');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exitCode = 1; });
}
