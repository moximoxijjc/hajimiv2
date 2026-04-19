"use client";

import React, { useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Upload,
  X,
  FileText,
  Image as ImageIcon,
  Trash2,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Translator } from "@/i18n/compat/utils";
import type { UploadedFile } from "./types";

interface FileUploadSectionProps {
  files: UploadedFile[];
  onFilesChange: (files: UploadedFile[]) => void;
  t: Translator;
}

export const FileUploadSection: React.FC<FileUploadSectionProps> = ({
  files,
  onFilesChange,
  t,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const processFiles = useCallback(async (fileList: FileList) => {
    const MAX_FILE_SIZE = 10 * 1024 * 1024;
    const MAX_TOTAL_FILES = 10;
    const MAX_TOTAL_SIZE = 50 * 1024 * 1024;
    
    const fileArray = Array.from(fileList);
    console.log(`[文件上传] 开始处理 ${fileArray.length} 个文件`);
    
    if (files.length + fileArray.length > MAX_TOTAL_FILES) {
      toast.error(`最多上传 ${MAX_TOTAL_FILES} 个文件，当前已有 ${files.length} 个`);
      return;
    }
    
    const currentSize = files.reduce((sum, f) => sum + (f.file?.size || 0), 0);
    const newSize = fileArray.reduce((sum, f) => sum + f.size, 0);
    if (currentSize + newSize > MAX_TOTAL_SIZE) {
      toast.error(`文件总大小不能超过 ${MAX_TOTAL_SIZE / 1024 / 1024}MB`);
      return;
    }
    
    const validFiles: UploadedFile[] = [];
    const errors: string[] = [];
    
    for (const file of fileArray) {
      console.log(`[文件上传] 检查文件: ${file.name}, 大小: ${(file.size / 1024).toFixed(2)}KB, 类型: ${file.type}`);
      
      if (file.size > MAX_FILE_SIZE) {
        errors.push(`文件 ${file.name} 超过 ${MAX_FILE_SIZE / 1024 / 1024}MB 限制`);
        continue;
      }
      
      const isImage = file.type.startsWith("image/");
      const isPDF = file.type === "application/pdf";
      const isWord = file.type === "application/msword" || 
        file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      const isText = file.type === "text/plain" || file.name.toLowerCase().endsWith('.txt');

      if (!isImage && !isPDF && !isWord && !isText) {
        errors.push(`不支持的文件类型: ${file.name} (${file.type || '未知类型'})`);
        continue;
      }

      const uploadedFile: UploadedFile = {
        id: `${Date.now()}-${validFiles.length}-${Math.random().toString(36).substr(2, 9)}`,
        file,
        type: isImage ? "image" : "document",
        uploadStatus: "uploading",
      };

      validFiles.push(uploadedFile);
    }

    if (errors.length > 0) {
      errors.forEach(err => toast.error(err));
    }

    if (validFiles.length === 0) {
      console.log(`[文件上传] 没有有效文件，退出处理`);
      return;
    }

    const loadingToast = toast.loading(`正在上传 ${validFiles.length} 个文件...`);

    let successCount = 0;
    let failCount = 0;

    const processPromises = validFiles.map((uploadedFile) => {
      return new Promise<void>((resolve) => {
        const file = uploadedFile.file!;
        
        const reader = new FileReader();
        
        reader.onprogress = (e) => {
          if (e.lengthComputable) {
            const progress = Math.round((e.loaded / e.total) * 100);
            setUploadProgress(prev => ({ ...prev, [uploadedFile.id]: progress }));
          }
        };
        
        reader.onload = (e) => {
          const content = e.target?.result as string;
          uploadedFile.preview = content;
          uploadedFile.uploadStatus = "success";
          successCount++;
          console.log(`[文件上传] 文件读取成功: ${file.name}, 内容长度: ${content?.length || 0}`);
          resolve();
        };

        reader.onerror = () => {
          console.error(`[文件上传] 文件读取失败: ${file.name}`);
          uploadedFile.uploadStatus = "error";
          uploadedFile.errorMessage = "文件读取失败";
          failCount++;
          resolve();
        };

        reader.readAsDataURL(file);
      });
    });

    await Promise.all(processPromises);

    toast.dismiss(loadingToast);
    
    if (successCount > 0) {
      toast.success(`成功上传 ${successCount} 个文件`);
    }
    if (failCount > 0) {
      toast.error(`${failCount} 个文件上传失败`);
    }

    onFilesChange([...files, ...validFiles]);
    setUploadProgress({});
  }, [files, onFilesChange]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  }, [processFiles]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
    }
    e.target.value = "";
  }, [processFiles]);

  const removeFile = useCallback((id: string) => {
    onFilesChange(files.filter(f => f.id !== id));
  }, [files, onFilesChange]);

  const getFileIcon = (file: UploadedFile) => {
    if (file.type === "image") return <ImageIcon className="w-5 h-5 text-blue-500" />;
    if (file.file?.type === "application/pdf") return <FileText className="w-5 h-5 text-red-500" />;
    return <FileText className="w-5 h-5 text-gray-400" />;
  };

  const getStatusBadge = (file: UploadedFile) => {
    switch (file.uploadStatus) {
      case "uploading":
        return (
          <div className="flex items-center gap-1 text-xs text-blue-500">
            <Loader2 className="w-3 h-3 animate-spin" />
            {uploadProgress[file.id] || 0}%
          </div>
        );
      case "success":
        return <Badge variant="secondary" className="text-xs bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">成功</Badge>;
      case "error":
        return <Badge variant="secondary" className="text-xs bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300">失败</Badge>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-4">
      <motion.div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        whileHover={{ scale: 1.005 }}
        className={cn(
          "relative rounded-2xl border-2 border-dashed p-8 transition-all duration-200",
          "cursor-pointer group",
          isDragOver
            ? "border-primary bg-primary/5 dark:bg-primary/10 scale-[1.02]"
            : "border-gray-300 dark:border-gray-700 hover:border-primary/50 hover:bg-gray-50 dark:hover:bg-gray-800/50"
        )}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf,.doc,.docx,.txt"
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />
        
        <div className="flex flex-col items-center justify-center text-center">
          <motion.div
            animate={isDragOver ? { scale: 1.1, rotate: 5 } : { scale: 1, rotate: 0 }}
            className={cn(
              "w-14 h-14 rounded-2xl flex items-center justify-center mb-4",
              "bg-gradient-to-br from-primary/10 to-primary/5",
              "group-hover:from-primary/20 group-hover:to-primary/10",
              "transition-all duration-200"
            )}
          >
            <Upload className={cn(
              "w-7 h-7 text-primary transition-transform duration-200",
              isDragOver && "scale-110"
            )} />
          </motion.div>
          
          <p className="text-base font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t("dashboard.resumes.aiGenerator.dragDropTitle")}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {t("dashboard.resumes.aiGenerator.dragDropDesc")}
          </p>
          
          <div className="flex items-center gap-2 mt-4 flex-wrap justify-center">
            <Badge variant="secondary" className="text-xs">PDF</Badge>
            <Badge variant="secondary" className="text-xs">Word</Badge>
            <Badge variant="secondary" className="text-xs">TXT</Badge>
            <Badge variant="secondary" className="text-xs">JPG</Badge>
            <Badge variant="secondary" className="text-xs">PNG</Badge>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {files.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-2"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                已上传 {files.length} 个文件
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onFilesChange([])}
                className="text-xs text-gray-500 hover:text-red-500"
              >
                清空全部
              </Button>
            </div>
            {files.map((file, index) => (
              <motion.div
                key={file.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ delay: index * 0.05 }}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-xl",
                  "bg-gray-50 dark:bg-gray-800/50",
                  "border border-gray-200 dark:border-gray-700",
                  file.uploadStatus === "error" && "border-red-300 dark:border-red-700"
                )}
              >
                <div className="w-10 h-10 rounded-lg bg-white dark:bg-gray-800 flex items-center justify-center shadow-sm overflow-hidden">
                  {file.type === "image" && file.preview ? (
                    <img src={file.preview} alt="" className="w-full h-full object-cover rounded-lg" />
                  ) : (
                    getFileIcon(file)
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">
                    {file.file?.name}
                  </p>
                  <div className="flex items-center gap-2">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {file.file ? (file.file.size / 1024).toFixed(1) : 0} KB
                    </p>
                    {file.errorMessage && (
                      <p className="text-xs text-red-500">{file.errorMessage}</p>
                    )}
                  </div>
                </div>
                {getStatusBadge(file)}
                <Button
                  variant="ghost"
                  size="iconSm"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile(file.id);
                  }}
                  className="text-gray-400 hover:text-red-500"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FileUploadSection;
