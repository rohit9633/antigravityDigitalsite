import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../lib/api';

export function StaticLegalPage({ forcedSlug }: { forcedSlug?: string }) {
  const { slug } = useParams();
  const targetSlug = forcedSlug || slug || 'about';
  const [page, setPage] = useState<{ title: string; content?: string; metaDescription?: string } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<{ page: { title: string; content?: string; metaDescription?: string } }>(`/api/public/page/${targetSlug}`)
      .then((res) => setPage(res.page))
      .catch(() => setError('Page not found.'));
  }, [targetSlug]);

  return (
    <div className="min-h-screen bg-[#080B16] text-white py-12 px-4">
      <div className="max-w-3xl mx-auto bg-[#111827] border border-[#263048] rounded-2xl p-6 sm:p-10 space-y-5">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-[#06B6D4] hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Store
        </Link>

        {error ? (
          <p className="text-sm text-slate-300">{error}</p>
        ) : !page ? (
          <p className="text-sm text-slate-400">Loading...</p>
        ) : (
          <>
            <div className="flex items-center gap-2 text-[#FACC15] text-xs font-bold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" /> Official Store Information
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold">{page.title}</h1>
            <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
              {page.content || page.metaDescription || 'Managed directly via Framekit Admin Panel > Pages.'}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
