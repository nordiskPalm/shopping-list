import {
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  computed,
  inject,
  output,
  viewChild,
} from '@angular/core';
import { I18nService } from './i18n';

const CONFETTI_COLOURS = ['#7c5cff', '#ff5c8a', '#ffb547', '#34d399', '#38bdf8', '#f472b6'];
const CONFETTI_COUNT = 90;
/** The celebration closes by itself after this many milliseconds. */
export const AUTO_CLOSE_MS = 6000;

interface ConfettiPiece {
  left: number; // % from the left edge
  delay: number; // seconds
  duration: number; // seconds
  drift: number; // px sideways while falling
  spin: number; // degrees of rotation while falling
  colour: string;
  round: boolean;
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * A full-screen "well done" overlay with falling confetti.
 * Closes when the button is clicked, the backdrop is clicked, Escape is pressed,
 * or automatically after a few seconds.
 */
@Component({
  selector: 'app-celebration',
  templateUrl: './celebration.html',
  styleUrl: './celebration.css',
  host: { '(document:keydown.escape)': 'close()' },
})
export class Celebration implements OnDestroy {
  readonly closed = output<void>();

  protected readonly t = inject(I18nService).t;

  /** A random cheer, chosen once; shown in the selected language (texts are in `i18n.ts`). */
  private readonly cheerIndex = Math.floor(Math.random() * this.t().cheers.length);
  protected readonly cheer = computed(() => this.t().cheers[this.cheerIndex]);

  protected readonly confetti: ConfettiPiece[] = Array.from({ length: CONFETTI_COUNT }, () => ({
    left: randomBetween(0, 100),
    delay: randomBetween(0, 0.8),
    duration: randomBetween(2.4, 4.2),
    drift: randomBetween(-120, 120),
    spin: randomBetween(360, 1080) * (Math.random() < 0.5 ? -1 : 1),
    colour: CONFETTI_COLOURS[Math.floor(Math.random() * CONFETTI_COLOURS.length)],
    round: Math.random() < 0.3,
  }));

  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');
  private readonly timer = setTimeout(() => this.close(), AUTO_CLOSE_MS);
  private isClosed = false;

  constructor() {
    // Move keyboard focus to the button so Enter/Space closes it right away.
    afterNextRender(() => this.closeButton()?.nativeElement.focus());
  }

  close(): void {
    if (this.isClosed) return;
    this.isClosed = true;
    clearTimeout(this.timer);
    this.closed.emit();
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
  }
}
