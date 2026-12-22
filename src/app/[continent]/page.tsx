import { pageMetadata } from '@/lib/page-metadata';
import type { Metadata } from 'next';
import { ClinicDirectory } from '@/components/features/ClinicDirectory';
import { JsonLd } from '@/components/features/JsonLd';
import { notFound } from 'next/navigation';
import { getContinentParams, publishedClinics as allClinics } from '@/lib/catalog';
import { getContinentSlug } from '@/lib/slugs';
import { breadcrumbJsonLd, directoryCopy, countryGroups, itemListJsonLd, SITE_URL } from '@/lib/seo';


export function generateStaticParams() {
    return getContinentParams();
}

interface PageProps {
    params: Promise<{ continent: string }>;
}

const continentNameMap: Record<string, string> = {
    'asia': 'Asia',
    'north-america': 'North America',
    'europe': 'Europe',
    'oceania': 'Oceania',
    'africa': 'Africa & Middle East',
    'middle-east': 'Africa & Middle East',
    'africa-middle-east': 'Africa & Middle East',
    'south-america': 'Latin America',
    'latin-america': 'Latin America',
};

const continentDisplayMap: Record<string, string> = {
    'Asia': 'アジア',
    'North America': '北米',
    'Europe': 'ヨーロッパ',
    'Oceania': 'オセアニア',
    'Africa & Middle East': 'アフリカ・中東',
    'Latin America': '中南米',
};

export async function generateMetadata(props: PageProps): Promise<Metadata> {
    const params = await props.params;
    const continentSlug = params.continent.toLowerCase();
    const continentName = continentNameMap[continentSlug];
    if (!continentName) return { title: 'ページが見つかりません' };
    const displayJa = continentDisplayMap[continentName] || continentName;

    const copy = directoryCopy(displayJa, allClinics.filter(c => c.continent === continentName));
    const pageUrl = `${SITE_URL}/${getContinentSlug(continentName)}`;

    return pageMetadata(pageUrl, copy.title, copy.description);
}

export default async function ContinentPage(props: PageProps) {
    const params = await props.params;
    const continentSlug = params.continent.toLowerCase();

    const continentName = continentNameMap[continentSlug];
    if (!continentName) return notFound();

    const displayName = continentDisplayMap[continentName] || continentName;

    const filteredClinics = allClinics.filter(
        (clinic) => clinic.continent.toLowerCase() === continentName.toLowerCase()
    );

    const copy = directoryCopy(displayName, filteredClinics);
    const path = `/${continentSlug}`;

    return (
        <>
            <JsonLd data={breadcrumbJsonLd([
                { name: 'にほんごドクター.com', href: '/' },
                { name: displayName, href: path },
            ])} />
            <JsonLd data={itemListJsonLd(copy.title, copy.description, path, filteredClinics)} />
            <ClinicDirectory
                title={copy.title}
                clinics={filteredClinics}
                description={copy.description}
                crumbs={[{ href: '/', label: 'トップ' }, { label: displayName }]}
                links={countryGroups(filteredClinics)}
                linksLabel="国から探す"
            />
        </>
    );
}
