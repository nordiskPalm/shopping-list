import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AUTO_CLOSE_MS, CHEERS, Celebration } from './celebration';

describe('Celebration', () => {
  afterEach(() => vi.useRealTimers());

  function create() {
    const fixture = TestBed.createComponent(Celebration);
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);
    fixture.detectChanges();
    return { fixture, closed, el: fixture.nativeElement as HTMLElement };
  }

  it('shows one of the cheers and confetti', () => {
    const { el } = create();
    const title = el.querySelector('h2')?.textContent;
    expect(CHEERS.map((c) => c.title)).toContain(title);
    expect(el.querySelectorAll('.piece').length).toBeGreaterThan(0);
  });

  it('closes when the button is clicked (only once)', () => {
    const { el, closed } = create();
    (el.querySelector('.yay') as HTMLButtonElement).click();
    (el.querySelector('.yay') as HTMLButtonElement).click();
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it('closes when the backdrop is clicked or Escape is pressed', () => {
    const a = create();
    (a.el.querySelector('.backdrop') as HTMLElement).click();
    expect(a.closed).toHaveBeenCalledTimes(1);

    const b = create();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(b.closed).toHaveBeenCalledTimes(1);
  });

  it('closes by itself after a few seconds', () => {
    vi.useFakeTimers();
    const { closed } = create();
    vi.advanceTimersByTime(AUTO_CLOSE_MS - 1);
    expect(closed).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(closed).toHaveBeenCalledTimes(1);
  });
});
