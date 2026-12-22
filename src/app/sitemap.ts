import { MetadataRoute } from 'next';
import { publishedClinics } from '@/lib/catalog';
import { getRankingParams } from '@/lib/ranking';
import { getSymptomParams } from '@/lib/symptoms';
import { getCityHref, getClinicHref, getCountryHref } from '@/lib/slugs';

const SITE_URL = 'https://nihongo-doctor.com';

export default function sitemap(): MetadataRoute.Sitemap {
    // Omit lastmod until we have per-page content revision dates. A deployment
    // or an automatic hours check does not establish a material page change.
    const staticRoutes: MetadataRoute.Sitemap = [
        '',
        '/nearby',
        '/asia',
        '/north-america',
        '/europe',
        '/oceania',
        '/latin-america',
        '/africa-middle-east',
        '/emergency',
        '/phrases',
        '/embassy',
        '/insurance',
        '/symptom',
        '/ranking',
        '/guide',
        '/guide/sick-abroad',
        '/guide/prepare',
        '/contact',
        '/about',
        '/privacy',
        '/terms',
        '/disclaimer',
    ].map((path) => ({
        url: `${SITE_URL}${path}`,
        changeFrequency: path === '/emergency' || path === '/nearby' ? 'weekly' : 'monthly',
        priority: path === '' ? 1 : path.startsWith('/asia') || path === '/nearby' ? 0.9 : 0.7,
    }));

    const countrySeen = new Set<string>();
    const citySeen = new Set<string>();
    const countryRoutes: MetadataRoute.Sitemap = [];
    const cityRoutes: MetadataRoute.Sitemap = [];

    for (const clinic of publishedClinics) {
        const countryHref = getCountryHref(clinic.continent, clinic.country);
        if (!countrySeen.has(countryHref)) {
            countrySeen.add(countryHref);
            countryRoutes.push({
                url: `${SITE_URL}${countryHref}`,
                changeFrequency: 'weekly',
                priority: 0.85,
            });
        }
        const cityHref = getCityHref(clinic.continent, clinic.country, clinic.city);
        if (!citySeen.has(cityHref)) {
            citySeen.add(cityHref);
            cityRoutes.push({
                url: `${SITE_URL}${cityHref}`,
                changeFrequency: 'weekly',
                priority: 0.8,
            });
        }
    }

    const clinicRoutes = publishedClinics.map((clinic) => ({
        url: `${SITE_URL}${getClinicHref(clinic)}`,
        changeFrequency: 'monthly' as const,
        priority: 0.7,
    }));

    const symptomRoutes: MetadataRoute.Sitemap = getSymptomParams().map(({ slug }) => ({
        url: `${SITE_URL}/symptom/${slug}`,
        changeFrequency: 'monthly',
        priority: 0.6,
    }));

    const rankingRoutes: MetadataRoute.Sitemap = getRankingParams().map(({ city }) => ({
        url: `${SITE_URL}/ranking/${city}`,
        changeFrequency: 'monthly',
        priority: 0.65,
    }));

    return [...staticRoutes, ...countryRoutes, ...cityRoutes, ...clinicRoutes, ...symptomRoutes, ...rankingRoutes];
}
