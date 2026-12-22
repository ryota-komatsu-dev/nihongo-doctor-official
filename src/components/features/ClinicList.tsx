"use client";

import React, { useState, useMemo } from 'react';
import { Clinic } from '@/types';
import { ClinicCard } from '@/components/features/ClinicCard';
import { CreditCard, Ambulance, Info, Clock } from 'lucide-react';
import { stringToColor } from '@/lib/utils';
import { getOpenState, isTwentyFourHourEmergency } from '@/lib/open-status';
import { useClinicTime } from './OpenStatusDot';
import { useLanguage } from '@/contexts/LanguageContext';
import { COUNTRY_MAP, COUNTRY_JA_MAP } from '@/lib/constants';
import { getCityDisplayName, getCityHref, getCountryHref } from '@/lib/slugs';
import Link from 'next/link';
import { CountrySelector } from './CountrySelector';
import { useSearchParams } from 'next/navigation';

interface ClinicListProps {
    clinics: Clinic[];
}

// Keep query-string observation inside its own boundary. The clinic links and
// contact details must be rendered in the initial HTML, even without JavaScript.
function HighlightObserver({ onChange }: { onChange: (id: string | null) => void }) {
    const highlight = useSearchParams().get('highlight');
    React.useEffect(() => onChange(highlight), [highlight, onChange]);
    return null;
}

export function ClinicList({ clinics }: ClinicListProps) {
    const { t, language } = useLanguage();
    const [highlightId, setHighlightId] = useState<string | null>(null);

    const translateCountry = (c: string) => {
        if (language === 'ja') {
            return COUNTRY_JA_MAP[c] || c;
        }
        return COUNTRY_MAP[c] || c;
    };
    const [filterEmergency, setFilterEmergency] = useState(false);
    const [filterCashless, setFilterCashless] = useState(false);
    const [japaneseSupport, setJapaneseSupport] = useState<'medical' | 'support' | null>(null);
    const currentTime = useClinicTime();
    const [filterOpenNow, setFilterOpenNow] = useState(false);
    const [activeCountry, setActiveCountry] = useState<string | null>(null);

    // Filter Logic
    const filteredClinics = useMemo(() => {
        return clinics.filter(clinic => {
            if (filterEmergency && !isTwentyFourHourEmergency(clinic)) return false;
            if (filterCashless && !clinic.cashlessAvailable) return false;
            if (japaneseSupport && clinic.supportLevel !== japaneseSupport) return false;
            if (filterOpenNow && (!currentTime || getOpenState(clinic, currentTime) !== 'open')) return false;

            return true;
        });
    }, [clinics, filterEmergency, filterCashless, japaneseSupport, filterOpenNow, currentTime]);

    // Group by Country
    const clinicsByCountry = useMemo(() => {
        const grouped: Record<string, Clinic[]> = {};
        filteredClinics.forEach(clinic => {
            if (!grouped[clinic.country]) grouped[clinic.country] = [];
            grouped[clinic.country].push(clinic);
        });
        return grouped;
    }, [filteredClinics]);

    // Sort countries
    const sortedCountries = Object.keys(clinicsByCountry).sort();

    // Prepare data for CountrySelector
    const countryStats = sortedCountries.map(c => ({
        name: c,
        count: clinicsByCountry[c].length
    }));

    const scrollToCountry = (country: string) => {
        const safeId = encodeURIComponent(country);
        const element = document.getElementById(safeId);
        if (element) {
            const headerOffset = 180; // Adjust for sticky header
            const elementPosition = element.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
            window.scrollTo({
                top: offsetPosition,
                behavior: "smooth"
            });
            setActiveCountry(country);
        }
    };

    const scrollToCity = (country: string, city: string) => {
        const safeId = encodeURIComponent(`${country}-${city}`);
        const element = document.getElementById(safeId);
        if (element) {
            const headerOffset = 230; // Further adjust for sticky headers so it doesn't hide under the section header
            const elementPosition = element.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
            window.scrollTo({
                top: offsetPosition,
                behavior: "smooth"
            });
        }
    };

    React.useEffect(() => {
        if (highlightId) {
            const element = document.getElementById(`clinic-${highlightId}`);
            if (element) {
                setTimeout(() => {
                    const headerOffset = 150;
                    const elementPosition = element.getBoundingClientRect().top;
                    const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
                    window.scrollTo({
                        top: offsetPosition,
                        behavior: "smooth"
                    });
                }, 100); // slight delay to ensure render
            }
        }
    }, [highlightId]);

    return (
        <div className="space-y-8">
            <React.Suspense fallback={null}><HighlightObserver onChange={setHighlightId} /></React.Suspense>
            {/* Filter Bar */}
            <div className="flex flex-wrap gap-3 p-4 bg-muted/30 rounded-2xl border border-border/50">
                <span className="text-sm font-medium mr-2 flex items-center text-muted-foreground">{t('絞り込み:', 'Filters:')}</span>

                <button
                    aria-pressed={filterOpenNow}
                    onClick={() => setFilterOpenNow(!filterOpenNow)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${filterOpenNow
                        ? 'bg-green-100 text-green-700 ring-1 ring-green-200'
                        : 'bg-white text-muted-foreground border hover:bg-slate-50'
                        }`}
                >
                    <Clock className="w-4 h-4" />
                    {t('一般外来の診療時間内', 'Within outpatient hours')}
                </button>

                <button
                    aria-pressed={filterEmergency}
                    onClick={() => setFilterEmergency(!filterEmergency)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${filterEmergency
                        ? 'bg-red-100 text-red-700 ring-1 ring-red-200'
                        : 'bg-white text-muted-foreground border hover:bg-slate-50'
                        }`}
                >
                    <Ambulance className="w-4 h-4" />
                    {t('24時間救急', '24H Emergency')}
                </button>

                <button
                    aria-pressed={filterCashless}
                    onClick={() => setFilterCashless(!filterCashless)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${filterCashless
                        ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-200'
                        : 'bg-white text-muted-foreground border hover:bg-slate-50'
                        }`}
                >
                    <CreditCard className="w-4 h-4" />
                    {t('キャッシュレス', 'Cashless')}
                </button>

                {(['medical', 'support'] as const).map(level => (
                    <button
                        key={level}
                        aria-pressed={japaneseSupport === level}
                        onClick={() => setJapaneseSupport(japaneseSupport === level ? null : level)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${japaneseSupport === level
                            ? 'bg-blue-100 text-blue-700 ring-1 ring-blue-200'
                            : 'bg-white text-muted-foreground border hover:bg-slate-50'
                            }`}
                    >
                        <Info className="w-4 h-4" />
                        {level === 'medical' ? t('日本語で診察', 'Consultation in Japanese') : t('日本語サポート', 'Japanese-language support')}
                    </button>
                ))}

                {(filterEmergency || filterCashless || japaneseSupport || filterOpenNow) && (
                    <button
                        onClick={() => {
                            setFilterEmergency(false);
                            setFilterCashless(false);
                            setJapaneseSupport(null);
                            setFilterOpenNow(false);
                        }}
                        className="text-xs text-muted-foreground hover:text-foreground underline ml-auto"
                    >
                        {t('リセット', 'Reset')}
                    </button>
                )}
            </div>

            {/* Country Selector (Sticky) */}
            {countryStats.length > 0 && (
                <div className="py-4 border-b border-border/40 -mx-4 px-4 md:mx-0 md:px-0">
                    <CountrySelector
                        countries={countryStats}
                        onSelect={scrollToCountry}
                        activeCountry={activeCountry}
                    />
                </div>
            )}

            {sortedCountries.length === 0 ? (
                <div className="p-10 text-center border rounded-xl bg-card">
                    <p className="text-muted-foreground">{t('条件に一致するクリニックが見つかりませんでした。', 'No clinics found matching your filters.')}</p>
                </div>
            ) : (
                <div className="space-y-16">
                    {sortedCountries.map(country => {
                        const countryClinics = clinicsByCountry[country];

                        return (
                            <section key={country} id={encodeURIComponent(country)} className="space-y-6 scroll-mt-48">
                                <div className="flex items-center gap-3 border-b border-border/60 pb-4 mb-2">
                                    <span className={`w-2 h-8 rounded-full ${stringToColor(country).split(' ')[0]}`}></span>
                                    <h2 className="text-3xl font-bold flex items-center gap-3 text-slate-800">
                                        <Link href={getCountryHref(countryClinics[0].continent, country)} className="hover:text-primary">
                                            {translateCountry(country)}
                                        </Link>
                                        <span className="text-sm font-medium text-muted-foreground bg-slate-100 px-3 py-1 rounded-full border">
                                            {countryClinics.length}件
                                        </span>
                                    </h2>
                                </div>

                                {(() => {
                                    const cities = Array.from(new Set(countryClinics.map(c => c.city).filter(Boolean))).sort();
                                    const hasSubregions = cities.length > 1;
                                    const colorTheme = stringToColor(country);

                                    return (
                                        <>
                                            {hasSubregions && (
                                                <div className="flex flex-wrap gap-2 mb-8 bg-slate-50/50 p-3 rounded-xl border border-border/40">
                                                    <span className="text-xs text-muted-foreground mr-2 py-1.5 px-1">{t('地域:', 'Area:')}</span>
                                                    {cities.map(city => (
                                                        <button
                                                            key={city}
                                                            onClick={() => scrollToCity(country, city)}
                                                            className="text-xs bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 shadow-sm px-3 py-1.5 rounded-full text-slate-700 transition-all active:scale-95"
                                                        >
                                                            {getCityDisplayName(city)}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}

                                            {hasSubregions ? (
                                                <div className="space-y-12">
                                                    {cities.map(city => {
                                                        const cityClinics = countryClinics.filter(c => c.city === city);
                                                        return (
                                                            <div key={city} id={encodeURIComponent(`${country}-${city}`)} className="scroll-mt-48">
                                                                <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-slate-700">
                                                                    <div className={`w-1 h-5 rounded-full ${colorTheme.split(' ')[0]}`}></div>
                                                                    <Link href={getCityHref(countryClinics[0].continent, country, city)} className="hover:text-primary">
                                                                        {getCityDisplayName(city)}
                                                                    </Link>
                                                                </h3>
                                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                                                                    {cityClinics.map((clinic) => (
                                                                        <ClinicCard key={clinic.id} clinic={clinic} colorTheme={colorTheme} isHighlighted={clinic.id === highlightId} />
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                    {/* Clinics without city */}
                                                    {countryClinics.filter(c => !c.city).length > 0 && (
                                                        <div id={`${country}-other`.replace(/[^a-zA-Z0-9]/g, '-')} className="scroll-mt-48 pt-6">
                                                            <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-slate-700">
                                                                <div className={`w-1 h-5 rounded-full ${colorTheme.split(' ')[0]}`}></div>
                                                                {t('その他', 'Other')}
                                                            </h3>
                                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                                                                {countryClinics.filter(c => !c.city).map((clinic) => (
                                                                    <ClinicCard key={clinic.id} clinic={clinic} colorTheme={colorTheme} isHighlighted={clinic.id === highlightId} />
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                                                    {countryClinics.map((clinic) => (
                                                        <ClinicCard key={clinic.id} clinic={clinic} colorTheme={colorTheme} isHighlighted={clinic.id === highlightId} />
                                                    ))}
                                                </div>
                                            )}
                                        </>
                                    );
                                })()}
                            </section>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
