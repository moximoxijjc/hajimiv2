import { useState } from "react";
import { IconResumes, IconTemplates, IconSettings, IconAI } from "@/components/shared/icons/SidebarIcons";
import { usePathname, useRouter } from "@/lib/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger
} from "@/components/ui/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@/components/ui/tooltip";
import Logo from "@/components/shared/Logo";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import ThemeToggle from "@/components/shared/ThemeToggle";

interface MenuItem {
  title: string;
  url?: string;
  href?: string;
  icon: any;
  items?: { title: string; href: string }[];
}

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const t = useTranslations("dashboard");
  const sidebarItems: MenuItem[] = [
    { title: t("sidebar.resumes"), url: "/app/dashboard/resumes", icon: IconResumes },
    { title: t("sidebar.templates"), url: "/app/dashboard/templates", icon: IconTemplates },
    { title: t("sidebar.ai"), url: "/app/dashboard/ai", icon: IconAI },
    { title: t("sidebar.settings"), url: "/app/dashboard/settings", icon: IconSettings },
  ];

  const router = useRouter();
  const pathname = usePathname();
  const locale = useLocale();
  const [open, setOpen] = useState(true);
  const [collapsible, setCollapsible] = useState<"offcanvas" | "icon" | "none">("icon");

  const handleItemClick = (item: MenuItem) => {
    if (item.items) {
    } else {
      router.push(item.url || item.href || "/");
    }
  };

  const isItemActive = (item: MenuItem) => {
    if (item.items) {
      return item.items.some((subItem) => pathname === subItem.href);
    }
    return item.url === pathname || item.href === pathname;
  };

  return (
    <div className="flex h-screen bg-background">
      <SidebarProvider open={open} onOpenChange={setOpen}>
        <Sidebar
          collapsible={collapsible}
          className="border-r border-border/30 bg-sidebar/95 backdrop-blur-xl"
        >
          <SidebarHeader className="h-14 flex items-center border-b border-border/30 px-3">
            <div 
              className="w-full cursor-pointer flex items-center gap-2.5 group" 
              onClick={() => router.push(`/${locale}`)}
            >
              <Logo className="group-hover:scale-105 transition-transform duration-200" size={32} />
              {open && (
                <span className="font-serif font-semibold text-base tracking-tight text-sidebar-foreground">
                  {t("sidebar.appName")}
                </span>
              )}
            </div>
          </SidebarHeader>
          
          <SidebarContent className="px-2 py-3">
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu className="space-y-1">
                  {sidebarItems.map((item) => {
                    const active = isItemActive(item);
                    return (
                      <TooltipProvider delayDuration={0} key={item.title}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <SidebarMenuItem>
                              <SidebarMenuButton
                                asChild
                                isActive={active}
                                className={`w-full transition-all duration-150 ease-out h-10 rounded-lg ${
                                  active
                                    ? "bg-primary/10 text-primary font-medium hover:bg-primary/15"
                                    : "text-muted-foreground hover:bg-accent/40 hover:text-foreground"
                                }`}
                              >
                                <div
                                  className="flex items-center gap-2.5 px-2.5 cursor-pointer"
                                  onClick={() => handleItemClick(item)}
                                >
                                  <item.icon size={20} active={active} />
                                  {open && (
                                    <span className="flex-1 text-sm">
                                      {item.title}
                                    </span>
                                  )}
                                </div>
                              </SidebarMenuButton>
                            </SidebarMenuItem>
                          </TooltipTrigger>
                          {!open && (
                            <TooltipContent side="right" sideOffset={8} className="font-medium bg-card border-border/40 shadow-md">
                              {item.title}
                            </TooltipContent>
                          )}
                        </Tooltip>
                      </TooltipProvider>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          
          <SidebarFooter className="border-t border-border/30 p-3">
            <div className={`flex items-center ${open ? 'justify-between' : 'justify-center'}`}>
              {open && (
                <span className="text-xs text-muted-foreground">主题</span>
              )}
              <ThemeToggle />
            </div>
          </SidebarFooter>
        </Sidebar>
        
        <main className="flex-1 flex flex-col overflow-hidden">
          <div className="h-12 flex items-center px-3 border-b border-border/30 bg-card/50 backdrop-blur-sm">
            <SidebarTrigger className="hover:bg-accent/40 transition-colors rounded-lg" />
          </div>
          <div className="flex-1 overflow-auto">{children}</div>
        </main>
      </SidebarProvider>
    </div>
  );
};

export default DashboardLayout;
