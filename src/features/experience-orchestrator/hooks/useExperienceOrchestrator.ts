import { useEffect, useMemo, useSyncExternalStore } from "react"
import { gsap } from "gsap"
import type { ExperienceOrchestrator } from "../services/ExperienceOrchestrator"

export function useExperienceOrchestrator(
  orchestrator: ExperienceOrchestrator,
  reducedMotion: boolean,
  animationReady: boolean,
) {
  const state = useSyncExternalStore(
    orchestrator.machine.subscribe,
    orchestrator.machine.getSnapshot,
    orchestrator.machine.getSnapshot,
  )

  useEffect(() => {
    if (state.stage !== "SPELL_ANIMATION" || !animationReady) return
    const delay = reducedMotion
      ? 1_200
      : orchestrator.animationDuration(state.spellId)
    const completion = gsap.delayedCall(delay / 1000, () => {
      orchestrator.machine.dispatch({ type: "ANIMATION_COMPLETE" })
    })
    return () => {
      completion.kill()
    }
  }, [animationReady, orchestrator, reducedMotion, state])

  useEffect(() => {
    if (state.stage === "RETURNING") {
      const returnTimeline = gsap.timeline()
        .set(".spell-transition-curtain", { opacity: 0, scale: 1 })
        .to(".spell-transition-curtain", {
          opacity: 1,
          scale: 1.08,
          duration: reducedMotion ? 0.1 : 0.55,
          ease: "power2.inOut",
        })
      return () => {
        returnTimeline.kill()
      }
    }
    if (state.stage !== "SPELL_TRANSITION") return
    const transitionType = orchestrator.transitionFor(state.spellId)
    const scale = transitionType === "fade" ? 1 : transitionType === "bloom" ? 1.28 : 1.08
    const sequence = gsap.timeline()
      .to(".spell-transition-curtain", {
        opacity: 1,
        scale,
        duration: reducedMotion ? 0.15 : 0.65,
        ease: "power2.inOut",
      })
      .to(".spell-transition-curtain", {
        opacity: 0,
        scale: transitionType === "bloom" ? 1.65 : 1.18,
        duration: reducedMotion ? 0.2 : 0.9,
        ease: "power2.out",
        onComplete: () => orchestrator.machine.dispatch({ type: "TRANSITION_COMPLETE" }),
      })
    return () => {
      sequence.kill()
    }
  }, [orchestrator, reducedMotion, state])

  const submit = useMemo(
    () => (command: string) => orchestrator.submit(command),
    [orchestrator],
  )

  return { state, submit }
}
