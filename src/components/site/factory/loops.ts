// The painted pictures move once they are near the screen. Until then, and for visitors who prefer less motion, they stay still.

/** Loads and plays a loop while `stage` is near the screen, and marks the stage as moving once it runs. */
export function playNear(stage: HTMLElement, video: HTMLVideoElement): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  video.addEventListener('playing', () => stage.setAttribute('data-moving', ''));
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return video.pause();
    if (!video.src) video.src = video.dataset.src ?? '';
    video.play().catch(() => undefined);
  }, { rootMargin: '20%' }).observe(stage);
}
