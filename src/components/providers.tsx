"use client"

import { MotionConfig } from "motion/react"
import type * as React from "react"

import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delay={150}>
        {children}
        <Toaster theme="dark" position="bottom-right" />
      </TooltipProvider>
    </MotionConfig>
  )
}
