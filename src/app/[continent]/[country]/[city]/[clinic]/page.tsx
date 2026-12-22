import phoneSources from '@/data/phone-sources.json';
import { pageMetadata } from '@/lib/page-metadata';
import { EmbassyContact } from '@/components/features/EmbassyContact';
import { OfficialSources } from '@/components/features/OfficialSources';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink, MapPin, Phone, Shield } from 'lucide-react';
import { ClinicCard } from '@/components/features/ClinicCard';
import { ClinicServiceHours } from '@/components/features/OpenStatusDot';
import {
    findClinicBySlugs,
    getClinicParams,
    getEmbassiesForCountry,
    getRelatedClinics,
} from '@/lib/catalog';
import {
    CONTINENT_JA,
    displayClinicName,
    getCityHref,
    getClinicHref,
    getCountryHref,
} from '@/lib/slugs';
import { breadcrumbJsonLd, clinicPageCopy, medicalClinicJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/features/JsonLd';
import { stringToColor } from '@/lib/utils';

interface PageProps {
    params: Promise<{ continent: string; country: string; city: string; clinic: string }>;
}

export function generateStaticParams() {
    return getClinicParams();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { continent, country, city, clinic } = await params;
    const record = findClinicBySlugs(continent, country, city, clinic);
    if (!record) return { title: 'ページが見つかりません' };
    const name = displayClinicName(record);
    const copy = clinicPageCopy(record, name);
    const path = getClinicHref(record);
    return pageMetadata(path, copy.title, copy.description, 'article');
}

export default async function ClinicPage({ params }: PageProps) {
    const { continent, country, city, clinic } = await params;
    const record = findClinicBySlugs(continent, country, city, clinic);
    if (!record) return notFound();

    const name = displayClinicName(record);
    const copy = clinicPageCopy(record, name);
    const countryJa = copy.countryJa;
    const cityLabel = copy.city;
    const phoneSource = (phoneSources as Record<string, string>)[record.id];
    const related = getRelatedClinics(record);
    const embassies = getEmbassiesForCountry(record.addressCountry || record.country);
    const path = getClinicHref(record);
    const cityHref = getCityHref(record.continent, record.country, record.city);
    const countryHref = getCountryHref(record.continent, record.country);

    return (
        <div className="container mx-auto max-w-5xl py-10 px-4">
            <JsonLd
                data={breadcrumbJsonLd([
                    { name: 'にほんごドクター.com', href: '/' },
                    { name: CONTINENT_JA[record.continent], href: `/${continent}` },
                    { name: countryJa, href: countryHref },
                    { name: cityLabel, href: cityHref },
                    { name, href: path },
                ])}
            />
            <JsonLd data={medicalClinicJsonLd(record, name, path)} />

            <div className="text-xs sm:text-sm text-muted-foreground mb-6 flex flex-wrap items-center gap-2 break-keep">
                <Link href="/" className="hover:text-primary">トップ</Link>
                <span>/</span>
                <Link href={`/${continent}`} className="hover:text-primary">{CONTINENT_JA[record.continent]}</Link>
                <span>/</span>
                <Link href={countryHref} className="hover:text-primary">{countryJa}</Link>
                <span>/</span>
                <Link href={cityHref} className="hover:text-primary">{cityLabel}</Link>
                <span>/</span>
                <span className="text-foreground">{name}</span>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                <div className="flex flex-wrap items-center gap-2 mb-4">
                    {record.supportLevel === 'medical' && (
                        <span className="bg-emerald-100 text-emerald-700 text-xs px-2 py-1 rounded-full font-bold">日本語で診察</span>
                    )}
                    {record.supportLevel === 'support' && (
                        <span className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded-full font-bold">日本語サポート</span>
                    )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2 break-words">{name}</h1>
                {record.nameEn && record.nameEn !== name && (
                    <p className="text-muted-foreground mb-2">{record.nameEn}</p>
                )}
                {(record.phone || record.googleMapsUrl) && (
                    <div className="flex flex-wrap gap-2 mt-4 mb-2">
                        {record.phone && (
                            <a href={`tel:${record.phoneClean || record.phone}`} aria-describedby="clinic-phone" className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 bg-primary text-white px-3 sm:px-5 py-3 rounded-xl font-semibold min-h-[48px] whitespace-nowrap">
                                <Phone aria-hidden="true" className="w-4 h-4" /> 電話する
                            </a>
                        )}
                        {record.googleMapsUrl && (
                            <a href={record.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 border px-3 sm:px-5 py-3 rounded-xl font-semibold min-h-[48px] whitespace-nowrap">
                                <MapPin aria-hidden="true" className="w-4 h-4" /> 地図を開く
                            </a>
                        )}
                    </div>
                )}
                {record.contactNeedsReview && <p className="mb-2 text-sm text-amber-900">連絡先の再確認が必要です。電話がつながったら、施設名と所在地を先にお確かめください。</p>}
                {record.phone && <p id="clinic-phone" className="text-sm font-medium text-slate-700 whitespace-pre-line">{record.phone}</p>}
                {record.japaneseSupportDetails && (
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed whitespace-pre-line">{record.japaneseSupportDetails}</p>
                )}

                <div className="grid gap-4 mt-5 text-sm">
                    <div>
                        <ClinicServiceHours clinic={record} />
                        {(record.hoursVerifiedAt || record.lastReviewedAt) && (
                            <p className="text-xs text-muted-foreground mt-2">
                                {record.hoursVerifiedAt ? '診療時間の確認日' : '掲載情報の確認日'}　{record.hoursVerifiedAt || record.lastReviewedAt}
                                {record.hoursSourceType === 'official_website' ? '（公式サイト）' : ''}
                            </p>
                        )}
                    </div>
                    <div className="flex items-start gap-3">
                        <MapPin className="w-4 h-4 mt-0.5 text-primary" />
                        <div>
                            <p>{record.address}</p>
                            <p className="text-muted-foreground">{record.addressCountry || countryJa} / {record.addressCity || cityLabel}</p>
                        </div>
                    </div>

                    {record.specialties?.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {record.specialties.map((specialty) => (
                                <span key={specialty} className="px-2 py-1 bg-slate-50 border rounded-md text-xs text-slate-600">
                                    {specialty}
                                </span>
                            ))}
                        </div>
                    )}

                    {record.notes && (
                        <p className="text-sm text-muted-foreground border-t pt-3">備考: {record.notes}</p>
                    )}
                    {phoneSource && record.phone && (
                        <p className="text-sm"><a href={phoneSource} rel="noopener noreferrer" target="_blank" className="text-primary underline">電話番号の参考資料</a>（受付時間・日本語対応は要確認）</p>
                    )}
                    {record.coordinateSourceUrl && (
                        <p className="text-sm text-slate-600">
                            <a href={record.coordinateSourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">距離計算に使用した参考地点</a>（建物などの概算位置。入口は施設にご確認ください）
                            {/mapcarta|openstreetmap/i.test(record.coordinateSourceUrl) && <a className="ml-2 underline" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>}
                        </p>
                    )}
                    {record.sourceUrl && record.sourceName && (
                        <p className="text-sm text-muted-foreground">
                            出典　<a href={record.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">{record.sourceName}</a>
                        </p>
                    )}
                </div>

                {record.website && (
                    <a href={record.website} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex justify-center items-center gap-2 bg-blue-50 text-blue-700 px-5 py-3 rounded-xl font-semibold min-h-[48px]">
                        <ExternalLink className="w-4 h-4" /> 公式サイト
                    </a>
                )}
            </div>

            <div className="mt-6">
                <OfficialSources country={record.addressCountry || record.country} city={record.addressCity || record.city} />
            </div>
            {embassies.length > 0 && (
                <section className="mt-10">
                    <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                        <Shield className="w-5 h-5 text-primary" /> 現地の日本側窓口
                    </h2>
                    <div className="grid gap-3">
                        {embassies.map((embassy) => (
                            <EmbassyContact key={embassy.name} office={embassy} />
                        ))}
                    </div>
                </section>
            )}

            {related.length > 0 && (
                <section className="mt-10">
                    <h2 className="text-xl font-bold mb-4">{cityLabel}のほかの日本語対応医療機関</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {related.map((item) => (
                            <ClinicCard key={item.id} clinic={item} colorTheme={stringToColor(item.country)} />
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
