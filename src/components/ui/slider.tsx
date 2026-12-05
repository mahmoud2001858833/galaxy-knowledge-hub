import * as React from "react"
import * as SliderPrimitive from "@radix-ui/react-slider"

import { cn } from "@/lib/utils"

/** The page is RTL but Radix sliders default to LTR, so "slow" sat over the fast end. The slider now
 * follows the text direction of where it is placed (an explicit `dir` prop still wins). */
function useTextDirection(explicit?: "ltr" | "rtl") {
  const elRef = React.useRef<HTMLSpanElement | null>(null)
  const [dir, setDir] = React.useState<"ltr" | "rtl">(
    explicit ?? (typeof document !== "undefined" && document.documentElement.dir === "rtl" ? "rtl" : "ltr")
  )
  React.useLayoutEffect(() => {
    if (explicit || !elRef.current) return
    const d = getComputedStyle(elRef.current).direction === "rtl" ? "rtl" : "ltr"
    setDir((prev) => (prev === d ? prev : d))
  }, [explicit])
  return { dir: explicit ?? dir, elRef }
}

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>
>(({ className, dir: dirProp, ...props }, ref) => {
  const { dir, elRef } = useTextDirection(dirProp as "ltr" | "rtl" | undefined)
  const setRefs = React.useCallback(
    (node: HTMLSpanElement | null) => {
      elRef.current = node
      if (typeof ref === "function") ref(node)
      else if (ref) (ref as React.MutableRefObject<HTMLSpanElement | null>).current = node
    },
    [ref, elRef]
  )
  return (
    <SliderPrimitive.Root
      ref={setRefs}
      dir={dir}
      className={cn(
        "relative flex w-full touch-none select-none items-center",
        className
      )}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-secondary">
        <SliderPrimitive.Range className="absolute h-full bg-primary" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb className="block h-5 w-5 rounded-full border-2 border-primary bg-background ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50" />
    </SliderPrimitive.Root>
  )
})
Slider.displayName = SliderPrimitive.Root.displayName

export { Slider }
