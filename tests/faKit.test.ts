import { afterEach, describe, expect, it, vi } from 'vitest';
import { faKit } from '../src/faKit.client.js';

interface ScriptEl {
  tag: 'script';
  src?: string;
  crossOrigin?: string;
}

interface LinkEl {
  tag: 'link';
  rel?: string;
  href?: string;
  onload?: () => void;
}

interface StyleEl {
  tag: 'style';
  textContent?: string;
  setAttribute: (name: string, value: string) => void;
}

function installDocument(versions: Record<string, string[]> = { '7': ['abc123'] }) {
  const children: Array<ScriptEl | LinkEl | StyleEl> = [];
  const fonts = {
    ready: Promise.resolve(),
    load: vi.fn<(font: string) => Promise<unknown[]>>().mockResolvedValue([{}]),
  };
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: true,
    json: async () => versions,
  })));
  const documentMock = {
    readyState: 'complete',
    head: {
      appendChild(node: ScriptEl | LinkEl | StyleEl) {
        children.push(node);
        return node;
      },
    },
    createElement(tag: string) {
      if (tag === 'link') return { tag: 'link' } as LinkEl;
      if (tag === 'style') return { tag: 'style', setAttribute: vi.fn() } as StyleEl;
      return { tag: 'script' } as ScriptEl;
    },
    fonts,
  };

  vi.stubGlobal('document', documentMock);
  return { children, fonts };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('faKit', () => {
  it('injects the kit script and resolves the default fallback base from the module URL', async () => {
    const { children, fonts } = installDocument();

    faKit('abc123');

    expect(children[0]).toEqual({
      tag: 'script',
      src: 'https://kit.fontawesome.com/abc123.js',
      crossOrigin: 'anonymous',
    });
    expect(children[1]).toMatchObject({ tag: 'style' });
    await vi.waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(new URL('../kit-versions.json', import.meta.url).href);
      expect(fonts.load).toHaveBeenCalledWith('1px "Font Awesome 7 Pro"');
    });
  });

  it('uses the major whose kit list contains the token', async () => {
    const { fonts } = installDocument({ '6': ['abc123'], '7': ['other'] });

    faKit('abc123', { fallbackBase: '/fallback' });

    await vi.waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('/fallback/kit-versions.json');
      expect(fonts.load).toHaveBeenCalledWith('1px "Font Awesome 6 Pro"');
    });
  });

  it('logs a successful CDN font load without adding a fallback', async () => {
    const { children } = installDocument();
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    faKit('abc123', { fallbackBase: '/fallback', debugLevel: 1 });

    await vi.waitFor(() => {
      expect(log).toHaveBeenCalledWith('Fontawesome cdn loaded');
    });
    expect(children).toHaveLength(2);
    expect(log).not.toHaveBeenCalledWith('call fontawesome fallback');
  });

  it('uses the default base and stylesheet with a partial options object when no font matches', async () => {
    const { children, fonts } = installDocument();
    fonts.load.mockResolvedValue([]);
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});

    faKit('abc123', { debugLevel: 2 });

    await vi.waitFor(() => {
      expect(children).toHaveLength(3);
    });
    expect(fetch).toHaveBeenCalledWith(new URL('../kit-versions.json', import.meta.url).href);
    expect(children[2]).toMatchObject({
      tag: 'link',
      rel: 'stylesheet',
      href: new URL('../kit-abc123/all.min.css', import.meta.url).href,
    });
    expect(log).toHaveBeenCalledWith('call fontawesome fallback');
    expect(log).toHaveBeenCalledWith('Load Fontawesome fallback');
    expect(log).not.toHaveBeenCalledWith('Fontawesome cdn loaded');
  });

  it('uses the default stylesheet when only the fallback base is overridden', async () => {
    const { children, fonts } = installDocument();
    fonts.load.mockResolvedValue([]);

    faKit('abc123', { fallbackBase: '/fallback' });

    await vi.waitFor(() => {
      expect(children).toHaveLength(3);
    });
    expect(children[2]).toMatchObject({
      tag: 'link',
      rel: 'stylesheet',
      href: '/fallback/kit-abc123/all.min.css',
    });
  });

  it('uses a custom stylesheet when the font load rejects', async () => {
    const { children, fonts } = installDocument();
    fonts.load.mockRejectedValue(new Error('missing'));
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    faKit('abc123', { fallbackBase: '/fallback', fallbackFile: 'all.css', debugLevel: 1 });

    await vi.waitFor(() => {
      expect(children).toHaveLength(3);
    });
    const link = children[2] as LinkEl;
    expect(link).toMatchObject({
      tag: 'link',
      rel: 'stylesheet',
      href: '/fallback/kit-abc123/all.css',
    });
    link.onload?.();
    expect(log).toHaveBeenCalledWith('Fontawesome fallback loaded');
  });
});
