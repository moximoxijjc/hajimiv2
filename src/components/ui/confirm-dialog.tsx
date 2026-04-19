import * as React from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { cn } from "@/lib/utils"
import { useTranslations } from "@/i18n/compat/client"

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  onConfirm: () => void
  onCancel?: () => void
  variant?: "default" | "destructive"
  loading?: boolean
  className?: string
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText,
  cancelText,
  onConfirm,
  onCancel,
  variant = "default",
  loading = false,
  className,
}: ConfirmDialogProps) {
  const t = useTranslations("common")
  
  const handleConfirm = () => {
    onConfirm()
  }

  const handleCancel = () => {
    onCancel?.()
    onOpenChange(false)
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className={cn(className)}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && (
            <AlertDialogDescription>{description}</AlertDialogDescription>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={handleCancel} disabled={loading}>
            {cancelText || t("cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={loading}
            className={cn(
              variant === "destructive" &&
                "bg-red-600 hover:bg-red-700 text-white focus:ring-red-600 border-none"
            )}
          >
            {loading ? t("processing") : (confirmText || t("confirm"))}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

interface UseConfirmDialogOptions {
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  variant?: "default" | "destructive"
  onConfirm: () => void | Promise<void>
}

export function useConfirmDialog() {
  const [state, setState] = React.useState<{
    open: boolean
    options: UseConfirmDialogOptions | null
    loading: boolean
  }>({
    open: false,
    options: null,
    loading: false,
  })

  const confirm = React.useCallback((options: UseConfirmDialogOptions) => {
    setState({ open: true, options, loading: false })
  }, [])

  const handleConfirm = React.useCallback(async () => {
    if (!state.options) return

    setState((prev) => ({ ...prev, loading: true }))
    try {
      await state.options.onConfirm()
      setState((prev) => ({ ...prev, open: false, loading: false }))
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false }))
      throw error
    }
  }, [state.options])

  const handleCancel = React.useCallback(() => {
    setState((prev) => ({ ...prev, open: false }))
  }, [])

  const dialog = state.options ? (
    <ConfirmDialog
      open={state.open}
      onOpenChange={(open) => setState((prev) => ({ ...prev, open }))}
      title={state.options.title}
      description={state.options.description}
      confirmText={state.options.confirmText}
      cancelText={state.options.cancelText}
      variant={state.options.variant}
      onConfirm={handleConfirm}
      onCancel={handleCancel}
      loading={state.loading}
    />
  ) : null

  return { confirm, dialog }
}
