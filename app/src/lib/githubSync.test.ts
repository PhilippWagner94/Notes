import { describe, expect, it } from 'vitest';
import type { Zustand } from '../core/typen';
import { alsDatei } from './datei';
import { abgleichen, ausBase64, commitNachricht, SyncFehler, testeVerbindung, zuBase64 } from './githubSync';
import { liste, zustand } from './test-hilfe';

/** Minimaler Nachbau der GitHub-Contents-API für eine Datei. */
function fakeGithub(start?: Zustand, opt: { konflikte?: number; repoFehlt?: boolean; status?: number } = {}) {
  let datei: { text: string; sha: string } | undefined = start
    ? { text: JSON.stringify(alsDatei(start, 'franzi')), sha: 'sha0' }
    : undefined;
  let konflikte = opt.konflikte ?? 0;
  let n = 0;
  const puts: { message: string; sha?: string }[] = [];
  const f = (async (url: string, init?: RequestInit) => {
    const u = String(url);
    if (opt.status) return new Response('{}', { status: opt.status });
    if (opt.repoFehlt) return new Response('{}', { status: 404 });
    if (u.endsWith('/repos/PhilippWagner94/Apps_privat')) {
      return new Response(JSON.stringify({ private: true, permissions: { push: true } }), { status: 200 });
    }
    if (init?.method === 'PUT') {
      const body = JSON.parse(String(init.body));
      puts.push({ message: body.message, sha: body.sha });
      if (konflikte > 0) {
        konflikte--;
        // der andere war schneller und hat inzwischen eine Liste ergänzt
        const fremd = liste(`fremd${konflikte}`);
        const alt = datei ? JSON.parse(datei.text) : { listen: [] };
        datei = { text: JSON.stringify({ ...alt, listen: [...alt.listen, fremd] }), sha: `shaK${konflikte}` };
        return new Response('{}', { status: 409 });
      }
      if ((datei?.sha ?? undefined) !== body.sha) return new Response('{}', { status: 409 });
      datei = { text: ausBase64(body.content), sha: `sha${++n}` };
      return new Response('{}', { status: 200 });
    }
    if (!datei) return new Response('{}', { status: 404 });
    return new Response(JSON.stringify({ sha: datei.sha, content: zuBase64(datei.text), encoding: 'base64' }), { status: 200 });
  }) as typeof fetch;
  return { f, puts, inhalt: () => (datei ? JSON.parse(datei.text) : undefined) };
}

const JETZT = new Date('2026-12-01T12:00:00Z');

describe('Base64', () => {
  it('Umlaute und Emojis überstehen den Weg', () => {
    const t = 'Österreich 🇦🇹 – Größe';
    expect(ausBase64(zuBase64(t))).toBe(t);
  });
});

describe('abgleichen', () => {
  it('legt notizen/notizen.json beim ersten Mal an', async () => {
    const gh = fakeGithub();
    const lokal = zustand({ listen: [liste('a')] });
    const e = await abgleichen('t', lokal, 'philipp', JETZT, gh.f);
    expect(e.hochgeladen).toBe(true);
    expect(gh.puts[0]).toEqual({ message: 'Sync von Philipp: 1 neu', sha: undefined });
    expect(gh.inhalt().listen.map((r: { id: string }) => r.id)).toEqual(['a']);
  });

  it('holt Fremdes, lädt Eigenes hoch, beide Seiten haben danach alles', async () => {
    const gh = fakeGithub(zustand({ listen: [liste('franzi1')] }));
    const e = await abgleichen('t', zustand({ listen: [liste('philipp1')] }), 'philipp', JETZT, gh.f);
    expect(e.vonFern.neu).toBe(1);
    expect(e.zustand.listen.map((r) => r.id).sort()).toEqual(['franzi1', 'philipp1']);
    expect(gh.inhalt().listen).toHaveLength(2);
    expect(gh.puts[0].sha).toBe('sha0');
  });

  it('schreibt nichts, wenn beide Stände gleich sind', async () => {
    const z = zustand({ listen: [liste('x')] });
    const gh = fakeGithub(z);
    const e = await abgleichen('t', z, 'franzi', JETZT, gh.f);
    expect(e.hochgeladen).toBe(false);
    expect(gh.puts).toHaveLength(0);
  });

  it('wiederholt bei Konflikt und verliert dabei nichts', async () => {
    const gh = fakeGithub(zustand(), { konflikte: 1 });
    const e = await abgleichen('t', zustand({ listen: [liste('meins')] }), 'franzi', JETZT, gh.f);
    expect(e.hochgeladen).toBe(true);
    expect(gh.puts).toHaveLength(2);
    expect(gh.inhalt().listen.map((r: { id: string }) => r.id).sort()).toEqual(['fremd0', 'meins']);
  });

  it('verständliche Fehler', async () => {
    await expect(abgleichen('t', zustand(), 'franzi', JETZT, fakeGithub(undefined, { status: 401 }).f)).rejects.toThrow('ungültig oder abgelaufen');
    await expect(abgleichen('t', zustand(), 'franzi', JETZT, fakeGithub(undefined, { repoFehlt: true }).f)).rejects.toThrow('nicht gefunden');
    const offline = (async () => {
      throw new TypeError('Failed to fetch');
    }) as typeof fetch;
    await expect(abgleichen('t', zustand(), 'franzi', JETZT, offline)).rejects.toBeInstanceOf(SyncFehler);
  });
});

describe('testeVerbindung', () => {
  it('ok mit Schreibrecht', async () => {
    await expect(testeVerbindung('t', fakeGithub().f)).resolves.toMatchObject({ ok: true });
  });
  it('warnt bei öffentlichem Repo und fehlendem Schreibrecht', async () => {
    const mit = (j: object) => (async () => new Response(JSON.stringify(j), { status: 200 })) as unknown as typeof fetch;
    await expect(testeVerbindung('t', mit({ private: false, permissions: { push: true } }))).rejects.toThrow('öffentlich');
    await expect(testeVerbindung('t', mit({ private: true, permissions: { push: false } }))).rejects.toThrow('nur lesen');
    await expect(testeVerbindung('  ')).rejects.toThrow('einfügen');
  });
});

describe('commitNachricht', () => {
  it('fasst zusammen', () => {
    expect(commitNachricht('franzi', { neu: 2, geaendert: 1, geloescht: 0 })).toBe('Sync von Franzi: 2 neu, 1 geändert');
  });
});

