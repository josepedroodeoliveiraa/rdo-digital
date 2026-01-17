import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import RDOList from "./pages/RDOList";
import RDODetail from "./pages/RDODetail";
import DailyRecordNew from "./pages/DailyRecordNew";
import DailyRecordDetail from "./pages/DailyRecordDetail";
import DailyRecordToday from "./pages/DailyRecordToday";
import Alerts from "./pages/Alerts";
import Requests from "./pages/Requests";
import RequestNew from "./pages/RequestNew";
import CheckIn from "./pages/CheckIn";
import SiteVisit from "./pages/SiteVisit";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/rdos" element={<RDOList />} />
          <Route path="/rdos/:id" element={<RDODetail />} />
          <Route path="/rdos/:id/daily-record/new" element={<DailyRecordNew />} />
          <Route path="/rdos/:id/daily-record/today" element={<DailyRecordToday />} />
          <Route path="/rdos/:id/daily-record/:recordId" element={<DailyRecordDetail />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/requests" element={<Requests />} />
          <Route path="/requests/new" element={<RequestNew />} />
          <Route path="/checkin" element={<CheckIn />} />
          <Route path="/site-visit" element={<SiteVisit />} />
          <Route path="/profile" element={<Profile />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
