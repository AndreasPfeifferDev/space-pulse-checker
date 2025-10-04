import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import TeamManagement from "@/components/admin/TeamManagement";
import UserManagement from "@/components/admin/UserManagement";
import SystemSettings from "@/components/admin/SystemSettings";
import AnonymousLinks from "@/components/admin/AnonymousLinks";
import ManualMetrics from "@/components/admin/ManualMetrics";
import Navigation from "@/components/Navigation";

const Admin = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">Admin-Verwaltung</h1>
        <Button variant="outline" onClick={() => navigate("/")}>
          Zurück zur Startseite
        </Button>
      </div>

      <Tabs defaultValue="teams" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="teams">Teams</TabsTrigger>
          <TabsTrigger value="users">Benutzer</TabsTrigger>
          <TabsTrigger value="links">Umfrage-Links</TabsTrigger>
          <TabsTrigger value="metrics">Metriken</TabsTrigger>
          <TabsTrigger value="settings">Einstellungen</TabsTrigger>
        </TabsList>
        
        <TabsContent value="teams" className="mt-6">
          <TeamManagement />
        </TabsContent>
        
        <TabsContent value="users" className="mt-6">
          <UserManagement />
        </TabsContent>
        
        <TabsContent value="links" className="mt-6">
          <AnonymousLinks />
        </TabsContent>
        
        <TabsContent value="metrics" className="mt-6">
          <ManualMetrics />
        </TabsContent>
        
        <TabsContent value="settings" className="mt-6">
          <SystemSettings />
        </TabsContent>
      </Tabs>
      </div>
    </div>
  );
};

export default Admin;
