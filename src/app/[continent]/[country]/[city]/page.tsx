import { pageMetadata } from '@/lib/page-metadata';
import Link from 'next/link';
import { getRankingCity } from '@/lib/ranking';
import { interpreterServices } from '@/lib/catalog';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ClinicDirectory, continentLabel } from '@/components/features/ClinicDirectory';
import { JsonLd } from '@/components/features/JsonLd';
import { SymptomLinks } from '@/components/features/SymptomLinks';
import {
    findCity,
    findCountry,
    getCityClinics,
    getCityParams,
} from '@/lib/catalog';
import { CONTINENT_NAME_BY_SLUG, getCityDisplayName, getCityHref, getCountryHref } from '@/lib/slugs';
import { breadcrumbJsonLd, directoryCopy, countryLabel, itemListJsonLd } from '@/lib/seo';

interface PageProps {
    params: Promise<{ continent: string; country: string; city: string }>;
}

export function generateStaticParams() {
    return getCityParams();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { continent, country, city } = await params;
    const continentName = CONTINENT_NAME_BY_SLUG[continent];
    const countryName = continentName ? findCountry(continentName, country) : null;
    const cityName = continentName && countryName ? findCity(continentName, countryName, city) : null;
    if (!continentName || !countryName || !cityName) return { title: 'ページが見つかりません' };
    const copy = directoryCopy(getCityDisplayName(cityName), getCityClinics(continentName, countryName, cityName));
    const path = getCityHref(continentName, countryName, cityName);
    return pageMetadata(path, copy.title, copy.description);
}

export default async function CityPage({ params }: PageProps) {
    const { continent, country, city } = await params;
    const continentName = CONTINENT_NAME_BY_SLUG[continent];
    if (!continentName) return notFound();
    const countryName = findCountry(continentName, country);
    if (!countryName) return notFound();
    const cityName = findCity(continentName, countryName, city);
    if (!cityName) return notFound();

    const clinics = getCityClinics(continentName, countryName, cityName);
    const copy = directoryCopy(getCityDisplayName(cityName), clinics);
    const path = getCityHref(continentName, countryName, cityName);
    const cityLabel = getCityDisplayName(cityName);
    const countryJa = countryLabel(countryName);
    const countryHref = getCountryHref(continentName, countryName);

    return (
        <>
            <JsonLd
                data={breadcrumbJsonLd([
                    { name: 'にほんごドクター.com', href: '/' },
                    { name: continentLabel(continentName), href: `/${continent}` },
                    { name: countryJa, href: countryHref },
                    { name: cityLabel, href: path },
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
                    { href: countryHref, label: countryJa },
                    { label: cityLabel },
                ]}
                local={{ country: countryName, city: cityName }}
            >
                <div className="mt-8">
                    {getRankingCity(city) && <Link className="mb-5 inline-block text-blue-800 underline" href={'/ranking/' + city}>{cityLabel}の病院を日本語対応・救急・保険で比較する</Link>}
                    {city === 'auckland' && (
                        <section id="gp-search" className="my-6 scroll-mt-32 rounded-xl bg-slate-50 p-5">
                            <h2 className="font-bold text-lg">ほかの家庭医を探す</h2>
                            <p className="my-2">Healthpointで地域と診療言語（Japanese）を指定できます。新規患者の受付と通訳の有無は各医院にご確認ください。</p>
                            <a className="text-blue-800 underline" href="https://www.healthpoint.co.nz/">Healthpointで家庭医（GP）を探す</a>
                        </section>
                    )}
                    {interpreterServices.filter(service => service.city === cityName && service.country === countryName).map(service => (
                        <section key={service.id} id="interpretation" className="my-6 scroll-mt-32 rounded-xl bg-slate-50 p-5">
                            <h2 className="font-bold text-lg">{cityLabel}の医療通訳</h2>
                            <p className="my-2">{service.nameJa}（日本語・スペイン語）。診察は行いません。料金・対応日時は通訳者に直接ご確認ください。</p>
                            <a className="mr-5 text-blue-800 underline" href={'tel:' + service.phoneClean}>{service.phone}</a>
                            <a className="text-blue-800 underline" href={service.website}>通訳の問い合わせ先</a>
                        </section>
                    ))}
                    <SymptomLinks citySlug={city} cityName={cityLabel} />
                </div>
            </ClinicDirectory>
        </>
    );
}
