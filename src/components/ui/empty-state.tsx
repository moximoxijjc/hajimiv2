import { cn } from "@/lib/utils"
import { FileText, FolderOpen, Search, Inbox, FileQuestion } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTranslations } from "@/i18n/compat/client"

interface EmptyStateProps {
  icon?: React.ReactNode
  title: string
  description?: string
  action?: {
    label: string
    onClick: () => void
  }
  className?: string
  size?: "sm" | "md" | "lg"
}

const iconMap = {
  resume: <FileText className="h-12 w-12 text-muted-foreground/50" />,
  folder: <FolderOpen className="h-12 w-12 text-muted-foreground/50" />,
  search: <Search className="h-12 w-12 text-muted-foreground/50" />,
  inbox: <Inbox className="h-12 w-12 text-muted-foreground/50" />,
  default: <FileQuestion className="h-12 w-12 text-muted-foreground/50" />,
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  size = "md",
}: EmptyStateProps) {
  const sizeClasses = {
    sm: "py-8",
    md: "py-12",
    lg: "py-16",
  }

  return (
    <div className={cn("flex flex-col items-center justify-center text-center", sizeClasses[size], className)}>
      <div className="mb-4">
        {icon || iconMap.default}
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
      {description && (
        <p className="text-sm text-muted-foreground max-w-sm mb-4">{description}</p>
      )}
      {action && (
        <Button onClick={action.onClick} variant="outline">
          {action.label}
        </Button>
      )}
    </div>
  )
}

export function EmptyResumeList({ onCreateNew }: { onCreateNew?: () => void }) {
  const t = useTranslations("emptyState")
  
  return (
    <EmptyState
      icon={iconMap.resume}
      title={t("noResumes")}
      description={t("noResumesDescription")}
      action={onCreateNew ? {
        label: t("createFirstResume"),
        onClick: onCreateNew,
      } : undefined}
    />
  )
}

export function EmptyPreview() {
  const t = useTranslations("emptyState")
  
  return (
    <EmptyState
      icon={iconMap.inbox}
      title={t("noPreview")}
      description={t("noPreviewDescription")}
      size="lg"
    />
  )
}

export function EmptySearchResults({ query }: { query?: string }) {
  const t = useTranslations("emptyState")
  
  return (
    <EmptyState
      icon={iconMap.search}
      title={t("noSearchResults")}
      description={query ? t("noSearchResultsDescription") : t("noSearchResultsDescription")}
    />
  )
}

export function EmptyFolder() {
  const t = useTranslations("emptyState")
  
  return (
    <EmptyState
      icon={iconMap.folder}
      title={t("emptyFolder")}
      description={t("emptyFolderDescription")}
    />
  )
}
