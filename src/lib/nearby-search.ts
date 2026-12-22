import { EXTRA_ALIASES, COUNTRY_ALIASES } from '@/lib/clinic-search';
export { clinicMatchesQuery } from '@/lib/clinic-search';
import { publishedClinics } from '@/lib/catalog';
import { CITY_MAP, COUNTRY_JA_MAP, COUNTRY_MAP } from '@/lib/constants';
import { getCityCoordinates, getClinicCoordinates, haversineKm, type Coordinates } from '@/lib/geo';
import { displayClinicName, getCityDisplayName, getCitySlug } from '@/lib/slugs';
import { Clinic } from '@/types';

export type CityOrigin = Coordinates & {
    source: 'city';
    label: string;
    displayCity: string;
    country: string;
};

export type NearbyOrigin = CityOrigin | (Coordinates & { source: 'gps'; label: string });

export const NEARBY_RADIUS_KM = 80;
export type NearbyResult = { clinic: Clinic; distanceKm: number };

export type NearbyPlace = {
    city: string;
    country: string;
    label: string;
    displayCity: string;
    coords: Coordinates;
    aliases: string[];
};

export function normalizeNearbyQuery(value: string) {
    return value
        .normalize('NFKC')
        .replace(/[、,]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

function uniqueAliases(...values: Array<string | undefined | null>) {
    const set = new Set<string>();
    for (const value of values) {
        if (!value) continue;
        const normalized = normalizeNearbyQuery(value);
        if (normalized) set.add(normalized);
    }
    return [...set];
}

let cachedPlaces: NearbyPlace[] | null = null;

export function listNearbyPlaces(): NearbyPlace[] {
    if (cachedPlaces) return cachedPlaces;
    const seen = new Set<string>();
    const places: NearbyPlace[] = [];

    for (const clinic of publishedClinics) {
        const coords = getCityCoordinates(clinic.city);
        if (!coords) continue;
        const key = `${clinic.country}|${clinic.city}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const displayCity = getCityDisplayName(clinic.city);
        const countryJa = COUNTRY_JA_MAP[clinic.country] || clinic.country;
        places.push({
            city: clinic.city,
            country: clinic.country,
            displayCity,
            label: `${displayCity}（${countryJa}）`,
            coords,
            aliases: uniqueAliases(
                clinic.city,
                displayCity,
                CITY_MAP[clinic.city],
                CITY_MAP[displayCity],
                getCitySlug(clinic.city)
            ),
        });
    }

    cachedPlaces = places;
    return places;
}

export function resolveCityOrigin(query: string): CityOrigin | null {
    const normalized = normalizeNearbyQuery(query);
    if (!normalized) return null;

    const aliasedCity = EXTRA_ALIASES[normalized];
    const places = listNearbyPlaces();

    const exact = places.find((place) =>
        place.city === aliasedCity || place.displayCity === aliasedCity || place.aliases.includes(normalized) || normalizeNearbyQuery(place.label) === normalized
    );
    if (!exact && resolveCountryName(query)) return null;
    const match = exact ?? places.find((place) => place.aliases.some((alias) =>
        normalized.startsWith(`${alias} `) || (normalized.length >= 2 && alias.startsWith(normalized))
    ));
    if (match) {
        return { ...match.coords, source: 'city', label: match.label, displayCity: match.displayCity, country: match.country };
    }

    return null;
}

export function queryIsOnlyPlaceName(query: string) {
    const normalized = normalizeNearbyQuery(query);
    if (!normalized) return false;
    if (EXTRA_ALIASES[normalized]) return true;
    const origin = resolveCityOrigin(query);
    if (!origin) return false;
    if (normalizeNearbyQuery(origin.label) === normalized) return true;
    const places = listNearbyPlaces();
    return places.some((place) => place.label === origin.label && place.aliases.includes(normalized));
}

export function resolveCountryName(query: string): string | null {
    const normalized = normalizeNearbyQuery(query);
    if (!normalized) return null;
    const aliased = COUNTRY_ALIASES[normalized];
    if (aliased) return aliased;

    for (const clinic of publishedClinics) {
        const names = uniqueAliases(
            clinic.country,
            COUNTRY_JA_MAP[clinic.country],
            COUNTRY_MAP[clinic.country]
        );
        if (names.includes(normalized)) return clinic.country;
    }
    return null;
}

export function groupCityResults(results: NearbyResult[], origin: CityOrigin) {
    const local: NearbyResult[] = [];
    const otherCities = new Map<string, { city: string; km: number; results: NearbyResult[] }>();
    for (const result of results) {
        const { clinic } = result;
        if (clinic.country !== origin.country) continue;
        const city = getCityDisplayName(clinic.city);
        if (city === origin.displayCity) {
            local.push(result);
            continue;
        }
        const group = otherCities.get(city);
        if (group) {
            group.results.push(result);
        } else {
            const center = getCityCoordinates(clinic.city);
            const km = center ? haversineKm(origin, center) : Number.POSITIVE_INFINITY;
            otherCities.set(city, { city, km, results: [result] });
        }
    }
    const sorted = [...otherCities.values()].sort((a, b) => a.km - b.km);
    return {
        local,
        nearby: sorted.filter((group) => group.km <= NEARBY_RADIUS_KM),
        distant: sorted.filter((group) => group.km > NEARBY_RADIUS_KM),
    };
}

export function featuredNearbyCities() {
    const preferred = [
        'バンコク',
        'シンガポール',
        'ソウル',
        '台北',
        'ホノルル',
        'ニューヨーク',
        'シカゴ/中西部',
        'ロンドン',
        'パリ',
        'デュッセルドルフ',
        'NSW',
        'ドバイ',
    ];
    const places = listNearbyPlaces();
    return preferred
        .map((city) => places.find((place) => place.city === city))
        .filter((place): place is NearbyPlace => Boolean(place));
}

export function partitionNearbyResults(results: NearbyResult[]) {
    const located: NearbyResult[] = [];
    const cityOnly: NearbyResult[] = [];
    for (const result of results) {
        const { clinic, distanceKm } = result;
        if (clinic.onlineOnly || !Number.isFinite(distanceKm) || distanceKm > NEARBY_RADIUS_KM) continue;
        if (typeof clinic.lat === 'number' && typeof clinic.lng === 'number') located.push(result);
        else cityOnly.push(result);
    }
    return { located, cityOnly };
}

export function distanceLabel(km: number) {
    if (km < 0.1) return '100m未満';
    if (km < 1) return `${Math.round(km * 100) * 10}m`;
    if (km < 10) return `${km.toFixed(1)}km`;
    return `${Math.round(km)}km`;
}

export function nearestDistance(origin: Coordinates) {
    let best = Number.POSITIVE_INFINITY;
    let label = '';
    for (const clinic of publishedClinics) {
        if (typeof clinic.lat !== 'number' || typeof clinic.lng !== 'number') continue;
        const coords = getClinicCoordinates(clinic);
        if (!coords) continue;
        const km = haversineKm(origin, coords);
        if (km < best) {
            best = km;
            label = `${getCityDisplayName(clinic.city)}・${displayClinicName(clinic)}`;
        }
    }
    return Number.isFinite(best) ? { km: best, label } : null;
}
