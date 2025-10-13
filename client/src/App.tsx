import { Switch, Route } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { TierProvider } from "@/contexts/TierContext";
import { LanguageProvider } from "@/contexts/LanguageContext";

// Import i18n configuration
import "./lib/i18n";

// Pages
import Landing from "@/pages/Landing";
import Dashboard from "@/pages/Dashboard";
import Invoices from "@/pages/Invoices";
import Nexus from "@/pages/Nexus";
import Compliance from "@/pages/Compliance";
import Settings from "@/pages/Settings";
import Subscribe from "@/pages/Subscribe";
import Registration from "@/pages/Registration";
import NotFound from "@/pages/not-found";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {isLoading ? (
        <Route>
          <div className="min-h-screen flex items-center justify-center">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
          </div>
        </Route>
      ) : !isAuthenticated ? (
        <>
          <Route path="/" component={Landing} />
          <Route path="/subscribe" component={Subscribe} />
          <Route path="/:rest*" component={Landing} />
        </>
      ) : (
        <>
          <Route path="/" component={Dashboard} />
          <Route path="/dashboard" component={Dashboard} />
          <Route path="/invoices" component={Invoices} />
          <Route path="/nexus" component={Nexus} />
          <Route path="/compliance" component={Compliance} />
          <Route path="/registration" component={Registration} />
          <Route path="/settings" component={Settings} />
          <Route path="/subscribe" component={Subscribe} />
          <Route component={NotFound} />
        </>
      )}
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <TierProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </TierProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
