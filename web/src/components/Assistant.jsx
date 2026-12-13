import { useState } from 'react'
import { api } from '../api/client'
import Icon from './Icon'
import SidePanel from './SidePanel'
import { Button } from './ui'

const EXEMPLES = ['Qu’est-ce qui expire aujourd’hui ?', 'Quel produit on jette le plus ?', 'Comment déclarer une perte ?']

/** Chat panel: each question goes to /api/assistant (Gemini, read-only); answers stay until the page is reloaded. */
export default function Assistant() {
  const [ouvert, setOuvert] = useState(false)
  const [messages, setMessages] = useState([]) // { de: 'moi' | 'assistant' | 'erreur', texte }
  const [question, setQuestion] = useState('')
  const [envoi, setEnvoi] = useState(false)

  async function demander(texte) {
    if (!texte.trim() || envoi) return
    setMessages((m) => [...m, { de: 'moi', texte }])
    setQuestion('')
    setEnvoi(true)
    try {
      const { reponse } = await api('/assistant', { method: 'POST', body: { message: texte } })
      setMessages((m) => [...m, { de: 'assistant', texte: reponse }])
    } catch (e) {
      setMessages((m) => [...m, { de: 'erreur', texte: e.message }])
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <>
      <button onClick={() => setOuvert(true)}
        className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 font-medium text-encre transition-colors duration-150 hover:bg-inox">
        <Icon name="assistant" /> Assistant
      </button>

      <SidePanel open={ouvert} title="Assistant" onClose={() => setOuvert(false)}>
        <form onSubmit={(e) => { e.preventDefault(); demander(question) }} className="flex flex-col gap-4">
          <p className="text-acier">Posez une question sur la cuisine en ce moment ou sur l’utilisation de FreshTrack. L’assistant lit les données, il ne modifie rien.</p>

          {messages.length === 0 && (
            <div className="flex flex-wrap gap-2">
              {EXEMPLES.map((ex) => (
                <button key={ex} type="button" onClick={() => demander(ex)}
                  className="min-h-11 rounded-md border border-trait px-3 text-left hover:border-acier">{ex}</button>
              ))}
            </div>
          )}

          <ul aria-live="polite" className="flex flex-col gap-3">
            {messages.map((m, i) => (
              <li key={i} className={`max-w-[90%] rounded-[10px] px-4 py-2 ${
                m.de === 'moi' ? 'self-end bg-froid text-white'
                  : m.de === 'erreur' ? 'border border-expire/30 bg-expire-fond text-expire' : 'bg-inox'}`}>
                {m.de === 'erreur' && <Icon name="alerte" className="mr-1.5 inline size-4" />}
                {m.texte}
              </li>
            ))}
            {envoi && <li className="text-acier">L’assistant réfléchit…</li>}
          </ul>

          <div className="flex gap-2">
            <label htmlFor="question" className="sr-only">Votre question</label>
            <input id="question" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={500}
              placeholder="Votre question" autoComplete="off"
              className="min-h-11 min-w-0 flex-1 rounded-md border border-trait bg-plan px-3 focus:border-froid focus:outline-none focus:ring-2 focus:ring-froid/30" />
            <Button type="submit" loading={envoi} disabled={!question.trim()}>Envoyer</Button>
          </div>
        </form>
      </SidePanel>
    </>
  )
}
