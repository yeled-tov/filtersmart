import { lazy, Suspense, type ReactNode } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ScrollToTop from "./components/ScrollToTop";
import Layout from "./components/Layout";
import { AuthProvider } from "./hooks/useAuth";
// The homepage stays in the main bundle: it is the page most people land on.
// Every other page is its own chunk; scripts/prerender.mjs preloads the chunk a
// page needs, so it downloads alongside the main bundle instead of after it.
import Index from "./pages/Index";
const FilterPhoneApp = lazy(() => import("./pages/FilterPhoneApp"));
const Install = lazy(() => import("./pages/Install"));

const About = lazy(() => import("./pages/About"));
const Services = lazy(() => import("./pages/Services"));
const Pricing = lazy(() => import("./pages/Pricing"));
const Compare = lazy(() => import("./pages/Compare"));
const ServiceDetail = lazy(() => import("./pages/ServiceDetail"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const Contact = lazy(() => import("./pages/Contact"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const RefundPolicy = lazy(() => import("./pages/RefundPolicy"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Admin = lazy(() => import("./pages/Admin"));
const AdminLogin = lazy(() => import("./pages/AdminLogin"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const MyAccount = lazy(() => import("./pages/MyAccount"));
const CrmDashboard = lazy(() => import("./pages/CrmDashboard"));
const FilterTube = lazy(() => import("./pages/FilterTube"));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent"));
const Landing = lazy(() => import("./pages/Landing"));

const PageLoader = () => (
  <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-label="טוען">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
  </div>
);

/**
 * Providers around the whole site. Shared by the browser (below) and by
 * src/entry-server.tsx, which renders the same tree at build time: the HTML the
 * server writes and the first render in the browser must match exactly.
 */
export const AppShell = ({ queryClient, children }: { queryClient: QueryClient; children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        {children}
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

/** Every route. The router around it is BrowserRouter here and StaticRouter on the server. */
export const AppRoutes = () => (
  <>
    <ScrollToTop />
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Index />} />
          <Route path="/about" element={<About />} />
          <Route path="/services" element={<Services />} />
          <Route path="/services/:slug" element={<ServiceDetail />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/refund-policy" element={<RefundPolicy />} />
          <Route path="/my-account" element={<MyAccount />} />
          <Route path="/filtertube" element={<FilterTube />} />
          <Route path="/filterphone" element={<FilterPhoneApp />} />
          <Route path="/install" element={<Install />} />
          <Route path="/phone-filtering" element={<Landing slug="phone-filtering" />} />
          <Route path="/internet-filtering" element={<Landing slug="internet-filtering" />} />
          <Route path="/samsung-filtering" element={<Landing slug="samsung-filtering" />} />
          <Route path="/xiaomi-filtering" element={<Landing slug="xiaomi-filtering" />} />
          <Route path="/kosher-phone" element={<Landing slug="kosher-phone" />} />
          <Route path="/filtering-companies" element={<Landing slug="filtering-companies" />} />
        </Route>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/crm-dashboard" element={<CrmDashboard />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  </>
);

const queryClient = new QueryClient();

const App = () => (
  <AppShell queryClient={queryClient}>
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  </AppShell>
);

export default App;
