import { useState } from "react"
import type { FormEvent } from "react"
import {
  DECORATION_CATALOG,
  DEFAULT_DECORATIONS,
  type DecorationId,
} from "../../ascii-garden/decorativeElements"
import {
  BASE_COMPOSITIONS,
  DEFAULT_CUSTOM_PALETTE,
  validateCustomSpell,
  type CustomAnimation,
  type CustomSpellDefinition,
} from "../types/customSpell"
import "./custom-spell-workshop.css"

type Props = {
  spells: readonly CustomSpellDefinition[]
  onSave(spell: CustomSpellDefinition, previousId: string | null): string | null
  onDelete(id: string): string | null
  onClose(): void
}

type SpellDraft = Omit<CustomSpellDefinition, "id">

const EMPTY_DRAFT: SpellDraft = {
  name: "",
  keyword: "",
  description: "",
  composition: "carnation-garden",
  palette: { ...DEFAULT_CUSTOM_PALETTE },
  decorations: [...DEFAULT_DECORATIONS],
  animation: "bloom",
  speed: 1,
  duration: 6000,
  effects: true,
  transition: "portal",
  technology: "Three.js + GSAP",
}

const compositionLabels: Record<string, string> = {
  "carnation-garden": "Jardín de claveles",
  "starry-night": "Noche estrellada",
  "moonlit-garden": "Jardín lunar",
  "wildflower-meadow": "Pradera silvestre",
  "cherry-blossom": "Cerezo en flor",
  "rose-garden": "Jardín de rosas",
  moonflower: "Flor de luna",
  forest: "Fogata en el bosque",
}

const animationLabels: Record<CustomAnimation, string> = {
  bloom: "Floración",
  starlight: "Luz estelar",
  petals: "Pétalos al viento",
  glow: "Resplandor suave",
}

function draftFromSpell(spell: CustomSpellDefinition): SpellDraft {
  const { id: _id, ...draft } = spell
  return { ...draft, palette: { ...spell.palette }, decorations: [...spell.decorations] }
}

export function CustomSpellWorkshop({ spells, onSave, onDelete, onClose }: Props) {
  const [draft, setDraft] = useState<SpellDraft>({ ...EMPTY_DRAFT, palette: { ...EMPTY_DRAFT.palette } })
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState("")

  const setField = <K extends keyof SpellDraft>(key: K, value: SpellDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  const setColor = (key: keyof SpellDraft["palette"], value: string) => {
    setDraft((current) => ({ ...current, palette: { ...current.palette, [key]: value } }))
  }

  const toggleDecoration = (id: DecorationId, checked: boolean) => {
    setDraft((current) => ({
      ...current,
      decorations: checked
        ? [...new Set([...current.decorations, id])]
        : current.decorations.filter((item) => item !== id),
    }))
  }

  const reset = () => {
    setDraft({ ...EMPTY_DRAFT, palette: { ...EMPTY_DRAFT.palette } })
    setEditingId(null)
    setError("")
  }

  const edit = (spell: CustomSpellDefinition) => {
    setDraft(draftFromSpell(spell))
    setEditingId(spell.id)
    setError("")
  }

  const duplicate = (spell: CustomSpellDefinition) => {
    const root = spell.keyword.slice(0, 17)
    let suffix = 1
    let keyword = `${root}-copy`
    const occupied = new Set(spells.map((item) => item.keyword.toLowerCase()))
    while (occupied.has(keyword.toLowerCase()) && suffix < 100) {
      keyword = `${root}-copy-${suffix}`
      suffix += 1
    }
    setDraft({ ...draftFromSpell(spell), name: `${spell.name} copia`, keyword })
    setEditingId(null)
    setError("")
  }

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const keyword = draft.keyword.trim().toLowerCase()
    const spell: CustomSpellDefinition = {
      ...draft,
      id: keyword,
      name: draft.name.trim(),
      keyword,
      description: draft.description.trim(),
    }
    if (!validateCustomSpell(spell)) {
      setError("Revisa el nombre, la palabra, la descripción, los colores y los ajustes.")
      return
    }
    const result = onSave(spell, editingId)
    if (result) {
      setError(result)
      return
    }
    reset()
    setError("Hechizo guardado en este dispositivo.")
  }

  const remove = (spell: CustomSpellDefinition) => {
    const result = onDelete(spell.id)
    if (result) setError(result)
    else if (editingId === spell.id) reset()
  }

  return (
    <section className="spell-workshop" role="dialog" aria-modal="true" aria-labelledby="workshop-title">
      <header className="workshop-header">
        <div>
          <p>TU GRIMORIO PERSONAL</p>
          <h2 id="workshop-title">Crear un hechizo</h2>
        </div>
        <button type="button" className="workshop-close" onClick={onClose} aria-label="Cerrar creador de hechizos">×</button>
      </header>
      <div className="workshop-layout">
        <aside className="workshop-library" aria-label="Hechizos guardados">
          <div className="workshop-library-heading">
            <h3>Hechizos guardados</h3>
            <button type="button" onClick={reset}>Nuevo</button>
          </div>
          {spells.length === 0 ? (
            <p className="workshop-empty">Aquí aparecerán tus hechizos guardados.</p>
          ) : (
            <ul>
              {spells.map((spell) => (
                <li key={spell.id} className={editingId === spell.id ? "is-editing" : ""}>
                  <div className="saved-spell-copy">
                    <strong>{spell.name}</strong>
                    <span>{spell.keyword}</span>
                  </div>
                  <div className="saved-spell-actions">
                    <button type="button" onClick={() => edit(spell)} aria-label={`Editar ${spell.name}`}>Editar</button>
                    <button type="button" onClick={() => duplicate(spell)} aria-label={`Duplicar ${spell.name}`}>Copiar</button>
                    <button type="button" onClick={() => remove(spell)} aria-label={`Eliminar ${spell.name}`}>×</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
        <form className="spell-workshop-form" onSubmit={save}>
          <div className="workshop-fields">
            <label>
              <span>Nombre</span>
              <input required maxLength={48} value={draft.name} onChange={(event) => setField("name", event.target.value)} />
            </label>
            <label>
              <span>Palabra de activación</span>
              <input
                required
                maxLength={24}
                pattern="[A-Za-z0-9-]{2,24}"
                title="Usa entre 2 y 24 letras, números o guiones."
                value={draft.keyword}
                onChange={(event) => setField("keyword", event.target.value)}
              />
            </label>
            <label className="workshop-wide">
              <span>Descripción</span>
              <input maxLength={180} value={draft.description} onChange={(event) => setField("description", event.target.value)} />
            </label>
            <label>
              <span>Composición del jardín</span>
              <select value={draft.composition} onChange={(event) => setField("composition", event.target.value as CustomSpellDefinition["composition"])}>
                {BASE_COMPOSITIONS.map((composition) => (
                  <option key={composition} value={composition}>{compositionLabels[composition]}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Animación</span>
              <select value={draft.animation} onChange={(event) => setField("animation", event.target.value as CustomAnimation)}>
                {Object.entries(animationLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <label>
              <span>Transición</span>
              <select value={draft.transition} onChange={(event) => setField("transition", event.target.value as CustomSpellDefinition["transition"])}>
                <option value="portal">Portal</option>
                <option value="fade">Desvanecer</option>
                <option value="bloom">Floración</option>
              </select>
            </label>
            <label>
              <span>Velocidad · {draft.speed.toFixed(1)}×</span>
              <input type="range" min="0.5" max="1.8" step="0.1" value={draft.speed} onChange={(event) => setField("speed", Number(event.target.value))} />
            </label>
            <label>
              <span>Duración · {(draft.duration / 1000).toFixed(1)} s</span>
              <input type="range" min="2500" max="15000" step="500" value={draft.duration} onChange={(event) => setField("duration", Number(event.target.value))} />
            </label>
          </div>
          <fieldset className="workshop-colors">
            <legend>Paleta de colores</legend>
            {([
              ["background", "Fondo"],
              ["flower", "Pétalos"],
              ["leaves", "Hojas"],
              ["glow", "Luz"],
            ] as const).map(([key, label]) => (
              <label key={key}>
                <input type="color" value={draft.palette[key]} onChange={(event) => setColor(key, event.target.value)} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
          <fieldset className="workshop-decorations">
            <legend>Elementos del jardín</legend>
            {(["flora", "nature", "ambience"] as const).map((group) => (
              <div className="decoration-group" key={group}>
                <h4>{group === "flora" ? "Flora" : group === "nature" ? "Naturaleza" : "Ambiente"}</h4>
                <div>
                  {DECORATION_CATALOG.filter((item) => item.group === group).map((item) => (
                    <label key={item.id}>
                      <input
                        type="checkbox"
                        checked={draft.decorations.includes(item.id)}
                        onChange={(event) => toggleDecoration(item.id, event.target.checked)}
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </fieldset>
          <label className="workshop-effects">
            <input type="checkbox" checked={draft.effects} onChange={(event) => setField("effects", event.target.checked)} />
            <span>Partículas ambientales</span>
          </label>
          <p className="workshop-message" role="status">{error}</p>
          <footer className="workshop-footer">
            <span>Solo efectos predefinidos · sin código personalizado</span>
            <button className="workshop-save" type="submit">{editingId ? "Guardar cambios" : "Guardar hechizo"}</button>
          </footer>
        </form>
      </div>
    </section>
  )
}
