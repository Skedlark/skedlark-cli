# Skedlark CLI

Schedule and send social media posts from your terminal, or let your AI agent do it, with [Skedlark](https://skedlark.com).

## Install

You need Node 20 or newer.

```bash
npm i -g skedlark
```

Or run it once without installing:

```bash
bunx skedlark --help
```

## Sign in

You need a Skedlark workspace with at least one social account connected.

**On your own computer.** Run this and a browser page opens. Sign in, pick the workspace, and tick what the command may do. There is no key to copy.

```bash
skedlark auth login
```

**On a server or in a CI job** (no browser). Use an API key instead:

1. In the Skedlark app, open the product menu at the top of the sidebar and choose **API**. (Or go straight to https://app.skedlark.com/developers/keys.)
2. Choose **API keys**, then **Create key**. Only the workspace owner sees this page.
3. Name the key and tick what it may do: **Read accounts**, **Read posts**, **Send posts**.
4. Copy the key. It is shown once.
5. Put it in the `SKEDLARK_API_KEY` environment variable. Commands use it and skip `auth login`.

```bash
export SKEDLARK_API_KEY=skl_your_key
```

If a command answers 402, the workspace has no plan yet. Choose one in the app, in Settings under Billing.

## Try it

**1. See your accounts and their ids**

```bash
skedlark accounts
```

```text
ID  NETWORK   NAME
12  mastodon  @you@mastodon.social
15  bluesky   you.bsky.social
```

**2. Schedule a post to two of them**

```bash
skedlark post "Morning on the lake" --to 12,15 --at 2026-12-10T09:00:00+02:00
```

```text
ID                                    WHEN                       STATUS     NETWORKS  TEXT
0b0b7a0e-4a1e-4c1e-9a53-5a5f0a1b0001  2026-12-10T07:00:00+00:00  scheduled  mastodon  Morning on the lake
0b0b7a0e-4a1e-4c1e-9a53-5a5f0a1b0002  2026-12-10T07:00:00+00:00  scheduled  bluesky   Morning on the lake
```

Each account gets its own post. Leave out `--at` and the post goes out now. Write the time with its UTC offset, as above. Without one, the time is read as your computer's local time.

**3. Check how it went**

```bash
skedlark posts                  # your posts, newest first
skedlark posts 0b0b7a0e-4a1e-4c1e-9a53-5a5f0a1b0001
```

```text
ID                                    WHEN                       STATUS     NETWORKS  TEXT
0b0b7a0e-4a1e-4c1e-9a53-5a5f0a1b0001  2026-12-10T07:00:00+00:00  scheduled  mastodon  Morning on the lake

ACCOUNT  NETWORK   STATUS
12       mastodon  scheduled
```

A post that went out shows its link on that line. A post that failed shows the network's own error.

The ids and names above are made up.

## More you can do

```bash
skedlark posts move <id> --at 2026-12-11T09:00:00+02:00   # move a post that has not gone out
skedlark posts delete <id>                                 # cancel it, or delete a sent one from its networks
skedlark post "Look at this" --to 12 --media photo.jpg     # attach a photo or video (repeat --media for more)
skedlark post "Hello" --to 12 --json                       # the server's JSON, for scripts
skedlark voice pull                                        # your saved writing voice, printed
skedlark --help                                            # everything else
```

**Sending the same post twice by accident.** If a command times out, you cannot tell whether the post went out. Give the post a key of your own, and send it again with the same key if you need to. A post with that key is made only once.

```bash
KEY=$(uuidgen | tr A-Z a-z)
skedlark post "Hello" --to 12 --idempotency-key "$KEY"
```

Exit codes: 0 when it worked, 1 when the server or the sign-in refused, 2 when the command was typed wrong.

Your sign-in is kept in `~/.config/skedlark/config.json` (or `XDG_CONFIG_HOME`, or `%APPDATA%` on Windows), readable only by you. Signing in registers this computer by name, so you can see it under API keys in the app. Delete it there to sign it out for good.

## Your voice

Skedlark can keep a short description of how you write: who you are, the language for each network, your tone, words you use and avoid, and a few of your real posts. An AI assistant that drafts posts for you reads it first, so the drafts sound like you. You see it in the app under Settings, Your voice, and the workspace owner can edit or delete it there.

```bash
skedlark voice pull                  # print it (exit code 1 when none is saved yet)
skedlark voice pull --out SOUL.md    # write it to a file, replacing what is there
skedlark voice push SOUL.md          # save the text of a file as your voice
```

Pushing replaces the saved text and keeps the examples saved with it. Pulling needs **Read posts**; pushing needs **Draft posts** or **Send posts**. With **Send posts** the voice is saved at once. With only **Draft posts** nothing changes until the workspace owner approves it in Skedlark, under Settings, Your voice, and `voice push` prints that it is waiting, with the link. About 5 minutes later the owner gets an email, unless they have dealt with it by then. To have your assistant build the profile from your past posts, ask it, or type `/sked voice` in Claude Code (see below). It shows you the whole profile and saves it only after you say yes.

## Use it from an AI agent

Skedlark runs a hosted MCP server, so an agent can list your accounts and send posts without this command. The address is:

```text
https://app.skedlark.com/mcp
```

You sign in once in a browser and choose the workspace and what the agent may do.

**Claude Code**

```bash
claude mcp add --transport http skedlark https://app.skedlark.com/mcp
```

Then run `/mcp` in Claude Code, choose skedlark, and sign in.

**Claude Desktop (and Claude on the web)**: open Customize, then Connectors, and add a custom connector. Paste the address above, then choose Connect.

**Cursor**: add this to `~/.cursor/mcp.json` (or `.cursor/mcp.json` in one project), restart Cursor, and sign in when it asks.

```json
{
    "mcpServers": {
        "skedlark": {
            "url": "https://app.skedlark.com/mcp"
        }
    }
}
```

The same files are in [`mcp/`](mcp/). The server has twelve tools: `list_accounts`, `list_posts`, `get_post`, `get_stats`, `list_my_posts`, `get_voice`, `save_voice`, `create_post`, `reschedule_post`, `delete_post`, `list_media` and `upload_media`. `list_my_posts` gives an assistant your own posts as whole texts to learn how you write, and `get_voice` and `save_voice` read and save your voice.

**A skill for your agent.** [`skills/skedlark-cli/SKILL.md`](skills/skedlark-cli/SKILL.md) teaches an agent to check your accounts, agree the text, accounts and time with you, and only then send. It works with this command or with the MCP tools. For Claude Code, copy the folder:

```bash
cp -r skills/skedlark-cli ~/.claude/skills/
```

**Turn a work session into a post.** [`skills/sked/SKILL.md`](skills/sked/SKILL.md) is for the end of a Claude Code session: type `/sked` and it writes a short record of what you did, picks the one thing a stranger could reuse, and drafts one plain post per network in your voice (from `~/.config/skedlark/SOUL.md`, or the voice saved in Skedlark when that file is missing; it checks Skedlark's copy at the start of every run and tells you when it is newer, or when you changed its drafts since the voice was saved). It stops for your yes to each exact post, then schedules it through the MCP tools; without the MCP server connected it prints the approved posts ready to paste. Without a voice the skill asks for three of your own posts and shows a sample file.

**Build your voice.** Type `/sked voice`. It reads your saved voice, your past posts (`list_my_posts`, by likes and by date) and anything you paste, such as chat messages or a video transcript. It drafts the profile, shows it to you whole, and saves it with `save_voice` and to `SOUL.md` only after you say yes. It also folds in what you changed or rejected in its earlier drafts. Both are in the same skill, so one copy does both:

```bash
cp -r skills/sked ~/.claude/skills/
```

**Drafts every morning.** [`examples/morning-drafts.md`](examples/morning-drafts.md) shows how to have Claude Code write one to three drafts in your voice each morning, into Skedlark, where they wait for your yes. Such a job must run with **Draft posts** only. A sign-in or key with **Send posts** would publish every morning's posts with no review. Check the connection the job uses. For Claude Code, open Skedlark, then Settings, Connectors & API, then API keys, and find the row named after Claude Code. It must list **Draft posts** and not **Send posts**. If it has Send posts, delete the row and sign in again with Draft posts ticked. Only for a job that runs the `skedlark` command: `skedlark auth status` must list `posts.draft` after "It may:" and not `posts.write`.

## What this command cannot do

It sends, lists, moves and deletes posts, and reads and saves your voice. It does not show stats, manage the media library, send Stories or X threads, add a first comment, or set per-network options such as a poll. Those are in the REST API, which the app documents at https://app.skedlark.com/developers (sign-in needed); stats and the media library are also in the MCP server. Editing a post's text, connecting or removing social accounts, and billing stay in the app.

## Links

- Skedlark: https://skedlark.com
- Pricing: https://skedlark.com/pricing/
- API and MCP overview: https://skedlark.com/developers/
- Questions: hello@areza.digital

## Develop

```bash
bun test
```

Examples are in [`examples/`](examples/). See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## License

MIT. See [LICENSE](LICENSE).
