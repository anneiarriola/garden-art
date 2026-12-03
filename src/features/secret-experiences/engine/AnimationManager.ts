import { gsap } from "gsap"

export class AnimationManager {
  private readonly timelines = new Set<GSAPTimeline>()

  timeline() {
    const timeline = gsap.timeline()
    this.timelines.add(timeline)
    timeline.eventCallback("onComplete", () => this.timelines.delete(timeline))
    return timeline
  }

  dispose() {
    for (const timeline of this.timelines) timeline.kill()
    this.timelines.clear()
  }
}
