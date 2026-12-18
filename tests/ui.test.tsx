/**
 * Click-through of the real app screens with touch-type pointer events.
 * jsdom has no layout, so this checks behaviour, not how things look.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import App from '../src/App';
import { deleteEverything, getDoc, listProjects } from '../src/storage/db';

function tap(el: Element) {
  fireEvent.pointerDown(el, { pointerId: 3, pointerType: 'touch', clientX: 10, clientY: 10, isPrimary: true });
  fireEvent.pointerUp(el, { pointerId: 3, pointerType: 'touch', clientX: 10, clientY: 10, isPrimary: true });
  fireEvent.click(el);
}

const wait = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));

beforeEach(async () => {
  await deleteEverything();
});
afterEach(() => cleanup());

describe('app click-through', () => {
  it('home → football poster → stickers, text, undo → home → gallery → reopen → clear', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /New creation/ }));
    fireEvent.click(screen.getByRole('button', { name: /Football poster/ }));
    fireEvent.click(screen.getByRole('button', { name: /Poster/ }));

    // The editor opens with the football stickers showing.
    const ball = await screen.findByRole('button', { name: 'Add Football' }, { timeout: 5000 });
    await waitFor(() => expect(document.querySelector('.artboard canvas')).toBeTruthy());
    // Nothing covers the canvas when no dialog is open.
    expect(document.querySelector('.dialog-backdrop, .drag-ghost')).toBeNull();

    // Tap two stickers (a quick finger tap adds at the middle).
    tap(ball);
    tap(screen.getByRole('button', { name: 'Add Red helmet' }));
    await wait(50);

    // Selection tools appear for the new sticker.
    expect(await screen.findByRole('button', { name: /Delete/ })).toBeTruthy();

    // Add the title.
    fireEvent.click(screen.getByRole('button', { name: /^Text$/ }));
    const box = screen.getByPlaceholderText('SUPER BOWL 60');
    fireEvent.change(box, { target: { value: 'SUPER BOWL 60' } });
    fireEvent.click(screen.getByRole('button', { name: /^Add/ }));
    await wait(20);

    // Undo removes the title, redo puts it back.
    const undo = screen.getByRole('button', { name: 'Undo' }) as HTMLButtonElement;
    expect(undo.disabled).toBe(false);
    fireEvent.click(undo);
    await wait(150);
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }));
    await wait(150);

    // Zoom in and back to fit.
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByRole('button', { name: 'Look around' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fit to screen' }));

    // Home saves the art.
    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    await screen.findByRole('button', { name: /My art gallery/ });
    const [meta] = await listProjects();
    expect(meta.name).toBe('My Art 1');
    expect(meta.width).toBe(1200);
    expect(meta.thumb.startsWith('data:image/jpeg')).toBe(true);
    const doc = (await getDoc(meta.id))!;
    const objs = doc.fabric.objects as { kidKind?: string; text?: string }[];
    expect(objs.map((o) => o.kidKind)).toEqual(['sticker', 'sticker', 'text']);
    expect(objs[2].text).toBe('SUPER BOWL 60');
    expect(doc.fabric.backgroundImage).toBeTruthy();

    // "Keep going" is offered on Home.
    expect(screen.getByRole('button', { name: /Keep going/ })).toBeTruthy();

    // Gallery lists it; reopen it.
    fireEvent.click(screen.getByRole('button', { name: /My art gallery/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Open My Art 1' }));
    await screen.findByRole('button', { name: 'Undo' });
    await waitFor(() => expect(document.querySelector('.artboard canvas')).toBeTruthy());
    await wait(100);

    // Clear asks first; "Keep it" changes nothing, "Clear" empties it.
    fireEvent.click(screen.getByRole('button', { name: 'More' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear everything' }));
    expect(screen.getByRole('dialog', { name: /Clear the whole picture/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'More' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear everything' }));
    fireEvent.click(screen.getByRole('button', { name: /^Clear$/ }));
    await wait(50);
    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    await screen.findByRole('button', { name: /My art gallery/ });
    expect(((await getDoc(meta.id))!.fabric.objects as unknown[]).length).toBe(0);
  }, 30000);

  it('gallery: rename, copy, delete with confirm, export makes a picture', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /New creation/ }));
    fireEvent.click(screen.getByRole('button', { name: /Blank canvas/ }));
    fireEvent.click(screen.getByRole('button', { name: /Square/ }));
    await screen.findByRole('button', { name: 'Undo' }, { timeout: 5000 });
    await wait(100);
    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    fireEvent.click(await screen.findByRole('button', { name: /My art gallery/ }));

    fireEvent.click(await screen.findByRole('button', { name: 'Rename My Art 1' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Big Game' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save name' }));
    await screen.findByRole('button', { name: 'Open Big Game' });

    fireEvent.click(screen.getByRole('button', { name: 'Copy Big Game' }));
    await waitFor(async () => expect((await listProjects()).length).toBe(2));

    fireEvent.click(screen.getByRole('button', { name: 'Save Big Game as a picture' }));
    const ready = await screen.findByRole('dialog', { name: 'Your picture is ready' }, { timeout: 5000 });
    expect(ready.querySelector('img')!.getAttribute('src')!.startsWith('data:image/png')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    fireEvent.click(screen.getByRole('button', { name: 'Delete Big Game' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    expect((await listProjects()).length).toBe(2);
    fireEvent.click(screen.getByRole('button', { name: 'Delete Big Game' }));
    fireEvent.click(screen.getByRole('button', { name: /^Delete$/ }));
    await waitFor(async () => expect((await listProjects()).length).toBe(1));
  }, 30000);

  it('grown-ups area is behind a sum and has no outside links', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Grown-ups/ }));
    const q = await screen.findByText(/What is \d+ × \d+/);
    const [, a, b] = q.textContent!.match(/(\d+) × (\d+)/)!;
    fireEvent.change(screen.getByRole('textbox', { name: 'Answer' }), { target: { value: String(+a * +b) } });
    fireEvent.click(screen.getByRole('button', { name: 'Enter' }));
    expect(await screen.findByText(/Custom canvas size/)).toBeTruthy();
    expect(document.querySelectorAll('a[href^="http"]').length).toBe(0);
  });
});

describe('static checks', () => {
  const css = readFileSync('src/styles.css', 'utf8');
  it('toast never blocks taps, and panning turns off canvas taps', () => {
    expect(css).toMatch(/\.toast \{[^}]*pointer-events: none/);
    expect(css).toMatch(/\.is-panning \.canvas-container \{[^}]*pointer-events: none/);
    expect(css).toMatch(/\.drag-ghost \{[^}]*pointer-events: none/);
  });
  it('has layouts for iPad landscape, iPad portrait, iPhone portrait and iPhone landscape', () => {
    expect(css).toMatch(/@media \(orientation: portrait\) and \(min-width: 600px\)/);
    expect(css).toMatch(/@media \(max-width: 599px\) and \(orientation: portrait\)/);
    expect(css).toMatch(/@media \(max-height: 500px\) and \(orientation: landscape\)/);
  });
  it('no tracking, ads or outside requests in the app code', () => {
    const { execSync } = require('node:child_process');
    const hits = execSync("grep -rniE 'https?://|analytics|gtag|fetch\\(' src || true").toString();
    const bad = hits
      .split('\n')
      .filter(Boolean)
      .filter((l: string) => !/www\.w3\.org\/(2000\/svg|1999\/xlink)/.test(l));
    expect(bad).toEqual([]);
  });
});
