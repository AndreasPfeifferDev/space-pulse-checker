import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import TeamManagement from "@/components/admin/TeamManagement";
import UserManagement from "@/components/admin/UserManagement";
import SystemSettings from "@/components/admin/SystemSettings";
import AnonymousLinks from "@/components/admin/AnonymousLinks";
import ManualMetrics from "@/components/admin/ManualMetrics";
import SurveyFeedback from "@/components/admin/SurveyFeedback";
import { TeamJoinCodes } from "@/components/admin/TeamJoinCodes";
import { MigrationValidatorUI } from "@/components/admin/MigrationValidator";
import Navigation from "@/components/Navigation";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const Admin = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <LanguageSwitcher />
      <div className="container mx-auto p-6 pt-20 max-w-6xl">
      <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-bold">{t("admin.title")}</h1>
        <Button variant="outline" onClick={() => navigate("/")} className="w-full sm:w-auto">
          {t("admin.backToHome")}
        </Button>
      </div>

      <Tabs defaultValue="teams" className="w-full">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 h-auto">
          <TabsTrigger value="teams" className="text-xs sm:text-sm">{t("admin.tabTeams")}</TabsTrigger>
          <TabsTrigger value="users" className="text-xs sm:text-sm">{t("admin.tabUsers")}</TabsTrigger>
          <TabsTrigger value="codes" className="text-xs sm:text-sm">{t("admin.tabJoinCodes")}</TabsTrigger>
          <TabsTrigger value="feedback" className="text-xs sm:text-sm">{t("admin.tabFeedback")}</TabsTrigger>
          <TabsTrigger value="links" className="text-xs sm:text-sm">{t("admin.tabLinks")}</TabsTrigger>
          <TabsTrigger value="metrics" className="text-xs sm:text-sm">{t("admin.tabMetrics")}</TabsTrigger>
          <TabsTrigger value="settings" className="text-xs sm:text-sm">{t("admin.tabSettings")}</TabsTrigger>
          <TabsTrigger value="validation" className="text-xs sm:text-sm">Validation</TabsTrigger>
        </TabsList>
        
        <TabsContent value="teams" className="mt-6">
          <TeamManagement />
        </TabsContent>
        
        <TabsContent value="users" className="mt-6">
          <UserManagement />
        </TabsContent>
        
        <TabsContent value="codes" className="mt-6">
          <TeamJoinCodes />
        </TabsContent>
        
        <TabsContent value="feedback" className="mt-6">
          <SurveyFeedback />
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
        
        <TabsContent value="validation" className="mt-6">
          <MigrationValidatorUI />
        </TabsContent>
      </Tabs>
      </div>
    </div>
  );
};

export default Admin;
