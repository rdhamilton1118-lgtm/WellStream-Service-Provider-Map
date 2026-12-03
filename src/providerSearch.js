// Match familiar service names to capability evidence, not to unrelated company types.
export function normalizeSearch(value = '') {
  return String(value).toLowerCase()
    .replace(/[\u2010-\u2015-]/g, ' ')
    .replace(/\b(?:thru|through)\s*tubing\b/g, 'thru tubing')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

export const SERVICE_SEARCHES = [
  { label: 'Service rigs', aliases: ['service rigs', 'service rig', 'workover rigs', 'workover rig', 'workovers', 'workover', 'well servicing'], evidence: /\b(workovers?|well servic(?:e|es|ing)|service rigs?)\b/ },
  { label: 'Packers', aliases: ['packers', 'packer'], evidence: /\bpackers?\b/ },
  { label: 'Cement', aliases: ['cement', 'cementing', 'cement services'], evidence: /\bcement(?:ing)?\b/ },
  { label: 'Wireline', aliases: ['wireline', 'wire line', 'electric line', 'e line'], evidence: /\b(wireline|wire line|electric line|e line)\b/ },
  { label: 'Snubbing', aliases: ['snubbing', 'snubbing units', 'snubbing unit', 'hydraulic workover'], evidence: /\b(snubbing|hydraulic workover)\b/ },
  { label: 'Thru-tubing', aliases: ['thru tubing'], evidence: /\bthru tubing\b/ },
  { label: 'Coiled tubing', aliases: ['coiled tubing', 'coil tubing'], evidence: /\bcoil(?:ed)? tubing\b/ },
  { label: 'Fishing tools & services', aliases: ['fishing tools and services', 'fishing tools services', 'fishing tools', 'fishing services', 'fishing'], evidence: /\bfishing\b/ },
  { label: 'Pressure pumping / frac', aliases: ['pressure pumping frac', 'pressure pumping', 'frac', 'fracking', 'fracturing', 'hydraulic fracturing'], evidence: /\b(pressure pumping|frac|fracturing|stimulation)\b/ },
  { label: 'Dehy servicing', aliases: ['dehy servicing', 'dehy service', 'dehydration', 'dehydrators', 'dehydrator', 'dehy'], evidence: /\b(dehy|dehydration|dehydrators?)\b/ },
  { label: 'Compression', aliases: ['compression', 'compressors', 'compressor'], evidence: /\b(compression|compressors?)\b/ },
  { label: 'Pipe & tubular supply', aliases: ['pipe tubular supply', 'pipe supply', 'pipe suppliers', 'tubular supply', 'octg'], evidence: /\b(pipe|tubulars?|octg|casing|tubing supply)\b/ }
];

// Research notes often mention services that are missing or still need qualification.
// Only affirmative clauses can expand a provider's listed service capabilities.
function capabilityText(provider) {
  const affirmativeNotes = [provider.Notes, provider['Oilfield Specific Fit']]
    .filter(Boolean).join('. ').split(/[.;\n]+/)
    .filter(clause => !/\b(not|no|unconfirmed|pending|unknown|unverified|verify|verification|confirm|confirmation|candidate|potential|possible|requires?|whether|matched themes|discovery score)\b/i.test(clause));
  return normalizeSearch([provider['Primary Category'], provider['Service Tags'], ...affirmativeNotes].join(' '));
}

const stopWords = new Set(['find', 'a', 'an', 'the', 'for', 'in', 'near', 'around', 'provider', 'providers', 'company', 'companies', 'services', 'service']);
const serviceAliases = SERVICE_SEARCHES.flatMap(service => service.aliases.map(alias => ({ service, alias: normalizeSearch(alias) })))
  .sort((a, b) => b.alias.length - a.alias.length);

export function matchesProviderSearch(provider, query) {
  const text = normalizeSearch(query);
  if (!text) return true;
  const name = normalizeSearch(provider['Company Name']);
  // Preserve exact company-name searches, including names containing service words.
  if (name.includes(text)) return true;

  let remainder = ` ${text} `;
  const intents = [];
  for (const { service, alias } of serviceAliases) {
    const phrase = ` ${alias} `;
    if (!remainder.includes(phrase)) continue;
    if (!intents.includes(service)) intents.push(service);
    remainder = remainder.split(phrase).join(' ');
  }

  const capabilities = capabilityText(provider);
  const role = normalizeSearch([provider['Oilfield Specific Fit'], provider['Map Status'], provider['Location Role / Satellite Type']].join(' '));
  if (intents.length && /\b(not a vendor|source marker|source placeholder)\b/.test(role)) return false;
  if (intents.some(service => !service.evidence.test(capabilities))) return false;
  const companyAliases = /pro\s*directional/i.test(name) ? ' pro directional pro coring procoring core recovery' : '';
  const haystack = normalizeSearch([name, companyAliases, capabilities, provider.City, provider.State].join(' '));
  const terms = remainder.trim().split(/\s+/).filter(term => term && !stopWords.has(term));
  return terms.every(term => haystack.includes(term));
}
