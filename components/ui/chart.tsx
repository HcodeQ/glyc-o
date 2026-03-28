import type * as React from "react"

const Chart = () => {
  return null
}

type ChartTooltipContentProps = {
  content: ({ payload, label }: { payload: any; label: string }) => React.ReactNode
}

const ChartTooltipContent = ({ content }: ChartTooltipContentProps) => {
  return null
}

type ChartTooltipProps = {
  children?: React.ReactNode
}

const ChartTooltip = ({ children }: ChartTooltipProps) => {
  return <>{children}</>
}

type ChartContainerProps = {
  children: React.ReactNode
  tooltip?: React.ReactNode
  className?: string
}

const ChartContainer = ({ children, tooltip, className }: ChartContainerProps) => {
  return (
    <div className={className}>
      {tooltip}
      {children}
    </div>
  )
}

export { Chart, ChartTooltip, ChartTooltipContent, ChartContainer }
