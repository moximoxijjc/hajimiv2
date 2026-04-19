
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, Palette, Eye, Undo2, Redo2, Sparkles, SpellCheck2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useResumeStore } from "@/store/useResumeStore";
import { EditPanel } from "@/components/editor/EditPanel";
import { SidePanel } from "@/components/editor/SidePanel";
import PreviewPanel from "@/components/preview";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useTranslations } from "@/i18n/compat/client";
import AILayoutChat from "@/components/editor/layout/AILayoutChat";
import { useGrammarCheck } from "@/hooks/useGrammarCheck";
import { GrammarCheckDrawer } from "@/components/editor/grammar/GrammarCheckDrawer";
import { toast } from "sonner";

type TabType = "content" | "style" | "preview";

export function MobileWorkbench() {
  const [activeTab, setActiveTab] = useState<TabType>("content");
  const [isAILayoutOpen, setIsAILayoutOpen] = useState(false);
  const [isGrammarDrawerOpen, setIsGrammarDrawerOpen] = useState(false);
  const { activeResume, setActiveSection, undo, redo, canUndo, canRedo } = useResumeStore();
  const { activeSection, menuSections } = activeResume || {};
  const t = useTranslations("mobile");
  const tCommon = useTranslations("common");
  const { checkGrammar, isChecking, result: grammarResult } = useGrammarCheck();

  const handleGrammarCheck = async () => {
    if (!activeResume) return;
    
    const preview = document.getElementById("resume-preview");
    if (!preview) {
      toast.error("预览内容未加载");
      return;
    }
    
    const text = preview.innerText?.trim();
    if (!text) {
      toast.error("预览内容为空");
      return;
    }
    
    await checkGrammar(text);
    setIsGrammarDrawerOpen(true);
  };

  const handleUndo = () => {
    if (canUndo) {
      undo();
    } else {
      toast.info(tCommon("noUndoHistory") || "No undo history");
    }
  };

  const handleRedo = () => {
    if (canRedo) {
      redo();
    } else {
      toast.info(tCommon("noRedoHistory") || "No redo history");
    }
  };

  const renderNavItem = (tab: TabType, icon: React.ReactNode, label: string) => (
    <button
      onClick={() => setActiveTab(tab)}
      className={cn(
        "flex flex-col items-center justify-center py-2 px-4 flex-1 transition-colors",
        activeTab === tab
          ? "text-primary"
          : "text-muted-foreground hover:text-primary/80"
      )}
    >
      <div className={cn("mb-1", activeTab === tab && "scale-110 duration-200")}>
        {icon}
      </div>
      <span className="text-[10px] font-medium">{label}</span>
      {activeTab === tab && (
        <motion.div
          layoutId="mobile-nav-indicator"
          className="absolute bottom-0 w-12 h-1 bg-primary rounded-t-full"
        />
      )}
    </button>
  );

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] bg-background">
      <div className="flex-1 overflow-hidden relative">
        <AnimatePresence mode="wait">
          {activeTab === "content" && (
            <motion.div
              key="content"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              className="h-full flex flex-col"
            >
              <div className="border-b bg-background/95 backdrop-blur z-10">
                <ScrollArea className="w-full whitespace-nowrap">
                  <div className="flex p-2 space-x-2">
                    <button
                      onClick={() => setActiveSection("basic")}
                      className={cn(
                        "inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium transition-colors border",
                        activeSection === "basic"
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border hover:bg-muted"
                      )}
                    >
                      <span className="mr-1.5">👤</span>
                      {tCommon("basicInfo")}
                    </button>
                    
                    {menuSections
                      ?.filter((s) => s.id !== "basic" && s.enabled)
                      .map((section) => (
                        <button
                          key={section.id}
                          onClick={() => setActiveSection(section.id)}
                          className={cn(
                            "inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium transition-colors border",
                            activeSection === section.id
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-background text-muted-foreground border-border hover:bg-muted"
                          )}
                        >
                          <span className="mr-1.5">{section.icon}</span>
                          {section.title}
                        </button>
                      ))}
                  </div>
                  <ScrollBar orientation="horizontal" className="invisible" />
                </ScrollArea>
              </div>
              
              <div className="flex-1 overflow-hidden">
                <EditPanel />
              </div>
            </motion.div>
          )}

          {activeTab === "style" && (
            <motion.div
              key="style"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              className="h-full overflow-hidden"
            >
              <SidePanel />
            </motion.div>
          )}

          {activeTab === "preview" && (
            <motion.div
              key="preview"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              transition={{ duration: 0.2 }}
              className="h-full overflow-y-auto bg-gray-100"
              data-preview-scroll-container="true"
            >
              <PreviewPanel
                sidePanelCollapsed={true}
                editPanelCollapsed={true}
                previewPanelCollapsed={false}
                toggleSidePanel={() => {}}
                toggleEditPanel={() => {}}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex items-center justify-between px-2 py-1 border-t bg-background/95 backdrop-blur">
        <div className="flex items-center gap-1">
          <button
            onClick={handleUndo}
            disabled={!canUndo}
            className={cn(
              "p-2 rounded-lg transition-colors",
              canUndo ? "hover:bg-muted active:scale-95" : "opacity-30"
            )}
            title={tCommon("undo")}
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleRedo}
            disabled={!canRedo}
            className={cn(
              "p-2 rounded-lg transition-colors",
              canRedo ? "hover:bg-muted active:scale-95" : "opacity-30"
            )}
            title={tCommon("redo")}
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        <div className="h-16 border-t bg-background flex items-center justify-around relative shadow-[0_-1px_3px_rgba(0,0,0,0.05)] z-50">
          {renderNavItem("content", <FileText className="w-5 h-5" />, t("content"))}
          {renderNavItem("style", <Palette className="w-5 h-5" />, t("style"))}
          {renderNavItem("preview", <Eye className="w-5 h-5" />, t("preview"))}
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={handleGrammarCheck}
            disabled={isChecking}
            className={cn(
              "p-2 rounded-lg transition-colors",
              "hover:bg-muted active:scale-95",
              isChecking && "opacity-50"
            )}
            title={tCommon("grammarCheck") || "Grammar Check"}
          >
            <SpellCheck2 className={cn("w-4 h-4", isChecking && "animate-spin")} />
          </button>
          <button
            onClick={() => setIsAILayoutOpen(true)}
            className="p-2 rounded-lg transition-colors hover:bg-muted active:scale-95"
            title={tCommon("aiLayout") || "AI Layout"}
          >
            <Sparkles className="w-4 h-4 text-primary" />
          </button>
        </div>
      </div>

      <AILayoutChat open={isAILayoutOpen} onOpenChange={setIsAILayoutOpen} />
      
      <GrammarCheckDrawer
        open={isGrammarDrawerOpen}
        onOpenChange={setIsGrammarDrawerOpen}
        result={grammarResult}
      />
    </div>
  );
}
