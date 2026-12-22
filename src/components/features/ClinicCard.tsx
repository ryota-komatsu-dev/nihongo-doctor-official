"use client";

import { Clinic } from '@/types';
import { MapPin, Phone, CreditCard, Info, Map } from 'lucide-react';
import { themeTopBorder } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';
import { COUNTRY_MAP, COUNTRY_JA_MAP, SPECIALTY_MAP, CITY_MAP } from '@/lib/constants';
import { displayClinicName, getCityDisplayName, getClinicHref } from '@/lib/slugs';
import { ClinicServiceHours } from '@/components/features/OpenStatusDot';
import Link from 'next/link';

interface ClinicCardProps {
    clinic: Clinic;
    colorTheme?: string;
    isHighlighted?: boolean;
}

export function ClinicCard({ clinic, colorTheme, isHighlighted }: ClinicCardProps) {
    const { t, language } = useLanguage();
    const translateCountry = (c: string) => {
        if (language === 'ja') {
            return COUNTRY_JA_MAP[c] || c;
        }
        return COUNTRY_MAP[c] || c;
    };

    const translateCity = (c: string) => {
        if (language === 'ja') return getCityDisplayName(c);
        // Handle composite like "マイアミ/フロリダ"
        if (CITY_MAP[c]) return CITY_MAP[c];
        const parts = c.split(/[\/\uff0f]/);
        const translatedParts = parts.map(p => CITY_MAP[p.trim()] || p.trim());
        return translatedParts.join(' / ');
    };

    const translateSpecialty = (s: string) => {
        if (language === 'ja') return s;
        if (SPECIALTY_MAP[s]) return SPECIALTY_MAP[s];
        const entries = Object.entries(SPECIALTY_MAP);
        entries.sort((a, b) => b[0].length - a[0].length);
        for (const [key, val] of entries) {
            if (s.includes(key)) return val;
        }
        return s;
    };

    const normalizeInlineText = (value?: string | null) =>
        value ? value.replace(/\s*\n+\s*/g, ' ').replace(/\s{2,}/g, ' ').trim() : '';

    const normalizeMultilineMeta = (value?: string | null) =>
        value ? value.replace(/\s*\n+\s*/g, ' / ').replace(/\s{2,}/g, ' ').trim() : '';

    const jaName = displayClinicName(clinic);
    const rawEn = normalizeInlineText(clinic.nameEn);
    const enName = rawEn === normalizeInlineText(clinic.nameJa) && jaName !== rawEn
        ? rawEn.replace(/[（(].*[）)]$/, '').trim() : rawEn;
    const primaryName = language === 'ja' ? jaName : enName || jaName;
    const alternative = language === 'ja' ? enName : jaName;
    const secondaryName = alternative && alternative !== primaryName && !primaryName.includes(alternative) ? alternative : null;

    const getJapaneseSupportSummary = (details?: string) => {
        if (!details) return null;
        if (language === 'ja') return details;

        const features = [];
        if (clinic.supportLevel === 'medical') features.push('Consultation in Japanese');
        if (/日本人看護師|日本語を話す看護師/.test(details)) features.push('Japanese-speaking Nurse');
        if (details.includes('通訳') || details.includes('interpreter')) features.push('Interpreter Available');
        if (/日本人スタッフ|日本語(?:を話す|対応)?スタッフ/.test(details)) features.push('Japanese-speaking Staff');
        if (details.includes('キャッシュレス')) features.push('Cashless OK');
        if (details.includes('日本語')) features.push('Japanese Speaking');

        return features.length > 0 ? features.join(', ') : 'Japanese Support Available';
    };

    const supportSummary = getJapaneseSupportSummary(clinic.japaneseSupportDetails);
    const displayAddress = normalizeMultilineMeta(clinic.address);
    const displayPhone = normalizeMultilineMeta(clinic.phone);

    const displayNotes = language === 'ja'
        ? clinic.notes
        : (clinic.notes && !/[\u3000-\u303f\u3040-\u309f\u30a0-\u30ff\uff00-\uff9f\u4e00-\u9faf\u3400-\u4dbf]/.test(clinic.notes) ? clinic.notes : null);

    const normalizeSpecialties = (specialties: string[]) => {
        const merged: string[] = [];
        let buffer = '';

        const pushBuffer = () => {
            if (!buffer) return;
            merged.push(
                buffer
                    .replace(/\s*\/\s*/g, ' / ')
                    .replace(/\s*・\s*/g, '・')
                    .replace(/（\s+/g, '（')
                    .replace(/\s+）/g, '）')
                    .trim()
            );
            buffer = '';
        };

        for (const specialty of specialties) {
            const current = specialty.trim();
            if (!current) continue;

            if (!buffer) {
                buffer = current;
            } else {
                buffer += `・${current}`;
            }

            const openCount = (buffer.match(/[（(]/g) || []).length;
            const closeCount = (buffer.match(/[）)]/g) || []).length;
            if (openCount === closeCount) {
                pushBuffer();
            }
        }

        pushBuffer();
        return merged;
    };

    const normalizedSpecialties = normalizeSpecialties(clinic.specialties);

    const borderColorClass = themeTopBorder(colorTheme);
    const highlightClass = isHighlighted ? 'ring-4 ring-primary bg-primary/5 transition-all duration-1000' : 'ring-1 ring-slate-100 bg-card';

    return (
        <div id={`clinic-${clinic.id}`} className={`rounded-3xl p-6 flex flex-col gap-4 group transition-all hover:shadow-xl shadow-[0_2px_20px_rgba(0,0,0,0.04)] flex-1 h-full ${colorTheme ? `border-t-[4px] ${borderColorClass}` : ''} ${highlightClass}`}>
            <div className="flex justify-between items-start">
                <div className="w-full">
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                            {translateCountry(clinic.addressCountry || clinic.country)} / {clinic.addressCity || translateCity(clinic.city)}
                        </span>

                        {clinic.cashlessAvailable && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                                <CreditCard className="w-3 h-3" />
                                {t('キャッシュレス', 'Cashless')}
                            </span>
                        )}
                    </div>

                    <div className="flex flex-wrap justify-between items-start gap-2">
                        <div className="min-w-0 flex-1 basis-40">
                            <h3 className="flex items-start gap-2 font-bold text-lg leading-tight transition-colors group-hover:text-primary">
                                <Link href={getClinicHref(clinic)} className="min-w-0 hover:underline">
                                    <span className="break-words [overflow-wrap:anywhere]">{primaryName}</span>
                                </Link>
                            </h3>
                            {secondaryName && (
                                <p className="mt-0.5 text-sm text-muted-foreground break-words">{secondaryName}</p>
                            )}
                            {(clinic.hoursVerifiedAt || clinic.lastReviewedAt) && (
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    {clinic.hoursVerifiedAt ? t('診療時間の確認', 'Hours checked') : t('掲載情報の確認', 'Details checked')}: {clinic.hoursVerifiedAt || clinic.lastReviewedAt}
                                </p>
                            )}
                        </div>
                        {clinic.supportLevel === 'medical' && (
                            <span className="shrink-0 bg-emerald-100 text-emerald-700 text-[10px] px-2 py-1 rounded-full font-bold border border-emerald-200">
                                {t('日本語で診察', 'Consultation in Japanese')}
                            </span>
                        )}
                        {clinic.supportLevel === 'support' && (
                            <span className="shrink-0 bg-blue-100 text-blue-700 text-[10px] px-2 py-1 rounded-full font-bold border border-blue-200">
                                {t('日本語サポート', 'Japanese-language support')}
                            </span>
                        )}
                        {clinic.supportLevel === 'none' && (
                            <span className="shrink-0 bg-slate-100 text-slate-600 text-[10px] px-2 py-1 rounded-full font-bold border border-slate-200">
                                {t('英語対応', 'English Only')}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            <div className="space-y-3 text-sm flex-1 mt-2">
                <ClinicServiceHours clinic={clinic} />
                {supportSummary && (
                    <div className="bg-muted p-3 rounded-lg text-muted-foreground text-xs leading-relaxed">
                        <span className="font-semibold text-foreground flex items-center gap-1 mb-1">
                            <Info className="w-3 h-3" /> {t('日本語対応', 'Japanese Support')}:
                        </span>
                        {supportSummary}
                    </div>
                )}

                <div className="flex items-start gap-2.5 text-muted-foreground">
                    <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-primary/70" />
                    {clinic.googleMapsUrl ? (
                        <a
                            href={clinic.googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="break-words hover:text-primary hover:underline"
                        >
                            {displayAddress}
                        </a>
                    ) : (
                        <span className="break-words">{displayAddress}</span>
                    )}
                </div>

                {clinic.phone && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Phone className="w-4 h-4 flex-shrink-0" />
                        <a
                            href={`tel:${clinic.phoneClean || clinic.phone}`}
                            className="break-words hover:text-primary hover:underline"
                        >
                            {displayPhone}
                        </a>
                    </div>
                )}

                {normalizedSpecialties.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                        {normalizedSpecialties.map((s, i) => (
                            <span key={i} className="px-2 py-1 bg-white border border-border rounded-md text-xs text-muted-foreground">
                                {translateSpecialty(s)}
                            </span>
                        ))}
                    </div>
                )}

                {displayNotes && (
                    <p className="text-xs text-muted-foreground italic border-t border-border pt-2 mt-2">
                        {t('備考', 'Note')}: {displayNotes}
                    </p>
                )}

            </div>

            {clinic.contactNeedsReview && <p className="mt-2 text-xs text-amber-900">{t('連絡先は再確認中です。まず施設名をご確認ください。', 'Contact under review. Confirm the clinic name first.')}</p>}
            <div className="mt-auto flex gap-2 pt-3">
                {clinic.phone && (
                    <a
                        href={`tel:${clinic.phoneClean || clinic.phone}`}
                        className="flex-1 inline-flex justify-center items-center gap-1.5 bg-primary text-primary-foreground py-3 rounded-xl text-sm font-semibold hover:bg-primary/90 transition-all shadow-sm active:scale-[0.98] min-h-[48px]"
                        aria-label={t(`電話をかける: ${clinic.phone}`, `Call: ${clinic.phone}`)}
                    >
                        <Phone className="w-4 h-4" />
                        {t('電話', 'Call')}
                    </a>
                )}

                {clinic.website && (
                    <a
                        href={clinic.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex justify-center items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-100 py-3 rounded-xl text-sm font-semibold hover:bg-blue-100 transition-all shadow-sm active:scale-[0.98] min-h-[48px]"
                        aria-label={t('公式サイト', 'Website')}
                    >
                        {t('WEB', 'Web')}
                    </a>
                )}

                {clinic.googleMapsUrl && (
                    <a
                        href={clinic.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex justify-center items-center gap-1.5 bg-white border border-border text-foreground py-3 rounded-xl text-sm font-semibold hover:bg-muted transition-all shadow-sm active:scale-[0.98] min-h-[48px]"
                        aria-label={t('Googleマップ', 'Map')}
                    >
                        <Map className="w-4 h-4 text-primary" />
                        {t('地図', 'Map')}
                    </a>
                )}
            </div>
        </div>
    );
}
