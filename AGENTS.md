# Notes for agents

## Preview URL

Always give the user the preview URL as soon as it is available, after every push to a branch.

- Cloudflare builds each pushed branch and serves it at
  `https://<branch>-typegrid.subwaymatch.workers.dev`, with every `/` in the branch name written as
  `-`. For example, `claude/new-plates` is at
  `https://claude-new-plates-typegrid.subwaymatch.workers.dev`.
- It is available once the commit's `Workers Builds: typegrid` check has passed, usually within a
  minute. Open the URL to confirm that it shows the new commit before you share it.
- Write the URL out in full. If the change is in one section, link to that section as well: its `id` is
  its name, as in `/#calendar`.
- If the build fails, say so and give the reason instead of an old preview.
- `main` is the live site: https://typegrid.subwaymatch.workers.dev
