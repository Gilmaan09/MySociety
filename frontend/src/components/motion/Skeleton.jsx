export default function Skeleton({ className = '', width }) {
  return <span className={`motion-skeleton ${className}`.trim()} style={width ? { width } : undefined} aria-hidden="true" />
}
