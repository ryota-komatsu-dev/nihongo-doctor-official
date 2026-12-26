/* eslint-disable @typescript-eslint/no-require-imports */
// Offline regression tests. Read the same TypeScript and JSON as the production site.
// The module mapping and intentionally stale test entries live only in this process.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const Module = require('node:module');
const root = path.resolve(__dirname, '..');
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) {
    const file = request.startsWith('@/') ? path.join(root, 'src', request.slice(2)) : request;
    return originalResolve.call(this, file, ...args);
};
for (const ext of ['.ts', '.tsx']) {
    require.extensions[ext] = (mod, file) => {
        const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
            fileName: file, compilerOptions: {
                jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS,
                target: ts.ScriptTarget.ES2022, esModuleInterop: true,
            },
        });
        mod._compile(outputText, file);
    };
}
const catalog = require('@/lib/catalog');
const clinics = catalog.publishedClinics;
const { getClinicHref, getCityHref, getCityDisplayName, displayClinicName } = require('@/lib/slugs');
const { findEmergencyCountry } = require('@/lib/seo');
const { emergencies, emergencySources } = require('@/app/emergency/data');
const { isTwentyFourHourEmergency } = require('@/lib/open-status');
const { makeClinicSearch } = require('@/lib/clinic-search');
const { COUNTRY_JA_MAP } = require('@/lib/constants');
const nearby = require('@/lib/nearby-search');
const search = makeClinicSearch(clinics);
const locations = emergencies.flatMap(r => r.countries);
const sitemap = require('@/app/sitemap').default().map(x => new URL(x.url).pathname);
const byId = id => clinics.find(c => c.id === id);
const countries = new Set(clinics.map(c => c.country));
const cityHref = c => getCityHref(c.continent, c.country, c.city);
const cities = new Set(clinics.map(cityHref));
assert.equal(new Set(sitemap).size, sitemap.length);
assert.equal(new Set(clinics.map(c => c.id)).size, clinics.length);
assert.equal(new Set(clinics.map(getClinicHref)).size, clinics.length);
assert.equal(cities.size, nearby.listNearbyPlaces().length);
assert.equal(cities.size, catalog.getCityParams().length);
assert.equal(new Set(locations.map(c => c.name)).size, locations.length);
for (const country of countries) {
    assert.ok(findEmergencyCountry(country)?.numbers.length, country);
    assert.ok(catalog.getEmbassiesForCountry(country).length, country);
    const hits = search(COUNTRY_JA_MAP[country] || country).hits;
    const expected = clinics.filter(c => c.country === country);
    assert.deepEqual(new Set(hits.filter(x => !x.clinic).map(x => x.href)), new Set(expected.map(cityHref)), country);
    assert.deepEqual(hits.filter(x => x.clinic).map(x => x.clinic.id), expected.map(c => c.id), country);
}
for (const c of clinics) {
    assert.notEqual(c.kind, 'interpreter');
    assert.ok(sitemap.includes(getClinicHref(c)), c.id);
    assert.ok(search(displayClinicName(c)).hits.some(x => x.clinic === c), c.id);
    assert.ok(search(getCityDisplayName(c.city)).hits.some(x => x.href === cityHref(c)), c.city);
    assert.ok(findEmergencyCountry(c.addressCountry || c.country), c.id);
    if (c.phoneClean && !['20','94','302'].includes(c.id)) assert.match(c.phoneClean, /^\+[1-9]\d{7,14}$/, c.id);
    assert.ok(!c.website || /^https?:\/\//.test(c.website), c.id);
}
for (const loc of locations) {
    assert.match(emergencySources[loc.name], /^https:\/\//, loc.name);
    assert.ok(catalog.allEmbassies.some(e => findEmergencyCountry(e.country) === loc), loc.name);
    const numbers = loc.numbers.map(n => n.number);
    assert.equal(new Set(numbers).size, numbers.length, loc.name);
    for (const n of numbers) assert.match(n, /^\d{2,15}$/, loc.name);
}
for (const e of catalog.allEmbassies) {
    assert.ok(findEmergencyCountry(e.country), e.country);
    assert.match(e.sourceUrl, /^https:\/\//, e.name);
}
assert.ok(findEmergencyCountry('中国（香港）').numbers.some(n => n.number === '999'));
const korea = catalog.getEmbassiesForCountry('韓国')[0];
assert.equal(korea.phone, '+82-2-2170-5200');
assert.equal(korea.consularPhone, '+82-2-739-7400');
assert.equal(catalog.getEmbassiesForCountry('エジプト')[0].phone, '+20-2-2528-5910');
assert.equal(catalog.getEmbassiesForCountry('チリ')[0].phone, '+56-2-2339-2200');
assert.ok(!byId('210') && catalog.interpreterServices.some(c => c.id === '210'));
for (const q of ['台北 日本語 病院','Ｔａｉｐｅｉ　日本語　病院','台北 クリニック']) {
    const { hits } = search(q);
    assert.equal(hits.filter(x => !!x.clinic).length, 6, q);
    assert.equal(hits[0].href, '/asia/taiwan/taipei', q);
}
assert.equal(search('バンコク 内科').hits.length, 7);
assert.equal(nearby.resolveCityOrigin('台北 日本語 病院').displayCity, '台北');
assert.equal(search('デュッセルドルフ 皮膚科').hits.length, 0);
assert.equal(search('デュッセルドルフ 皮膚科').alternatives[0].href, '/europe/germany/dusseldorf');
assert.deepEqual(search('２４時間 救急').hits.map(x => x.clinic.id), clinics.filter(isTwentyFourHourEmergency).map(c => c.id));
assert.equal(search('  ').hits.length, 0);
for (const [id, phone] of Object.entries({
    17: '+842439340666', 34: '', 94: '15292', 128: '+16505580337', 170: '+442082027272',
    205: '+33482849610', 251: '+61730030100',
})) assert.equal(byId(id).phoneClean, phone, id);
// ID 188: preserve the existing URL but point patients to Dr. Shinoda's current practice.
const shinoda = byId('188');
assert.equal(getClinicHref(shinoda), '/europe/germany/dusseldorf/shinoda-clinic-188');
assert.equal(shinoda.address, 'Venloer Str. 7a, 40477 Düsseldorf');
assert.match(new URL(shinoda.googleMapsUrl).searchParams.get('query'), /Venloer Str\. 7a, 40477 Düsseldorf/);
assert.equal(shinoda.phoneClean, '+49211161409');
assert.equal(new URL(shinoda.website).hostname, 'gesundheitszentrum-venloerstrasse.de');
assert.equal(shinoda.cashlessAvailable, false);
assert.equal(shinoda.manualReviewOnly, true);
assert.equal(byId('192').website, 'https://www.dock-nmc.de/');
assert.equal(byId('205').addressCountry, 'フランス');
assert.ok(search('サンマテオ 内科').hits.some(x => x.clinic?.id === '128'));
const geo = require('@/lib/geo');
const symptoms = require('@/lib/symptoms');
for (const [id, key] of [['137','child'],['138','child'],['257','dental'],['123','women'],['180','fever'],['331','injury'],['331','stomach']]) {
    assert.equal(symptoms.matchSymptom(byId(id), symptoms.SYMPTOM_BY_KEY.get(key)), false, id + key);
}
assert.ok(symptoms.matchSymptom(byId('137'), symptoms.SYMPTOM_BY_KEY.get('dental')));
assert.ok(symptoms.matchSymptom(byId('257'), symptoms.SYMPTOM_BY_KEY.get('child')));
assert.equal(byId('257').city, 'ゴールドコースト');
assert.equal(byId('265'), undefined);
assert.equal(geo.getClinicCoordinates(byId('142')), null);
assert.equal(byId('142').googleMapsUrl, '');
assert.equal(nearby.distanceLabel(0.003), '100m未満');
const mapIds = new Set();
for (const c of clinics) {
    const localDigits = c.phone.split(/[（(、/\n]/)[0].replace(/\D/g, '').replace(/^0/, '');
    if (localDigits.length >= 7) assert.ok(c.phoneClean?.endsWith(localDigits), 'tel mismatch ' + c.id);
    if (c.mapPlaceId) {
        assert.equal(new URL(c.googleMapsUrl).searchParams.get('query_place_id'), c.mapPlaceId);
        assert.ok(!mapIds.has(c.mapPlaceId), c.id);
        mapIds.add(c.mapPlaceId);
    }
    assert.equal(c.lat == null, c.lng == null);
    if (c.lat == null) continue;
    assert.ok(Number.isFinite(c.lat) && Number.isFinite(c.lng) && Math.abs(c.lat) <= 90 && Math.abs(c.lng) <= 180);
    const center = geo.getCityCoordinates(c.city);
    if (center) assert.ok(geo.haversineKm(center, c) < 100, c.id);
    const partition = nearby.partitionNearbyResults(geo.sortClinicsByDistance(clinics, c));
    assert.ok(partition.located.some(item => item.clinic === c && item.distanceKm === 0));
    assert.ok(partition.located.every((item,i,all) => item.clinic.lat != null && item.distanceKm <= nearby.NEARBY_RADIUS_KM && (!i || all[i-1].distanceKm <= item.distanceKm)));
    assert.ok(partition.cityOnly.every(item => item.clinic.lat == null && !item.clinic.onlineOnly));
}
assert.ok(mapIds.size > 180);
assert.equal(byId('91').phoneClean, '+85621214150');
assert.equal(byId('57').phoneClean, '+623614727288');
assert.equal(byId('216').phoneClean, '+4315263062');
const sync = require('@/lib/clinic-hours');
const protectedEntries = clinics.filter(c => c.manualReviewOnly);
for (const c of protectedEntries) {
    require('@/data/clinic-contact-sync.json').clinics[c.id] = { phone: 'stale', phoneClean: 'stale', website: 'stale' };
    require('@/data/clinic-hours-sync.json').clinics[c.id] = { hoursDescription: 'stale', openingHours: {} };
    const next = sync.enrichClinicWithHoursSync(c);
    for (const key of ['phone','phoneClean','website','hoursDescription','openingHours']) assert.deepEqual(next[key], c[key], c.id);
}
console.log('PASS', { clinics: clinics.length, countries: countries.size, cities: cities.size,
    emergencyLocations: locations.length, offices: catalog.allEmbassies.length,
    protectedEntries: protectedEntries.length, routes: sitemap.length });
