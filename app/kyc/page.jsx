'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { useToast } from '@/components/Toast';

const DOC_TYPES = [
  { value: 'passport', label: 'Passport' },
  { value: 'drivers_license', label: "Driver's License" },
  { value: 'national_id', label: 'National ID' },
];

export default function KycPage() {
  const router = useRouter();
  const toast = useToast();

  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const [docType, setDocType] = useState('passport');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadData() {
    const meRes = await fetch('/api/me');
    if (!meRes.ok) {
      router.push('/login');
      return;
    }
    const meData = await meRes.json();
    setUser(meData.user);

    const stRes = await fetch('/api/kyc/status');
    if (stRes.ok) {
      const stData = await stRes.json();
      setStatus(stData);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();

    if (!file) {
      toast('Please select a file to upload', 'error');
      return;
    }

    setSubmitting(true);

    const fd = new FormData();
    fd.append('file', file);
    fd.append('docType', docType);

    const res = await fetch('/api/kyc/upload', {
      method: 'POST',
      body: fd,
    });

    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      toast(data.error || 'Upload failed', 'error');
      return;
    }

    toast('Document submitted for review', 'success');
    setFile(null);
    await loadData();
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <p className="text-gray-400">Loading...</p>
      </div>
    );
  }

  const tier = status?.kyc_tier ?? 0;
  const latest = status?.latest_document;

  function statusBadge() {
    if (tier >= 1) {
      return <span className="text-xs font-bold px-2 py-1 rounded bg-green-500/10 text-green-400">VERIFIED</span>;
    }
    if (latest?.status === 'pending') {
      return <span className="text-xs font-bold px-2 py-1 rounded bg-yellow-500/10 text-yellow-400">UNDER REVIEW</span>;
    }
    if (latest?.status === 'rejected') {
      return <span className="text-xs font-bold px-2 py-1 rounded bg-red-500/10 text-red-400">REJECTED</span>;
    }
    return <span className="text-xs font-bold px-2 py-1 rounded bg-gray-700/50 text-gray-400">NOT STARTED</span>;
  }

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar user={user} />

      <main className="p-6 max-w-2xl mx-auto">
        <Link href="/settings" className="text-sm text-blue-400 hover:text-blue-300 mb-4 inline-block">
          ← Back to Settings
        </Link>

        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-1">Identity Verification</h2>
          <p className="text-gray-400 text-sm">
            Verify your identity to unlock higher withdrawal limits.
          </p>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-semibold text-white">Your Status</h3>
            {statusBadge()}
          </div>
          <p className="text-gray-400 text-sm">
            Withdrawals up to $10,000 are available without verification. Higher withdrawals require a verified identity.
          </p>
        </div>

        {tier >= 1 && (
          <div className="bg-green-500/10 border border-green-500/30 text-green-300 p-4 rounded-xl mb-6 text-sm">
            Your identity has been verified. You have full access to all withdrawal limits.
          </div>
        )}

        {tier === 0 && latest?.status === 'pending' && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6">
            <h3 className="text-lg font-semibold text-white mb-3">Document Under Review</h3>
            <div className="space-y-1 text-sm">
              <p className="text-gray-400">Type: <span className="text-white capitalize">{latest.doc_type.replace('_', ' ')}</span></p>
              <p className="text-gray-400">File: <span className="text-white">{latest.file_name}</span></p>
              <p className="text-gray-400">Submitted: <span className="text-white">{new Date(latest.created_at).toLocaleString()}</span></p>
            </div>
            <p className="text-gray-500 text-xs mt-4">
              Our team is reviewing your document. This usually takes a short while.
            </p>
          </div>
        )}

        {tier === 0 && latest?.status === 'rejected' && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-4 rounded-xl mb-6 text-sm">
            <p className="font-semibold mb-1">Your previous submission was rejected</p>
            <p>{latest.admin_note || 'Please try again with a clearer document.'}</p>
          </div>
        )}

                {tier === 0 && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Submit a Document</h3>

            <form onSubmit={handleSubmit}>
              <label className="block text-gray-500 text-xs uppercase tracking-wide mb-2">Document Type</label>
              <div className="grid grid-cols-3 gap-2 mb-5">
                {DOC_TYPES.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => setDocType(d.value)}
                    className={`py-2.5 rounded-lg text-sm font-semibold transition ${
                      docType === d.value ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              <label className="block text-gray-500 text-xs uppercase tracking-wide mb-2">Upload File</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-700 focus:border-blue-600 focus:outline-none mb-2 text-sm file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-blue-600 file:text-white file:font-semibold file:cursor-pointer hover:file:bg-blue-500 file:transition"
              />
              <p className="text-gray-500 text-xs mb-5">
                Accepted: JPG, PNG, WEBP, or PDF. Maximum 5 MB.
              </p>

              <button
                type="submit"
                disabled={submitting || !file}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-lg font-semibold transition disabled:opacity-50"
              >
                {submitting ? 'Uploading...' : 'Submit for Review'}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}