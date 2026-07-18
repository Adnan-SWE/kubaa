// src/App.jsx

import { Routes, Route, Navigate } from 'react-router-dom'
import ScrollToTop        from './components/ScrollToTop'
import { ThemeProvider }  from './context/ThemeContext'
import PrivateRoute       from './routes/PrivateRoute'
import MainLayout         from './layouts/MainLayout'
import { FrontendLayout } from './front/FrontendLayout'

// Auth
import LoginPage from './pages/auth/LoginPage'

// Dashboard
import DashboardPage from './pages/dashboard/DashboardPage'

// System
import UsersPage       from './pages/users/UsersPage'
import RolesPage       from './pages/roles/RolesPage'
import PermissionsPage from './pages/permissions/PermissionsPage'

// Landing Page
import Slider  from './pages/slider/Slider'
import Client  from './pages/client/Client'

// Working Area
import Sectors  from './pages/sectors/Sectors'
import Services from './pages/services/Services'

// Announcement
import News from './pages/news/News'
import Blog from './pages/blog/Blog'

// Team Details
import Team         from './pages/team/Team'
import TeamCategory from './pages/team/TeamCategory'

// Project Details
import Project        from './pages/project/Project'
import Years          from './pages/project/Years'
import ProjectSectors from './pages/project/ProjectSectors'
import ProjectStatus  from './pages/project/ProjectStatus'

// General
import Product      from './pages/product/Product'
import Contact      from './pages/contact/Contact'
import Requisition  from './pages/requisition/Requisition'
import Registration from './pages/registration/Registration'

import Events from './pages/events/Events'
// Gallery
import Gallery          from './pages/gallery/Gallery'
import Videos          from './pages/gallery/Videos'
import VideoPage    from './front/Videos'
import Training         from './pages/training/Training'
import UpcomingTraining from './pages/upcoming/UpcomingTraining'
import Course           from './pages/course/Course'
import Participant      from './pages/participant/Participant'
import Jobs             from './pages/jobs/Jobs'
import Circulars        from './pages/circulars/Circulars'
import Trainer          from './pages/trainer/Trainer'

// Frontend pages
import Home from './front/Home'
import AboutPage      from './front/About'
import OrganogramPage from './front/Organogram'
import TeamPage       from './front/Team.jsx'
import GalleryPage    from './front/Gallery'
import ServicesPage   from './front/Services'
import ProjectsPage   from './front/Projects'
import ProjectDetails from "./front/ProjectDetails"
import TrainingFacilityPage   from "./front/TrainingFacilityPage"
import UpcomingTrainingPage   from "./front/UpcomingTrainingPage"
import CoursesPage            from "./front/CoursesPage"
import CompletedTrainingPage  from "./front/CompletedTraining"
import CertificateVerification from "./front/CertificateVerification"
import TrainerList     from "./front/TrainerList"
import RegistrationPage from './front/Registration'
import RequisitionForm  from './front/Requisition'
import NewsPage    from './front/News'
import NewsDetails from './front/NewsDetails'
import ProductsPage   from './front/Products'
import ProductDetails from './front/ProductDetails'
import ServiceDetails from "./front/ServiceDetails"
import VacancyList from './front/VacancyList'
import JobCircular from './front/JobCircular'
import HowToApply  from './front/HowToApply'
import ContactPage from './front/Contact'
import SectorDetails from './front/SectorDetails'
import BgePage from './front/Bge'
import OurResponsibility from './front/OurResponsibility'
import MessagesPage      from './front/Messages'
import CommitteePage    from './front/Committee'
import PublicMembersPage    from './front/Members'
import EventsPage    from './front/Events'
import EventDetails  from './front/EventDetails'
import ActivitiesPage from './front/ActivitiesPage'
import ActivityDetails from './front/ActivityDetails'

// ─── Member Auth & Dashboard ──────────────────────────────────────────────
import MemberLogin from './front/auth/MemberLogin.jsx'
import MemberOtpVerification from './front/auth/MemberOtpVerification.jsx'
import ForgotPassword from './front/auth/ForgotPassword.jsx'
import ResetPassword from './front/auth/ResetPassword.jsx'
import MemberRegistration from './front/auth/MemberRegistration.jsx'
import RegistrationSuccess from './front/auth/RegistrationSuccess.jsx'

// ─── Member Payment ────────────────────────────────────────────────────────
import PaymentProceed from './front/payment/PaymentProceed.jsx'
import PaymentSuccess from './front/payment/PaymentSuccess.jsx'
import PaymentFailed from './front/payment/PaymentFailed.jsx'
import PaymentCancelled from './front/payment/PaymentCancelled.jsx'

// ─── Member Dashboard ──────────────────────────────────────────────────────
import MemberDashboard from './front/member/MemberDashboard.jsx'
import MemberProfile from './front/member/MemberProfile.jsx'
import MemberPublications from './front/member/MemberPublications.jsx'
import MemberPayments from './front/member/MemberPayments.jsx'
import MembershipStatus from './front/member/MembershipStatus.jsx'
import ChangePassword from './front/member/ChangePassword.jsx'
import DonationSuccess from './front/donation/DonationSuccess.jsx'
import Donation from './front/donation/Donation.jsx'
import DonationFailed from './front/donation/DonationFailed.jsx'
import DonationCancelled from './front/donation/DonationCancelled.jsx'
import MemberCreatePage from './pages/admin/members/MemberCreatePage.jsx'
import MemberDetailsPage from './pages/admin/members/MemberDetailsPage.jsx'
import PendingMembersPage from './pages/admin/members/PendingMembersPage.jsx'
import MemberEditPage from './pages/admin/members/MemberEditPage.jsx'
import BlockedMembersPage from './pages/admin/members/BlockedMembersPage.jsx'
import MemberPublicationsPage from './pages/admin/members/MemberPublicationsPage.jsx'
import MembersPage from './pages/admin/members/MembersPage.jsx'
import PaymentsPage from './pages/admin/payments/PaymentsPage.jsx'
import PaymentDetailsPage from './pages/admin/payments/PaymentDetailsPage.jsx'
import DonationsPage from './pages/admin/donations/DonationsPage.jsx'
import DonationDetailsPage from './pages/admin/donations/DonationDetailsPage.jsx'
import OfflinePaymentPage from './pages/admin/offline-payments/OfflinePaymentPage.jsx'
import SslTransactionsPage from './pages/admin/ssl/SslTransactionsPage.jsx'
import SslTransactionDetailsPage from './pages/admin/ssl/SslTransactionDetailsPage.jsx'
import VideosPage from './front/Videos'
import Activities from './pages/activities/Activities'
import Newsletters from './pages/newsletter/Newsletters'
import MessagesAdmin from './pages/messages/Messages'
import CommitteeSessions from './pages/committee/CommitteeSessions';
import CommitteeMembers  from './pages/committee/CommitteeMembers';



/* ── Reusable Placeholder component ──────────────────────────────── */
function Placeholder({ title }) {
  return (
    <div style={{
      minHeight: '60vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '80px 32px',
      background: '#f6f9f7',
    }}>
      <div style={{
        background: '#fff',
        border: '1px solid rgba(15,42,30,0.08)',
        borderRadius: '16px',
        padding: '48px 40px',
        textAlign: 'center',
        maxWidth: '480px',
        boxShadow: '0 4px 16px rgba(15,42,30,0.06)',
      }}>
        <div style={{
          width: 56, height: 56, borderRadius: 14,
          background: 'rgba(180,95,6,0.08)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 28, margin: '0 auto 20px',
        }}>🚧</div>
        <h2 style={{
          fontFamily: "'Ubuntu Sans', sans-serif",
          fontWeight: 700, fontSize: 22,
          color: '#0f1f17', marginBottom: 10,
        }}>{title}</h2>
        <p style={{
          fontFamily: "'Ubuntu Sans', sans-serif",
          color: '#7a8a82', fontSize: 14, lineHeight: 1.6,
        }}>
          This page is under construction. Full content will be available soon.
        </p>
      </div>
    </div>
  )
}

const P = ({ permission, children }) => (
  <PrivateRoute permission={permission}>{children}</PrivateRoute>
)

export default function App() {
  return (
    <ThemeProvider>
      <ScrollToTop />  
      <Routes>
        {/* ── Public auth route ──────────────────────────────────────────── */}
        <Route path="/login" element={<LoginPage />} />

        {/* ══════════════════════════════════════════════════════════════════
            FRONTEND ROUTES — all rendered inside FrontendLayout
        ══════════════════════════════════════════════════════════════════ */}
        <Route path="/" element={<FrontendLayout />}>
          {/* Home */}
          <Route index element={<Home />} />

          <Route path="donations" element={<Donation />} />
          <Route path="donation/success" element={<DonationSuccess />} />
          <Route path="donation/failed" element={<DonationFailed />} />
          <Route path="donation/cancelled" element={<DonationCancelled />} />

          {/* About Us dropdown */}
          <Route path="about"                element={<AboutPage />} />
          <Route path="/about/bge"           element={<BgePage />} />
          <Route path="about/mission"        element={<Placeholder title="Mission & Vision" />} />
          <Route path="about/vision"         element={<Placeholder title="Vision & Objectives" />} />
          <Route path="about/responsibilities" element={<OurResponsibility />} />
          <Route path="messages"             element={<MessagesPage />} />
          <Route path="committee"            element={<CommitteePage />} />
          <Route path="members"              element={<PublicMembersPage />} />

          {/* Events */}
          <Route path="events"               element={<EventsPage />} />
          <Route path="events/:id"           element={<EventDetails />} />

          <Route path="activities"           element={<ActivitiesPage />} />
          <Route path="activities/:id"           element={<ActivityDetails />} />

          {/* Alumni Directory */}
          <Route path="alumni-directory"     element={<Placeholder title="Alumni Directory" />} />

          {/* News */}
          <Route path="news"                 element={<NewsPage />} />
          <Route path="news/:slug"             element={<NewsDetails />} />

          {/* Gallery */}
          <Route path="gallery"              element={<GalleryPage />} />
          <Route path="gallery/videos"       element={<VideosPage />} />

          {/* Resources */}
          <Route path="constitution"         element={<Placeholder title="Constitution" />} />
          <Route path="scholarship"          element={<Placeholder title="Scholarship" />} />
          <Route path="newsletter"           element={<Placeholder title="Newsletter" />} />

          {/* Contact */}
          <Route path="contact"              element={<ContactPage />} />

          {/* ─── Member Auth Routes (Public) ────────────────────────────── */}
          <Route path="member/login"         element={<MemberLogin />} />
          <Route path="member/verify-otp"    element={<MemberOtpVerification />} />
          <Route path="member/forgot-password"         element={<ForgotPassword />} />
          <Route path="member/reset-password"          element={<ResetPassword />} />
          <Route path="member/register"      element={<MemberRegistration />} />
          <Route path="member/registration-success" element={<RegistrationSuccess />} />

          {/* ─── Member Payment Routes (Public callbacks) ───────────────── */}
          <Route path="payment/success"      element={<PaymentSuccess />} />
          <Route path="payment/failed"       element={<PaymentFailed />} />
          <Route path="payment/cancelled"    element={<PaymentCancelled />} />

          {/* Existing pages (keep as is) */}
          <Route path="team"                 element={<TeamPage />} />
          <Route path="organogram"           element={<OrganogramPage />} />
          <Route path="services"             element={<ServicesPage />} />
          <Route path="services/:id"         element={<ServiceDetails />} />
          <Route path="projects"             element={<ProjectsPage />} />
          <Route path="projects/:id"         element={<ProjectDetails />} />
          <Route path="sectors/:id"          element={<SectorDetails />} />
          <Route path="training-facility"    element={<TrainingFacilityPage />} />
          <Route path="next-training"        element={<UpcomingTrainingPage />} />
          <Route path="courses"              element={<CoursesPage />} />
          <Route path="completed-training"   element={<CompletedTrainingPage />} />
          <Route path="certificate-verification" element={<CertificateVerification />} />
          <Route path="trainers"             element={<TrainerList />} />
          <Route path="registration"         element={<RegistrationPage />} />
          <Route path="requisition-form"     element={<RequisitionForm />} />
          <Route path="products"             element={<ProductsPage />} />
          <Route path="products/:id"         element={<ProductDetails />} />
          <Route path="careers/vacancy-list" element={<VacancyList />} />
          <Route path="careers/job-circular/:id" element={<JobCircular />} />
          <Route path="careers/how-to-apply" element={<HowToApply />} />
          <Route path="vacancy"              element={<Navigate to="/careers/vacancy-list" replace />} />
          <Route path="job-circular"         element={<Navigate to="/careers/job-circular/:id" replace />} />
          <Route path="how-to-apply"         element={<Navigate to="/careers/how-to-apply" replace />} />
          <Route path="data_download"        element={<Placeholder title="Resources" />} />
        </Route>

        {/* ══════════════════════════════════════════════════════════════════
            MEMBER ROUTES — Protected (require member authentication)
            ✅ MOVED OUTSIDE FrontendLayout
        ══════════════════════════════════════════════════════════════════ */}
        
        {/* ─── Member Payment Initiation (Protected) ────────────────────── */}
        <Route
          path="/payment/proceed"
          element={
            <PrivateRoute allowedTypes={['member']}>
              <PaymentProceed />
            </PrivateRoute>
          }
        />
        <Route
          path="/payment/renew"
          element={
            <PrivateRoute allowedTypes={['member']}>
              <PaymentProceed />
            </PrivateRoute>
          }
        />

        {/* ─── Member Dashboard ───────────────────────────────────────────── */}
        <Route
          path="/member/dashboard"
          element={
            <PrivateRoute allowedTypes={['member']}>
              <MemberDashboard />
            </PrivateRoute>
          }
        />

        {/* ─── Member Profile ────────────────────────────────────────────── */}
        <Route
          path="/member/profile"
          element={
            <PrivateRoute allowedTypes={['member']}>
              <MemberProfile />
            </PrivateRoute>
          }
        />

        {/* ─── Member Publications ───────────────────────────────────────── */}
        <Route
          path="/member/publications"
          element={
            <PrivateRoute allowedTypes={['member']}>
              <MemberPublications />
            </PrivateRoute>
          }
        />

        {/* ─── Member Payments ───────────────────────────────────────────── */}
        <Route
          path="/member/payments"
          element={
            <PrivateRoute allowedTypes={['member']}>
              <MemberPayments />
            </PrivateRoute>
          }
        />

        {/* ─── Membership Status ──────────────────────────────────────────── */}
        <Route
          path="/member/membership"
          element={
            <PrivateRoute allowedTypes={['member']}>
              <MembershipStatus />
            </PrivateRoute>
          }
        />

        {/* ─── Change Password ───────────────────────────────────────────── */}
        <Route
          path="/member/change-password"
          element={
            <PrivateRoute allowedTypes={['member']}>
              <ChangePassword />
            </PrivateRoute>
          }
        />

        {/* ══════════════════════════════════════════════════════════════════
            ADMIN ROUTES — completely unchanged
        ══════════════════════════════════════════════════════════════════ */}
        <Route
          path="/admin"
          element={
            <PrivateRoute allowedTypes={['admin']}>
              <MainLayout />
            </PrivateRoute>
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard"        element={<P permission="dashboard.view"><DashboardPage /></P>} />
          {/* ─── Members ───────────────────────────────────────────────────── */}
          <Route path="members" element={<P permission="members.view"><MembersPage /></P>} />
          <Route path="members/create" element={<P permission="members.create"><MemberCreatePage /></P>} />
          <Route path="members/:id" element={<P permission="members.view"><MemberDetailsPage /></P>} />
          <Route path="members/:id/edit" element={<P permission="members.edit"><MemberEditPage /></P>} />
          <Route path="members/pending" element={<P permission="members.view"><PendingMembersPage /></P>} />
          <Route path="members/blocked" element={<P permission="members.view"><BlockedMembersPage /></P>} />
          <Route path="members/publications" element={<P permission="members.view"><MemberPublicationsPage /></P>} />

          {/* ─── Payments ──────────────────────────────────────────────────── */}
          <Route path="payments" element={<P permission="payments.view"><PaymentsPage /></P>} />
          <Route path="payments/:id" element={<P permission="payments.view"><PaymentDetailsPage /></P>} />
          <Route path="offline-payments" element={<P permission="payments.view"><OfflinePaymentPage /></P>} />

          <Route path="donations" element={<P permission="donations.view"><DonationsPage /></P>} />
          <Route path="donations/:id" element={<P permission="donations.view"><DonationDetailsPage /></P>} />

          {/* ─── SSL Transactions ──────────────────────────────────────────── */}
          <Route path="ssl/transactions" element={<P permission="ssl_transactions.view"><SslTransactionsPage /></P>} />
          <Route path="ssl/transactions/:id" element={<P permission="ssl_transactions.view"><SslTransactionDetailsPage /></P>} />

          <Route path="events"           element={<P permission="events.view"><Events /></P>} />
          <Route path="activities"       element={<P permission="activities.view"><Activities /></P>} />
          <Route path="news"             element={<P permission="news.view"><News /></P>} />
          <Route path="newsletters"      element={<P permission="news.view"><Newsletters /></P>} />
          <Route path="messages"         element={<P permission="messages.view"><MessagesAdmin /></P>} />
          <Route path="contact-messages" element={<P permission="contact.view"><Contact /></P>} />
          <Route path="slider"           element={<P permission="slider.view"><Slider /></P>} />
          <Route path="client"           element={<P permission="client.view"><Client /></P>} />
          <Route path="sectors"          element={<P permission="sectors.view"><Sectors /></P>} />
          <Route path="services"         element={<P permission="services.view"><Services /></P>} />
          <Route path="galleries"        element={<P permission="galleries.view"><Gallery /></P>} />
          <Route path="galleries/videos"        element={<P permission="galleries.view"><Videos /></P>} />
          <Route path="news"             element={<P permission="news.view"><News /></P>} />
          <Route path="blog"             element={<P permission="blog.view"><Blog /></P>} />
          <Route path="committee-sessions"                      element={<P permission="team.view"><CommitteeSessions /></P>} />
          <Route path="committee-sessions/:sessionId/members"   element={<P permission="team.view"><CommitteeMembers /></P>} />
          <Route path="team"             element={<P permission="team.view"><Team /></P>} />
          <Route path="team-category"    element={<P><TeamCategory /></P>} />
          <Route path="project"          element={<P permission="project.view"><Project /></P>} />
          <Route path="years"            element={<P permission="years.view"><Years /></P>} />
          <Route path="project-sectors"  element={<P permission="project_sectors.view"><ProjectSectors /></P>} />
          <Route path="project-statuses" element={<P permission="project_statuses.view"><ProjectStatus /></P>} />
          <Route path="upcomings"        element={<P permission={null}><UpcomingTraining /></P>} />
          <Route path="trainings"        element={<P permission={null}><Training /></P>} />
          <Route path="trainers"         element={<P permission={null}><Trainer /></P>} />
          <Route path="courses"          element={<P permission={null}><Course /></P>} />
          <Route path="participants"     element={<P permission={null}><Participant /></P>} />
          <Route path="jobs"             element={<P permission={null}><Jobs /></P>} />
          <Route path="circulars"        element={<P permission={null}><Circulars /></P>} />
          <Route path="resources"        element={<P permission={null}><Placeholder title="Resources" /></P>} />
          <Route path="requisition"      element={<P permission={null}><Requisition /></P>} />
          <Route path="registration"     element={<P permission={null}><Registration /></P>} />
          <Route path="product"          element={<P permission="product.view"><Product /></P>} />
          <Route path="contact"          element={<P permission="contact.view"><Contact /></P>} />
          <Route path="users"            element={<P permission="users.view"><UsersPage /></P>} />
          <Route path="roles"            element={<P permission="roles.view"><RolesPage /></P>} />
          <Route path="permissions"      element={<P permission="permissions.view"><PermissionsPage /></P>} />
        </Route>

        {/* Catch-all → home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ThemeProvider>
  )
}