import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 text-2xl font-bold mb-4">
        404
      </div>
      <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
        الصفحة غير موجودة
      </h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mb-6">
        تعذر العثور على المسار المطلوب في لوحة تحكم كوبرا، يمكنك العودة إلى لوحة المراقبة الرئيسية.
      </p>
      <Link
        href="/"
        className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-sm transition-colors"
      >
        العودة إلى الرئيسية
      </Link>
    </div>
  );
}
