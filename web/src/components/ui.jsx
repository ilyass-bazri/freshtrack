import Icon from './Icon'
import { ETAT_LABELS, STATUT_LABELS } from '../lib/format'

const BUTTON = {
  primaire: 'bg-froid text-white hover:bg-froid-fonce',
  secondaire: 'bg-plan text-encre border border-trait hover:border-acier',
  danger: 'bg-expire text-white hover:brightness-95',
  discret: 'text-froid hover:bg-froid/10',
}

export function Button({ variant = 'primaire', icon, loading, children, className = '', ...props }) {
  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 font-semibold transition-colors duration-150 disabled:opacity-60 ${BUTTON[variant]} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {icon && <Icon name={icon} className="size-4" />}
      {loading ? 'Patientez…' : children}
    </button>
  )
}

/** Icon-only button for table rows: keeps a 44px target and an accessible name. */
export function IconButton({ icon, label, tone = 'text-acier hover:text-encre', ...props }) {
  return (
    <button type="button" aria-label={label} title={label}
      className={`grid size-11 place-items-center rounded-md hover:bg-inox ${tone}`} {...props}>
      <Icon name={icon} className="size-[18px]" />
    </button>
  )
}

const INPUT = 'w-full min-h-11 rounded-md border bg-plan px-3 text-encre placeholder:text-acier/70 focus:border-froid'

export function Field({ label, name, error, hint, as = 'input', children, ...props }) {
  const Tag = as
  const describedBy = error ? `${name}-erreur` : hint ? `${name}-aide` : undefined
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="font-semibold">{label}</label>
      <Tag id={name} name={name} aria-invalid={!!error} aria-describedby={describedBy}
        className={`${INPUT} ${as === 'textarea' ? 'py-2' : ''} ${error ? 'border-expire' : 'border-trait'}`} {...props}>
        {children}
      </Tag>
      {error ? <p id={`${name}-erreur`} className="text-[13px] text-expire">{error}</p>
        : hint && <p id={`${name}-aide`} className="text-[13px] text-acier">{hint}</p>}
    </div>
  )
}

const ETAT_STYLE = {
  frais: 'bg-frais-fond text-frais',
  bientot: 'bg-bientot-fond text-bientot',
  expire: 'bg-expire-fond text-expire',
}

/** Shows the computed freshness for active batches, the stored status otherwise. */
export function EtatBadge({ etat, statut }) {
  const style = etat ? ETAT_STYLE[etat] : 'bg-inox text-acier'
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${style}`}>
      <span className="size-2 rounded-full bg-current" aria-hidden="true" />
      {etat ? ETAT_LABELS[etat] : STATUT_LABELS[statut]}
    </span>
  )
}

export function EmptyState({ title, children }) {
  return (
    <div className="rounded-[10px] border border-dashed border-trait bg-plan/60 px-6 py-10 text-center">
      <p className="font-display text-[18px] font-semibold">{title}</p>
      {children && <div className="mt-2 text-acier">{children}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-[10px] border border-expire/30 bg-expire-fond px-4 py-3 text-expire">
      <Icon name="alerte" />
      <p className="flex-1 font-medium">{message}</p>
      {onRetry && <Button variant="secondaire" onClick={onRetry}>Réessayer</Button>}
    </div>
  )
}

export function LoadingRows({ rows = 5 }) {
  return (
    <div className="flex flex-col gap-2" aria-busy="true" aria-label="Chargement">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-12 animate-pulse rounded-md bg-plan motion-reduce:animate-none" />
      ))}
    </div>
  )
}

export function PageHeader({ title, children, action }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[32px] font-bold sm:text-[44px]">{title}</h1>
        {children && <p className="mt-1 max-w-[65ch] text-acier">{children}</p>}
      </div>
      {action}
    </header>
  )
}
