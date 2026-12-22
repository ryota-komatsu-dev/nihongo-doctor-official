import { pageMetadata } from '@/lib/page-metadata';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Award } from 'lucide-react';
import { ClinicCard } from '@/components/features/ClinicCard';
import { JsonLd } from '@/components/features/JsonLd';
import { clinicHighlights, getRankingCity, getRankingParams, rankClinics } from '@/lib/ranking';
import { breadcrumbJsonLd, itemListJsonLd } from '@/lib/seo';
import { getSymptomLinksForCity } from '@/lib/symptoms';
import { stringToColor } from '@/lib/utils';

interface PageProps {
    params: Promise<{ city: string }>;
}

export function generateStaticParams() {
    return getRankingParams();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { city: citySlug } = await params;
    const city = getRankingCity(citySlug);
    if (!city) return { title: 'ページが見つかりません' };
    const title = `${city.displayCity}の日本語対応病院を比較`;
    const description = `${city.countryJa}・${city.displayCity}の日本語が通じる病院・クリニック${city.clinics.length}件を、日本語診察の有無・24時間救急・キャッシュレス対応などで比較した条件別の一覧。`;
    const path = `/ranking/${citySlug}`;
    return pageMetadata(path, title, description);
}

export default async function RankingPage({ params }: PageProps) {
    const { city: citySlug } = await params;
    const city = getRankingCity(citySlug);
    if (!city) return notFound();
    const path = `/ranking/${citySlug}`;
    const ranked = rankClinics(city.clinics);
    const symptoms = getSymptomLinksForCity(city.slug);
    const title = `${city.displayCity}の日本語対応病院を比較`;

    return (
        <>
            <JsonLd
                data={breadcrumbJsonLd([
                    { name: 'にほんごドクター.com', href: '/' },
                    { name: '都市別の病院比較', href: '/ranking' },
                    { name: city.displayCity, href: path },
                ])}
            />
            <JsonLd data={itemListJsonLd(title, `${city.displayCity}の日本語対応病院の比較`, path, ranked)} />

            <div className="container mx-auto max-w-7xl py-10 px-4 min-h-[100dvh]">
                <div className="text-sm text-muted-foreground mb-6 flex flex-wrap items-center gap-2">
                    <Link href="/" className="hover:text-primary transition-colors">トップ</Link>
                    <span>/</span>
                    <Link href="/ranking" className="hover:text-primary transition-colors">都市別の病院比較</Link>
                    <span>/</span>
                    <span className="text-foreground">{city.displayCity}</span>
                </div>

                <header className="mb-8 max-w-3xl">
                    <p className="text-sm font-semibold text-primary mb-1">{city.countryJa}・{city.displayCity}</p>
                    <h1 className="text-3xl md:text-4xl font-bold text-foreground leading-tight">{title}</h1>
                    <p className="text-muted-foreground mt-3 leading-relaxed">
                        {city.displayCity}に掲載されている日本語対応の医療機関{city.clinics.length}件を、
                        「日本語で診察できるか」「24時間救急対応か」「海外旅行保険のキャッシュレス提携があるか」
                        などの条件で比較できます。
                    </p>
                </header>

                <section className="mb-8 rounded-2xl border bg-slate-50/70 p-5 text-sm leading-relaxed text-slate-600">
                    <h2 className="font-bold text-slate-800 mb-2 flex items-center gap-2">
                        <Award className="h-4 w-4 text-primary" />
                        表示順の基準
                    </h2>
                    <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-1">
                        <li>・日本語での直接診察 30点、サポート 20点</li>
                        <li>・24時間救急 4点</li>
                        <li>・キャッシュレス対応 3点</li>
                        <li>・日本語対応の詳細 2点、サイト・診療時間確認日 各1点</li>
                    </ul>
                    <p className="mt-2 text-xs text-muted-foreground">
                        掲載された条件の合計点順です。診療の質や治療成績は評価していません。対応内容は変わる場合があるため、受診前に必ず各施設へご確認ください。
                    </p>
                </section>

                <div className="space-y-6">
                    {ranked.map((clinic) => (
                        <div key={clinic.id} className="relative">
                            <ClinicCard clinic={clinic} colorTheme={stringToColor(clinic.country)} />
                            {clinicHighlights(clinic).length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-2 pl-4">
                                    {clinicHighlights(clinic).map((tag) => (
                                        <span key={tag} className="rounded-full bg-primary/5 border border-primary/15 text-primary px-2.5 py-0.5 text-xs">
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                <section className="mt-12 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                    <Link href={city.cityHref} className="text-primary hover:underline">
                        {city.displayCity}の病院一覧（診療科・地図つき）
                    </Link>
                    {symptoms.slice(0, 4).map((item) => (
                        <Link key={item.def.key} href={item.href} className="text-primary hover:underline">
                            {city.displayCity}で{item.def.shortTitle}のとき
                        </Link>
                    ))}
                    <Link href="/emergency" className="text-primary hover:underline">
                        {city.countryJa}の緊急番号
                    </Link>
                </section>
            </div>
        </>
    );
}
