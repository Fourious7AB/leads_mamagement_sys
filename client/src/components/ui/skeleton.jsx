import { cn } from "@/lib/utils"

function Skeleton({
  className,
  ...props
}) {
  return (
    (<div
      className={cn("rounded-lg bg-[#EFEFF1]", className)}
      {...props} />)
  );
}

export { Skeleton }
