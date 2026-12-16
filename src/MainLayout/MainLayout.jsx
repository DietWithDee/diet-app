import NavBar from "../Components/NavBar/NavBar";
import SEOProvider from "../Components/SEOProvider";
import AppErrorBoundary from "../Components/AppErrorBoundary";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import Home from "../Pages/Home/Home";
import About from "../Pages/About/About";
import Blog from "../Pages/Blog/Blog";
import ContactUs from "../Pages/ContactUs/ContactUs";
import Services from "../Pages/Services/Services";
import Error from "../Pages/Error/Error";
import Footer from "../Components/Footer/footer";
import KnowYourBody from "../Pages/KnowYourBody/KnowYourBody";
import AdminApp from "../Pages/Admin/AdminApp";
import Plans from "../Pages/Plans/Plans";
import CheckoutSuccess from "../Pages/Plans/CheckoutSuccess";
import Terms from "../Pages/Terms/Terms";
import Privacy from "../Pages/Privacy/Privacy";
import ScrollToTop from "../utils/ScrollToTop";
import PaymentSuccess from "../Pages/ContactUs/PaymentSuccess";
import MyJourney from "../Pages/MyJourney/MyJourney";
// import TestEmails from "../Components/TestEmails";
import Unsubscribe from "../Pages/Unsubscribe/Unsubscribe";
import { AuthProvider } from "../AuthContext";
import { usePageTracking } from "../hooks/usePageTracking";
import InstallPrompt from "../Components/InstallPrompt";
import { ToastProvider } from "../Contexts/ToastContext";
import SubmitTestimonial from "../Pages/SubmitTestimonial/SubmitTestimonial";
import SuccessStories from "../Pages/SuccessStories/SuccessStories";
import TestimonialAdmin from "../Pages/Admin/components/TestimonialAdmin";
// import FathersDay from "../Pages/FathersDay/FathersDay";
import TerraVee from "../Pages/TerraVee/TerraVee";
import Subscribe from "../Pages/Subscribe/Subscribe";
import OnTrack from "../Pages/OnTrack/OnTrack";
import Survey from "../Pages/Survey/Survey";
import SurveyEnded from "../Pages/Survey/SurveyEnded";
import PlanPreview from "../Pages/Plans/PlanPreview";
import Wrapped from "../Pages/Wrapped/Wrapped";
import StartRight from "../Pages/StartRight/StartRight";

// Inner component so usePageTracking can access the router context
const AppRoutes = () => {
  usePageTracking();
  const location = useLocation();
  const isAdminRoute = location.pathname.toLowerCase().startsWith("/admin");
  const isWrappedRoute = location.pathname.toLowerCase().startsWith("/wrapped");
  const hideChrome = isAdminRoute || isWrappedRoute;

  return (
    <>
      <ScrollToTop />
      {!hideChrome && <InstallPrompt />}
      {!hideChrome && <NavBar />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:slugOrId" element={<Blog />} />
        <Route path="/contactUs" element={<ContactUs />} />
        <Route path="/contactus" element={<ContactUs />} />
        <Route path="/services" element={<Services />} />
        <Route path="/knowYourBody" element={<KnowYourBody />} />
        <Route path="/my-journey" element={<MyJourney />} />
        <Route path="/admin" element={<AdminApp />} />
        <Route path="/admin/:tab" element={<AdminApp />} />
        <Route path="/plans" element={<Plans />} />
        <Route path="/plans/:planId" element={<PlanPreview />} />
        <Route path="/plans/preview/:planId" element={<PlanPreview />} />
        {/* <Route path="/fathersday" element={<FathersDay />} /> */}
        <Route path="/ontrack" element={<OnTrack />} />
        <Route path="/OnTrack" element={<OnTrack />} />
        <Route path="/terravee" element={<TerraVee />} />
        <Route path="/subscribe" element={<Subscribe />} />
        <Route path="/survey" element={<Survey />} />
        <Route path="/Survey" element={<Survey />} />
        <Route path="/survey-ended" element={<SurveyEnded />} />
        <Route path="/survey/ended" element={<SurveyEnded />} />
        <Route path="/checkout-success" element={<CheckoutSuccess />} />
        <Route path="/submit-testimonial" element={<SubmitTestimonial />} />
        <Route path="/success-stories" element={<SuccessStories />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/paymentSuccess" element={<PaymentSuccess />} />
        <Route path="/PaymentSuccess" element={<PaymentSuccess />} />
        {/* <Route path="/test" element={<TestEmails />} /> */}
        <Route path="/unsubscribe" element={<Unsubscribe />} />
        <Route path="/wrapped" element={<Wrapped />} />
        <Route path="/Wrapped" element={<Wrapped />} />
        <Route path="/startright" element={<StartRight />} />
        <Route path="/Startright" element={<StartRight />} />
        <Route path="/StartRight" element={<StartRight />} />
        <Route path="/start-right" element={<StartRight />} />
        <Route path="*" element={<Error />} />
      </Routes>
      {!hideChrome && <Footer />}
    </>
  );
};

const MainLayout = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppErrorBoundary>
          <SEOProvider>
            <BrowserRouter basename="/">
              <AppRoutes />
            </BrowserRouter>
          </SEOProvider>
        </AppErrorBoundary>
      </AuthProvider>
    </ToastProvider>
  );
};

export default MainLayout;
