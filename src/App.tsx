import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import Dashboard from "./pages/Dashboard";
import RDOList from "./pages/RDOList";
import RDODetail from "./pages/RDODetail";
import DailyRecordNew from "./pages/DailyRecordNew";
import DailyRecordDetail from "./pages/DailyRecordDetail";
import Alerts from "./pages/Alerts";
import Requests from "./pages/Requests";
import RequestNew from "./pages/RequestNew";
import CheckIn from "./pages/CheckIn";
import SiteVisit from "./pages/SiteVisit";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Precificador from "./pages/Precificador";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            
            {/* Protected routes */}
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/rdos" element={<ProtectedRoute><RDOList /></ProtectedRoute>} />
            <Route path="/rdos/:id" element={<ProtectedRoute><RDODetail /></ProtectedRoute>} />
            <Route path="/rdos/:id/daily-record/new" element={<ProtectedRoute><DailyRecordNew /></ProtectedRoute>} />
            <Route path="/rdos/:id/daily-record/:recordId" element={<ProtectedRoute><DailyRecordDetail /></ProtectedRoute>} />
            <Route path="/alerts" element={<ProtectedRoute><Alerts /></ProtectedRoute>} />
            <Route path="/requests" element={<ProtectedRoute><Requests /></ProtectedRoute>} />
            <Route path="/requests/new" element={<ProtectedRoute><RequestNew /></ProtectedRoute>} />
            <Route path="/checkin" element={<ProtectedRoute><CheckIn /></ProtectedRoute>} />
            <Route path="/site-visit" element={<ProtectedRoute><SiteVisit /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/precificador" element={<ProtectedRoute><Precificador /></ProtectedRoute>} />
            
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
