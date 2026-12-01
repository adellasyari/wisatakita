import { AdminLayout, MitraLayout, MobileShell, WisatawanLayout } from '@/components/layout';
import { Skeleton } from '@/components/ui';
import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PublicOnlyGuard, RoleGuard, RootRedirect } from './RoleGuard';

const SplashPage = lazy(() =>
  import('@/pages/auth/SplashPage').then((m) => ({ default: m.SplashPage })),
);
const OnboardingPage = lazy(() =>
  import('@/pages/auth/OnboardingPage').then((m) => ({ default: m.OnboardingPage })),
);
const LoginPage = lazy(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('@/pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
);
const PersonalizationPage = lazy(() =>
  import('@/pages/auth/PersonalizationPage').then((m) => ({ default: m.PersonalizationPage })),
);
const MitraPendingPage = lazy(() =>
  import('@/pages/auth/MitraPendingPage').then((m) => ({ default: m.MitraPendingPage })),
);

const UiCatalogPage = lazy(() =>
  import('@/pages/dev/UiCatalogPage').then((m) => ({ default: m.UiCatalogPage })),
);
const FlowsPage = lazy(() =>
  import('@/pages/dev/FlowsPage').then((m) => ({ default: m.FlowsPage })),
);

// Fase 3 Wisatawan Pages
const HomePage = lazy(() =>
  import('@/pages/wisatawan/HomePage').then((m) => ({ default: m.HomePage })),
);
const ExplorePage = lazy(() =>
  import('@/pages/wisatawan/ExplorePage').then((m) => ({ default: m.ExplorePage })),
);
const SearchPage = lazy(() =>
  import('@/pages/wisatawan/SearchPage').then((m) => ({ default: m.SearchPage })),
);
const NotificationsPage = lazy(() =>
  import('@/pages/wisatawan/NotificationsPage').then((m) => ({ default: m.NotificationsPage })),
);
const DestinationDetailPage = lazy(() =>
  import('@/pages/wisatawan/DestinationDetailPage').then((m) => ({
    default: m.DestinationDetailPage,
  })),
);
const RouteMapPage = lazy(() =>
  import('@/pages/wisatawan/RouteMapPage').then((m) => ({ default: m.RouteMapPage })),
);
const GuidesDirectoryPage = lazy(() =>
  import('@/pages/wisatawan/GuidesDirectoryPage').then((m) => ({
    default: m.GuidesDirectoryPage,
  })),
);
const GuideDetailPage = lazy(() =>
  import('@/pages/wisatawan/GuideDetailPage').then((m) => ({ default: m.GuideDetailPage })),
);
const BookingFlowPage = lazy(() =>
  import('@/pages/wisatawan/BookingFlowPage').then((m) => ({ default: m.BookingFlowPage })),
);
const PaymentWaitingPage = lazy(() =>
  import('@/pages/wisatawan/PaymentWaitingPage').then((m) => ({
    default: m.PaymentWaitingPage,
  })),
);
const TicketsPage = lazy(() =>
  import('@/pages/wisatawan/TicketsPage').then((m) => ({ default: m.TicketsPage })),
);
const TicketDetailPage = lazy(() =>
  import('@/pages/wisatawan/TicketDetailPage').then((m) => ({ default: m.TicketDetailPage })),
);
const CommunityPage = lazy(() =>
  import('@/pages/wisatawan/CommunityPage').then((m) => ({ default: m.CommunityPage })),
);
const ArticleDetailPage = lazy(() =>
  import('@/pages/wisatawan/ArticleDetailPage').then((m) => ({ default: m.ArticleDetailPage })),
);
const ReviewTransparencyPage = lazy(() =>
  import('@/pages/wisatawan/ReviewTransparencyPage').then((m) => ({
    default: m.ReviewTransparencyPage,
  })),
);
const MyReviewsReportsPage = lazy(() =>
  import('@/pages/wisatawan/MyReviewsReportsPage').then((m) => ({
    default: m.MyReviewsReportsPage,
  })),
);
const DestinationReviewsPage = lazy(() =>
  import('@/pages/wisatawan/DestinationReviewsPage').then((m) => ({
    default: m.DestinationReviewsPage,
  })),
);
const PremiumPage = lazy(() =>
  import('@/pages/wisatawan/PremiumPage').then((m) => ({ default: m.PremiumPage })),
);
const ProfilePage = lazy(() =>
  import('@/pages/wisatawan/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const EditProfilePage = lazy(() =>
  import('@/pages/wisatawan/ProfileSubPages').then((m) => ({ default: m.EditProfilePage })),
);
const NotificationPrefsPage = lazy(() =>
  import('@/pages/wisatawan/ProfileSubPages').then((m) => ({ default: m.NotificationPrefsPage })),
);
const OfflineSavedPage = lazy(() =>
  import('@/pages/wisatawan/ProfileSubPages').then((m) => ({ default: m.OfflineSavedPage })),
);
const SavedDestinationsPage = lazy(() =>
  import('@/pages/wisatawan/ProfileSubPages').then((m) => ({ default: m.SavedDestinationsPage })),
);
const HelpTermsPage = lazy(() =>
  import('@/pages/wisatawan/ProfileSubPages').then((m) => ({ default: m.HelpTermsPage })),
);

// Mitra & Admin Pages
const MitraHomePage = lazy(() =>
  import('@/pages/mitra/MitraHomePage').then((m) => ({ default: m.MitraHomePage })),
);
const MitraOrdersPage = lazy(() =>
  import('@/pages/mitra/MitraOrdersPage').then((m) => ({ default: m.MitraOrdersPage })),
);
const MitraRetributionPage = lazy(() =>
  import('@/pages/mitra/MitraRetributionPage').then((m) => ({ default: m.MitraRetributionPage })),
);
const MitraScanPage = lazy(() =>
  import('@/pages/mitra/MitraScanPage').then((m) => ({ default: m.MitraScanPage })),
);
const MitraScanResultPage = lazy(() =>
  import('@/pages/mitra/MitraScanResultPage').then((m) => ({
    default: m.MitraScanResultPage,
  })),
);
const MitraAccountPage = lazy(() =>
  import('@/pages/mitra/MitraAccountPage').then((m) => ({ default: m.MitraAccountPage })),
);

const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminDestinationsPage = lazy(() =>
  import('@/pages/admin/AdminDestinationsPage').then((m) => ({
    default: m.AdminDestinationsPage,
  })),
);
const AdminVerificationPage = lazy(() =>
  import('@/pages/admin/AdminVerificationPage').then((m) => ({
    default: m.AdminVerificationPage,
  })),
);
const AdminModerationPage = lazy(() =>
  import('@/pages/admin/AdminModerationPage').then((m) => ({ default: m.AdminModerationPage })),
);
const AdminSettingsPage = lazy(() =>
  import('@/pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage })),
);

function RouteLoadingFallback() {
  return (
    <div className="flex-1 space-y-4 bg-canvas p-4 pt-safe">
      <Skeleton className="h-10 w-1/2" />
      <Skeleton className="h-44 w-full" rounded="card" />
      <Skeleton className="h-28 w-full" rounded="card" />
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <MobileShell>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/splash" element={<SplashPage />} />
            <Route path="/onboarding" element={<OnboardingPage />} />

            {/* Public-only Auth Routes */}
            <Route
              path="/masuk"
              element={
                <PublicOnlyGuard>
                  <LoginPage />
                </PublicOnlyGuard>
              }
            />
            <Route
              path="/masuk/admin"
              element={
                <PublicOnlyGuard>
                  <LoginPage adminRoute />
                </PublicOnlyGuard>
              }
            />
            <Route path="/login" element={<Navigate to="/masuk" replace />} />
            <Route
              path="/daftar"
              element={
                <PublicOnlyGuard>
                  <RegisterPage />
                </PublicOnlyGuard>
              }
            />
            <Route
              path="/lupa-sandi"
              element={
                <PublicOnlyGuard>
                  <ForgotPasswordPage />
                </PublicOnlyGuard>
              }
            />

            <Route
              path="/personalisasi"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <PersonalizationPage />
                </RoleGuard>
              }
            />

            <Route path="/dev/ui" element={<UiCatalogPage />} />
            <Route path="/dev/flows" element={<FlowsPage />} />

            {/* Wisatawan Tabbed Routes (Beranda, Pemandu, Tiket, Komunitas, Profil) */}
            <Route
              element={
                <RoleGuard allowedRole="wisatawan">
                  <WisatawanLayout />
                </RoleGuard>
              }
            >
              <Route path="/beranda" element={<HomePage />} />
              <Route path="/pemandu" element={<GuidesDirectoryPage />} />
              <Route path="/tiket" element={<TicketsPage />} />
              <Route path="/komunitas" element={<CommunityPage />} />
              <Route path="/profil" element={<ProfilePage />} />
            </Route>

            {/* Wisatawan Full-Screen Fase 3 Routes */}
            <Route
              path="/jelajah"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <ExplorePage />
                </RoleGuard>
              }
            />
            <Route
              path="/cari"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <SearchPage />
                </RoleGuard>
              }
            />
            <Route
              path="/notifikasi"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <NotificationsPage />
                </RoleGuard>
              }
            />
            <Route
              path="/destinasi/:id"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <DestinationDetailPage />
                </RoleGuard>
              }
            />
            <Route
              path="/destinasi/:id/peta"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <RouteMapPage />
                </RoleGuard>
              }
            />
            {/* Wisatawan Full-Screen Fase 4 Routes */}
            <Route
              path="/pemandu/:id"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <GuideDetailPage />
                </RoleGuard>
              }
            />
            <Route
              path="/pesan"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <BookingFlowPage />
                </RoleGuard>
              }
            />
            <Route
              path="/bayar/:bookingId"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <PaymentWaitingPage />
                </RoleGuard>
              }
            />
            <Route
              path="/tiket/:kode"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <TicketDetailPage />
                </RoleGuard>
              }
            />
            <Route
              path="/premium"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <PremiumPage />
                </RoleGuard>
              }
            />
            {/* Wisatawan Full-Screen Fase 5 Routes */}
            <Route
              path="/ulasan/baru/:bookingId"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <ReviewTransparencyPage />
                </RoleGuard>
              }
            />
            <Route
              path="/lapor/baru"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <ReviewTransparencyPage standalone />
                </RoleGuard>
              }
            />
            <Route
              path="/destinasi/:id/ulasan"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <DestinationReviewsPage />
                </RoleGuard>
              }
            />
            <Route
              path="/komunitas/artikel/:id"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <ArticleDetailPage />
                </RoleGuard>
              }
            />
            <Route
              path="/profil/ulasan"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <MyReviewsReportsPage />
                </RoleGuard>
              }
            />
            <Route
              path="/profil/edit"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <EditProfilePage />
                </RoleGuard>
              }
            />
            <Route
              path="/profil/notifikasi"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <NotificationPrefsPage />
                </RoleGuard>
              }
            />
            <Route
              path="/profil/offline"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <OfflineSavedPage />
                </RoleGuard>
              }
            />
            <Route
              path="/profil/tersimpan"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <SavedDestinationsPage />
                </RoleGuard>
              }
            />
            <Route
              path="/profil/bantuan"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <HelpTermsPage mode="help" />
                </RoleGuard>
              }
            />
            <Route
              path="/profil/syarat"
              element={
                <RoleGuard allowedRole="wisatawan">
                  <HelpTermsPage mode="terms" />
                </RoleGuard>
              }
            />

            {/* Legacy /wisatawan/* aliases */}
            <Route path="/wisatawan" element={<Navigate to="/beranda" replace />} />
            <Route path="/wisatawan/jelajah" element={<Navigate to="/jelajah" replace />} />
            <Route path="/wisatawan/tiket" element={<Navigate to="/tiket" replace />} />
            <Route path="/wisatawan/premium" element={<Navigate to="/premium" replace />} />
            <Route path="/wisatawan/profil" element={<Navigate to="/profil" replace />} />
            <Route path="/wisatawan/profil/edit" element={<Navigate to="/profil/edit" replace />} />
            <Route path="/wisatawan/profil/offline" element={<Navigate to="/profil/offline" replace />} />
            <Route path="/wisatawan/profil/notifikasi" element={<Navigate to="/profil/notifikasi" replace />} />
            <Route path="/wisatawan/profil/bantuan" element={<Navigate to="/profil/bantuan" replace />} />
            <Route path="/wisatawan/profil/syarat" element={<Navigate to="/profil/syarat" replace />} />
            <Route path="/wisatawan/destinasi/:id" element={<DestinationDetailPage />} />
            <Route path="/wisatawan/peta/:id" element={<RouteMapPage />} />

            {/* Mitra Pokdarwis Routes */}
            <Route
              path="/mitra/menunggu-verifikasi"
              element={
                <RoleGuard allowedRole="mitra" allowPendingMitra>
                  <MitraPendingPage />
                </RoleGuard>
              }
            />
            <Route
              path="/mitra"
              element={
                <RoleGuard allowedRole="mitra">
                  <MitraLayout />
                </RoleGuard>
              }
            >
              <Route index element={<MitraHomePage />} />
              <Route path="pesanan" element={<MitraOrdersPage />} />
              <Route path="retribusi" element={<MitraRetributionPage />} />
              <Route path="akun" element={<MitraAccountPage />} />
            </Route>
            <Route
              path="/mitra/scan"
              element={
                <RoleGuard allowedRole="mitra">
                  <MitraScanPage />
                </RoleGuard>
              }
            />
            <Route
              path="/mitra/hasil/:kode"
              element={
                <RoleGuard allowedRole="mitra">
                  <MitraScanResultPage />
                </RoleGuard>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin"
              element={
                <RoleGuard allowedRole="admin">
                  <AdminLayout />
                </RoleGuard>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="destinasi" element={<AdminDestinationsPage />} />
              <Route path="verifikasi" element={<AdminVerificationPage />} />
              <Route path="moderasi" element={<AdminModerationPage />} />
              <Route path="pengaturan" element={<AdminSettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </MobileShell>
    </BrowserRouter>
  );
}
