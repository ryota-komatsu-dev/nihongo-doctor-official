import { pageMetadata } from '@/lib/page-metadata';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ClinicDirectory, continentLabel } from '@/components/features/ClinicDirectory';
import { JsonLd } from '@/components/features/JsonLd';
import {
    findCountry,
    getCountryClinics,
    getCountryParams,
} from '@/lib/catalog';
import { CONTINENT_NAME_BY_SLUG, getCountryHref } from '@/lib/slugs';
import { breadcrumbJsonLd, directoryCopy, cityGroups, countryLabel, itemListJsonLd } from '@/lib/seo';

interface PageProps {
    params: Promise<{ continent: string; country: string }>;
}

function countryCopy(country: string, clinics: ReturnType<typeof getCountryClinics>) {
    const label = countryLabel(country);
    const copy = directoryCopy(label, clinics);
    if (country === 'シンガポール') {
        return {
            title: 'シンガポールの受診ガイド｜日本語対応病院と緊急連絡先',
            description: `シンガポールの救急・消防と警察の連絡先、在外公館の案内、日本語対応の医療機関${clinics.length}件をまとめました。診療科や日本語対応の方法で探せます。`,
        };
    }
    return copy;
}

export function generateStaticParams() {
    return getCountryParams();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { continent, country } = await params;
    const continentName = CONTINENT_NAME_BY_SLUG[continent];
    const countryName = continentName ? findCountry(continentName, country) : null;
    if (!continentName || !countryName) return { title: 'ページが見つかりません' };
    const copy = countryCopy(countryName, getCountryClinics(continentName, countryName));
    const path = getCountryHref(continentName, countryName);
    return pageMetadata(path, copy.title, copy.description);
}

export default async function CountryPage({ params }: PageProps) {
    const { continent, country } = await params;
    const continentName = CONTINENT_NAME_BY_SLUG[continent];
    if (!continentName) return notFound();
    const countryName = findCountry(continentName, country);
    if (!countryName) return notFound();

    const clinics = getCountryClinics(continentName, countryName);
    const copy = countryCopy(countryName, clinics);
    const countryJa = countryLabel(countryName);
    const path = getCountryHref(continentName, countryName);

    return (
        <>
            <JsonLd
                data={breadcrumbJsonLd([
                    { name: 'にほんごドクター.com', href: '/' },
                    { name: continentLabel(continentName), href: `/${continent}` },
                    { name: countryJa, href: path },
                ])}
            />
            <JsonLd data={itemListJsonLd(copy.title, copy.description, path, clinics)} />
            <ClinicDirectory
                title={copy.title}
                clinics={clinics}
                description={copy.description}
                crumbs={[
                    { href: '/', label: 'トップ' },
                    { href: `/${continent}`, label: continentLabel(continentName) },
                    { label: countryJa },
                ]}
                links={cityGroups(clinics)}
                linksLabel="都市から探す"
                local={{ country: countryName }}
            />
        </>
    );
}
