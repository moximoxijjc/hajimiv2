import { useState, useEffect } from "react";
import { Folder, Trash2, Settings, Database, Shield, Info, HardDrive, Cloud } from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  getFileHandle,
  getConfig,
  storeFileHandle,
  storeConfig,
  verifyPermission,
  getStorageMode,
  storeFallbackFile,
  getAllFallbackFiles,
} from "@/utils/fileSystem";
import { PageTransition, FadeInCard, StaggerItem } from "@/components/animations/PageTransition";

const SettingsPage = () => {
  const [directoryHandle, setDirectoryHandle] =
    useState<FileSystemDirectoryHandle | null>(null);
  const [folderPath, setFolderPath] = useState<string>("");
  const [storageMode, setStorageMode] = useState<"native" | "fallback">("fallback");
  const [fallbackFileCount, setFallbackFileCount] = useState(0);
  const t = useTranslations();

  useEffect(() => {
    const loadSavedConfig = async () => {
      try {
        const mode = getStorageMode();
        setStorageMode(mode);
        
        if (mode === "native") {
          const handle = await getFileHandle("syncDirectory");
          const path = await getConfig("syncDirectoryPath");

          if (handle && path) {
            const hasPermission = await verifyPermission(handle);
            if (hasPermission) {
              setDirectoryHandle(handle as FileSystemDirectoryHandle);
              setFolderPath(path);
            }
          }
        } else {
          const path = await getConfig("syncDirectoryPath");
          if (path) {
            setFolderPath(path);
          }
          const files = await getAllFallbackFiles();
          setFallbackFileCount(files.filter(f => f.name.endsWith(".json")).length);
        }
      } catch (error) {
        console.error("Error loading saved config:", error);
      }
    };

    loadSavedConfig();
  }, []);

  const handleSelectDirectory = async () => {
    try {
      if (storageMode === "native") {
        const handle = await window.showDirectoryPicker({ mode: "readwrite" });
        const hasPermission = await verifyPermission(handle);
        if (hasPermission) {
          setDirectoryHandle(handle);
          const path = handle.name;
          setFolderPath(path);
          await storeFileHandle("syncDirectory", handle);
          await storeConfig("syncDirectoryPath", path);
        }
      } else {
        handleFallbackDirectorySelect();
      }
    } catch (error) {
      console.error("Error selecting directory:", error);
    }
  };

  const handleFallbackDirectorySelect = async () => {
    const input = document.createElement("input");
    input.type = "file";
    (input as any).webkitdirectory = true;
    (input as any).directory = true;
    input.multiple = true;
    input.accept = ".json";
    
    input.onchange = async (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (!files || files.length === 0) return;
      
      const firstFile = files[0];
      const pathParts = firstFile.webkitRelativePath.split("/");
      const folderName = pathParts[0];
      
      let jsonCount = 0;
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.name.endsWith(".json")) {
          try {
            const content = await file.text();
            await storeFallbackFile(file.name, content);
            jsonCount++;
          } catch (err) {
            console.error("Error storing file:", file.name, err);
          }
        }
      }
      
      setFolderPath(folderName);
      await storeConfig("syncDirectoryPath", folderName);
      setFallbackFileCount(jsonCount);
    };
    
    input.click();
  };

  const handleRemoveDirectory = async () => {
    try {
      setDirectoryHandle(null);
      setFolderPath("");
      setFallbackFileCount(0);
      await storeFileHandle("syncDirectory", null as any);
      await storeConfig("syncDirectoryPath", "");
    } catch (error) {
      console.error("Error removing directory:", error);
    }
  };

  const hasFolderConfigured = storageMode === "native" 
    ? !!directoryHandle 
    : !!folderPath && fallbackFileCount > 0;

  const settingsSections = [
    {
      icon: Database,
      title: t("dashboard.settings.sync.title"),
      description: storageMode === "native" 
        ? "使用原生文件系统 API，支持实时同步到本地文件夹"
        : "使用浏览器存储，数据保存在 IndexedDB 中",
      color: "text-primary",
      bgColor: "bg-primary/10",
      content: (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm">
            {storageMode === "native" ? (
              <>
                <HardDrive className="h-4 w-4 text-green-500" />
                <span className="text-green-600 dark:text-green-400">原生文件系统模式</span>
              </>
            ) : (
              <>
                <Cloud className="h-4 w-4 text-blue-500" />
                <span className="text-blue-600 dark:text-blue-400">浏览器存储模式</span>
              </>
            )}
          </div>
          
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <div className="flex-1 relative group">
              {hasFolderConfigured ? (
                <div className="h-12 px-4 flex items-center gap-3 bg-muted/30 border border-border/50 rounded-xl transition-all group-hover:border-primary/30 group-hover:bg-primary/5">
                  <Folder className="h-5 w-5 text-primary" />
                  <span className="truncate font-medium text-foreground font-mono text-sm">
                    {folderPath}
                    {storageMode === "fallback" && ` (${fallbackFileCount} 个文件)`}
                  </span>
                </div>
              ) : (
                <div className="h-12 px-4 flex items-center justify-center sm:justify-start text-muted-foreground bg-muted/20 border border-dashed border-border/50 rounded-xl">
                  {t("dashboard.settings.syncDirectory.noFolderConfigured")}
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <Button
                onClick={handleSelectDirectory}
                className="flex-1 sm:flex-none h-11 px-6 shadow-sm hover:shadow transition-all duration-200 rounded-xl font-medium cursor-pointer"
              >
                {storageMode === "native" ? "选择文件夹" : "导入文件夹"}
              </Button>
              {hasFolderConfigured && (
                <Button
                  onClick={handleRemoveDirectory}
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 rounded-xl border-border/50 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 transition-all"
                  title="Remove synced directory"
                >
                  <Trash2 className="h-5 w-5" />
                </Button>
              )}
            </div>
          </div>
        </div>
      ),
    },
  ];

  return (
    <PageTransition className="w-full max-w-[1600px] mx-auto py-8 px-6 lg:px-8">
      <div className="flex flex-col space-y-8">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10">
            <Settings className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              {t("dashboard.settings.title")}
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              管理您的应用偏好设置和数据同步
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {settingsSections.map((section, index) => (
            <StaggerItem key={index} index={index}>
              <Card className="overflow-hidden border border-border/40 bg-card/50 backdrop-blur-sm hover:bg-card/70 hover:border-border/60 transition-all duration-300">
                <CardHeader className="border-b border-border/30 pb-5">
                  <div className="flex items-start gap-4">
                    <div className={cn("p-3 rounded-xl shrink-0", section.bgColor)}>
                      <section.icon className={cn("h-5 w-5", section.color)} />
                    </div>
                    <div className="space-y-1">
                      <CardTitle className="text-lg font-semibold">
                        {section.title}
                      </CardTitle>
                      <CardDescription className="text-sm text-muted-foreground leading-relaxed">
                        {section.description}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-6 px-6 pb-6">
                  {section.content}
                </CardContent>
              </Card>
            </StaggerItem>
          ))}
        </div>

        <FadeInCard delay={200}>
          <Card className="border border-border/30 bg-muted/30">
            <CardContent className="pt-6 pb-6">
              <div className="flex items-start gap-3">
                <Info className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div className="text-sm text-muted-foreground leading-relaxed">
                  <p className="font-medium text-foreground mb-1">提示</p>
                  {storageMode === "native" 
                    ? "原生模式下，简历文件会实时同步到您选择的本地文件夹，支持双向读写。"
                    : "浏览器存储模式下，数据保存在 IndexedDB 中。您可以导入文件夹中的 JSON 文件，数据会持久化保存在浏览器中。"
                  }
                </div>
              </div>
            </CardContent>
          </Card>
        </FadeInCard>
      </div>
    </PageTransition>
  );
};

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

export const runtime = "edge";

export default SettingsPage;
