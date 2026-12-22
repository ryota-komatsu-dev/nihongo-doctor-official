import { pageMetadata } from '@/lib/page-metadata';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { consultationDepartments } from '@/lib/departments';
import { ClinicCard } from '@/components/features/ClinicCard';
import { DirectoryFaq } from '@/components/features/DirectoryFaq';
import { JsonLd } from '@/components/features/JsonLd';
import { OfficialSources } from '@/components/features/OfficialSources';
import { displayClinicName } from '@/lib/slugs';
import { breadcrumbJsonLd, faqJsonLd, itemListJsonLd } from '@/lib/seo';
import { getSymptomLinksForCity, getSymptomPageData, getSymptomParams } from '@/lib/symptoms';
import { stringToColor } from '@/lib/utils';
import { continentLabel } from '@/components/features/ClinicDirectory';

interface PageProps {
    params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
    return getSymptomParams();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { slug } = await params;
    const data = getSymptomPageData(slug);
    if (!data) return { title: 'ページが見つかりません' };
    const { city, symptom, clinics } = data;
    const title = `${city.displayCity}の${symptom.shortTitle}｜日本語で相談できる受診先候補`;
    const examples = clinics.map(displayClinicName).filter(name => name.length <= 28).slice(0, 2);
    const detail = examples.length ? '掲載例は' + examples.join('、') + 'です。' : '';
    const description = `${city.countryJa}・${city.displayCity}で${symptom.title}を相談する際の候補${clinics.length}件。${detail}日本語対応の内容、連絡先、緊急番号を確認できます。`;
    const path = `/symptom/${slug}`;
    return pageMetadata(path, title, description);
}

export default async function SymptomPage({ params }: PageProps) {
    const { slug } = await params;
    const data = getSymptomPageData(slug);
    if (!data) return notFound();
    const { city, symptom, clinics } = data;
    const path = `/symptom/${slug}`;
    const title = `${city.displayCity}の${symptom.title}の受診先候補`;
    const otherSymptoms = getSymptomLinksForCity(city.slug).filter((item) => item.def.key !== symptom.key);

    const faqs = [
        {
            question: `${city.displayCity}で${symptom.shortTitle}のとき日本語で受診できますか？`,
            answer: `診療科をもとに${city.displayCity}の候補を${clinics.length}件掲載しています。症状への対応、日本語で直接診察できるか、通訳が必要かは時間帯や担当者によって異なります。`,
        },
        {
            question: `${symptom.shortTitle}でどのくらいの症状なら受診すべきですか？`,
            answer: `${symptom.warningSigns.slice(0, 3).join('、')}などがあるときは速やかに医療機関に相談してください。命に関わるときは日本語対応や保険の確認を待たず、現地の救急へ連絡してください。`,
        },
        {
            question: `海外旅行保険は使えますか？`,
            answer: `契約や診療内容によって異なります。キャッシュレス対応の施設でも自己負担が生じる場合があります。緊急時を除き、保険会社に提携の有無と利用条件をご確認ください。`,
        },
    ];

    return (
        <>
            <JsonLd
                data={breadcrumbJsonLd([
                    { name: 'にほんごドクター.com', href: '/' },
                    { name: '症状から探す', href: '/symptom' },
                    { name: city.displayCity, href: city.cityHref },
                    { name: symptom.title, href: path },
                ])}
            />
            <JsonLd data={itemListJsonLd(title, `${city.displayCity}の${symptom.title}の相談先候補`, path, clinics)} />
            <JsonLd data={faqJsonLd(faqs)} />

            <div className="container mx-auto max-w-7xl py-10 px-4 min-h-[100dvh]">
                <div className="text-sm text-muted-foreground mb-6 flex flex-wrap items-center gap-2">
                    <Link href="/" className="hover:text-primary transition-colors">トップ</Link>
                    <span>/</span>
                    <Link href="/symptom" className="hover:text-primary transition-colors">症状から探す</Link>
                    <span>/</span>
                    <Link href={`/${city.continentSlug}`} className="hover:text-primary transition-colors">{continentLabel(city.continent)}</Link>
                    <span>/</span>
                    <Link href={`/${city.continentSlug}/${city.countrySlug}`} className="hover:text-primary transition-colors">{city.countryJa}</Link>
                    <span>/</span>
                    <Link href={city.cityHref} className="hover:text-primary transition-colors">{city.displayCity}</Link>
                    <span>/</span>
                    <span className="text-foreground">{symptom.title}</span>
                </div>

                <header className="mb-8">
                    <p className="text-sm font-semibold text-primary mb-1">{city.countryJa}・{city.displayCity}</p>
                    <h1 className="text-3xl md:text-4xl font-bold text-foreground leading-tight">
                        {city.displayCity}の{symptom.shortTitle}｜日本語での受診先候補
                    </h1>
                    <p className="text-muted-foreground mt-3">
                        掲載診療科から{clinics.length}件を抽出しました。受診の可否や日本語対応の時間帯は施設にお問い合わせください。
                    </p>
                    <p className="mt-3 font-semibold text-red-800">意識がない、ひどく息苦しい、大量に出血しているときなどは、病院探しや保険の確認より先に救急へ連絡してください。</p>
                </header>
                <OfficialSources country={city.country} city={city.city} urgent />

                <div className="mb-8 grid gap-6 md:grid-cols-2">
                    <section className="rounded-2xl border bg-slate-50/70 p-5">
                        <h2 className="font-bold text-slate-800 mb-3">受診時に伝えること</h2>
                        <div className="space-y-3 text-sm leading-relaxed text-slate-600">
                            {symptom.advice.map((paragraph) => (
                                <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                            ))}

                        </div>
                    </section>
                    <section className="rounded-2xl border border-red-100 bg-red-50/60 p-5">
                        <h2 className="font-bold text-red-800 mb-3 flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4" />
                            急いで相談したい症状の例
                        </h2>
                        <ul className="space-y-2 text-sm text-red-900/80">
                            {symptom.warningSigns.map((sign) => (
                                <li key={sign} className="flex gap-2">
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
                                    {sign}
                                </li>
                            ))}
                        </ul>
                        <p className="mt-3 text-xs text-slate-700">症状の例はすべてを網羅するものではありません。<a className="underline" href="https://www.fdma.go.jp/publication/portal/post2.html">消防庁の救急車利用ガイド</a>は日本国内向けです。海外では上記の現地番号をお使いください。</p>
                    </section>
                </div>

                <section className="mb-8 rounded-2xl bg-slate-50 p-5">
                    <h2 className="font-bold">{city.displayCity}で予約するときの英語例</h2>
                    <p lang="en" className="mt-2 text-slate-900">{symptom.appointmentQuestion} Is a Japanese-speaking doctor or interpreter available?</p>
                    <p className="mt-2 text-sm text-slate-600">日本語で診察できる医師か通訳がいるかを尋ねる例です。通訳の費用や予約の要否も確認しましょう。</p>
                </section>
                <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
                    <h2 className="font-bold text-slate-700">
                        {city.displayCity}の受診先候補
                        <span className="ml-2 text-sm font-normal text-muted-foreground">{clinics.length}件</span>
                    </h2>
                    <Link href={city.cityHref} className="text-sm text-primary hover:underline flex items-center gap-1">
                        <ArrowLeft className="h-3.5 w-3.5" />
                        {city.displayCity}の全ての病院を見る
                    </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {clinics.map((clinic) => (
                        <div key={clinic.id} className="flex flex-col gap-2">
                            <p className="text-sm text-slate-700">該当する診療科・診療内容　<strong>{consultationDepartments(clinic.specialties, symptom.key).join('・')}</strong>{clinic.onlineOnly && '（オンラインのみ）'}</p>
                            <ClinicCard clinic={clinic} colorTheme={stringToColor(clinic.country)} />
                        </div>
                    ))}
                </div>

                {otherSymptoms.length > 0 && (
                    <section className="mt-12 border-t pt-8">
                        <h2 className="text-lg font-bold mb-3">{city.displayCity}の他の症状で探す</h2>
                        <div className="flex flex-wrap gap-2">
                            {otherSymptoms.map((item) => (
                                <Link
                                    key={item.def.key}
                                    href={item.href}
                                    className="rounded-full border bg-white px-3 py-1.5 text-sm hover:border-primary hover:text-primary"
                                >
                                    {item.def.shortTitle}
                                    <span className="text-muted-foreground ml-1">{item.count}件</span>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                <section className="mt-8 rounded-2xl border bg-sky-50/60 border-sky-100 p-5 text-sm leading-relaxed text-slate-600">
                    <p>
                        緊急時は救急への連絡を優先し、保険の手続きは安全が確保されてから進めてください。
                        <Link href="/insurance" className="text-primary hover:underline ml-1">海外保険の使い方</Link>・
                        <Link href="/guide/sick-abroad" className="text-primary hover:underline ml-1">海外で病気になったときの対処法</Link>
                        もあわせてご確認ください。
                    </p>
                </section>

                <DirectoryFaq faqs={faqs} />
            </div>
        </>
    );
}
