import { ProgressiveImage } from '@/components/domain/ProgressiveImage';
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  Chip,
  EmptyState,
  Input,
  Modal,
  SegmentedControl,
  Select,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { usePremium } from '@/hooks/usePremium';
import { useSafeBack } from '@/hooks/useSafeBack';
import { cn } from '@/lib/cn';
import { formatRelativeUpdate } from '@/lib/destinationUtils';
import { compressImageFile } from '@/lib/imageCompressor';
import { communityPostSchema } from '@/lib/validators';
import { articles as articlesService, community as communityService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import type { CommunityPost, RoadStatusTag, TriviaArticle } from '@/types';
import {
  BookOpen,
  Bookmark,
  Camera,
  Flag,
  Heart,
  Lock,
  MapPin,
  MessageSquare,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

type CommunityTab = 'rute' | 'trivia';

const ROAD_STATUS_OPTIONS: RoadStatusTag[] = ['Aman', 'Licin', 'Rusak', 'Tutup'];
const REPORT_REASONS = [
  'Informasi lokasi tidak akurat / usang',
  'Konten promosi terselubung / spam',
  'Bahasa kurang pantas',
];

export function CommunityPage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/beranda');
  const user = useAuthStore((s) => s.currentUser);
  const showToast = useToastStore((s) => s.showToast);
  const { canAccessExclusiveContent } = usePremium();

  const destinations = useAppStore((s) => s.destinations);

  const [tab, setTab] = useState<CommunityTab>('rute');
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [articles, setArticles] = useState<TriviaArticle[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // Comment bottom sheet
  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  // Report modal
  const [reportTargetId, setReportTargetId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0] ?? '');

  // Compose sheet
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeDestId, setComposeDestId] = useState(destinations[0]?.id ?? 'dest-1');
  const [composeKind, setComposeKind] = useState<'kondisi_rute' | 'ulasan' | 'cerita'>(
    'kondisi_rute',
  );
  const [composeRoadStatus, setComposeRoadStatus] = useState<RoadStatusTag>('Aman');
  const [composeTitle, setComposeTitle] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [composePhoto, setComposePhoto] = useState<string | undefined>(undefined);
  const [submittingPost, setSubmittingPost] = useState(false);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const userId = user?.id ?? 'usr-wisatawan-1';

  const loadFeed = useCallback(async (targetPage: number, append: boolean) => {
    try {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      const [postRes, artList] = await Promise.all([
        communityService.listPosts({ page: targetPage, pageSize: 4 }),
        append ? Promise.resolve(null) : articlesService.list(),
      ]);
      setPosts(postRes.items);
      setHasMore(postRes.hasMore);
      setPage(targetPage);
      if (artList) setArticles(artList);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    void loadFeed(1, false);
  }, [loadFeed]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || tab !== 'rute' || !hasMore || loading || loadingMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadFeed(page + 1, true);
        }
      },
      { rootMargin: '120px' },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadFeed, loading, loadingMore, page, tab]);

  const handleToggleLike = async (post: CommunityPost) => {
    const liked = post.likedByUserIds.includes(userId);
    // Instant optimistic update
    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id
          ? {
              ...p,
              likesCount: liked ? Math.max(0, p.likesCount - 1) : p.likesCount + 1,
              likedByUserIds: liked
                ? p.likedByUserIds.filter((id) => id !== userId)
                : [...p.likedByUserIds, userId],
            }
          : p,
      ),
    );
    try {
      await communityService.toggleLike(post.id, userId);
    } catch {
      void loadFeed(page, false);
    }
  };

  const handleToggleSave = async (post: CommunityPost) => {
    const saved = post.savedByUserIds.includes(userId);
    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id
          ? {
              ...p,
              savedByUserIds: saved
                ? p.savedByUserIds.filter((id) => id !== userId)
                : [...p.savedByUserIds, userId],
            }
          : p,
      ),
    );
    try {
      await communityService.toggleSave(post.id, userId);
      showToast({
        variant: 'info',
        title: saved ? 'Dihapus dari tersimpan' : 'Disimpan ke daftar bacaan',
      });
    } catch {
      void loadFeed(page, false);
    }
  };

  const handleAddComment = async () => {
    if (!commentPostId || !commentInput.trim()) return;
    setSendingComment(true);
    try {
      const updated = await communityService.addComment(
        commentPostId,
        user?.name ?? 'Wisatawan',
        commentInput,
      );
      setPosts((prev) => prev.map((p) => (p.id === commentPostId ? updated : p)));
      setCommentInput('');
    } catch (err) {
      showToast({
        variant: 'danger',
        title: 'Komentar ditolak',
        description: err instanceof Error ? err.message : 'Periksa kembali kalimat komentar Anda.',
      });
    } finally {
      setSendingComment(false);
    }
  };

  const handleUploadComposePhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, { maxWidth: 800, quality: 0.72 });
      setComposePhoto(compressed);
    } catch (err) {
      showToast({
        variant: 'danger',
        title: 'Gagal memuat foto',
        description: err instanceof Error ? err.message : 'Ukuran atau format tidak sesuai.',
      });
    }
  };

  const handleCreatePost = async () => {
    const parsed = communityPostSchema.safeParse({
      destinationId: composeDestId,
      postKind: composeKind,
      title: composeTitle,
      body: composeBody,
    });
    if (!parsed.success) {
      showToast({
        variant: 'warning',
        title: parsed.error.issues[0]?.message ?? 'Lengkapi form postingan',
      });
      return;
    }

    setSubmittingPost(true);
    try {
      const travelLabel =
        user?.preferences?.travelStyle === 'fotografi'
          ? 'Fotografi Alam'
          : user?.preferences?.travelStyle === 'keluarga'
            ? 'Wisata Keluarga'
            : user?.preferences?.travelStyle === 'santai'
              ? 'Penjelajah Santai'
              : 'Petualang';

      const created = await communityService.createPost({
        userId,
        authorName: user?.name ?? 'Wisatawan',
        authorRoleLabel: travelLabel,
        destinationId: composeDestId,
        postKind: composeKind,
        title: composeTitle,
        body: composeBody,
        imageUrl: composePhoto,
        roadStatus: composeKind === 'kondisi_rute' ? composeRoadStatus : undefined,
      });
      setPosts((prev) => [created, ...prev]);
      setComposeOpen(false);
      setComposeTitle('');
      setComposeBody('');
      setComposePhoto(undefined);
      showToast({ variant: 'success', title: 'Info komunitas berhasil dibagikan' });
    } catch (err) {
      showToast({
        variant: 'danger',
        title: 'Gagal menerbitkan info',
        description: err instanceof Error ? err.message : 'Coba beberapa saat lagi.',
      });
    } finally {
      setSubmittingPost(false);
    }
  };

  const activeCommentPost = posts.find((p) => p.id === commentPostId) ?? null;

  const getRoadStatusBadgeVariant = (status?: RoadStatusTag) => {
    if (status === 'Aman') return 'success' as const;
    if (status === 'Tutup' || status === 'Rusak') return 'danger' as const;
    return 'warning' as const;
  };

  return (
    <div className="min-h-full bg-canvas pb-6">
      <TopBar
        title="Komunitas WisataKita"
        subtitle="Update kondisi rute & kisah budaya lokal"
        largeTitle
        onBack={safeBack}
        rightSlot={
          <Button
            size="sm"
            variant="primary"
            className="shrink-0 whitespace-nowrap rounded-pill"
            leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
            onClick={() => setComposeOpen(true)}
          >
            Bagikan Info
          </Button>
        }
      />

      <div className="space-y-4 px-4 pt-3">
        <SegmentedControl<CommunityTab>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'rute', label: 'Ulasan & Kondisi Rute' },
            { value: 'trivia', label: 'Trivia Budaya Lokal' },
          ]}
        />

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-56 w-full" rounded="card" />
            <Skeleton className="h-48 w-full" rounded="card" />
          </div>
        ) : tab === 'rute' ? (
          posts.length === 0 ? (
            <EmptyState
              icon={<MessageSquare className="h-7 w-7" strokeWidth={1.5} />}
              title="Belum ada kabar komunitas"
              description="Jadilah traveler pertama yang membagikan kondisi jalur atau cerita destinasi hari ini."
              actionLabel="Bagikan Info"
              onAction={() => setComposeOpen(true)}
            />
          ) : (
            <div className="space-y-3.5">
              {posts.map((post) => {
                const dest = destinations.find((d) => d.id === post.destinationId);
                const isLiked = post.likedByUserIds.includes(userId);
                const isSaved = post.savedByUserIds.includes(userId);
                return (
                  <Card key={post.id} padding="md" className="space-y-3">
                    {/* Author Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-iceblue text-caption font-bold text-ocean">
                          {post.authorName.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <p className="text-label font-bold text-ink">{post.authorName}</p>
                          <p className="text-[11px] text-muted">
                            {post.authorRoleLabel} · {formatRelativeUpdate(post.createdAt)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label="Laporkan postingan"
                        onClick={() => setReportTargetId(post.id)}
                        className="rounded-button p-1.5 text-muted hover:bg-canvas hover:text-status-dangerText"
                      >
                        <Flag className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                    </div>

                    {/* Context Pills */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {dest && (
                        <Link
                          to={`/destinasi/${dest.id}`}
                          className="inline-flex items-center gap-1 rounded-pill bg-iceblue/70 px-2.5 py-0.5 text-[11px] font-semibold text-ocean"
                        >
                          <MapPin className="h-3 w-3" strokeWidth={1.5} />
                          {dest.name}
                        </Link>
                      )}
                      <Badge variant="ice">Info Medan Terbaru</Badge>
                      {post.roadStatus && (
                        <Badge variant={getRoadStatusBadgeVariant(post.roadStatus)}>
                          Jalan {post.roadStatus}
                        </Badge>
                      )}
                    </div>

                    <div>
                      <h3 className="text-subtitle font-bold text-ink">{post.title}</h3>
                      <p className="mt-1 text-label leading-relaxed text-muted">{post.body}</p>
                    </div>

                    {post.imageUrl && (
                      <ProgressiveImage
                        src={post.imageUrl}
                        alt={post.title}
                        containerClassName="h-44 w-full rounded-button"
                      />
                    )}

                    {/* Action Counters */}
                    <div className="flex items-center justify-between border-t border-line/70 pt-2.5 text-caption">
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => void handleToggleLike(post)}
                          className={cn(
                            'inline-flex items-center gap-1.5 font-semibold transition-colors',
                            isLiked ? 'text-status-dangerText' : 'text-muted hover:text-ink',
                          )}
                        >
                          <Heart
                            className={cn('h-4 w-4', isLiked && 'fill-current')}
                            strokeWidth={1.5}
                          />
                          <span className="tabular-nums">{post.likesCount}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setCommentPostId(post.id)}
                          className="inline-flex items-center gap-1.5 font-semibold text-muted hover:text-ink"
                        >
                          <MessageSquare className="h-4 w-4" strokeWidth={1.5} />
                          <span className="tabular-nums">{post.comments.length}</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleToggleSave(post)}
                        className={cn(
                          'inline-flex items-center gap-1 font-semibold transition-colors',
                          isSaved ? 'text-ocean' : 'text-muted hover:text-ink',
                        )}
                      >
                        <Bookmark
                          className={cn('h-4 w-4', isSaved && 'fill-current')}
                          strokeWidth={1.5}
                        />
                        <span>{isSaved ? 'Tersimpan' : 'Simpan'}</span>
                      </button>
                    </div>
                  </Card>
                );
              })}

              {hasMore && (
                <div ref={sentinelRef} className="pt-1">
                  <Button
                    variant="secondary"
                    fullWidth
                    loading={loadingMore}
                    onClick={() => void loadFeed(page + 1, true)}
                  >
                    Muat info lainnya
                  </Button>
                </div>
              )}
            </div>
          )
        ) : (
          <div className="space-y-3.5">
            {articles.map((article) => {
              const locked = Boolean(article.isPremiumOnly && !canAccessExclusiveContent);
              return (
                <Card
                  key={article.id}
                  variant="editorial"
                  padding="none"
                  className="overflow-hidden border border-iceblue"
                >
                  <ProgressiveImage
                    src={article.heroImage}
                    alt={article.title}
                    containerClassName="h-40 w-full"
                  />
                  <div className="space-y-2 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-ocean">
                        <BookOpen className="h-3.5 w-3.5" strokeWidth={1.5} />
                        Trivia Budaya Pilihan
                      </span>
                      {article.isPremiumOnly && (
                        <Badge
                          variant={locked ? 'warning' : 'ice'}
                          icon={locked ? <Lock className="h-3 w-3" strokeWidth={1.5} /> : undefined}
                        >
                          {locked ? 'Khusus Premium' : 'Spot Eksklusif'}
                        </Badge>
                      )}
                    </div>

                    <h3 className="text-subtitle font-bold leading-snug text-ink">
                      {article.title}
                    </h3>
                    <p className="line-clamp-2 text-label leading-relaxed text-muted">
                      {article.excerpt}
                    </p>

                    <div className="flex items-center justify-between gap-3 border-t border-line/60 pt-2.5">
                      <span className="min-w-0 flex-1 truncate text-[11px] text-muted">
                        {article.author} · {article.readMinutes} mnt baca
                      </span>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="shrink-0 whitespace-nowrap"
                        onClick={() => navigate(`/komunitas/artikel/${article.id}`)}
                      >
                        Baca Cerita
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Comments BottomSheet */}
      <BottomSheet
        open={Boolean(activeCommentPost)}
        onClose={() => setCommentPostId(null)}
        title={`Komentar (${activeCommentPost?.comments.length ?? 0})`}
      >
        {activeCommentPost && (
          <div className="space-y-3 pb-2">
            <div className="max-h-60 space-y-2 overflow-y-auto">
              {activeCommentPost.comments.length === 0 ? (
                <p className="py-4 text-center text-caption text-muted">
                  Belum ada komentar. Bagikan pertanyaan atau info tambahan Anda.
                </p>
              ) : (
                activeCommentPost.comments.map((cmt) => (
                  <div key={cmt.id} className="rounded-button bg-canvas p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-caption font-bold text-ink">{cmt.authorName}</span>
                      <span className="text-[11px] text-muted">
                        {formatRelativeUpdate(cmt.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-caption leading-relaxed text-ink">{cmt.body}</p>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAddComment();
              }}
              className="flex items-center gap-2"
            >
              <div className="flex-1">
                <Input
                  placeholder="Tulis komentar yang membantu..."
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                size="sm"
                loading={sendingComment}
                disabled={!commentInput.trim()}
                leftIcon={<Send className="h-4 w-4" strokeWidth={1.5} />}
              >
                Kirim
              </Button>
            </form>
          </div>
        )}
      </BottomSheet>

      {/* Compose Full BottomSheet */}
      <BottomSheet
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Bagikan Info ke Komunitas"
      >
        <div className="space-y-3.5 pb-3">
          <Select
            label="Pilih Destinasi"
            value={composeDestId}
            onChange={(e) => setComposeDestId(e.target.value)}
            options={destinations.map((d) => ({
              value: d.id,
              label: `${d.name} (${d.regency})`,
            }))}
          />

          <div className="space-y-1.5">
            <p className="text-caption font-semibold text-ink">Jenis Info</p>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'kondisi_rute', label: 'Kondisi Rute' },
                  { id: 'ulasan', label: 'Tips Berkunjung' },
                  { id: 'cerita', label: 'Cerita Perjalanan' },
                ] as const
              ).map((k) => (
                <Chip
                  key={k.id}
                  selected={composeKind === k.id}
                  onClick={() => setComposeKind(k.id)}
                >
                  {k.label}
                </Chip>
              ))}
            </div>
          </div>

          {composeKind === 'kondisi_rute' && (
            <div className="space-y-1.5">
              <p className="text-caption font-semibold text-ink">Status Medan Jalan</p>
              <div className="flex flex-wrap gap-1.5">
                {ROAD_STATUS_OPTIONS.map((st) => (
                  <Chip
                    key={st}
                    selected={composeRoadStatus === st}
                    onClick={() => setComposeRoadStatus(st)}
                  >
                    {st}
                  </Chip>
                ))}
              </div>
            </div>
          )}

          <Input
            label="Judul Singkat"
            placeholder="Contoh: Jalur cor menuju loket sudah kering"
            value={composeTitle}
            onChange={(e) => setComposeTitle(e.target.value)}
          />

          <div>
            <label htmlFor="compose-body" className="mb-1 block text-caption font-semibold text-ink">
              Isi Informasi
            </label>
            <textarea
              id="compose-body"
              rows={3}
              value={composeBody}
              onChange={(e) => setComposeBody(e.target.value)}
              placeholder="Tuliskan kondisi jalan, sinyal, cuaca, atau tips penting untuk traveler lain..."
              className="w-full rounded-button border border-line bg-surface p-3 text-body text-ink placeholder:text-subtle focus:border-skyaccent focus:outline-none focus:ring-2 focus:ring-iceblue"
            />
          </div>

          {composePhoto ? (
            <div className="relative overflow-hidden rounded-button border border-line">
              <img src={composePhoto} alt="Pratinjau foto" className="h-32 w-full object-cover" />
              <button
                type="button"
                aria-label="Hapus foto"
                onClick={() => setComposePhoto(undefined)}
                className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-ink/80 text-white"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          ) : (
            <label className="flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-button border border-dashed border-skyaccent bg-iceblue/30 px-3 text-caption font-semibold text-ocean">
              <Camera className="h-4 w-4" strokeWidth={1.5} />
              <span>Tambahkan Foto Lapangan (Opsional)</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleUploadComposePhoto(e)}
                className="sr-only"
              />
            </label>
          )}

          <Button
            variant="primary"
            fullWidth
            loading={submittingPost}
            onClick={() => void handleCreatePost()}
          >
            Terbitkan Info Komunitas
          </Button>
        </div>
      </BottomSheet>

      {/* Report Post Modal */}
      <Modal
        open={Boolean(reportTargetId)}
        onClose={() => setReportTargetId(null)}
        title="Laporkan Postingan"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setReportTargetId(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              fullWidth
              onClick={async () => {
                if (reportTargetId) {
                  await communityService.reportPost(reportTargetId, userId);
                }
                setReportTargetId(null);
                showToast({
                  variant: 'info',
                  title: 'Postingan dilaporkan',
                  description: `Alasan (${reportReason}) diteruskan ke moderator.`,
                });
              }}
            >
              Kirim Laporan
            </Button>
          </div>
        }
      >
        <div className="space-y-2">
          {REPORT_REASONS.map((reason) => (
            <button
              key={reason}
              type="button"
              onClick={() => setReportReason(reason)}
              className={cn(
                'w-full rounded-button border px-3 py-2.5 text-left text-caption font-medium',
                reportReason === reason
                  ? 'border-ocean bg-iceblue text-ocean'
                  : 'border-line bg-surface text-ink',
              )}
            >
              {reason}
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
