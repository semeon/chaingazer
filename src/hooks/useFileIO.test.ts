import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readJsonFile, downloadJson } from './useFileIO';

describe('readJsonFile', () => {
  it('parses valid JSON from a File', async () => {
    const data = { hello: 'world' };
    const file = new File([JSON.stringify(data)], 'test.json', { type: 'application/json' });

    const result = await readJsonFile(file);
    expect(result).toEqual(data);
  });

  it('rejects on invalid JSON', async () => {
    const file = new File(['not valid json{{{'], 'bad.json', { type: 'application/json' });

    await expect(readJsonFile(file)).rejects.toThrow('Failed to parse JSON file');
  });
});

describe('downloadJson', () => {
  let appendChildSpy: ReturnType<typeof vi.spyOn>;
  let removeChildSpy: ReturnType<typeof vi.spyOn>;
  let createElementSpy: ReturnType<typeof vi.spyOn>;
  let revokeObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let clickSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    clickSpy = vi.fn();
    const fakeLink = {
      href: '',
      download: '',
      click: clickSpy,
    };

    createElementSpy = vi.spyOn(document, 'createElement').mockReturnValue(fakeLink as unknown as HTMLElement);
    appendChildSpy = vi.spyOn(document.body, 'appendChild').mockImplementation((node) => node);
    removeChildSpy = vi.spyOn(document.body, 'removeChild').mockImplementation((node) => node);
    revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });

  it('creates a link element and clicks it', () => {
    vi.useFakeTimers();
    const entries = [{ address: '0x1234', label: 'Test', type: 'hex' as const, order: 0, added_at: '2024-01-01' }];
    downloadJson(entries, 'test-export.json');

    expect(createElementSpy).toHaveBeenCalledWith('a');
    expect(appendChildSpy).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();
    expect(removeChildSpy).toHaveBeenCalled();

    // revokeObjectURL is called after a delay
    expect(revokeObjectURLSpy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(revokeObjectURLSpy).toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('uses provided filename', () => {
    const entries = [{ address: '0x1234', label: 'Test', type: 'hex' as const, order: 0, added_at: '2024-01-01' }];

    const fakeLink: Record<string, unknown> = { href: '', download: '', click: vi.fn() };
    createElementSpy.mockReturnValue(fakeLink as unknown as HTMLElement);

    downloadJson(entries, 'my-file.json');
    expect(fakeLink.download).toBe('my-file.json');
  });
});
