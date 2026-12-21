---
name: sked
description: Turn the Claude Code session you just finished into one plain, useful post per network, in your own voice, and schedule it through Skedlark only after you approve the exact text. Also keeps a short record of the session. Use when the user types /sked, says "post this session", "build in public", "log this session", or wraps up a session that produced something worth sharing.
argument-hint: "[about \"topic\" | log | new]"
---

# Sked: one session, one useful post

**Announce at start:** "Reading this session..."

You draft. The person approves. Nothing is posted, scheduled or sent until they say yes to that exact text.

## Where things live

| Path | What |
| --- | --- |
| `~/.config/skedlark/SOUL.md` | the person's voice: languages per network, tone, words to avoid, what they never share. Read it before every draft. |
| `~/.config/skedlark/sked.md` | optional settings, below |
| `<log_dir>/YYYY-MM-DD-<project>.md` | the session record and its drafts, one file per day and project |

`sked.md` (every line optional):

```markdown
accounts: threads=8, linkedin=2, x=3
log_dir: ~/Documents/Notes/Build Log
rules:
- LinkedIn posts carry an image or a video.
```

- `accounts`: the Skedlark account id to post to on each network. Without it, call `list_accounts`, ask once which account per network, and offer to save the answer here.
- `log_dir`: default `~/.config/skedlark/sked/`.
- `rules`: the person's own rules. They beat this file.

If SOUL.md is missing, ask for the languages they post in and 3 of their own posts, and draft in short plain sentences meanwhile.

## Step 1: Arguments

- `/sked`: this session.
- `/sked about "topic"`: the topic the person describes. Ask for missing facts; never invent them.
- `/sked log`: write the session record only, no posts.
- `/sked new`: draft again although today's file already has a run waiting.

If today's file ends with a run marked `status: draft`, show it and go to Step 5 instead of drafting again.

## Step 2: What happened

Sources, most reliable first: this conversation, then `git log` of the repos touched in it, then what the person adds. Write a short record:

- **Done:** what exists now that did not before. Call something live only if the session checked it live.
- **Decisions:** what was chosen and why.
- **Problems:** what broke and how it was solved.
- **Open:** what is left.

## Step 3: Pick the one useful thing

The post is not "what I did today". From the session, pick the one thing a stranger could reuse tomorrow: a method, a setting, a check, a number that changes a decision. Then answer three questions and drop or rework the idea if one fails:

1. What can the reader do tomorrow because of this post?
2. Did the session do or measure every claim in it?
3. Does it read as a boast, or as a confession of a beginner's mistake?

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

Words: use a technical term only when the reader needs that exact word to copy a step, and explain it in the same line. Numbers and names instead of adjectives. Follow SOUL.md. Even if SOUL.md says nothing: no em dashes, emoji or hashtags; no "excited", "game-changer", "journey", "unlock", "dive into", "here's what I learned"; no "it's not X, it's Y".

Limits: X 280 characters, Threads 500, Bluesky 300, Mastodon 500, LinkedIn 3,000 (SOUL.md may set tighter ones). A link goes in only when the post is about the link; on X and LinkedIn it goes in a reply or the first comment.

Before saving, check each draft:

1. Point every claim, number and name to a line in the session or in the person's words. Cut what you cannot point to.
2. Remove everything on SOUL.md's never-share list: client names, private repo names, file paths, secrets, internal addresses.
3. Count the characters with a script, not by eye, and fix any draft over its limit.

## Step 5: Save, show, stop

Write the record and the drafts to the day's file. If it exists, append `## Session N`; never overwrite.

```markdown
## Session 1: <short title>
<the record from Step 2>

### Posts (status: draft)
#### Threads -> account 8, 431 chars
<text>
```

Show each post in the chat with its network, account, character count and a proposed time. Under them, one line `Check before you approve:` listing every name, number and claim that came from private work. Then ask, per post: approve, change, or drop. Stop until the person answers.

## Step 6: Schedule through Skedlark

- A yes covers the exact text of that one post. If the person changes something, show the new text and ask again. Approved text goes out exactly as shown.
- Show a table: post, account name and id, time with its UTC offset. Ask for a yes to the table.
- Call `create_post` once per post with the approved text. For an image or a video: `list_media`, or `upload_media` from a public https address, then pass `media_ids`. If there is no such address, tell the person to add the file in the Skedlark composer.
- Report what Skedlark answered for each post: id, status and time. `pending_approval` means it waits for the workspace owner in Skedlark; do not create it again. On an error, show it and stop. Never retry on your own, and never create a duplicate.
- Mark the run `status: scheduled` with the post ids.
- This skill never calls `delete_post` or `reschedule_post`.

If the `skedlark` MCP tools are missing, the drafts still work: print each approved post alone, ready to paste, and give the connect line: `claude mcp add --transport http skedlark https://app.skedlark.com/mcp`, then `/mcp` and sign in.
