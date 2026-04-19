import React, { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslations, useLocale } from "@/i18n/compat/client";
import { useRouter } from "@/lib/navigation";
import { Plus, Settings, AlertCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import {
    Card,
    CardContent,
    CardDescription,
    CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { getConfig, getFileHandle, verifyPermission, readAllResumesFromStorage, getStorageMode, getAllFallbackFiles } from "@/utils/fileSystem";
import { useResumeStore } from "@/store/useResumeStore";
import { useAIConfigStore } from "@/store/useAIConfigStore";
import { DEFAULT_TEMPLATES } from "@/config";
import { CreateResumeModal } from "./CreateResumeModal";
import { ImportResumeDialog } from "./ImportResumeDialog";
import { ResumeCardItem } from "./ResumeCardItem";
import { AnimatedImportButton } from "./AnimatedImportButton";
import { AIResumeGenerator } from "./AIResumeGenerator";
import {
    extractJsonContent,
    createResumeFromAIResult,
    toStringArray
} from "./utils";
import pdfWorkerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";

const MAX_PDF_IMPORT_PAGES = 3;
const PDF_IMAGE_QUALITY = 0.82;
const PDF_MAX_IMAGE_WIDTH = 1600;

export const ResumeWorkbench = () => {
    const t = useTranslations();
    const locale = useLocale();
    const {
        resumes,
        setActiveResume,
        updateResumeFromFile,
        addResume,
        deleteResume,
        createResume,
    } = useResumeStore();
    const {
        geminiApiKey,
        geminiModelId,
    } = useAIConfigStore();
    const router = useRouter();
    const [hasConfiguredFolder, setHasConfiguredFolder] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
    const [isAIGeneratorOpen, setIsAIGeneratorOpen] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const jsonFileInputRef = useRef<HTMLInputElement>(null);
    const pdfFileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const syncResumesFromFiles = async () => {
            try {
                const resumes = await readAllResumesFromStorage();
                for (const resumeData of resumes) {
                    updateResumeFromFile(resumeData);
                }
            } catch (error) {
                console.error("Error syncing resumes from files:", error);
            }
        };

        if (Object.keys(resumes).length === 0) {
            syncResumesFromFiles();
        }
    }, [updateResumeFromFile]);

    useEffect(() => {
        const loadSavedConfig = async () => {
            try {
                const mode = getStorageMode();
                
                if (mode === "native") {
                    const handle = await getFileHandle("syncDirectory");
                    const path = await getConfig("syncDirectoryPath");
                    if (handle && path) {
                        setHasConfiguredFolder(true);
                    }
                } else {
                    const path = await getConfig("syncDirectoryPath");
                    const files = await getAllFallbackFiles();
                    if (path && files.some(f => f.name.endsWith(".json"))) {
                        setHasConfiguredFolder(true);
                    }
                }
            } catch (error) {
                console.error("Error loading saved config:", error);
            }
        };

        loadSavedConfig();
    }, []);

    const handleCreateFromModal = (templateId: string | null) => {
        const isBlank = !templateId;
        const newId = createResume(templateId, isBlank);

        if (templateId) {
            const template = DEFAULT_TEMPLATES.find((t) => t.id === templateId);
            if (template) {
                const { resumes, updateResume } = useResumeStore.getState();
                const resume = resumes[newId];
                if (resume) {
                    updateResume(newId, {
                        globalSettings: {
                            ...resume.globalSettings,
                            themeColor: template.colorScheme.primary,
                            sectionSpacing: template.spacing.sectionGap,
                            paragraphSpacing: template.spacing.itemGap,
                            pagePadding: template.spacing.contentPadding,
                        },
                        basic: {
                            ...resume.basic,
                            layout: template.basic.layout,
                        },
                    });
                }
            }
        }

        setIsCreateModalOpen(false);
        setActiveResume(newId);
        router.push(`/app/workbench/${newId}`);
    };

    // AI 生成简历确认处理
    const handleAIResumeConfirm = useCallback(async (selectedResumes: any[]) => {
        if (selectedResumes.length === 0) {
            toast.error("请选择至少一份简历");
            return;
        }

        try {
            const { createResumeFromAIResult } = await import("./utils");

            for (const selectedResume of selectedResumes) {
                let resumeData;
                
                if (selectedResume.content) {
                    try {
                        resumeData = typeof selectedResume.content === 'string' 
                            ? JSON.parse(selectedResume.content) 
                            : selectedResume.content;
                    } catch (e) {
                        console.error("Failed to parse resume content:", e);
                        resumeData = {};
                    }
                }

                // 使用 createResumeFromAIResult 处理数据格式转换
                const newResume = createResumeFromAIResult(
                    resumeData, 
                    `AI生成简历-${new Date().toLocaleDateString()}`
                );

                addResume(newResume);
                
                const { writeResumeToStorage } = await import("@/utils/fileSystem");
                await writeResumeToStorage(newResume);
            }

            toast.success(t("dashboard.resumes.aiGenerator.successMessage"));
            
            // 跳转到最后保存的简历编辑页面
            const resumes = useResumeStore.getState().resumes;
            const lastResume = Object.values(resumes).pop();
            if (lastResume) {
                setActiveResume(lastResume.id);
                router.push(`/app/workbench/${lastResume.id}`);
            }
        } catch (error) {
            console.error("Failed to save AI generated resume:", error);
            toast.error("保存简历失败");
        }
    }, [t, addResume, setActiveResume, router]);

    const importResumeFromJson = async (file: File) => {
        try {
            const content = await file.text();
            const config = JSON.parse(content);
            
            if (!config || typeof config !== 'object') {
                toast.error("无效的 JSON 文件格式");
                return;
            }
            
            const now = new Date().toISOString();
            const { generateUUID } = await import("@/utils/uuid");
            const { initialResumeState } = await import("@/config/initialResumeData");

            const newResume = {
                ...initialResumeState,
                ...config,
                id: generateUUID(),
                createdAt: now,
                updatedAt: now,
            };
            
            if (!newResume.title || typeof newResume.title !== 'string') {
                newResume.title = "导入的简历";
            }
            
            const resumeId = addResume(newResume);
            setActiveResume(resumeId);
            setIsImportDialogOpen(false);
            toast.success(t("dashboard.resumes.importSuccess"));
            router.push(`/app/workbench/${resumeId}`);
        } catch (error) {
            console.error("Import error:", error);
            toast.error("导入失败：文件格式不正确或已损坏");
        }
    };

    const extractImagesFromPdf = async (file: File) => {
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        const buffer = await file.arrayBuffer();
        const typedPdfjs = pdfjs as any;

        typedPdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

        const loadingTask = typedPdfjs.getDocument({
            data: new Uint8Array(buffer),
        });
        const pdf = await loadingTask.promise;
        const pageImages: string[] = [];
        const totalPages = Math.min(pdf.numPages, MAX_PDF_IMPORT_PAGES);

        for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
            const page = await pdf.getPage(pageNumber);
            const baseViewport = page.getViewport({ scale: 2 });
            const widthScale = Math.min(1, PDF_MAX_IMAGE_WIDTH / baseViewport.width);
            const viewport = page.getViewport({ scale: 2 * widthScale });
            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d", { alpha: false });

            if (!context) {
                throw new Error("Unable to create canvas context");
            }

            canvas.width = Math.max(1, Math.floor(viewport.width));
            canvas.height = Math.max(1, Math.floor(viewport.height));

            await page.render({
                canvasContext: context,
                viewport,
            }).promise;

            const imageDataUrl = canvas.toDataURL("image/jpeg", PDF_IMAGE_QUALITY);
            pageImages.push(imageDataUrl);

            canvas.width = 0;
            canvas.height = 0;
        }

        return pageImages;
    };

    const importResumeFromPdf = async (file: File) => {
        if (!geminiApiKey || !geminiModelId) {
            toast.error(t("dashboard.resumes.importDialog.geminiConfigRequired"));
            router.push("/app/dashboard/ai");
            return;
        }

        const pdfImages = await extractImagesFromPdf(file);
        if (pdfImages.length === 0) {
            throw new Error("No extractable PDF pages");
        }

        const response = await fetch("/api/resume-import", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                images: pdfImages,
                apiKey: geminiApiKey,
                model: geminiModelId,
                locale,
            }),
        });

        const data = await response.json();
        if (!response.ok) {
            const message = data?.details
                ? `${data?.error || "Resume import failed"}\n${data.details}`
                : data?.error || "Resume import failed";
            throw new Error(message);
        }

        const aiResume = data?.resume
            ? data.resume
            : data?.choices?.[0]?.message?.content
                ? extractJsonContent(data.choices[0].message.content)
                : null;

        if (!aiResume) {
            throw new Error("Invalid AI response");
        }

        const nameWithoutExt = file.name.replace(/\.[^.]+$/, "").trim();
        const resume = createResumeFromAIResult(aiResume, nameWithoutExt);
        const resumeId = addResume(resume);
        setActiveResume(resumeId);
        setIsImportDialogOpen(false);
        toast.success(t("dashboard.resumes.importDialog.pdfSuccess"));
        router.push(`/app/workbench/${resumeId}`);
    };

    const handleJsonFileChange = async (
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file || isImporting) return;

        try {
            setIsImporting(true);
            await importResumeFromJson(file);
        } catch (error) {
            console.error("Import JSON error:", error);
            toast.error(t("dashboard.resumes.importError"));
        } finally {
            setIsImporting(false);
        }
    };

    const handlePdfFileChange = async (
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file || isImporting) return;

        try {
            setIsImporting(true);
            await importResumeFromPdf(file);
        } catch (error) {
            console.error("Import PDF error:", error);
            const message =
                error instanceof Error && error.message
                    ? error.message
                    : t("dashboard.resumes.importDialog.pdfError");
            toast.error(message);
        } finally {
            setIsImporting(false);
        }
    };

    return (
        <ErrorBoundary>
            <ScrollArea className="h-[calc(100vh-2rem)] w-full">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex-1 space-y-6 py-8"
                >
                    <motion.div
                        className="flex w-full items-center justify-center px-4"
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ duration: 0.3, delay: 0.1 }}
                    >
                        {hasConfiguredFolder ? (
                            <Alert className="mb-6 bg-green-50/50 dark:bg-green-950/30 border-green-200 dark:border-green-900">
                                <AlertDescription className="flex items-center justify-between">
                                    <span className="text-green-700 dark:text-green-400">
                                        {t("dashboard.resumes.synced")}
                                    </span>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="ml-4 hover:bg-green-100 dark:hover:bg-green-900"
                                        onClick={() => {
                                            router.push("/app/dashboard/settings");
                                        }}
                                    >
                                        <Settings className="w-4 h-4 mr-2" />
                                        {t("dashboard.resumes.view")}
                                    </Button>
                                </AlertDescription>
                            </Alert>
                        ) : (
                            <Alert
                                variant="destructive"
                                className="mb-6 bg-red-50/50 dark:bg-red-950/30 border-red-200 dark:border-red-900"
                            >
                                <AlertCircle className="h-4 w-4" />
                                <AlertTitle>{t("dashboard.resumes.notice.title")}</AlertTitle>
                                <AlertDescription className="flex items-center justify-between">
                                    <span className="text-red-700 dark:text-red-400">
                                        {t("dashboard.resumes.notice.description")}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="ml-4 hover:bg-red-100 dark:hover:bg-red-900"
                                        onClick={() => {
                                            router.push("/app/dashboard/settings");
                                        }}
                                    >
                                        <Settings className="w-4 h-4 mr-2" />
                                        {t("dashboard.resumes.notice.goToSettings")}
                                    </Button>
                                </AlertDescription>
                            </Alert>
                        )}
                    </motion.div>

                    <motion.div
                        className="px-4 sm:px-6 flex items-center justify-between"
                        initial={{ y: -20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ duration: 0.3 }}
                    >
                        <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
                            {t("dashboard.resumes.myResume")}
                        </h1>
                        <div className="flex items-center space-x-2">
                            <AnimatedImportButton onClick={() => setIsImportDialogOpen(true)} t={t} />
                            <motion.div
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                transition={{ type: "spring", stiffness: 400, damping: 17 }}
                            >
                                <Button
                                    onClick={() => setIsAIGeneratorOpen(true)}
                                    variant="outline"
                                    className="gap-2 bg-gradient-to-r from-primary/10 to-primary/5 hover:from-primary/20 hover:to-primary/10 border-primary/30"
                                >
                                    <Sparkles className="h-4 w-4" />
                                    <span className="hidden sm:inline">{t("dashboard.resumes.aiGenerator.button")}</span>
                                </Button>
                            </motion.div>
                            <motion.div
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                transition={{ type: "spring", stiffness: 400, damping: 17 }}
                            >
                                <Button
                                    onClick={() => setIsCreateModalOpen(true)}
                                    variant="default"
                                    className="bg-gray-900 text-white hover:bg-gray-800 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90"
                                >
                                    <Plus className="mr-2 h-4 w-4" />
                                    {t("dashboard.resumes.create")}
                                </Button>
                            </motion.div>
                        </div>
                    </motion.div>

                    <motion.div
                        className="flex-1 w-full p-3 sm:p-6"
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ duration: 0.3, delay: 0.2 }}
                    >
                        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6">
                            <motion.div
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                transition={{ type: "spring", stiffness: 400, damping: 17 }}
                                onClick={() => setIsCreateModalOpen(true)}
                            >
                                <Card
                                    className={cn(
                                        "relative border border-dashed cursor-pointer transition-all duration-200 aspect-[210/297] flex flex-col",
                                        "hover:border-gray-400 hover:bg-gray-50",
                                        "dark:hover:border-primary dark:hover:bg-primary/10"
                                    )}
                                >
                                    <CardContent className="flex-1 p-0 text-center flex flex-col items-center justify-center">
                                        <motion.div
                                            className="mb-4 p-4 rounded-full bg-gray-100 dark:bg-primary/10"
                                            whileHover={{ rotate: 90 }}
                                            transition={{ duration: 0.2 }}
                                        >
                                            <Plus className="h-8 w-8 text-gray-600 dark:text-primary" />
                                        </motion.div>
                                        <CardTitle className="text-xl text-gray-900 dark:text-gray-100 px-4">
                                            {t("dashboard.resumes.newResume")}
                                        </CardTitle>
                                        <CardDescription className="mt-2 text-gray-600 dark:text-gray-400 px-4">
                                            {t("dashboard.resumes.newResumeDescription")}
                                        </CardDescription>
                                    </CardContent>
                                </Card>
                            </motion.div>

                            <AnimatePresence>
                                {Object.entries(resumes)
                                    .sort(([, a], [, b]) => {
                                        const dateA = new Date(a.createdAt || 0).getTime();
                                        const dateB = new Date(b.createdAt || 0).getTime();
                                        return dateB - dateA;
                                    })
                                    .map(([id, resume], index) => (
                                        <ResumeCardItem
                                            key={id}
                                            id={id}
                                            resume={resume}
                                            t={t}
                                            locale={locale}
                                            setActiveResume={setActiveResume}
                                            router={router}
                                            deleteResume={deleteResume}
                                            index={index}
                                        />
                                    ))}
                            </AnimatePresence>
                        </div>
                    </motion.div>

                    <CreateResumeModal
                        open={isCreateModalOpen}
                        onOpenChange={setIsCreateModalOpen}
                        onCreate={handleCreateFromModal}
                    />

                    <ImportResumeDialog
                        open={isImportDialogOpen}
                        isImporting={isImporting}
                        onOpenChange={setIsImportDialogOpen}
                        jsonFileInputRef={jsonFileInputRef}
                        pdfFileInputRef={pdfFileInputRef}
                        onJsonFileChange={handleJsonFileChange}
                        onPdfFileChange={handlePdfFileChange}
                    />

                    <AIResumeGenerator
                        open={isAIGeneratorOpen}
                        onOpenChange={setIsAIGeneratorOpen}
                        t={t}
                        onConfirm={handleAIResumeConfirm}
                    />
                </motion.div>
            </ScrollArea>
        </ErrorBoundary>
    );
};
