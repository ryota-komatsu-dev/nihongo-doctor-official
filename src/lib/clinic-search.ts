import { departments, dentalDepartment } from '@/lib/departments';
import type { Clinic } from '@/types';
import { CITY_MAP, COUNTRY_JA_MAP, COUNTRY_MAP } from '@/lib/constants';
import { displayClinicName, getCityDisplayName, getCityHref, getCitySlug, getClinicHref } from '@/lib/slugs';
import { isTwentyFourHourEmergency } from '@/lib/open-status';

export const EXTRA_ALIASES: Record<string, string> = {
    gurgaon: 'グルガオン',
    グルグラム: 'グルガオン',
    bangkok: 'バンコク',
    pattaya: 'パタヤ',
    phuket: 'プーケット',
    'chiang mai': 'チェンマイ',
    chiangmai: 'チェンマイ',
    hanoi: 'ハノイ',
    'ho chi minh': 'ホーチミン',
    saigon: 'ホーチミン',
    ホーチミン市: 'ホーチミン',
    singapore: 'シンガポール',
    seoul: 'ソウル',
    busan: '釜山',
    taipei: '台北',
    'hong kong': '香港',
    hongkong: '香港',
    jakarta: 'ジャカルタ',
    bali: 'バリ',
    manila: 'マニラ',
    'kuala lumpur': 'クアラルンプール',
    kl: 'クアラルンプール',
    dubai: 'ドバイ',
    honolulu: 'ホノルル',
    hawaii: 'ハワイ（ホノルル）',
    ハワイ: 'ハワイ（ホノルル）',
    nyc: 'ニューヨーク',
    'new york': 'ニューヨーク',
    ny: 'ニューヨーク',
    'los angeles': 'ロサンゼルス',
    la: 'ロサンゼルス',
    'san francisco': 'サンフランシスコ/ベイエリア',
    sf: 'サンフランシスコ/ベイエリア',
    chicago: 'シカゴ/中西部',
    シカゴ: 'シカゴ/中西部',
    miami: 'マイアミ/フロリダ',
    マイアミ: 'マイアミ/フロリダ',
    london: 'ロンドン',
    paris: 'パリ',
    dusseldorf: 'デュッセルドルフ',
    duesseldorf: 'デュッセルドルフ',
    düsseldorf: 'デュッセルドルフ',
    frankfurt: 'フランクフルト',
    munich: 'ミュンヘン',
    berlin: 'ベルリン',
    amsterdam: 'アムステルダム',
    amstelveen: 'アムステルダムフェーン',
    geneva: 'ジュネーブ',
    sydney: 'NSW',
    シドニー: 'NSW',
    nsw: 'NSW',
    melbourne: 'VIC',
    メルボルン: 'VIC',
    vic: 'VIC',
    goldcoast: 'ゴールドコースト',
    brisbane: 'QLD',
    ブリスベン: 'QLD',
    qld: 'QLD',
    canberra: 'ACT',
    キャンベラ: 'ACT',
    auckland: 'Auckland Region',
    オークランド: 'Auckland Region',
    christchurch: 'Christchurch',
    クライストチャーチ: 'Christchurch',
    wellington: 'Wellington',
    ウェリントン: 'Wellington',
    'sao paulo': 'サンパウロ',
};

export const COUNTRY_ALIASES: Record<string, string> = {
    usa: 'United States',
    us: 'United States',
    america: 'United States',
    アメリカ: 'United States',
    米国: 'United States',
    'united states': 'United States',
    uk: '英国',
    britain: '英国',
    england: '英国',
    イギリス: '英国',
    'united kingdom': '英国',
    uae: 'UAE',
    アラブ首長国連邦: 'UAE',
    korea: '韓国',
    韓国: '韓国',
    南韓: '韓国',
    taiwan: '台湾',
    thailand: 'タイ',
    vietnam: 'ベトナム',
    malaysia: 'マレーシア',
    indonesia: 'インドネシア',
    germany: 'ドイツ',
    france: 'フランス',
    switzerland: 'スイス',
    australia: 'オーストラリア',
    'new zealand': 'ニュージーランド',
    nz: 'ニュージーランド',
};

export function foldTerm(value: string) {
    return value.normalize('NFKC').toLowerCase()
        .replace(/[ぁ-ゖ]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 96))
        .replace(/[à-ž]/g, ch => ch.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
        .trim();
}

const countryNames = new Set([...Object.keys(COUNTRY_MAP), ...Object.values(COUNTRY_JA_MAP)].map(foldTerm));
const isKnownPlace = (term: string) => countryNames.has(term) ||
    Object.hasOwn(COUNTRY_ALIASES, term) || Object.hasOwn(EXTRA_ALIASES, term);
const generic = new Set(['日本語', '日本語対応', '病院', 'クリニック', '医療機関', 'japanese', 'hospital', 'clinic'].map(foldTerm));

export function queryTerms(query: string) {
    const words = foldTerm(query).replace(/24\s*(?:時間|h)\s*救急/g, '24時間救急')
        .split(/[\s,、　]+/).filter(Boolean);
    const specific = words.filter(word => !generic.has(word));
    return specific.length ? specific : words;
}

function placeTerms(c: Clinic) {
    const city = getCityDisplayName(c.city);
    const cityNames = [c.city, city, CITY_MAP[c.city], CITY_MAP[city], getCitySlug(c.city).replaceAll('-', ' '),
        ...Object.keys(EXTRA_ALIASES).filter(alias => [city,c.city].includes(EXTRA_ALIASES[alias]))];
    const countries = [c.country, COUNTRY_JA_MAP[c.country], COUNTRY_MAP[c.country],
        ...Object.keys(COUNTRY_ALIASES).filter(alias => COUNTRY_ALIASES[alias] === c.country)];
    return [...cityNames, ...countries].filter(Boolean).map(foldTerm);
}

function matches(value: string, term: string) {
    if (/^[a-z]{1,2}$/.test(term)) return value.split(/[^a-z]+/).includes(term);
    return value.includes(term);
}

function indexEntry(c: Clinic) {
    const place = placeTerms(c);
    const name = displayClinicName(c);
    const names = [name, c.nameJa, c.nameEn].filter(Boolean).map(v => foldTerm(v).replace(/\s+/g, ' '));
    const specs = departments(c.specialties);
    const fields = [...names, ...[c.address, c.addressCity || '', ...specs].filter(Boolean).map(foldTerm)];
    const emergency = isTwentyFourHourEmergency(c);
    const test = (word: string) => {
        if (word === '24時間救急') return emergency;
        if (word === '日本人') return /日本人(医師|歯科医)/.test(c.japaneseSupportDetails || '');
        if (word === '救急' && emergency) return true;
        if (word === '内科') return specs.some(s => /^(一般|総合)?内科/.test(s));
        if (word === '歯科') return specs.some(dentalDepartment);
        if (word === '小児科') return specs.some(s => /^小児科/.test(s));
        if (word === '耳鼻咽喉科') return c.specialties.some(s => s.includes('耳鼻'));
        if (isKnownPlace(word)) return place.includes(word);
        return place.some(v => matches(v, word)) || fields.some(v => matches(v, word));
    };
    const matchesQuery = (query: string, words: string[]) =>
        names.includes(foldTerm(query).replace(/\s+/g, ' ')) || words.every(test);
    return { c, name, place, matchesQuery };
}

export function clinicMatchesQuery(clinic: Clinic, query: string) {
    return indexEntry(clinic).matchesQuery(query, queryTerms(query));
}

export type SearchResult = { href: string; title: string; subtitle: string; clinic?: Clinic };
export function makeClinicSearch(clinics: Clinic[]) {
    const index = clinics.map(indexEntry);
    const locations = new Map<string, { row: typeof index[number]; count: number }>();
    for (const row of index) {
        const { continent, country, city } = row.c;
        const href = getCityHref(continent, country, city);
        const prev = locations.get(href);
        if (prev) prev.count++;
        else locations.set(href, { row, count: 1 });
    }
    return (query: string) => {
        const words = queryTerms(query);
        const hits: SearchResult[] = [];
        const alternatives: SearchResult[] = [];
        if (!words.length) return { hits, alternatives };
        for (const [href, { row, count }] of locations) {
            const { country, city } = row.c;
            const item = { href, title: getCityDisplayName(city) + 'の病院一覧', subtitle: (COUNTRY_JA_MAP[country] || country) + ' ・ ' + count + '件' };
            if (words.every(w => row.place.some(value => value === w || (!isKnownPlace(w) && w.length > 2 && value.startsWith(w))))) hits.push(item);
            else if (words.some(w => row.place.includes(w))) alternatives.push(item);
        }
        for (const { c, name, matchesQuery } of index) {
            if (matchesQuery(query, words)) hits.push({ href: getClinicHref(c), title: name, clinic: c,
                subtitle: [getCityDisplayName(c.city), c.specialties.slice(0, 3).join('・'), isTwentyFourHourEmergency(c) && '24時間救急'].filter(Boolean).join(' ｜ ') });
        }
        return { hits, alternatives: hits.length ? [] : alternatives };
    };
}
