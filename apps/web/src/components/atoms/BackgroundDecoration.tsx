import type { HTMLAttributes } from 'react'

function LinkMark({ className = '' }: { className?: string }) {
  return (
    <div className={`absolute h-[486px] w-[407px] overflow-clip opacity-30 ${className}`}>
      <img
        src="/bg-link-bottom.svg"
        alt=""
        className="absolute inset-[25.85%_44.09%_0_0] block size-full max-w-none"
      />
      <img
        src="/bg-link-top.svg"
        alt=""
        className="absolute inset-[0_0.02%_25.85%_44.09%] block size-full max-w-none"
      />
    </div>
  )
}

export function BackgroundDecoration({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      {...props}
    >
      <LinkMark className="-top-80 left-[4%]" />
      <LinkMark className="right-[10%] bottom-0" />
    </div>
  )
}
