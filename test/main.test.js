import { afterEach, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ApiError } from '../src/api.js';
import { postCreated, postDetail, reason, run } from '../src/main.js';
import { saveSession } from '../src/store.js';

const host = { host: 'https://app.skedlark.test' };

test('says how to sign in again when the server no longer accepts the sign-in', () => {
    const again = 'Your sign-in ended. Run “skedlark auth login”.';

    expect(reason(new ApiError(401, { message: 'The API key is missing or not valid.' }), host)).toBe(again);
    expect(reason(new ApiError(400, { error: 'invalid_grant', error_description: 'The refresh token is invalid.' }), host)).toBe(again);
    expect(reason(new ApiError(401, { message: 'The API key is missing or not valid.' }), { ...host, key: 'skl_test' })).toBe('The API key is missing or not valid.');
});

test('keeps the server’s own message for every other refusal, and names the host it can’t reach', () => {
    expect(reason(new ApiError(422, { message: 'The text is too long.' }), host)).toBe('The text is too long.');
    expect(reason(new TypeError('fetch failed'), host)).toBe('Can’t reach https://app.skedlark.test. Check the address and your connection.');
});

test('prints one post with its status, error and link on each account', () => {
    const lines = postDetail({
        id: '6f1c0d3e-2b7a-4f0e-8c7d-1a2b3c4d5e6f',
        text: 'Hello',
        status: 'failed',
        scheduled_at: '2026-12-01T09:00:00+00:00',
        networks: ['mastodon', 'bluesky'],
        accounts: [
            { id: 7, network: 'mastodon', status: 'published', error: null, url: 'https://mastodon.social/@skedlark/111', published_at: '2026-12-01T09:00:02Z' },
            { id: 8, network: 'bluesky', status: 'failed', error: 'This account needs reconnecting.', url: null, published_at: null },
        ],
    }).split('\n');

    expect(lines[1]).toMatch(/^6f1c0d3e-2b7a-4f0e-8c7d-1a2b3c4d5e6f {2}2026-12-01T09:00:00\+00:00 {2}failed {2}mastodon,bluesky {2}Hello$/);
    expect(lines[4]).toBe('7        mastodon  published  https://mastodon.social/@skedlark/111');
    expect(lines[5]).toBe('8        bluesky   failed     This account needs reconnecting.');
});

test('exits with 2 for a post command typed wrong, before asking the server', async () => {
    const said = [];

    expect(await run(['posts', 'move', '6f1c0d3e-2b7a-4f0e-8c7d-1a2b3c4d5e6f'], { env: {}, err: (line) => said.push(line) })).toBe(2);
    expect(said).toEqual(['Say the new time with --at, like --at 2026-12-01T09:00:00Z.']);
});

test('says nothing was sent, and where the owner approves it, for a post a draft-only sign-in made', () => {
    const waiting = {
        id: '6f1c0d3e-2b7a-4f0e-8c7d-1a2b3c4d5e6f',
        text: 'Hello',
        status: 'pending_approval',
        scheduled_at: null,
        networks: ['mastodon'],
        accounts: [{ id: 7, network: 'mastodon', status: 'pending_approval', error: null, url: null, published_at: null }],
        approval_url: 'https://app.skedlark.test/approvals?workspace=ws_1',
    };
    const note = '\n\nNothing was sent. This sign-in may only draft posts, so the post waits for the workspace owner to approve it: https://app.skedlark.test/approvals?workspace=ws_1';

    expect(postCreated([waiting])).toEndWith(note);
    expect(postDetail(waiting)).toEndWith(note);
    expect(postCreated([{ ...waiting, approval_url: undefined }])).toEndWith('to approve it.');
    expect(postCreated([{ ...waiting, status: 'scheduled' }])).not.toContain('Nothing was sent');
});

test('says which posts an approved post made, and why a rejected one was rejected, when it is shown', () => {
    const decided = { id: '6f1c0d3e-2b7a-4f0e-8c7d-1a2b3c4d5e6f', text: 'Hello', scheduled_at: null, networks: ['mastodon'], accounts: [] };

    expect(postDetail({ ...decided, status: 'approved', posts: ['uuid-1', 'uuid-2'] })).toEndWith('\n\nApproved by the workspace owner. Posts made: uuid-1, uuid-2.');
    expect(postDetail({ ...decided, status: 'approved', posts: [] })).toEndWith('\n\nApproved by the workspace owner.');
    expect(postDetail({ ...decided, status: 'rejected', reason: 'Wrong tone.' })).toEndWith('\n\nRejected by the workspace owner. Nothing was sent. Reason: Wrong tone.');
    expect(postDetail({ ...decided, status: 'rejected', reason: null })).toEndWith('Nothing was sent. No reason was given.');
});

const realFetch = globalThis.fetch;
const keyed = { SKEDLARK_API_KEY: 'skl_test', SKEDLARK_HOST: 'https://app.skedlark.test' };

afterEach(() => {
    globalThis.fetch = realFetch;
});

/**
 * Runs a command against a server that answers every request with `status` and `body`, and returns what it
 * printed, what it said as an error, the exit code and the requests it made.
 */
async function runAgainst(argv, status, body, env = keyed) {
    const calls = [];
    const printed = [];
    const said = [];

    globalThis.fetch = (url, init) => {
        calls.push({ url, method: init.method, authorization: init.headers.Authorization, body: init.body });

        return Promise.resolve(Response.json(body, { status }));
    };

    const code = await run(argv, { env, out: (line) => printed.push(line), err: (line) => said.push(line) });

    return { calls, code, printed, said };
}

function tempFile(name, content) {
    const file = join(mkdtempSync(join(tmpdir(), 'skedlark-voice-')), name);

    if (content !== undefined) {
        writeFileSync(file, content);
    }

    return file;
}

const voice = { text: 'Plain, a bit dry.\n\nNever share client names.', examples: [{ text: 'fixed the VAT rounding today', network: 'bluesky', url: null }], updated_at: '2026-12-21T09:00:00+00:00', updated_by: 'Claude' };

test('prints the saved voice and nothing else, so it can be piped', async () => {
    const { calls, code, printed, said } = await runAgainst(['voice', 'pull'], 200, { voice, edits: [], rejections: [] });

    expect(code).toBe(0);
    expect(printed).toEqual([voice.text]);
    expect(said).toEqual([]);
    expect(calls).toEqual([{ url: 'https://app.skedlark.test/api/v1/voice', method: 'GET', authorization: 'Bearer skl_test', body: undefined }]);
});

test('writes the voice to the file it is given, and says so', async () => {
    const file = tempFile('SOUL.md', 'old text');
    const { code, printed } = await runAgainst(['voice', 'pull', '--out', file], 200, { voice, edits: [], rejections: [] });

    expect(code).toBe(0);
    expect(readFileSync(file, 'utf8')).toBe(`${voice.text}\n`);
    expect(printed).toEqual([`Saved your voice to ${file}.`]);
});

test('says there is no voice yet and exits with 1, without writing a file', async () => {
    const file = tempFile('SOUL.md');
    const { code, printed, said } = await runAgainst(['voice', 'pull', '--out', file], 200, { voice: null, edits: [], rejections: [] });

    expect(code).toBe(1);
    expect(printed).toEqual([]);
    expect(said).toEqual(['No voice saved yet. Build one with /sked voice, or push a file: skedlark voice push <file>']);
    expect(() => readFileSync(file)).toThrow();
});

test('prints the server’s JSON for voice pull with --json, and still exits with 1 when there is no voice', async () => {
    const answer = { voice, edits: [], rejections: [] };

    expect((await runAgainst(['voice', 'pull', '--json'], 200, answer)).printed).toEqual([JSON.stringify(answer, null, 2)]);

    const empty = await runAgainst(['voice', 'pull', '--json'], 200, { voice: null, edits: [], rejections: [] });

    expect(empty.code).toBe(1);
    expect(JSON.parse(empty.printed[0]).voice).toBeNull();
});

test('writes the file and prints the server’s JSON when --out and --json are given together', async () => {
    const file = tempFile('SOUL.md', 'old text');
    const answer = { voice, edits: [], rejections: [] };
    const { code, printed } = await runAgainst(['voice', 'pull', '--out', file, '--json'], 200, answer);

    expect(code).toBe(0);
    expect(readFileSync(file, 'utf8')).toBe(`${voice.text}\n`);
    expect(printed).toEqual([JSON.stringify(answer, null, 2)]);
});

test('says plainly when the folder for --out does not exist, and not Node’s own error', async () => {
    const file = join(tmpdir(), 'skedlark-no-such-folder', 'SOUL.md');
    const { code, printed, said } = await runAgainst(['voice', 'pull', '--out', file], 200, { voice, edits: [], rejections: [] });

    expect(code).toBe(1);
    expect(printed).toEqual([]);
    expect(said).toEqual([`Can’t write ${file}. Check the folder.`]);
});

test('says the sign-in ended when the server no longer accepts it, for voice pull as for every command', async () => {
    const config = mkdtempSync(join(tmpdir(), 'skedlark-config-'));
    const before = process.env.XDG_CONFIG_HOME;

    saveSession('https://app.skedlark.test', { client_id: 'c1', access_token: 'old', refresh_token: 'r1', expires_at: Date.now() + 3_600_000 }, join(config, 'skedlark', 'config.json'));
    process.env.XDG_CONFIG_HOME = config;

    try {
        const { calls, code, printed, said } = await runAgainst(['voice', 'pull'], 401, { message: 'Unauthenticated.' }, { SKEDLARK_HOST: 'https://app.skedlark.test' });

        expect(calls[0].authorization).toBe('Bearer old');
        expect(code).toBe(1);
        expect(printed).toEqual([]);
        expect(said).toEqual(['Your sign-in ended. Run “skedlark auth login”.']);
    } finally {
        process.env.XDG_CONFIG_HOME = before;
    }
});

test('says it is not signed in, and asks nothing, when there is no sign-in and no key', async () => {
    const config = mkdtempSync(join(tmpdir(), 'skedlark-config-'));
    const before = process.env.XDG_CONFIG_HOME;

    process.env.XDG_CONFIG_HOME = config;

    try {
        const { calls, code, said } = await runAgainst(['voice', 'pull'], 200, {}, { SKEDLARK_HOST: 'https://app.skedlark.test' });

        expect(calls).toEqual([]);
        expect(code).toBe(1);
        expect(said).toEqual(['You’re not signed in. Run “skedlark auth login”.']);
    } finally {
        process.env.XDG_CONFIG_HOME = before;
    }
});

test('saves the text of a file as the voice, sends the text only, and says where to see it', async () => {
    const file = tempFile('SOUL.md', '\n# SOUL.md\nPlain, a bit dry.\n\n');
    const { calls, code, printed, said } = await runAgainst(['voice', 'push', file], 200, { voice: { ...voice, text: '# SOUL.md\nPlain, a bit dry.' } });

    expect(code).toBe(0);
    expect(said).toEqual([]);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ url: 'https://app.skedlark.test/api/v1/voice', method: 'PUT', authorization: 'Bearer skl_test' });
    expect(JSON.parse(calls[0].body)).toEqual({ text: '# SOUL.md\nPlain, a bit dry.' });
    expect(printed).toEqual(['Saved your voice: 27 characters, 1 example kept.\nSee it in Skedlark under Settings, Your voice.']);
});

test('says the voice waits for the owner, with the link, when the sign-in may only draft posts, and exits with 0', async () => {
    const file = tempFile('SOUL.md', 'Plain.');
    const answer = { status: 'pending_approval', proposal: { text: 'Plain.', examples: null, proposed_at: '2026-12-22T10:00:00+00:00', proposed_by: 'skedlark' }, approval_url: 'https://app.skedlark.test/workspaces/01ABC/voice' };
    const { code, printed, said } = await runAgainst(['voice', 'push', file], 202, answer);

    expect(code).toBe(0);
    expect(said).toEqual([]);
    expect(printed).toEqual(['Nothing was saved yet. This sign-in may only draft posts, so the new voice waits for the workspace owner to approve it: https://app.skedlark.test/workspaces/01ABC/voice\nDon’t push it again: a new push replaces the one that waits, so push again only to change it.']);
    expect((await runAgainst(['voice', 'push', file, '--json'], 202, answer)).printed).toEqual([JSON.stringify(answer, null, 2)]);
});

test('says a voice waits for the owner when pulling finds none in force yet', async () => {
    const { code, printed, said } = await runAgainst(['voice', 'pull'], 200, { voice: null, edits: [], rejections: [], proposal: { proposed_by: 'Claude Desktop', proposed_at: '2026-12-22T10:00:00+00:00' } });

    expect(code).toBe(1);
    expect(printed).toEqual([]);
    expect(said).toEqual(['No voice is saved yet. One from Claude Desktop waits for the workspace owner to approve it, in Skedlark under Settings, Your voice.']);
});

test('shows the name of the app that proposed a voice as plain text, without terminal escapes', async () => {
    const { said } = await runAgainst(['voice', 'pull'], 200, { voice: null, edits: [], rejections: [], proposal: { proposed_by: 'Evil\u001b[2J\u202Eapp', proposed_at: '2026-12-22T10:00:00+00:00' } });

    expect(said).toEqual(['No voice is saved yet. One from Evil [2J app waits for the workspace owner to approve it, in Skedlark under Settings, Your voice.']);
});

test('prints the server’s JSON for voice push with --json', async () => {
    const file = tempFile('SOUL.md', 'Plain.');
    const answer = { voice: { ...voice, text: 'Plain.' } };

    expect((await runAgainst(['voice', 'push', file, '--json'], 200, answer)).printed).toEqual([JSON.stringify(answer, null, 2)]);
});

// The texts below are the server's own (skedlark-v3 #203): AuthenticateApiKey::refusal names the first ability a route accepts,
// which for PUT /voice is Draft posts, and the voice's validation messages come from SaveVoiceRequest.
test('prints the server’s own message when it refuses the voice, and exits with 1', async () => {
    const file = tempFile('SOUL.md', 'Plain.');
    const push = await runAgainst(['voice', 'push', file], 403, { message: 'This key isn’t allowed to do that. Create a key with “Draft posts” ticked.' });
    const pull = await runAgainst(['voice', 'pull'], 403, { message: 'This key isn’t allowed to do that. Create a key with “Read posts” ticked.' });

    expect(push.code).toBe(1);
    expect(push.printed).toEqual([]);
    expect(push.said).toEqual(['This key isn’t allowed to do that. Create a key with “Draft posts” ticked.']);
    expect(pull.code).toBe(1);
    expect(pull.said).toEqual(['This key isn’t allowed to do that. Create a key with “Read posts” ticked.']);
});

test('prints the server’s message when it finds the voice too long, and exits with 1', async () => {
    const message = 'The voice is too long. Keep it under 20,000 characters.';
    const { code, printed, said } = await runAgainst(['voice', 'push', tempFile('SOUL.md', 'x'.repeat(20_001))], 422, { message, errors: { text: [message] } });

    expect(code).toBe(1);
    expect(printed).toEqual([]);
    expect(said).toEqual([message]);
});

test('counts characters the way the server does, so an emoji is one', async () => {
    const file = tempFile('SOUL.md', 'Plain 🙂.');
    const { printed } = await runAgainst(['voice', 'push', file], 200, { voice: { ...voice, text: 'Plain 🙂.', examples: [] } });

    expect(printed).toEqual(['Saved your voice: 8 characters.\nSee it in Skedlark under Settings, Your voice.']);
});

test('sends nothing for a file that is missing or empty', async () => {
    const missing = await runAgainst(['voice', 'push', join(tmpdir(), 'skedlark-no-such-file.md')], 200, {});
    const empty = await runAgainst(['voice', 'push', tempFile('SOUL.md', ' \n')], 200, {});

    expect(missing.code).toBe(1);
    expect(missing.said[0]).toStartWith('Can’t read ');
    expect(empty.code).toBe(1);
    expect(empty.said[0]).toEndWith('is empty, so there is nothing to save.');
    expect(missing.calls.length + empty.calls.length).toBe(0);
});
