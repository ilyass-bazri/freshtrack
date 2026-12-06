import { useEffect, useState } from 'react'
import { api } from '../../api/client'
import ConfirmDialog from '../../components/ConfirmDialog'
import SidePanel from '../../components/SidePanel'
import { useToast } from '../../components/Toast'
import { Button, EmptyState, ErrorState, Field, IconButton, LoadingRows, PageHeader } from '../../components/ui'
import { useList } from '../../hooks/useList'

/** Select whose options come either from the config or from another endpoint. */
function SelectField({ field, ...props }) {
  const source = useList(field.optionsFrom?.endpoint ?? null)
  const options = field.options
    ?? source.data.filter(field.optionsFrom.filter ?? (() => true)).map(field.optionsFrom.toOption)
  return (
    <Field as="select" {...props}>
      <option value="">{source.loading && field.optionsFrom ? 'Chargement…' : 'Choisir…'}</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </Field>
  )
}

/** Radio group drawn as large buttons: one tap instead of opening a dropdown. */
function ChoixField({ label, name, error, required, value, onChange, options }) {
  return (
    <fieldset aria-describedby={error ? `${name}-erreur` : undefined}>
      <legend className="mb-1.5 font-semibold">{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        {options.map((o) => (
          <label key={o.value} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-md border bg-plan px-3 py-2 text-center font-medium transition-colors duration-150 has-checked:border-froid has-checked:bg-froid has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-froid/40 ${error ? 'border-expire' : 'border-trait hover:border-acier'}`}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={onChange} required={required} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
      {error && <p id={`${name}-erreur`} className="mt-1.5 text-[13px] text-expire">{error}</p>}
    </fieldset>
  )
}

/** Form values for a row being edited, or defaults (query-string prefill, then field default) for a new one. */
function valeursInitiales(fields, row, initialValues) {
  return Object.fromEntries(fields.map((f) => [f.name,
    row ? (f.fromRow ? f.fromRow(row) : row[f.name] ?? '') : initialValues[f.name] ?? f.defaultValue?.() ?? '',
  ]))
}

/**
 * Generic list + add/edit panel + delete confirmation for one API resource (TP12 "CrudResource", generalised).
 * Pages describe their columns, fields, labels and permissions; this component does the HTTP work.
 * With `paginated`, filtering, search and paging happen on the server (?filtre=&q=&page=).
 */
export default function CrudPage({
  title, intro, endpoint, columns, fields, labels, can, rowActions, filters, initialFilter, autoOpen, initialValues = {},
  paginated, searchLabel, createdAction,
}) {
  const [filtre, setFiltre] = useState(initialFilter ?? filters?.[0]?.key)
  const [saisie, setSaisie] = useState('')
  const [recherche, setRecherche] = useState('')
  const [page, setPage] = useState(1)
  const query = new URLSearchParams({ ...(filtre && { filtre }), ...(recherche && { q: recherche }), page })
  const { data, meta, compteurs, loading, error, reload } = useList(paginated ? `${endpoint}?${query}` : endpoint)
  const toast = useToast()
  // A link like /lots?nouveau=1 (autoOpen) opens the add panel on arrival.
  const [panel, setPanel] = useState(autoOpen ? {} : null) // null | { row?: object }
  const [values, setValues] = useState(() => (autoOpen ? valeursInitiales(fields, null, initialValues) : {}))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Search runs 300 ms after the last keystroke and goes back to page 1.
  useEffect(() => {
    const t = setTimeout(() => { setRecherche(saisie.trim()); setPage(1) }, 300)
    return () => clearTimeout(t)
  }, [saisie])

  const editing = !!panel?.row
  const visibleFields = fields.filter((f) => !(editing && f.createOnly))

  // prefill: values for a new row (e.g. "Refaire" copies a batch); ignored when editing.
  function ouvrir(row, prefill = {}) {
    setErrors({})
    setFormError(null)
    setValues({ ...valeursInitiales(fields, row, initialValues), ...(!row && prefill) })
    setPanel({ row })
  }

  async function enregistrer(e) {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError(null)
    const body = Object.fromEntries(visibleFields.map((f) => [f.name, f.toApi ? f.toApi(values[f.name]) : values[f.name]]))
    try {
      const res = await api(editing ? `${endpoint}/${panel.row.id}` : endpoint, { method: editing ? 'PUT' : 'POST', body })
      toast(editing ? labels.modifie : labels.ajoute, 'succes', !editing && createdAction ? createdAction(res.data) : null)
      setPanel(null)
      reload()
    } catch (err) {
      setErrors(Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v[0]])))
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function supprimer() {
    setDeleting(true)
    try {
      await api(`${endpoint}/${toDelete.id}`, { method: 'DELETE' })
      toast(labels.supprime)
      if (paginated && data.length === 1 && page > 1) setPage((p) => p - 1) // the page just emptied
      else reload()
    } catch (err) {
      toast(err.message, 'erreur')
    } finally {
      setDeleting(false)
      setToDelete(null)
    }
  }

  const avecActions = can.edit || can.delete || rowActions

  return (
    <>
      <PageHeader title={title} action={can.create && <Button icon="plus" onClick={() => ouvrir()}>{labels.nouveau}</Button>}>
        {intro}
      </PageHeader>

      {paginated && (
        <div className="mb-4 max-w-sm">
          <label htmlFor="recherche" className="sr-only">{searchLabel}</label>
          <input id="recherche" type="search" value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder={searchLabel}
            className="min-h-11 w-full rounded-md border border-trait bg-plan px-3 placeholder:text-acier focus:border-froid focus:outline-none focus:ring-2 focus:ring-froid/30" />
        </div>
      )}

      {filters && compteurs && !error && (
        <div role="group" aria-label="Filtrer" className="mb-4 flex flex-wrap gap-2">
          {filters.map((f) => (
            <button key={f.key} type="button" aria-pressed={filtre === f.key} onClick={() => { setFiltre(f.key); setPage(1) }}
              className={`min-h-11 rounded-full border px-4 font-medium transition-colors duration-150 ${
                filtre === f.key ? 'border-froid bg-froid text-white' : 'border-trait bg-plan hover:border-acier'}`}>
              {f.label} <span className="ml-1 opacity-75">{compteurs[f.key]}</span>
            </button>
          ))}
        </div>
      )}

      {loading ? <LoadingRows /> : error ? <ErrorState message={error} onRetry={reload} /> : data.length === 0 ? (
        recherche ? <EmptyState title={`Aucun résultat pour « ${recherche} ».`}>Vérifiez l’orthographe ou effacez la recherche.</EmptyState>
          : <EmptyState title={labels.vide}>{can.create && labels.videAide}</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-[10px] border border-trait bg-plan">
          <table className="w-full min-w-[640px] text-left">
            <thead className="border-b border-trait text-[13px] text-acier">
              <tr>
                {columns.map((c) => <th key={c.key} scope="col" className="px-4 py-3 font-semibold">{c.label}</th>)}
                {avecActions && <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.id} className="border-b border-trait/70 last:border-0 hover:bg-inox/50">
                  {columns.map((c) => <td key={c.key} className={`px-4 py-2 ${c.wrap ? '' : 'whitespace-nowrap'} ${c.className ?? ''}`}>{c.render ? c.render(row) : row[c.key]}</td>)}
                  {avecActions && (
                    <td className="px-2 py-1">
                      <div className="flex items-center justify-end gap-1">
                        {rowActions?.(row, reload, (prefill) => ouvrir(null, prefill))}
                        {can.edit && <IconButton icon="modifier" label={`Modifier ${row[columns[0].key]}`} onClick={() => ouvrir(row)} />}
                        {can.delete && <IconButton icon="supprimer" label={`Supprimer ${row[columns[0].key]}`} tone="text-acier hover:text-expire" onClick={() => setToDelete(row)} />}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {paginated && meta && meta.last_page > 1 && !error && (
        <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-acier tabular-nums" aria-live="polite">Page {meta.current_page} sur {meta.last_page} ({meta.total} résultats)</p>
          <div className="flex gap-2">
            <Button variant="secondaire" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Précédent</Button>
            <Button variant="secondaire" disabled={page >= meta.last_page} onClick={() => setPage((p) => p + 1)}>Suivant</Button>
          </div>
        </nav>
      )}

      <SidePanel open={!!panel} title={editing ? labels.modifier : labels.nouveau} onClose={() => setPanel(null)}>
        <form onSubmit={enregistrer} className="flex flex-col gap-4">
          {formError && <ErrorState message={formError} />}
          {visibleFields.map((f) => {
            const props = {
              label: f.label, name: f.name, hint: f.hint, error: errors[f.name], required: f.required !== false,
              value: values[f.name] ?? '', onChange: (e) => setValues((v) => ({ ...v, [f.name]: e.target.value })),
            }
            if (f.type === 'select') return <SelectField key={f.name} field={f} {...props} />
            if (f.type === 'choix') return <ChoixField key={f.name} options={f.options} {...props} />
            if (f.type === 'textarea') return <Field key={f.name} as="textarea" rows={3} {...props} />
            return <Field key={f.name} type={f.type ?? 'text'} step={f.step} min={f.min} max={f.max} {...props} />
          })}
          <div className="mt-2 flex gap-2">
            <Button type="submit" loading={saving}>{editing ? 'Enregistrer' : labels.ajouter}</Button>
            <Button type="button" variant="secondaire" onClick={() => setPanel(null)}>Annuler</Button>
          </div>
        </form>
      </SidePanel>

      <ConfirmDialog open={!!toDelete} title={labels.supprimer} confirmLabel="Supprimer" loading={deleting}
        onConfirm={supprimer} onCancel={() => setToDelete(null)}>
        {toDelete && <>« {toDelete[columns[0].key]} » sera retiré de la liste. Cette action est définitive.</>}
      </ConfirmDialog>
    </>
  )
}
