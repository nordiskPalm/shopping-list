import {
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  output,
  viewChild,
} from '@angular/core';

/** Cheers shown when the whole list is done. One is picked at random each time. */
export const CHEERS: { emoji: string; title: string; text: string }[] = [
  { emoji: '🎉', title: 'Shopping complete!', text: 'Everything is in the basket. Nice work!' },
  { emoji: '🏆', title: 'Shopping champion!', text: 'Not a single item forgotten.' },
  { emoji: '🛒', title: 'Basket full!', text: 'Time to head to the checkout.' },
  { emoji: '🥳', title: 'You did it!', text: 'The whole list – done and dusted.' },
  { emoji: '⭐', title: 'Superstar shopper!', text: 'That was quick. Treat yourself!' },
];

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

  protected readonly cheer = CHEERS[Math.floor(Math.random() * CHEERS.length)];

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
