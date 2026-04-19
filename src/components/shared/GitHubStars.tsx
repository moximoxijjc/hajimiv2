import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { MessageCircle } from "lucide-react";

const QQ_LINK = "tencent://AddContact/?fromId=45&fromSubId=1&subcmd=all&uin=66262803";

export function GitHubStars() {
  return (
    <motion.a
      href={QQ_LINK}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "relative inline-flex items-center gap-2 h-8 px-3 rounded-full",
        "bg-background/50 dark:bg-background/20 backdrop-blur-md",
        "border border-border/40 dark:border-white/20",
        "hover:border-border/80 dark:hover:border-white/40",
        "shadow-sm hover:shadow-md",
        "cursor-pointer select-none",
        "group overflow-hidden"
      )}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div
        className={cn(
          "absolute inset-0",
          "bg-[length:400%_400%] animate-gradient-xy",
          "bg-gradient-to-r from-primary/20 via-accent/20 to-primary/20",
          "group-hover:from-primary/30 group-hover:via-accent/30 group-hover:to-primary/30",
          "transition-colors duration-500"
        )}
      />

      <MessageCircle
        className={cn(
          "relative z-10 h-4 w-4",
          "text-primary/70",
          "transition-colors duration-300",
          "group-hover:text-primary"
        )}
      />

      <span className="relative z-10 text-sm font-medium text-foreground/80 group-hover:text-foreground">
        作者QQ
      </span>
    </motion.a>
  );
}
