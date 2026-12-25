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

## Language

Write in US English everywhere: the page, alt text, notes, code, commit messages and pull requests.

- Spelling: "color", "center", "gray", "centimeters". Dates: "July 23, 2024".
- Names and titles stay as they were published, such as *Designing Programmes*.

## Generating images

Use OpenAI's GPT Image 2.6 for every generated image, with these settings:

```json
{
  "model": "gpt-image-2.6-flare",
  "quality": "low",
  "background": "transparent",
  "output_format": "webp"
}
```

- `gpt-image-2.6-flare` is the faster model, for most images. Use `gpt-image-2.6-sunburst` for fine
  detail or a precise edit.
- A transparent background needs `webp` or `png`. Ask for it in the prompt as well, and check that the
  file really has an alpha channel before you use it.
- Always send the requests through the Batch API, `/v1/batches`, even for a single image, unless the user
  says otherwise. Each line of the batch file is one request to `/v1/images/generations` or
  `/v1/images/edits`, with the settings above as its `body`.
- A batch can take up to 24 hours. Tell the user that it has been sent, and carry on with other work
  until it is done. If the batch is refused or fails, say so and ask before you send a direct request.
- The key is in `OPENAI_API_KEY`. Never print it or commit it.
