"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronDown, LocateFixed, MapPin, Search } from 'lucide-react';
import { ClinicCard } from '@/components/features/ClinicCard';
import { useClinicTime } from '@/components/features/OpenStatusDot';
import { publishedClinics } from '@/lib/catalog';
import { COUNTRY_JA_MAP } from '@/lib/constants';
import { sortClinicsByDistance } from '@/lib/geo';
import {
    clinicMatchesQuery,
    distanceLabel,
    featuredNearbyCities,
    groupCityResults,
    NEARBY_RADIUS_KM,
    nearestDistance,
    partitionNearbyResults,
    queryIsOnlyPlaceName,
    resolveCityOrigin,
    resolveCountryName,
    type NearbyOrigin,
    type NearbyResult,
} from '@/lib/nearby-search';
import { getOpenState } from '@/lib/open-status';
import { stringToColor } from '@/lib/utils';

const SESSION_KEY = 'nihongo-doctor-nearby-origin';

type Status = 'idle' | 'loading' | 'ready' | 'denied' | 'unavailable' | 'timeout' | 'insecure';

function readStoredOrigin(): NearbyOrigin | null {
    if (typeof window === 'undefined') return null;
    try {
        const raw = sessionStorage.getItem(SESSION_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as NearbyOrigin;
        if (parsed?.source === 'city' && typeof parsed.label === 'string') return resolveCityOrigin(parsed.label);
        if (parsed?.source === 'gps' && Number.isFinite(parsed.lat) && Number.isFinite(parsed.lng)) return parsed;
    } catch {
        return null;
    }
    return null;
}

function storeOrigin(origin: NearbyOrigin | null) {
    if (typeof window === 'undefined') return;
    try {
        if (!origin) {
            sessionStorage.removeItem(SESSION_KEY);
            return;
        }
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(origin));
    } catch {
        // sessionStorage may be unavailable (private browsing etc.)
    }
}

function getCurrentPosition(options: PositionOptions) {
    return new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, options);
    });
}

function ResultGrid({ results, origin }: { results: NearbyResult[]; origin: NearbyOrigin | null }) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {results.map(({ clinic, distanceKm }) => {
                const precise = typeof clinic.lat === 'number' && typeof clinic.lng === 'number';
                const showDistance = Number.isFinite(distanceKm) && (origin?.source === 'gps' || precise);
                return (
                    <div key={clinic.id} className="flex flex-col">
                        {showDistance && (
                            <span className="self-end mb-1 text-xs text-slate-600">
                                {origin?.source === 'city' && `${origin.displayCity}中心から`}
                                参考地点まで {distanceKm >= 0.1 && '約'}{distanceLabel(distanceKm)}
                            </span>
                        )}
                        <ClinicCard clinic={clinic} colorTheme={stringToColor(clinic.country)} />
                    </div>
                );
            })}
        </div>
    );
}

function GroupHeading({ title, count }: { title: string; count: number }) {
    return (
        <h2 className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <MapPin aria-hidden="true" className="w-4 h-4 text-primary" />
            {title} <span className="text-muted-foreground font-normal">{count}件</span>
        </h2>
    );
}

export function NearbyClinics() {
    const searchParams = useSearchParams();
    const initialQuery = searchParams.get('q') ?? '';
    const requestId = useRef(0);
    const invalidateLocation = useCallback(() => { requestId.current++; }, []);
    const [origin, setOrigin] = useState<NearbyOrigin | null>(null);
    const [query, setQuery] = useState(initialQuery);
    const [status, setStatus] = useState<Status>('idle');
    const [openOnly, setOpenOnly] = useState(false);
    const [hydrated, setHydrated] = useState(false);
    const [expandedCity, setExpandedCity] = useState<string | null>(null);
    const currentTime = useClinicTime();

    const setAndStoreOrigin = useCallback((next: NearbyOrigin | null) => {
        setOrigin(next);
        storeOrigin(next);
    }, []);

    const locate = useCallback(async () => {
        const current = ++requestId.current;
        if (typeof window === 'undefined') return;
        if (!window.isSecureContext) {
            setStatus('insecure');
            return;
        }
        if (!navigator.geolocation) {
            setStatus('unavailable');
            return;
        }

        setStatus('loading');
        const attempts: PositionOptions[] = [
            { enableHighAccuracy: false, timeout: 12000, maximumAge: 180000 },
            { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
        ];

        let lastError: GeolocationPositionError | null = null;
        for (const options of attempts) {
            try {
                const position = await getCurrentPosition(options);
                if (requestId.current !== current) return;
                const next: NearbyOrigin = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                    source: 'gps',
                    label: '現在地',
                };
                setAndStoreOrigin(next);
                setQuery('');
                setStatus('ready');
                return;
            } catch (error) {
                if (requestId.current !== current) return;
                lastError = error as GeolocationPositionError;
                if (lastError?.code === 1) {
                    setStatus('denied');
                    return;
                }
            }
        }

        setStatus(lastError?.code === 3 ? 'timeout' : 'unavailable');
    }, [setAndStoreOrigin]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setQuery(initialQuery);
            const stored = readStoredOrigin();
            const cityFromQuery = resolveCityOrigin(initialQuery);
            if (cityFromQuery) {
                setOrigin(cityFromQuery);
            } else if (stored) {
                setOrigin(stored);
                if (stored.source === 'gps') setStatus('ready');
                if (stored.source === 'city' && !initialQuery) setQuery(stored.displayCity);
            }
            setHydrated(true);

        }, 0);
        return () => {
            invalidateLocation();
            window.clearTimeout(timer);
        };
    }, [initialQuery, invalidateLocation]);

    const cancelLocation = () => {
        requestId.current++;
        setStatus('idle');
        setAndStoreOrigin(null);
    };

    const applyCity = (label: string) => {
        cancelLocation();
        const cityOrigin = resolveCityOrigin(label);
        setQuery(label);
        setExpandedCity(null);
        if (cityOrigin) {
            setAndStoreOrigin(cityOrigin);
            setStatus('idle');
        }
    };

    const typedCity = useMemo(() => resolveCityOrigin(query), [query]);
    const typedCountry = useMemo(() => resolveCountryName(query), [query]);
    const effectiveOrigin = typedCity ?? (typedCountry ? null : origin?.source === 'gps' ? origin : null);

    const results = useMemo(() => {
        const keyword = query.trim();
        const country = typedCity?.country ?? typedCountry;
        let clinics = country ? publishedClinics.filter((clinic) => clinic.country === country) : publishedClinics;
        if (keyword && !queryIsOnlyPlaceName(keyword) && !typedCountry) {
            clinics = clinics.filter((clinic) => clinicMatchesQuery(clinic, keyword));
        }
        if (!effectiveOrigin && !keyword) return [];
        let list = effectiveOrigin
            ? sortClinicsByDistance(clinics, effectiveOrigin, effectiveOrigin.source === 'city')
            : clinics.map((clinic) => ({ clinic, distanceKm: Number.NaN }));
        if (openOnly) {
            list = list.filter(({ clinic }) => getOpenState(clinic, currentTime) === 'open');
        }
        return list;
    }, [effectiveOrigin, query, openOnly, typedCity, typedCountry, currentTime]);

    const groups = effectiveOrigin?.source === 'city' ? groupCityResults(results, effectiveOrigin) : null;
    const gpsMode = effectiveOrigin?.source === 'gps';
    const nearby = gpsMode ? partitionNearbyResults(results) : null;
    const nearest = gpsMode && !query.trim() && !openOnly && !nearby?.cityOnly.length ? nearestDistance(effectiveOrigin) : null;
    const tooFar = nearest && nearest.km > NEARBY_RADIUS_KM;
    const cities = featuredNearbyCities();
    const otherCitiesExpanded = expandedCity !== null && expandedCity === effectiveOrigin?.label;

    return (
        <div className="space-y-5">
            <div className="flex flex-col gap-3">
                <button
                    type="button"
                    onClick={() => void locate()}
                    disabled={status === 'loading'}
                    className="inline-flex w-full items-center justify-center gap-2 bg-primary text-white px-5 py-3.5 rounded-2xl font-semibold min-h-[52px] disabled:opacity-70"
                >
                    <LocateFixed className="w-5 h-5" />
                    {status === 'loading' ? '位置を取得しています…' : '現在地から近い病院を探す'}
                </button>

                {origin?.source === 'gps' && <button type="button" className="self-start min-h-11 text-sm text-blue-800 underline" onClick={cancelLocation}>
                    保存した現在地を消去する
                </button>}
                <label className="relative block">
                    <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setExpandedCity(null);
                            if (origin?.source === 'city' || status === 'loading') cancelLocation();
                        }}
                        aria-label="都市名や病院名で探す"
                        placeholder="バンコク、シカゴ、Bangkok など都市名でも探す"
                        enterKeyHint="search"
                        autoCapitalize="none"
                        autoCorrect="off"
                        className="w-full border rounded-2xl pl-11 pr-4 py-3 min-h-[52px] text-base"
                    />
                </label>

                <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
                    {cities.map((place) => (
                        <button
                            key={place.city}
                            type="button"
                            onClick={() => applyCity(place.displayCity)}
                            className={`shrink-0 rounded-full border px-3 py-2 text-sm min-h-[40px] ${
                                typedCity?.label === place.label
                                    ? 'bg-sky-50 border-sky-200 text-sky-800'
                                    : 'bg-white text-slate-600'
                            }`}
                        >
                            {place.displayCity}
                        </button>
                    ))}
                </div>

                <button
                    type="button"
                    aria-pressed={openOnly}
                    onClick={() => setOpenOnly((value) => !value)}
                    className={`self-start px-4 py-2.5 rounded-xl border text-sm font-medium min-h-[44px] ${
                        openOnly ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white'
                    }`}
                >
                    一般外来の診療時間内
                </button>
            </div>

            {status === 'loading' && (
                <p className="text-sm text-slate-600 bg-slate-50 border rounded-xl p-3">
                    位置情報の許可を求められたら「許可」を押してください。取得まで十数秒かかることがあります。
                </p>
            )}
            {status === 'ready' && gpsMode && (
                <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                    現在地を取得しました。半径{NEARBY_RADIUS_KM}km以内の施設・建物までの直線距離です。経路や入口は地図でご確認ください。

                </p>
            )}
            {status === 'denied' && (
                <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                    位置情報の許可が必要です。スマホは「設定 → Safari / Chrome → 位置情報 → 許可」、PCはアドレスバー左のマークから許可してください。許可できないときは下の都市名をタップしてください。
                </p>
            )}
            {status === 'timeout' && (
                <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                    位置の取得が時間切れになりました。屋内やVPNだと失敗しやすいです。もう一度押すか、都市名で探してください。
                </p>
            )}
            {(status === 'unavailable' || status === 'insecure') && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                    この端末では位置情報を使えません。バンコクやソウルなど、都市名を入力するか下の都市を選んでください。
                </p>
            )}
            {tooFar && nearest && (
                <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                    いまの位置から{NEARBY_RADIUS_KM}km以内に掲載地点がありません。位置を確認できた施設で最も近いのは{nearest.label}（約{distanceLabel(nearest.km)}）です。旅行先の都市名を選ぶと、その街の病院が出ます。
                </p>
            )}

            {hydrated && !effectiveOrigin && !query && (
                <p className="text-sm text-muted-foreground">
                    上の青いボタンで現在地を使うか、よく行く都市をタップしてください。
                </p>
            )}

            {groups && effectiveOrigin?.source === 'city' ? (
                <>
                    <section className="space-y-3">
                        <GroupHeading
                            title={effectiveOrigin.displayCity === 'セブ' ? 'セブ市内' : `${effectiveOrigin.displayCity}の掲載施設`}
                            count={groups.local.length}
                        />
                        {groups.local.length > 0
                            ? <ResultGrid results={groups.local} origin={effectiveOrigin} />
                            : <p className="text-sm text-muted-foreground">この条件に合う施設はありません。</p>}
                    </section>
                    {groups.nearby.map((group) => (
                        <section key={group.city} className="space-y-3">
                            <GroupHeading title={`近隣の${group.city}`} count={group.results.length} />
                            <p className="text-xs text-slate-600">都市中心間の直線距離 約{distanceLabel(group.km)}</p>
                            <ResultGrid results={group.results} origin={effectiveOrigin} />
                        </section>
                    ))}
                    {groups.distant.length > 0 && (
                        <div className="space-y-4">
                            <button
                                type="button"
                                aria-expanded={otherCitiesExpanded}
                                aria-controls="other-city-results"
                                onClick={() => setExpandedCity(otherCitiesExpanded ? null : effectiveOrigin.label)}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border bg-white text-sm font-medium min-h-[44px]"
                            >
                                {otherCitiesExpanded ? 'ほかの都市を閉じる' : 'ほかの都市も見る'}
                                <span className="font-normal text-muted-foreground">（{COUNTRY_JA_MAP[effectiveOrigin.country] || effectiveOrigin.country}）</span>
                                <ChevronDown aria-hidden="true" className={`h-4 w-4 ${otherCitiesExpanded ? 'rotate-180' : ''}`} />
                            </button>
                            <div id="other-city-results" hidden={!otherCitiesExpanded} className="space-y-5">
                                {otherCitiesExpanded && groups.distant.map((group) => (
                                    <section key={group.city} className="space-y-3">
                                        <GroupHeading title={`${group.city}の掲載施設`} count={group.results.length} />
                                        {Number.isFinite(group.km) && <p className="text-xs text-slate-600">都市中心間の直線距離 約{distanceLabel(group.km)}</p>}
                                        <ResultGrid results={group.results} origin={effectiveOrigin} />
                                    </section>
                                ))}
                            </div>
                        </div>
                    )}
                </>
            ) : (
                <>
                    {nearby && nearby.located.length > 0 && (
                        <GroupHeading title="施設の参考地点までの距離順" count={nearby.located.length} />
                    )}
                    {hydrated && (effectiveOrigin || query) && !tooFar && (nearby ? nearby.located.length + nearby.cityOnly.length : results.length) === 0 && (
                        <p className="text-sm text-muted-foreground border rounded-xl p-4">
                            該当する病院が見つかりませんでした。{openOnly ? '「一般外来の診療時間内」をオフにするか、都市名を変えてみてください。' : '都市名を変えて探してみてください。'}
                        </p>
                    )}
                    <ResultGrid results={nearby ? nearby.located : results} origin={effectiveOrigin} />
                    {nearby && nearby.cityOnly.length > 0 && (
                        <section className="mt-8 space-y-3">
                            <GroupHeading title="近くの都市にある候補" count={nearby.cityOnly.length} />
                            <p className="text-sm text-slate-600">以下は都市の中心が半径{NEARBY_RADIUS_KM}km以内にある施設です。施設までの距離は未確認です。地図で所在地をご確認ください。</p>
                            <ResultGrid results={nearby.cityOnly} origin={null} />
                        </section>
                    )}
                </>
            )}
        </div>
    );
}
