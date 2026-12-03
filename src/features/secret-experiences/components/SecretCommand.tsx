import type { FormEvent, RefObject } from "react"

type Props = {
  isOpen: boolean
  command: string
  message: string
  inputRef: RefObject<HTMLInputElement | null>
  setCommand: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
}

export function SecretCommand({
  isOpen,
  command,
  message,
  inputRef,
  setCommand,
  onSubmit,
  onClose,
}: Props) {
  if (!isOpen) return null

  return (
    <form className="secret-command" onSubmit={onSubmit} aria-label="Escribe un hechizo secreto">
      <label className="sr-only" htmlFor="secret-command-input">Hechizo</label>
      <input
        ref={inputRef}
        id="secret-command-input"
        aria-label="Hechizo"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        placeholder="Escribe un hechizo"
        value={command}
        onChange={(event) => setCommand(event.target.value)}
      />
      <button type="submit">Invocar</button>
      <button type="button" className="secret-command-dismiss" onClick={onClose} aria-label="Cerrar campo del hechizo">
        ×
      </button>
      <span className="secret-command-message" aria-live="polite">{message}</span>
    </form>
  )
}
