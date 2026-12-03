import { useCallback, useEffect, useRef, useState } from "react"
import type { FormEvent } from "react"
import { ExperienceManager } from "../services/ExperienceManager"
import { SpellDetector } from "../services/SpellDetector"
import { SpellEventBus } from "../services/SpellEventBus"
import type { SpellId } from "../types/spell"

export function useSecretCommands(
  detector: SpellDetector,
  manager: ExperienceManager,
  events: SpellEventBus,
) {
  const [isOpen, setIsOpen] = useState(false)
  const [command, setCommand] = useState("")
  const [message, setMessage] = useState("")
  const [activeSpell, setActiveSpell] = useState<SpellId | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const closeExperience = useCallback(() => {
    manager.deactivate()
    setActiveSpell(null)
  }, [manager])

  useEffect(() => {
    if (!isOpen) return
    inputRef.current?.focus()
  }, [isOpen])

  useEffect(() => events.on("experience:ended", ({ id }) => {
    setActiveSpell((current) => current === id ? null : current)
  }), [events])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (activeSpell) {
          event.preventDefault()
          closeExperience()
        } else if (isOpen) {
          event.preventDefault()
          setIsOpen(false)
          setMessage("")
        }
        return
      }
      if (
        event.code === "KeyK" &&
        event.ctrlKey &&
        event.shiftKey &&
        !event.altKey &&
        !event.metaKey &&
        !activeSpell &&
        detector.canOpenFrom(event.target)
      ) {
        event.preventDefault()
        setMessage("")
        setIsOpen((current) => !current)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [activeSpell, closeExperience, detector, isOpen])

  const submitCommand = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const spell = detector.detect(command)
    if (!spell) {
      setMessage("El jardín no reconoce ese hechizo.")
      return
    }
    if (!manager.begin(spell)) {
      setMessage("Ya hay una experiencia en curso.")
      return
    }
    setCommand("")
    setMessage("")
    setIsOpen(false)
    setActiveSpell(spell)
  }

  const closeCommand = () => {
    setIsOpen(false)
    setCommand("")
    setMessage("")
  }

  return {
    isOpen,
    command,
    message,
    activeSpell,
    inputRef,
    closeExperience,
    closeCommand,
    setCommand,
    submitCommand,
  }
}
