import React, { useCallback, useState } from "react";
import {
  Edit2,
  PanelRightClose,
  PanelRightOpen,
  SpellCheck2,
  Home,
  Copy,
  Download,
  Printer,
  FileJson,
  Loader2,
  Eye,
  FileText,
  Bot,
  Undo2,
  Redo2,
  Sparkles,
  Command
} from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "@/i18n/compat/client";
import { useRouter } from "@/lib/navigation";
import { Dock, DockIcon } from "@/components/magicui/dock";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import TemplateSheet from "@/components/shared/TemplateSheet";
import { PDF_EXPORT_CONFIG } from "@/config";
import { cn } from "@/lib/utils";
import { useGrammarCheck } from "@/hooks/useGrammarCheck";
import { useAIConfigStore } from "@/store/useAIConfigStore";
import { AI_MODEL_CONFIGS } from "@/config/ai";
import { useResumeStore } from "@/store/useResumeStore";
import { useAIConfiguration } from "@/hooks/useAIConfiguration";
import AILayoutChat from "@/components/editor/layout/AILayoutChat";
import { SmartOptimizeButton } from "@/components/ai/SmartOptimizeButton";
import { AICommandPalette } from "@/components/ai/AICommandPalette";

interface PreviewDockProps {
  sidePanelCollapsed: boolean;
  editPanelCollapsed: boolean;
  previewPanelCollapsed: boolean;
  toggleSidePanel: () => void;
  toggleEditPanel: () => void;
  togglePreviewPanel: () => void;
  resumeContentRef: React.RefObject<HTMLDivElement>;
}

const PreviewDock = ({
  sidePanelCollapsed,
  editPanelCollapsed,
  previewPanelCollapsed,
  toggleSidePanel,
  toggleEditPanel,
  togglePreviewPanel,
  resumeContentRef
}: PreviewDockProps) => {
  const router = useRouter();
  const t = useTranslations("previewDock");
  const tPdf = useTranslations("pdfExport");
  const tCommon = useTranslations("common");
  const { checkGrammar, isChecking } = useGrammarCheck();
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingJson, setIsExportingJson] = useState(false);
  const [isAILayoutOpen, setIsAILayoutOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  const {
    selectedModel,
    doubaoApiKey,
    doubaoModelId,
    deepseekApiKey,
    deepseekModelId,
    openaiApiKey,
    openaiModelId,
    openaiApiEndpoint
  } = useAIConfigStore();

  const { duplicateResume, setActiveResume, activeResumeId, activeResume, updateGlobalSettings, undo, redo, historyIndex } = useResumeStore();
  const { globalSettings = {}, title } = activeResume || {};
  const history = activeResume?.history || [];
  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const getOptimizedStyles = () => {
    const styleCache = new Map();
    const startTime = performance.now();

    const styles = Array.from(document.styleSheets)
      .map((sheet) => {
        try {
          return Array.from(sheet.cssRules)
            .filter((rule) => {
              const ruleText = rule.cssText;
              const normalizedRuleText = ruleText.toLowerCase();
              if (styleCache.has(ruleText)) return false;
              styleCache.set(ruleText, true);

              if (rule instanceof CSSFontFaceRule) return false;
              if (rule instanceof CSSImportRule) return false;
              if (normalizedRuleText.includes("fonts.googleapis.com")) return false;
              if (normalizedRuleText.includes("fonts.gstatic.com")) return false;
              if (ruleText.includes("font-family")) return false;
              if (ruleText.includes("@keyframes")) return false;
              if (ruleText.includes("animation")) return false;
              if (ruleText.includes("transition")) return false;
              if (ruleText.includes("hover")) return false;
              return true;
            })
            .map((rule) => rule.cssText)
            .join("\n");
        } catch (e) {
          console.warn("Style processing error:", e);
          return "";
        }
      })
      .join("\n");

    console.log(`Style processing took ${performance.now() - startTime}ms`);
    return styles;
  };

  const optimizeImages = async (element: HTMLElement) => {
    const startTime = performance.now();
    const images = element.getElementsByTagName("img");

    const imagePromises = Array.from(images)
      .filter((img) => !img.src.startsWith("data:"))
      .map(async (img) => {
        try {
          const response = await fetch(img.src);
          const blob = await response.blob();
          return new Promise<void>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              img.src = reader.result as string;
              resolve();
            };
            reader.readAsDataURL(blob);
          });
        } catch (error) {
          console.error("Image conversion error:", error);
          return Promise.resolve();
        }
      });

    await Promise.all(imagePromises);
    console.log(`Image processing took ${performance.now() - startTime}ms`);
  };

  const handleExportPdf = async () => {
    const exportStartTime = performance.now();
    setIsExporting(true);

    try {
      const pdfElement = document.querySelector<HTMLElement>("#resume-preview");
      if (!pdfElement) {
        throw new Error("PDF element not found");
      }

      const clonedElement = pdfElement.cloneNode(true) as HTMLElement;
      const pagePadding = globalSettings?.pagePadding || 0;
      const transformValue = clonedElement.style.transform || "";
      const scaleMatch = transformValue.match(/scale\(([\d.]+)\)/);
      if (scaleMatch) {
        const scale = Number(scaleMatch[1]);
        if (Number.isFinite(scale) && scale > 0 && scale < 1) {
          clonedElement.style.removeProperty("transform");
          clonedElement.style.removeProperty("transform-origin");
          clonedElement.style.setProperty("width", "100%", "important");
          clonedElement.style.setProperty("zoom", String(scale));
        }
      } else {
        clonedElement.style.setProperty(
          "width",
          `calc(210mm - ${2 * pagePadding}px)`,
          "important"
        );
      }
      clonedElement.style.setProperty("padding", "0", "important");
      clonedElement.style.setProperty("box-sizing", "border-box");

      const pageBreakLines =
        clonedElement.querySelectorAll<HTMLElement>(".page-break-line");
      pageBreakLines.forEach((line) => {
        line.style.display = "none";
      });

      const [styles] = await Promise.all([
        getOptimizedStyles(),
        optimizeImages(clonedElement)
      ]);

      const response = await fetch(PDF_EXPORT_CONFIG.SERVER_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          content: clonedElement.outerHTML,
          styles,
          margin: globalSettings.pagePadding
        }),
        mode: "cors",
        signal: AbortSignal.timeout(PDF_EXPORT_CONFIG.TIMEOUT)
      });

      if (!response.ok) {
        throw new Error(`PDF generation failed: ${response.status}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${title}.pdf`;
      link.click();

      window.URL.revokeObjectURL(url);
      console.log(`Total export took ${performance.now() - exportStartTime}ms`);
      toast.success(tPdf("toast.success"));
    } catch (error) {
      console.error("Export error:", error);
      toast.error(tPdf("toast.error"));
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportJson = () => {
    try {
      setIsExportingJson(true);
      if (!activeResume) {
        throw new Error("No active resume");
      }

      const jsonStr = JSON.stringify(activeResume, null, 2);
      const blob = new Blob([jsonStr], { type: "application/json" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${title}.json`;
      link.click();

      window.URL.revokeObjectURL(url);
      toast.success(tPdf("toast.jsonSuccess"));
    } catch (error) {
      console.error("JSON export error:", error);
      toast.error(tPdf("toast.jsonError"));
    } finally {
      setIsExportingJson(false);
    }
  };

  const handlePrint = () => {
    const resumeContent = document.getElementById("resume-preview");
    if (!resumeContent) {
      console.error("Resume content not found");
      return;
    }

    const actualContent = resumeContent.parentElement;
    if (!actualContent) {
      console.error("Actual content not found");
      return;
    }

    const printFrame = document.createElement("iframe");
    printFrame.style.position = "absolute";
    printFrame.style.width = "210mm";
    printFrame.style.height = "297mm";
    printFrame.style.visibility = "hidden";
    printFrame.style.zIndex = "-1";
    document.body.appendChild(printFrame);

    const pagePadding = globalSettings?.pagePadding || 0;
    const iframeWindow = printFrame.contentWindow;
    if (!iframeWindow) {
      console.error("IFrame window not found");
      document.body.removeChild(printFrame);
      return;
    }

    try {
      iframeWindow.document.open();

      const clonedContent = actualContent.cloneNode(true) as HTMLElement;
      const previewEl = clonedContent.querySelector<HTMLElement>("#resume-preview");
      if (previewEl) {
        const transformValue = previewEl.style.transform || "";
        const match = transformValue.match(/scale\(([\d.]+)\)/);
        if (match) {
          const scale = Number(match[1]);
          if (Number.isFinite(scale) && scale > 0 && scale < 1) {
            previewEl.style.removeProperty("transform");
            previewEl.style.removeProperty("transform-origin");
            previewEl.style.setProperty("width", "100%");
            previewEl.style.setProperty("zoom", String(scale));
          }
        }
      }

      const htmlContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <title>Print Resume</title>
            <style>
              @font-face {
                font-family: "Alibaba PuHuiTi";
                src: url("/fonts/AlibabaPuHuiTi-3-55-Regular.ttf") format("truetype");
                font-weight: normal;
                font-style: normal;
                font-display: swap;
              }

              @page {
                size: A4;
                margin: 0;
                padding: 0;
              }
              * {
                box-sizing: border-box;
              }
              html, body {
                margin: 0;
                padding: 0;
                width: 100%;
                background: white;
              }
              body {
                font-family: sans-serif;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }

              #resume-preview {
                margin: 0 !important;
                padding: ${pagePadding}px !important;
                -webkit-box-decoration-break: clone;
                box-decoration-break: clone;
                font-family: "Alibaba PuHuiTi", sans-serif !important;
              }

              #print-content {
                width: 210mm;
                min-height: 297mm;
                margin: 0 auto;
                padding: 0;
                background: white;
                box-shadow: none;
              }
              #print-content * {
                box-shadow: none !important;
              }
              
              .page-break-line {
                display: none;
              }

              ${Array.from(document.styleSheets)
          .map((sheet) => {
            try {
              return Array.from(sheet.cssRules)
                .map((rule) => rule.cssText)
                .join("\n");
            } catch (e) {
              console.warn("Could not copy styles from sheet:", e);
              return "";
            }
          })
          .join("\n")}
            </style>
          </head>
          <body>
            <div id="print-content">
              ${clonedContent.innerHTML}
            </div>
          </body>
        </html>
      `;

      iframeWindow.document.write(htmlContent);
      iframeWindow.document.close();

      const printWhenReady = async () => {
        try {
          const doc = iframeWindow.document;
          if (doc.fonts?.ready) {
            await doc.fonts.ready;
          }

          const images = Array.from(doc.images);
          await Promise.all(
            images
              .filter((img) => !img.complete)
              .map(
                (img) =>
                  new Promise<void>((resolve) => {
                    img.onload = () => resolve();
                    img.onerror = () => resolve();
                  })
              )
          );

          await new Promise<void>((resolve) => {
            iframeWindow.requestAnimationFrame(() => {
              iframeWindow.requestAnimationFrame(() => resolve());
            });
          });

          iframeWindow.focus();
          iframeWindow.print();

          setTimeout(() => {
            if (document.body.contains(printFrame)) {
              document.body.removeChild(printFrame);
            }
          }, 1000);
        } catch (error) {
          console.error("Error print:", error);
          document.body.removeChild(printFrame);
        }
      };

      void printWhenReady();
    } catch (error) {
      console.error("Error setting up print:", error);
      document.body.removeChild(printFrame);
    }
  };

  const { checkConfiguration } = useAIConfiguration();

  const handleGrammarCheck = useCallback(async () => {
    if (!checkConfiguration()) {
      return;
    }

    try {
      const previewContent =
        resumeContentRef.current || document.getElementById("resume-preview");
      if (!previewContent) {
        toast.error(t("grammarCheck.errorToast"));
        return;
      }

      const text = previewContent.innerText?.trim();
      if (!text) {
        toast.error(t("grammarCheck.errorToast"));
        return;
      }

      await checkGrammar(text);
    } catch (error) {
      toast.error(t("grammarCheck.errorToast"));
    }
  }, [resumeContentRef, checkConfiguration, checkGrammar, t]);

  const handleCopyResume = useCallback(() => {
    if (!activeResumeId) return;
    try {
      const newId = duplicateResume(activeResumeId);
      const targetPath = `/app/workbench/${newId}`;
      setActiveResume(newId);
      toast.success(t("copyResume.success"));
      router.push(targetPath);

      requestAnimationFrame(() => {
        if (window.location.pathname !== targetPath) {
          window.location.assign(targetPath);
        }
      });
    } catch (error) {
      toast.error(t("copyResume.error"));
    }
  }, [activeResumeId, duplicateResume, router, setActiveResume, t]);

  const isLoading = isExporting || isExportingJson;

  return (
    <>
      <div className="hidden md:block fixed top-1/2 right-3 transform -translate-y-1/2">
        <TooltipProvider delayDuration={0}>
          <Dock className="bg-background/80 border border-border/40 shadow-xl">
            <div className="flex flex-col gap-2">
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className={cn(
                        "flex cursor-pointer h-7 w-7 items-center justify-center rounded-lg",
                        "hover:bg-gray-100/50 dark:hover:bg-neutral-800/50"
                      )}
                    >
                      <TemplateSheet />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="left" sideOffset={10}>
                    <p>{t("switchTemplate")}</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className={cn(
                        "flex cursor-pointer h-7 w-7 items-center justify-center rounded-lg",
                        "hover:bg-gray-100/50 dark:hover:bg-neutral-800/50",
                        "transition-all duration-200",
                        isChecking && "animate-pulse"
                      )}
                      onClick={handleGrammarCheck}
                    >
                      <SpellCheck2
                        className={cn("h-4 w-4", isChecking && "animate-spin")}
                      />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="left" sideOffset={10}>
                    <p>
                      {isChecking
                        ? t("grammarCheck.checking")
                        : t("grammarCheck.idle")}
                    </p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className={cn(
                        "flex cursor-pointer h-7 w-7 items-center justify-center rounded-lg",
                        "hover:bg-gray-100/50 dark:hover:bg-neutral-800/50",
                        "transition-all duration-200"
                      )}
                      onClick={() => setIsAILayoutOpen(true)}
                    >
                      <Bot className="h-4 w-4" />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="left" sideOffset={10}>
                    <p>{t("aiLayout.tooltip")}</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className={cn(
                        "flex cursor-pointer h-7 w-7 items-center justify-center rounded-lg",
                        "bg-gradient-to-r from-violet-600 to-indigo-600",
                        "hover:from-violet-700 hover:to-indigo-700",
                        "text-white shadow-lg shadow-violet-500/25",
                        "transition-all duration-200"
                      )}
                      onClick={() => setIsCommandPaletteOpen(true)}
                    >
                      <Command className="h-4 w-4" />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="left" sideOffset={10}>
                    <p>AI 命令面板 (Ctrl+K)</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>
              <DockIcon>
                <SmartOptimizeButton
                  resumeData={activeResume}
                  variant="minimal"
                  className="h-7 w-7"
                />
              </DockIcon>
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className={cn(
                        "flex cursor-pointer h-7 w-7 items-center justify-center rounded-lg",
                        "hover:bg-gray-100/50 dark:hover:bg-neutral-800/50",
                        "transition-all duration-200",
                        globalSettings?.autoOnePage && [
                          "bg-primary text-primary-foreground",
                          "hover:bg-primary/90 dark:hover:bg-primary/90",
                          "shadow-sm"
                        ]
                      )}
                      onClick={() => {
                        updateGlobalSettings({ autoOnePage: !globalSettings?.autoOnePage });
                        toast.success(
                          globalSettings?.autoOnePage
                            ? t("autoOnePage.disabled")
                            : t("autoOnePage.enabled")
                        );
                      }}
                    >
                      <FileText className="h-4 w-4" />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="left" sideOffset={10}>
                    <p>{t("autoOnePage.tooltip")}</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>
              <DockIcon>
                <DropdownMenu>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <DropdownMenuTrigger asChild>
                        <div
                          className={cn(
                            "flex cursor-pointer h-7 w-7 items-center justify-center rounded-lg",
                            "hover:bg-gray-100/50 dark:hover:bg-neutral-800/50",
                            "transition-all duration-200",
                            isLoading && "animate-pulse"
                          )}
                        >
                          {isLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                        </div>
                      </DropdownMenuTrigger>
                    </TooltipTrigger>
                    <TooltipContent side="left" sideOffset={10}>
                      <p>{t("export.tooltip")}</p>
                    </TooltipContent>
                  </Tooltip>
                  <DropdownMenuContent align="end" side="left">
                    <DropdownMenuItem
                      onClick={handleExportPdf}
                      disabled={isLoading}
                    >
                      <Download className="w-4 h-4 mr-2" />
                      {t("export.pdf")}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={handlePrint}
                      disabled={isLoading}
                    >
                      <Printer className="w-4 h-4 mr-2" />
                      {t("export.print")}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={handleExportJson}
                      disabled={isLoading}
                    >
                      <FileJson className="w-4 h-4 mr-2" />
                      {t("export.json")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </DockIcon>
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className={cn(
                        "flex cursor-pointer h-7 w-7 items-center justify-center rounded-lg",
                        "hover:bg-gray-100/50 dark:hover:bg-neutral-800/50"
                      )}
                      onClick={handleCopyResume}
                    >
                      <Copy className="h-4 w-4" />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="left" sideOffset={10}>
                    <p>{t("copyResume.tooltip")}</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>
              <div className="w-full h-[1px] bg-gray-200" />
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={toggleSidePanel}
                      className={cn(
                        "flex h-[30px] w-[30px] items-center justify-center rounded-sm transition-all",
                        "hover:bg-gray-100/50 dark:hover:bg-neutral-800/50",
                        "active:scale-95",
                        !sidePanelCollapsed && [
                          "bg-primary text-primary-foreground",
                          "hover:bg-primary/90 dark:hover:bg-primary/90",
                          "shadow-sm"
                        ]
                      )}
                    >
                      {sidePanelCollapsed && <PanelRightClose size={20} />}
                      {!sidePanelCollapsed && <PanelRightOpen size={20} />}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="left" sideOffset={10}>
                    <p>
                      {sidePanelCollapsed
                        ? t("sidePanel.expand")
                        : t("sidePanel.collapse")}
                    </p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={toggleEditPanel}
                      className={cn(
                        "flex h-[30px] w-[30px] items-center justify-center rounded-sm transition-all",
                        "hover:bg-gray-100/50 dark:hover:bg-neutral-800/50",
                        "active:scale-95",
                        !editPanelCollapsed && [
                          "bg-primary text-primary-foreground",
                          "hover:bg-primary/90 dark:hover:bg-primary/90",
                          "shadow-sm"
                        ]
                      )}
                    >
                      <Edit2 size={20} />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="left" sideOffset={10}>
                    {editPanelCollapsed
                      ? t("editPanel.expand")
                      : t("editPanel.collapse")}
                  </TooltipContent>
                </Tooltip>
              </DockIcon>
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={togglePreviewPanel}
                      className={cn(
                        "flex h-[30px] w-[30px] items-center justify-center rounded-sm transition-all",
                        "hover:bg-gray-100/50 dark:hover:bg-neutral-800/50",
                        "active:scale-95",
                        !previewPanelCollapsed && [
                          "bg-primary text-primary-foreground",
                          "hover:bg-primary/90 dark:hover:bg-primary/90",
                          "shadow-sm"
                        ]
                      )}
                    >
                      <Eye size={20} />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="left" sideOffset={10}>
                    {previewPanelCollapsed
                      ? t("previewPanel.expand")
                      : t("previewPanel.collapse")}
                  </TooltipContent>
                </Tooltip>
              </DockIcon>
              <div className="w-full h-[1px] bg-gray-200" />

              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className={cn(
                        "flex cursor-pointer h-7 w-7 items-center justify-center rounded-lg",
                        "hover:bg-gray-100/50 dark:hover:bg-neutral-800/50"
                      )}
                      onClick={() => router.push("/app/dashboard")}
                    >
                      <Home className="h-4 w-4" />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="left" sideOffset={10}>
                    <p>{t("backToDashboard")}</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={undo}
                      disabled={!canUndo}
                      className={cn(
                        "flex h-7 w-7 items-center justify-center rounded-lg transition-all",
                        "hover:bg-gray-100/50 dark:hover:bg-neutral-800/50",
                        "disabled:opacity-30 disabled:cursor-not-allowed"
                      )}
                    >
                      <Undo2 className="h-4 w-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="left" sideOffset={10}>
                    <p>{tCommon("undo")}</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={redo}
                      disabled={!canRedo}
                      className={cn(
                        "flex h-7 w-7 items-center justify-center rounded-lg transition-all",
                        "hover:bg-gray-100/50 dark:hover:bg-neutral-800/50",
                        "disabled:opacity-30 disabled:cursor-not-allowed"
                      )}
                    >
                      <Redo2 className="h-4 w-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="left" sideOffset={10}>
                    <p>{tCommon("redo")}</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>
            </div>
          </Dock>
        </TooltipProvider>
      </div>
      
      <AILayoutChat open={isAILayoutOpen} onOpenChange={setIsAILayoutOpen} />
      
      <AICommandPalette
        open={isCommandPaletteOpen}
        onOpenChange={setIsCommandPaletteOpen}
        onOptimize={() => {
          setIsCommandPaletteOpen(false);
          toast.info("智能优化功能已启动，请稍候...");
        }}
        onPolish={() => {
          setIsCommandPaletteOpen(false);
          toast.info("润色功能：请先在编辑器中选中要润色的文本");
        }}
        onKeywordMatch={() => {
          setIsCommandPaletteOpen(false);
          toast.info("关键词匹配：请提供职位描述(JD)进行分析");
        }}
        onHealthCheck={() => {
          setIsCommandPaletteOpen(false);
          toast.info("简历健康度检测已启动...");
        }}
        onLayoutAssist={() => {
          setIsCommandPaletteOpen(false);
          setIsAILayoutOpen(true);
        }}
        onExport={() => {
          setIsCommandPaletteOpen(false);
          handleExportPdf();
        }}
        onSettings={() => {
          setIsCommandPaletteOpen(false);
          router.push("/app/dashboard/settings");
        }}
      />
    </>
  );
};

export default PreviewDock;
