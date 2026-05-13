import { Route, Switch, useLocation } from "wouter";
import { AppLayout } from "@/components/layout";
import LandingPage from "@/pages/landing";
import LoginPage from "@/pages/login";
import DashboardPage from "@/pages/dashboard";
import AvailableLoadsPage from "@/pages/available-loads";
import MyLoadsPage from "@/pages/my-loads";
import TrucksDriversPage from "@/pages/trucks-drivers";
import RateRulesPage from "@/pages/rate-rules";
import NegotiationsPage from "@/pages/negotiations";
import FuelExpensesPage from "@/pages/fuel-expenses";
import CompliancePage from "@/pages/compliance";
import SettlementsPage from "@/pages/settlements";
import TeamPage from "@/pages/team";
import VerificationPage from "@/pages/verification";
import IncidentsPage from "@/pages/incidents";
import EmergencyPage from "@/pages/emergency";
import SettingsPage from "@/pages/settings";
import BrokerDatabasePage from "@/pages/broker-database";
import HelpPage from "@/pages/help";
import AIResearchPage from "@/pages/ai-research";
import FleetIntelligencePage from "@/pages/fleet-intelligence";
import { authClient } from "@/lib/auth-client";
import { useEffect } from "react";
import { NewLoadAlert } from "@/components/new-load-alert";

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = authClient.useSession();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isPending && !session) {
      setLocation("/login");
    }
  }, [session, isPending]);

  if (isPending) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (!session) return null;

  return <>{children}</>;
}

function DashboardRoutes() {
  return (
    <AuthGuard>
      <AppLayout>
        <Switch>
          <Route path="/dashboard" component={DashboardPage} />
          <Route path="/available-loads" component={AvailableLoadsPage} />
          <Route path="/my-loads" component={MyLoadsPage} />
          <Route path="/trucks-drivers" component={TrucksDriversPage} />
          <Route path="/rate-rules" component={RateRulesPage} />
          <Route path="/negotiations" component={NegotiationsPage} />
          <Route path="/fuel-expenses" component={FuelExpensesPage} />
          <Route path="/compliance" component={CompliancePage} />
          <Route path="/settlements" component={SettlementsPage} />
          <Route path="/team" component={TeamPage} />
          <Route path="/verification" component={VerificationPage} />
          <Route path="/incidents" component={IncidentsPage} />
          <Route path="/emergency" component={EmergencyPage} />
          <Route path="/settings" component={SettingsPage} />
          <Route path="/broker-database" component={BrokerDatabasePage} />
          <Route path="/help" component={HelpPage} />
          <Route path="/ai-research" component={AIResearchPage} />
          <Route path="/fleet-intelligence" component={FleetIntelligencePage} />
        </Switch>
      </AppLayout>
    </AuthGuard>
  );
}

export default function App() {
  return (
    <>
      <NewLoadAlert />
      <Switch>
        <Route path="/" component={LandingPage} />
        <Route path="/login" component={LoginPage} />
        <Route path="/:rest*" component={DashboardRoutes} />
      </Switch>
    </>
  );
}
