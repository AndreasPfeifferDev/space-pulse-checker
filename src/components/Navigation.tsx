import { useState, useEffect } from "react";
import { Menu, Home, BarChart3, ClipboardList, User, Settings } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ThemeToggle } from "@/components/ThemeToggle";

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const location = useLocation();
  const { t } = useTranslation();

  useEffect(() => {
    checkAdminStatus();
  }, []);

  const checkAdminStatus = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();

    setIsAdmin(!!data);
  };

  const navItems = [
    { name: t("nav.dashboard"), path: "/", icon: Home },
    { name: t("nav.dashboardAnalytics"), path: "/dashboard", icon: BarChart3 },
    { name: t("nav.survey"), path: "/survey", icon: ClipboardList },
    { name: t("nav.account"), path: "/account", icon: User },
  ];

  if (isAdmin) {
    navItems.push({ name: t("nav.admin"), path: "/admin", icon: Settings });
  }

  const isActive = (path: string) => location.pathname === path;

  return (
    <>
      <div className="fixed top-4 left-4 z-50 flex gap-2">
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64">
        <SheetHeader>
          <SheetTitle>SPACE Metrics</SheetTitle>
        </SheetHeader>
        <nav className="mt-8 flex flex-col gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive(item.path)
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-muted"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </SheetContent>
        </Sheet>
        <ThemeToggle />
      </div>
    </>
  );
};

export default Navigation;
