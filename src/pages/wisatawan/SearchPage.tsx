import { ProgressiveImage } from '@/components/domain/ProgressiveImage';
import { Card, Chip, EmptyState, IconButton, Input, Skeleton } from '@/components/ui';
import { useSafeBack } from '@/hooks/useSafeBack';
import { formatCategoryLabel, formatRupiah } from '@/lib/format';
import { search as searchApi, type SearchSuggestionsResult } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { ChevronLeft, Clock, Compass, MapPin, Search, Trash2, Users, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function SearchPage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/beranda');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const searchHistory = useAppStore((s) => s.searchHistory);
  const addSearchHistory = useAppStore((s) => s.addSearchHistory);
  const removeSearchHistoryItem = useAppStore((s) => s.removeSearchHistoryItem);
  const clearSearchHistory = useAppStore((s) => s.clearSearchHistory);

  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchSuggestionsResult>({
    destinations: [],
    regencies: [],
    guides: [],
  });

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults({ destinations: [], regencies: [], guides: [] });
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = window.setTimeout(() => {
      void searchApi.suggest(trimmed).then((data) => {
        setResults(data);
        setLoading(false);
      });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [query]);

  const submitToExplore = (qText: string) => {
    const clean = qText.trim();
    if (clean) addSearchHistory(clean);
    navigate(`/jelajah?q=${encodeURIComponent(clean)}`);
  };

  const hasResults =
    results.destinations.length > 0 || results.regencies.length > 0 || results.guides.length > 0;

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      {/* Top Search Header */}
      <header className="border-b border-line bg-surface px-3 py-3 pt-safe shadow-soft">
        <div className="flex items-center gap-2">
          <IconButton label="Kembali" variant="ghost" onClick={safeBack}>
            <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
          </IconButton>

          <div className="flex-1">
            <Input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitToExplore(query);
              }}
              placeholder="Cari wisata, HTM, atau pemandu..."
              leftIcon={<Search className="h-4 w-4" strokeWidth={1.5} />}
              rightSlot={
                query ? (
                  <button
                    type="button"
                    aria-label="Hapus pencarian"
                    onClick={() => setQuery('')}
                    className="rounded-full p-1 text-muted hover:text-ink"
                  >
                    <X className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                ) : undefined
              }
            />
          </div>
        </div>
      </header>

      <div className="flex-1 space-y-6 overflow-y-auto px-4 pt-4 pb-8 no-scrollbar">
        {/* Empty query -> search history + quick categories */}
        {query.trim() === '' ? (
          <>
            {searchHistory.length > 0 && (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-caption font-bold uppercase tracking-wide text-muted">
                    Riwayat Pencarian
                  </h2>
                  <button
                    type="button"
                    onClick={clearSearchHistory}
                    className="inline-flex items-center gap-1 text-caption font-semibold text-muted hover:text-status-dangerText"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Hapus Semua</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {searchHistory.map((term) => (
                    <div
                      key={term}
                      className="inline-flex items-center rounded-pill border border-line bg-surface pl-3 pr-1.5 shadow-soft"
                    >
                      <button
                        type="button"
                        onClick={() => setQuery(term)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 text-caption font-medium text-ink"
                      >
                        <Clock className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} />
                        <span>{term}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${term}`}
                        onClick={() => removeSearchHistoryItem(term)}
                        className="ml-1 rounded-full p-1 text-muted hover:text-ink"
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="space-y-2.5">
              <h2 className="text-caption font-bold uppercase tracking-wide text-muted">
                Kategori Populer Jawa Timur
              </h2>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'air_terjun', label: 'Air Terjun' },
                    { id: 'pantai_rintisan', label: 'Pantai Rintisan' },
                    { id: 'desa_wisata', label: 'Desa Wisata' },
                    { id: 'goa_karst', label: 'Goa & Karst' },
                  ] as const
                ).map((cat) => (
                  <Chip key={cat.id} onClick={() => navigate(`/jelajah?kategori=${cat.id}`)}>
                    {cat.label}
                  </Chip>
                ))}
              </div>
            </section>
          </>
        ) : loading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" rounded="card" />
            <Skeleton className="h-16 w-full" rounded="card" />
          </div>
        ) : !hasResults ? (
          <div className="space-y-4">
            <EmptyState
              icon={<Compass className="h-6 w-6" strokeWidth={1.5} />}
              title={`Tidak ada hasil untuk "${query}"`}
              description="Coba kata kunci lain seperti nama pantai, air terjun, atau kabupaten di Jawa Timur."
              actionLabel="Lihat Semua Destinasi"
              onAction={() => navigate('/jelajah')}
            />
            <div className="flex flex-wrap justify-center gap-2">
              {['Banyu Anjlok', 'Kapas Biru', 'Kab. Malang', 'Kab. Banyuwangi'].map((alt) => (
                <Chip key={alt} onClick={() => setQuery(alt)}>
                  {alt}
                </Chip>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {results.destinations.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-caption font-bold uppercase tracking-wide text-muted">
                  Destinasi Wisata
                </h2>
                <div className="space-y-2">
                  {results.destinations.map((dest) => (
                    <Card
                      key={dest.id}
                      variant="interactive"
                      padding="sm"
                      onClick={() => {
                        addSearchHistory(dest.name);
                        navigate(`/destinasi/${dest.id}`);
                      }}
                      className="flex items-center gap-3"
                    >
                      <ProgressiveImage
                        src={dest.images[0] ?? ''}
                        alt={dest.name}
                        containerClassName="h-12 w-12 shrink-0 rounded-button"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-label font-bold text-ink">{dest.name}</p>
                        <p className="truncate text-caption text-muted">
                          {formatCategoryLabel(dest.category)} · {dest.regency}
                        </p>
                      </div>
                      <span className="shrink-0 text-label font-bold text-ocean">
                        {formatRupiah(dest.htm.weekday)}
                      </span>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {results.regencies.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-caption font-bold uppercase tracking-wide text-muted">
                  Kabupaten / Kota
                </h2>
                <div className="flex flex-wrap gap-2">
                  {results.regencies.map((reg) => (
                    <Chip
                      key={reg}
                      icon={<MapPin className="h-3.5 w-3.5" strokeWidth={1.5} />}
                      onClick={() => {
                        addSearchHistory(reg);
                        navigate(`/jelajah?kabupaten=${encodeURIComponent(reg)}`);
                      }}
                    >
                      {reg}
                    </Chip>
                  ))}
                </div>
              </section>
            )}

            {results.guides.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-caption font-bold uppercase tracking-wide text-muted">
                  Pemandu Lokal
                </h2>
                <div className="space-y-2">
                  {results.guides.map((g) => (
                    <Card
                      key={g.id}
                      variant="interactive"
                      padding="sm"
                      onClick={() => {
                        addSearchHistory(g.name);
                        navigate('/pemandu');
                      }}
                      className="flex items-center gap-3"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-iceblue text-ocean">
                        <Users className="h-4 w-4" strokeWidth={1.5} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-label font-bold text-ink">{g.name}</p>
                        <p className="truncate text-caption text-muted">
                          {g.regency} · {g.languages.join(', ')}
                        </p>
                      </div>
                    </Card>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
