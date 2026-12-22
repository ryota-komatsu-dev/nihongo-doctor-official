import { ContactDirectory } from '@/components/features/ContactDirectory';
import Link from 'next/link';
import { AlertTriangle, MessageSquareText } from 'lucide-react';
import { steps } from './data';

export default function EmergencyPage() {

    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4 sm:p-10 mb-8">
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-8 border-b pb-4">
                    緊急時ガイド
                </h1>

                <p className="leading-7 mb-4">命に関わるときは、現地の救急番号へすぐに連絡してください。以下は現地からかける番号です。地域・通信回線によっては利用できないことがあります。</p>
                <ContactDirectory kind="emergency" />

                <section>
                    <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
                        緊急時の初動フロー
                    </h2>

                    <div className="space-y-4">
                        {steps.map((step) => {
                            const Icon = step.icon;
                            return (
                                <div key={step.id} className="flex flex-col sm:flex-row gap-4 p-5 rounded-lg border border-gray-100 bg-gray-50/50 hover:bg-gray-50 transition-colors">
                                    <div className={`shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${step.color}`}>
                                        <Icon className="w-6 h-6" />
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="font-bold text-gray-800 mb-1">
                                            ステップ{step.id}　 {step.title}
                                        </h3>
                                        <p className="text-sm text-gray-600 mb-3 leading-relaxed">
                                            {step.description}
                                        </p>
                                        {step.link && (
                                            <Link
                                                href={step.link.href}
                                                className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline bg-white px-3 py-1.5 rounded-md border border-gray-200 shadow-sm transition-all"
                                            >
                                                {step.link.label}
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>

                <div className="grid sm:grid-cols-2 gap-4 mt-12 pt-8 border-t border-gray-100">
                    <Link href="/insurance" className="flex items-center justify-between p-4 bg-gray-50 hover:bg-red-50 hover:text-red-700 hover:border-red-200 rounded-lg border border-gray-200 transition-colors group">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-white rounded-md shadow-sm group-hover:bg-red-100 transition-colors">
                                <AlertTriangle className="w-5 h-5 text-gray-700 group-hover:text-red-700" />
                            </div>
                            <span className="font-bold text-gray-700 group-hover:text-red-700">海外保険ガイド</span>
                        </div>
                        <span className="text-gray-400 group-hover:text-red-500">›</span>
                    </Link>
                    <Link href="/phrases" className="flex items-center justify-between p-4 bg-gray-50 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 rounded-lg border border-gray-200 transition-colors group">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-white rounded-md shadow-sm group-hover:bg-blue-100 transition-colors">
                                <MessageSquareText className="w-5 h-5 text-gray-700 group-hover:text-blue-700" />
                            </div>
                            <span className="font-bold text-gray-700 group-hover:text-blue-700">医療フレーズ集</span>
                        </div>
                        <span className="text-gray-400 group-hover:text-blue-500">›</span>
                    </Link>
                </div>
            </div>
        </div>
    );
}
