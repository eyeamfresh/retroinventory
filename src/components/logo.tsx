export function Logo({ className }: { className?: string }) {
  return (
    <img
      src="/images/logo.svg"
      alt="RadStash logo"
      role="img"
      className={className}
    />
  )
}
