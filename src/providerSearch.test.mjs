import test from 'node:test';
import assert from 'node:assert/strict';
import { SERVICE_SEARCHES, matchesProviderSearch } from './providerSearch.js';

const provider = (category, rest = {}) => ({ 'Company Name': 'Example Energy', 'Primary Category': category, City: 'Weston', State: 'WV', ...rest });

test('service rigs finds workovers without misclassifying frac-only companies', () => {
  assert.equal(matchesProviderSearch(provider('Workover / Well Servicing'), 'service rigs'), true);
  assert.equal(matchesProviderSearch(provider('Pressure Pumping / Frac'), 'service rigs'), false);
});
test('plain service terms recognize inflections and boundaries', () => {
  assert.equal(matchesProviderSearch(provider('Cementing / Pumping'), 'cement'), true);
  assert.equal(matchesProviderSearch(provider('Packer Setting / Isolation'), 'packers'), true);
  assert.equal(matchesProviderSearch(provider('Packaging / Transport'), 'packers'), false);
  assert.equal(matchesProviderSearch(provider('Electric Line / Logging'), 'wireline'), true);
});
test('notes can supply affirmative capabilities but not unconfirmed claims', () => {
  assert.equal(matchesProviderSearch(provider('Rigless Intervention', { Notes: 'Tubing patches and plugs/packers.' }), 'packers'), true);
  assert.equal(matchesProviderSearch(provider('Pressure Control', { Notes: 'Verify packers and wireline services before use.' }), 'packers'), false);
  assert.equal(matchesProviderSearch(provider('Pressure Control', { Notes: 'No wireline service. Packers pending confirmation.' }), 'wireline'), false);
});
test('dehy does not match unrelated oilfield service providers', () => {
  assert.equal(matchesProviderSearch(provider('Workover / Snubbing'), 'dehy'), false);
  assert.equal(matchesProviderSearch(provider('Natural Gas Dehydration / Glycol Analysis'), 'dehy'), true);
});
test('research search themes and operator source markers are not service evidence', () => {
  assert.equal(matchesProviderSearch(provider('Water Hauling', { Notes: 'Discovery score 110; matched themes: workover well service wireline.' }), 'service rigs'), false);
  assert.equal(matchesProviderSearch(provider('Operator', { Notes: 'Regional workover and cement ecosystem.', 'Oilfield Specific Fit': 'Not a vendor - source marker' }), 'cement'), false);
});
test('service queries accept a location and plain-language connecting words', () => {
  assert.equal(matchesProviderSearch(provider('Cementing'), 'find cement companies in WV'), true);
  assert.equal(matchesProviderSearch(provider('Cementing'), 'cement in TX'), false);
  assert.equal(matchesProviderSearch(provider('Workover'), 'service rigs Weston'), true);
});
test('thru-tubing variants remain interchangeable', () => {
  for (const query of ['thru-tubing', 'through tubing', 'thrutubing']) {
    assert.equal(matchesProviderSearch(provider('Thru-Tubing / Rigless Intervention'), query), true);
  }
});
test('company and location searches remain available', () => {
  assert.equal(matchesProviderSearch(provider('Fishing', { 'Company Name': 'Acme Wireline Tools' }), 'Acme Wireline Tools'), true);
  assert.equal(matchesProviderSearch(provider('Directional Drilling', { 'Company Name': 'ProDirectional' }), 'pro coring'), true);
  assert.equal(matchesProviderSearch(provider('Fishing'), 'Weston WV'), true);
  assert.equal(matchesProviderSearch(provider('Fishing'), ''), true);
});
test('every picker label triggers the intended service evidence', () => {
  const categories = ['Workover', 'Packer Tools', 'Cementing', 'Electric Line', 'Snubbing', 'Thru Tubing', 'Coil Tubing', 'Fishing', 'Pressure Pumping', 'Dehydration', 'Compressor Service', 'OCTG'];
  SERVICE_SEARCHES.forEach((service, i) => assert.equal(matchesProviderSearch(provider(categories[i]), service.label), true, service.label));
});
