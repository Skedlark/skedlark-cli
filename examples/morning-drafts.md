# Drafts every morning, from Claude Code

Every morning, Claude Code reads your voice and your past posts from Skedlark, looks at what you worked on yesterday, and writes one to three drafts. They wait in Skedlark, under Waiting for you, until you approve them. Nothing is published.

## 1. Connect Skedlark, as a drafter only

```bash
claude mcp add --transport http skedlark https://app.skedlark.com/mcp
```

Open Claude Code, run `/mcp`, choose skedlark, and sign in. On the sign-in screen, tick **Draft posts** and untick **Send posts**. A drafter can add posts, and every one waits for you to approve it in Skedlark. It cannot send anything.

## 2. Save your voice once

In Claude Code, type `/sked voice`. It shows you the profile before it saves anything. Without a voice, the drafts are written in a plain default style.

## 3. Save the prompt

Put this in a file, for example `~/.config/skedlark/morning.txt`. Change the part in angle brackets.

```text
Look at what I worked on yesterday (run git log --since=yesterday in this folder). In Skedlark, read my voice (get_voice) and my recent posts (list_my_posts). Write 1 to 3 posts in my voice and add them with create_post to my <network> account (list_accounts shows its id). Don't publish anything: they wait in Skedlark for my approval.
```

Try it by hand first, in the folder of the project you work in:

```bash
claude -p "$(cat ~/.config/skedlark/morning.txt)" \
  --allowedTools "mcp__skedlark__get_voice mcp__skedlark__list_my_posts mcp__skedlark__list_accounts mcp__skedlark__create_post Bash(git log *)"
```

`-p` runs one prompt and prints the answer, with no one to ask. `--allowedTools` lists the only tools it may use, so it is not stopped to ask for a yes. Open Skedlark and check that the drafts are there and are what you expect. If it fails, read what it printed, and check that the sign-in in step 1 is finished.

## 4. Run it every morning

Use cron, which runs only while your computer is on. This runs it at 8:00 on weekdays:

```cron
0 8 * * 1-5 cd ~/code/my-project && claude -p "$(cat ~/.config/skedlark/morning.txt)" --allowedTools "mcp__skedlark__get_voice mcp__skedlark__list_my_posts mcp__skedlark__list_accounts mcp__skedlark__create_post Bash(git log *)" >> ~/.config/skedlark/morning.log 2>&1
```

Then, each morning, open Skedlark, read the drafts, and approve, change or reject each one. What you change or reject is kept, so `/sked voice` can learn from it later.
