/** "N open": how many items in a list are not done yet. */
export function OpenCount({
  open,
  className,
}: {
  open: number;
  className?: string;
}) {
  return <span className={className}>{open} open</span>;
}
