import { useEffect, useState } from 'react';
import { decideAdminVendor, getAdminVendorQueue } from '../../services/vendorService';
import { AdminButton, AdminCard, AdminEmpty, AdminError, AdminPageHeader } from './adminUi';

export function AdminVendorsScreen() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await getAdminVendorQueue());
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not load vendor queue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div>
      <AdminPageHeader title="Vendor listings" subtitle="Approve or reject business listings before they appear in the Wedding directory." />
      {error ? <AdminError message={error} /> : null}
      {loading ? <p className="text-sm">Loading…</p> : null}
      {!loading && !items.length ? <AdminEmpty title="No vendor listings waiting" /> : null}
      <div className="space-y-3">
        {items.map((item) => (
          <AdminCard key={item.id}>
            <p className="font-semibold">{item.brandName}</p>
            <p className="text-sm text-muted-foreground">{item.category} · {item.city} · {item.status}</p>
            <p className="text-sm mt-1">{item.user?.fullName} · {item.user?.phone}</p>
            <div className="mt-3 flex gap-2">
              <AdminButton onClick={async () => { await decideAdminVendor(item.id, 'LIVE'); await load(); }}>Approve</AdminButton>
              <AdminButton variant="secondary" onClick={async () => { await decideAdminVendor(item.id, 'REJECTED', 'Please update listing details.'); await load(); }}>Reject</AdminButton>
            </div>
          </AdminCard>
        ))}
      </div>
    </div>
  );
}
