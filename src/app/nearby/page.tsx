import { pageMetadata } from '@/lib/page-metadata';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { NearbyClinics } from '@/components/features/NearbyClinics';
import { JsonLd } from '@/components/features/JsonLd';
import { breadcrumbJsonLd, faqJsonLd } from '@/lib/seo';

const title = '現在地から近い日本語対応病院';
const description =
    'いまいる場所から近い、海外の日本語対応病院・クリニックを探します。「近くの病院」「現在地 病院」で探している旅行者向けです。位置情報は距離計算だけに使い、サーバーには送りません。';

export const metadata: Metadata = pageMetadata('/nearby', title, description);

const faqs = [
    {
        question: '位置情報はサーバーに送られますか？',
        answer: 'いいえ。ブラウザ内で距離を計算するだけです。許可できない場合は、都市名から探すこともできます。',
    },
    {
        question: '日本語が通じる病院だけ出ますか？',
        answer: '日本語対応の掲載施設を表示します。都市名で探すと、その街の施設と同じ国の近隣都市の施設を順に確認できます。',
    },
    {
        question: '緊急のときはこれを使えばいいですか？',
        answer: '命に関わる症状は、まずその国の救急番号へ連絡してください。近くの病院検索は、緊急でない受診先を探すためのものです。',
    },
];

export default function NearbyPage() {
    return (
        <div className="container mx-auto max-w-5xl py-10 px-4">
            <JsonLd
                data={breadcrumbJsonLd([
                    { name: 'にほんごドクター.com', href: '/' },
                    { name: '現在地から近い病院', href: '/nearby' },
                ])}
            />
            <JsonLd data={faqJsonLd(faqs)} />
            <h1 className="text-3xl font-bold mb-3">現在地から近い日本語対応病院</h1>
            <p className="text-muted-foreground mb-4 leading-relaxed">
                現在地を使うと近い順に、都市名を入力するとその街と近隣の都市に分けて表示します。現在地はこのタブに一時保存され、消去できます。施設の座標が不明な場合は都市の中心までの直線距離を表示します。実際の移動距離は地図でご確認ください。
            </p>
            <p className="text-sm text-slate-600 mb-8">
                都市名が分かっている場合は
                <Link href="/" className="text-primary hover:underline mx-1">トップの都市一覧</Link>
                か、
                <Link href="/emergency" className="text-primary hover:underline">緊急時ガイド</Link>
                も使えます。
            </p>
            <Suspense fallback={<div className="h-40 rounded-2xl bg-slate-50 animate-pulse" />}>
                <NearbyClinics />
            </Suspense>
            <section className="mt-12 border-t pt-8">
                <h2 className="text-xl font-bold mb-4">よくある質問</h2>
                <div className="space-y-4">
                    {faqs.map((faq) => (
                        <div key={faq.question} className="rounded-2xl border bg-slate-50/70 p-4">
                            <h3 className="font-semibold text-slate-800">{faq.question}</h3>
                            <p className="text-sm text-slate-600 mt-2 leading-relaxed">{faq.answer}</p>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}
