import { cn } from "@/lib/utils"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "skeleton-shimmer relative overflow-hidden rounded-md bg-secondary/90 dark:bg-secondary/80",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
