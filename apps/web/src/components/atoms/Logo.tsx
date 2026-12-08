import type { HTMLAttributes } from 'react'

export function Logo({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="img"
      aria-label="Code Connect"
      className={`relative h-10 w-32 overflow-clip ${className}`}
      {...props}
    >
      <img
        src="/logo-part-1.svg"
        alt=""
        className="absolute inset-[35.48%_88.04%_6.09%_0] block size-full max-w-none"
      />
      <img
        src="/logo-part-2.svg"
        alt=""
        className="absolute inset-[15.11%_78.6%_26.47%_9.43%] block size-full max-w-none"
      />
      <img
        src="/logo-part-3.svg"
        alt=""
        className="absolute inset-[0_0_0_26.88%] block size-full max-w-none"
      />
    </div>
  )
}
