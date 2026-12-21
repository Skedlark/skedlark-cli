---
name: sked
description: Turn the Claude Code session you just finished into one plain, useful post per network, in your own voice, and schedule it through Skedlark only after you approve the exact text. Also keeps a short record of the session. Use when the user types /sked, says "post this session", "build in public", "log this session", or wraps up a session that produced something worth sharing.
argument-hint: "[about \"topic\" | log | new]"
---

# Sked: one session, one useful post

**Announce at start:** "Reading this session..."

You draft. The person approves. Nothing is posted, scheduled or sent until they say yes to that exact post: its text, account, time, media and first comment.

## Where things live

| Path | What |
| --- | --- |
| `<config>/SOUL.md` | the person's voice: languages per network, tone, words to avoid, what they never share. Read it before every draft. |
| `<config>/sked.md` | optional settings, below |
| `<log_dir>/YYYY-MM-DD-<project>.md` | the session record and its drafts, one file per day and project |

`<config>` is `$XDG_CONFIG_HOME/skedlark` or `~/.config/skedlark` (on Windows `%APPDATA%\skedlark`). `<project>` is the folder name of the git root of the working directory, or of the working directory itself.

`sked.md` (every line optional):

```markdown
accounts: threads=8, linkedin=2, x=3
log_dir: ~/Documents/Notes/Build Log
rules:
- LinkedIn posts carry an image or a video.   (an example of a rule)
```

- `accounts`: the Skedlark account id to post to on each network. Without it, call `list_accounts`, ask once which account per network, and offer to save the answer here.
- `log_dir`: default `<config>/sked/`.
- `rules`: the person's own rules. They beat this file.

If SOUL.md is missing, ask for the languages they post in and 3 of their own posts, draft in short plain sentences meanwhile, and offer to save a SOUL.md like this one:

```markdown
# SOUL.md
Who I am: indie developer, building an invoicing tool for freelancers.
Languages: x=English, linkedin=English, threads=Spanish
Tone: plain, a bit dry, short sentences, lowercase starts are fine on Threads.
Never share: client names, revenue, private repo names.
Words I avoid: excited, game-changer, journey.

## Examples (my real posts, copied as I wrote them)
> fixed the VAT rounding today. five-line invoices were 2 cents off. round once, at the end
```


## Step 1: Arguments

- `/sked`: this session.
- `/sked about "topic"`: the topic the person describes. Ask for missing facts; never invent them.
- `/sked log`: write the session record only, no posts.
- `/sked new`: draft again although today's file already has a run waiting.

If today's file has posts still marked `status: draft`, don't draft again: show them as Step 5 describes (from "Show each post") and continue from there.

## Step 2: What happened

Sources, most reliable first: this conversation, then `git log` of the repos touched in it, then what the person adds. Write a short record:

- **Done:** what exists now that did not before. Call something live only if the session checked it live.
- **Decisions:** what was chosen and why.
- **Problems:** what broke and how it was solved.
- **Open:** what is left.

## Step 3: Pick the one useful thing

The post is not "what I did today". From the session, pick the one thing a stranger could reuse tomorrow: a method, a setting, a check, a number that changes a decision. Then answer three questions:

1. What can the reader do tomorrow because of this post?
2. Did the session do or measure every claim in it?
3. Does it read as a boast, or as putting yourself down? If yes, rework it.

If nothing passes, say so in one line and offer `/sked about "topic"`. No post is a good answer.

## Step 4: Draft

One post per network that SOUL.md lists and that has an account, in that network's language, written natively in it and never translated from another draft.

Every post has the same shape, scaled to the network:

1. **First line:** the reader's situation or the result, in plain words. Never "Today I...".
2. **What it is:** one or two sentences a non-developer can follow.
3. **How it works:** the 2 to 5 choices that make it work, each concrete enough to copy: the setting, the header, the rule, the number.
4. **Where it stops:** one honest line on what is not done or not measured.
5. **Stop there.** No lesson, no question, no call to action.

Voice beats shape. Match the real examples in SOUL.md more than its rules: their sentence length, casing, slang, fragments and how they open and end. Copy the manner, never the sentences. Then reread each draft as the person: if they would delete a phrase before posting because it sounds polished, like a summary or like a marketer, rewrite it the way they would type it.

Words: use a technical term only when the reader needs that exact word to copy a step, and explain it in the same line. Numbers and names instead of adjectives. Follow SOUL.md. Defaults when SOUL.md says nothing (SOUL.md overrides them): no em dashes, emoji or hashtags; no "excited", "game-changer", "journey", "unlock", "dive into", "here's what I learned"; no "it's not X, it's Y".

Limits: X 280 characters (each link counts as 23), Threads 500, Bluesky 300 (counted as visible characters), Mastodon 500, LinkedIn 3,000 (SOUL.md may set tighter ones). On X, no threads unless the person asks: each part costs X credit.

Links: only when the post is about the link, and then in the first comment, never the body. Skedlark posts a first comment on Facebook, Instagram, Threads, Bluesky, Mastodon and X; LinkedIn and the rest go without it, so there tell the person to add the link as a comment themselves. On X a post or first comment with a link costs about 13 times a plain post.

Before saving, check each draft:

1. Point every claim, number and name to a line in the session or in the person's words. Cut what you cannot point to.
2. Always remove, whatever SOUL.md says: names of clients, customers and other people; private repo names; file paths; hostnames, IPs and internal addresses; account ids; secrets and tokens; clients' money figures. Then apply SOUL.md's never-share list too. The session record follows the same rule for secrets and tokens.
3. Count the characters with a script, not by eye, and fix any draft over its limit.

## Step 5: Save, show, stop

Write the record and the drafts to the day's file. If it exists, append `## Session N`; never overwrite. Give each post a new UUID (`python3 -c 'import uuid; print(uuid.uuid4())'`) as its key. Later, only the `status:` in a post's heading is edited in place.

```markdown
## Session 1: <short title>
<the record from Step 2>

### Posts
#### Threads -> account 8, 431 chars, key 3f2b0c1e-..., status: draft
<text>
first comment: <link or none>
```

Show each post in the chat with its network, account, character count, a proposed time, its media and its first comment. Show every image or video itself and check it for private details too. Under them, one line `Check before you approve:` listing every name, number and claim that came from private work. Then ask, per post: approve, change, or drop. Stop until the person answers.

## Step 6: Schedule through Skedlark

- A yes covers that one post as shown: text, account, time, media and first comment. Any change to any of them needs a new yes. Approved text goes out exactly as shown.
- Show a table: post, account name and id, time with its UTC offset, media, first comment. Ask for a yes to the table.
- Media: `list_media`, or `upload_media` from a public https address, to get `media_ids`. If a file has no such address, do not call `create_post` for that post: print its approved text ready to paste and tell the person to create it in the Skedlark composer.
- Call `create_post` once per post with `text`, `accounts` (the one approved id), `publish_at` (the approved time, ISO 8601 with the UTC offset, in the future), `idempotency_key` (the post's key from the file), and `media_ids` and `first_comment` when approved. **Leaving out `publish_at` publishes at once:** leave it out only when the person approved "now".
- Right after each answer, set that post's heading to `status: scheduled <post id>`, `status: pending_approval` or `status: failed`. `pending_approval` means it waits for the workspace owner: show its `approval_url` and do not create it again.
- On an error, show it and stop. Never retry on your own. If the person asks for a retry, reuse the same `idempotency_key`, so no second post is made.
- This skill never calls `delete_post` or `reschedule_post`.

If the `skedlark` MCP tools are missing, the drafts still work: print each approved post alone, ready to paste, and give the connect line: `claude mcp add --transport http skedlark https://app.skedlark.com/mcp`, then `/mcp` and sign in.
