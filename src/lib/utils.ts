import type { OpeningHours } from "@/types"

import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export function getCountryFlag(countryName: string): string {
    const flags: Record<string, string> = {
        // Asia
        "インドネシア": "🇮🇩", "Indonesia": "🇮🇩",
        "カンボジア": "🇰🇭", "Cambodia": "🇰🇭",
        "シンガポール": "🇸🇬", "Singapore": "🇸🇬",
        "タイ": "🇹🇭", "Thailand": "🇹🇭",
        "フィリピン": "🇵🇭", "Philippines": "🇵🇭",
        "ベトナム": "🇻🇳", "Vietnam": "🇻🇳",
        "マレーシア": "🇲🇾", "Malaysia": "🇲🇾",
        "ミャンマー": "🇲🇲", "Myanmar": "🇲🇲",
        "ラオス": "🇱🇦", "Laos": "🇱🇦",
        "中国": "🇨🇳", "China": "🇨🇳",
        "中国（香港）": "🇭🇰", "Hong Kong": "🇭🇰",
        "香港": "🇭🇰",
        "台湾": "🇹🇼", "Taiwan": "🇹🇼",
        "韓国": "🇰🇷", "South Korea": "🇰🇷",
        "インド": "🇮🇳", "India": "🇮🇳",
        "ブルネイ": "🇧🇳", "Brunei": "🇧🇳",
        "ネパール": "🇳🇵", "Nepal": "🇳🇵",
        "モンゴル": "🇲🇳", "Mongolia": "🇲🇳",
        "スリランカ": "🇱🇰", "Sri Lanka": "🇱🇰",

        // North America
        "アメリカ合衆国": "🇺🇸", "USA": "🇺🇸", "United States": "🇺🇸", "アメリカ": "🇺🇸",
        "カナダ": "🇨🇦", "Canada": "🇨🇦",

        // Europe
        "イギリス": "🇬🇧", "UK": "🇬🇧", "英国": "🇬🇧",
        "フランス": "🇫🇷", "France": "🇫🇷",
        "ドイツ": "🇩🇪", "Germany": "🇩🇪",
        "イタリア": "🇮🇹", "Italy": "🇮🇹",
        "スペイン": "🇪🇸", "Spain": "🇪🇸",
        "スイス": "🇨🇭", "Switzerland": "🇨🇭",
        "オランダ": "🇳🇱", "Netherlands": "🇳🇱",
        "ベルギー": "🇧🇪", "Belgium": "🇧🇪",
        "オーストリア": "🇦🇹", "Austria": "🇦🇹",
        "スウェーデン": "🇸🇪", "Sweden": "🇸🇪",
        "デンマーク": "🇩🇰", "Denmark": "🇩🇰",
        "フィンランド": "🇫🇮", "Finland": "🇫🇮",
        "ノルウェー": "🇳🇴", "Norway": "🇳🇴",
        "ポルトガル": "🇵🇹", "Portugal": "🇵🇹",
        "ポーランド": "🇵🇱", "Poland": "🇵🇱",
        "チェコ": "🇨🇿", "Czech Republic": "🇨🇿", "Czechia": "🇨🇿",
        "ギリシャ": "🇬🇷", "Greece": "🇬🇷",
        "アイルランド": "🇮🇪", "Ireland": "🇮🇪",
        "ハンガリー": "🇭🇺", "Hungary": "🇭🇺",
        "ロシア": "🇷🇺", "Russia": "🇷🇺",
        "トルコ": "🇹🇷", "Turkey": "🇹🇷",

        // Oceania
        "オーストラリア": "🇦🇺", "Australia": "🇦🇺",
        "ニュージーランド": "🇳🇿", "New Zealand": "🇳🇿",

        // Latin America
        "メキシコ": "🇲🇽", "Mexico": "🇲🇽",
        "パラグアイ": "🇵🇾", "Paraguay": "🇵🇾",
        "ボリビア": "🇧🇴", "Bolivia": "🇧🇴",
        "ブラジル": "🇧🇷", "Brazil": "🇧🇷",
        "アルゼンチン": "🇦🇷", "Argentina": "🇦🇷",
        "チリ": "🇨🇱", "Chile": "🇨🇱",
        "ペルー": "🇵🇪", "Peru": "🇵🇪",
        "コロンビア": "🇨🇴", "Colombia": "🇨🇴",

        // Middle East & Africa
        "UAE": "🇦🇪", "アラブ首長国連邦": "🇦🇪",
        "サウジアラビア": "🇸🇦", "Saudi Arabia": "🇸🇦",
        "イスラエル": "🇮🇱", "Israel": "🇮🇱",
        "カタール": "🇶🇦", "Qatar": "🇶🇦",
        "エジプト": "🇪🇬", "Egypt": "🇪🇬",
        "南アフリカ": "🇿🇦", "South Africa": "🇿🇦",
        "ケニア": "🇰🇪", "Kenya": "🇰🇪",
        "エチオピア": "🇪🇹", "Ethiopia": "🇪🇹",
        "ナイジェリア": "🇳🇬", "Nigeria": "🇳🇬",
        "タンザニア": "🇹🇿", "Tanzania": "🇹🇿"
    };

    // return the flag or a generic globe if not found
    return flags[countryName] || "🌎";
}
const HOURS_DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
const timeFormatters = new Map<string, Intl.DateTimeFormat>();

export function checkIsOpen(hours: OpeningHours, timeZone: string, now: Date): boolean {
    let formatter = timeFormatters.get(timeZone);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat('en-US', {
            timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
        });
        timeFormatters.set(timeZone, formatter);
    }
    const parts = formatter.formatToParts(now);
    const getPart = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
    const weekday = getPart('weekday')?.toLowerCase();
    const day = HOURS_DAYS.find((key) => key === weekday);
    if (!day) return false;
    const time = `${getPart('hour')}:${getPart('minute')}`;
    const yesterday = HOURS_DAYS[(HOURS_DAYS.indexOf(day) + 6) % 7];
    const contains = (slots: string[], previousDay: boolean) => {
        for (let i = 0; i + 1 < slots.length; i += 2) {
            const start = slots[i].padStart(5, '0');
            const end = slots[i + 1].padStart(5, '0');
            const overnight = end < start;
            if (previousDay) {
                if (overnight && time < end) return true;
            } else if (time >= start && (overnight || time < end)) {
                return true;
            }
        }
        return false;
    };
    return contains(hours[day] ?? [], false) || contains(hours[yesterday] ?? [], true);
}

export function stringToColor(str: string): string {
    const colors = [
        "bg-red-100 text-red-800 border-red-200",
        "bg-orange-100 text-orange-800 border-orange-200",
        "bg-amber-100 text-amber-800 border-amber-200",
        "bg-green-100 text-green-800 border-green-200",
        "bg-emerald-100 text-emerald-800 border-emerald-200",
        "bg-teal-100 text-teal-800 border-teal-200",
        "bg-cyan-100 text-cyan-800 border-cyan-200",
        "bg-sky-100 text-sky-800 border-sky-200",
        "bg-blue-100 text-blue-800 border-blue-200",
        "bg-indigo-100 text-indigo-800 border-indigo-200",
        "bg-violet-100 text-violet-800 border-violet-200",
        "bg-purple-100 text-purple-800 border-purple-200",
        "bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200",
        "bg-pink-100 text-pink-800 border-pink-200",
        "bg-rose-100 text-rose-800 border-rose-200",
    ];
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash % colors.length);
    return colors[index];
}

const TOP_BORDER_BY_BG: Record<string, string> = {
    "bg-red-100": "border-t-red-200",
    "bg-orange-100": "border-t-orange-200",
    "bg-amber-100": "border-t-amber-200",
    "bg-green-100": "border-t-green-200",
    "bg-emerald-100": "border-t-emerald-200",
    "bg-teal-100": "border-t-teal-200",
    "bg-cyan-100": "border-t-cyan-200",
    "bg-sky-100": "border-t-sky-200",
    "bg-blue-100": "border-t-blue-200",
    "bg-indigo-100": "border-t-indigo-200",
    "bg-violet-100": "border-t-violet-200",
    "bg-purple-100": "border-t-purple-200",
    "bg-fuchsia-100": "border-t-fuchsia-200",
    "bg-pink-100": "border-t-pink-200",
    "bg-rose-100": "border-t-rose-200",
};

export function themeTopBorder(theme?: string): string {
    const base = theme?.split(' ')[0];
    return (base && TOP_BORDER_BY_BG[base]) || '';
}
