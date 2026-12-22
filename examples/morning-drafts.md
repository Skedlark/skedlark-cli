# Drafts every morning, from Claude Code

Every morning, Claude Code reads your voice and your past posts from Skedlark, looks at what you worked on yesterday, and writes one to three drafts. They wait in Skedlark, under Waiting for you, until you approve them. Nothing is published.

## 1. Connect Skedlark, as a drafter only

```bash
claude mcp add --scope user --transport http skedlark https://app.skedlark.com/mcp
```

`--scope user` makes Skedlark work in every folder, which the job in step 5 needs. Without it, Skedlark is added only to the folder you ran this in.

Open Claude Code, run `/mcp`, choose skedlark, and sign in. On the sign-in screen, tick **Draft posts** (that unticks **Send posts**). A drafter can add posts, and every one waits for you to approve it in Skedlark. It cannot send anything.

## 2. Check that it is Draft posts only

Do this before you schedule anything. A connection made earlier may have **Send posts**, which was the default. With Send posts, every morning's posts would be published at once, with no review.

In Skedlark, open Settings, Connectors & API, then API keys (only the workspace owner sees it). The row for this app is named after Claude Code. It says "Signed in from an app" and lists what it may do. It must say **Draft posts** and not **Send posts**. You cannot change a row. If it has Send posts, delete the row: that signs the app out. Then sign in again (run `/mcp` in Claude Code) and tick Draft posts.

If the job uses the `skedlark` command, run `skedlark auth status`. After "It may:" it must list `posts.draft` and not `posts.write`. If it does not, run `skedlark auth login` again with Draft posts ticked. For a job that uses `SKEDLARK_API_KEY`, the key must be one you made with Draft posts and without Send posts.

## 3. Save your voice once

In Claude Code, type `/sked voice`. It shows you the profile before it saves anything. Without a voice, the assistant has only your past posts to go on. This connection only drafts, so the voice then waits for you: open Skedlark, then Settings, Your voice, and choose Approve.

## 4. Save the prompt

Put this in a file, for example `~/.config/skedlark/morning.txt`. Change <network> to the network you post on, like Bluesky. The time is not in the prompt: cron sets it, below.

```text
Every morning: look at what I worked on yesterday (run git log --since=yesterday in this folder). In Skedlark, read my voice (get_voice) and my recent posts (list_my_posts). Write 1 to 3 posts in my voice for my <network> account and add them with create_post. Don't publish anything: they wait in Skedlark for my approval. Leave out what my voice says I never share.
```

Try it by hand first, in the folder of the project you work in:

```bash
claude -p "$(cat ~/.config/skedlark/morning.txt)" \
  --tools "Bash" \
  --allowedTools "mcp__skedlark__get_voice mcp__skedlark__list_my_posts mcp__skedlark__list_accounts mcp__skedlark__create_post Bash(git log *)"
```

`-p` runs one prompt and prints the answer, with no one to ask. `--tools "Bash"` takes away Claude's tools for reading and editing files. `--allowedTools` lets it run `git log` and the four Skedlark tools without stopping to ask for a yes. Anything else would need a yes that no one is there to give, so it is refused, unless your own Claude Code settings already allow it. Open Skedlark and check that the drafts are there and are what you expect. If it fails, read what it printed, and check that the sign-in in step 1 is finished.

## 5. Run it every morning

Use cron. It runs only while your computer is on and awake: a sleeping computer skips the run. Cron does not know where `claude` is, so find it first:

```bash
command -v claude
```

Use that full path in the line below, in place of `/full/path/to/claude`. This runs it at 8:00 on weekdays:

```cron
0 8 * * 1-5 cd ~/code/my-project && /full/path/to/claude -p "$(cat ~/.config/skedlark/morning.txt)" --tools "Bash" --allowedTools "mcp__skedlark__get_voice mcp__skedlark__list_my_posts mcp__skedlark__list_accounts mcp__skedlark__create_post Bash(git log *)" >> ~/.config/skedlark/morning.log 2>&1
```

If no drafts appear, read `~/.config/skedlark/morning.log`. "command not found" means the path is wrong.

Then, each morning, open Skedlark, read the drafts, and approve, change or reject each one. What you change or reject is kept, so `/sked voice` can learn from it later.
