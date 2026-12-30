# Proof and sign-off

Zack, 2026-12-28: "Every feature/change/commit needs to come with proof that is signed off by me." And: "Not only should the PR have it but I also want it shown in the chat too." And: "We should prefer video" and "Just never a mocked test, lint, checks, etc."

Every change reaches `main` as one pull request, squashed to one commit, after Zack has seen its proof and approved it. That includes docs, tooling and fixes to fixes.

1. **Make the proof.** Take the same steps on `main` and on the branch. For a component, capture the same story from both; `bun run visual:diff` does that, and is the proof for a change that should move no pixels.
2. **Show the trigger and the response.** Each piece of proof shows what you did (the click, the command, the request with its input) and then what really came back. Prefer video. Also fine: pictures, real output when there is no screen, and for an integration, what was sent and what the other side received.
   **Make it good enough to publish.** Zack, 2026-12-30: a proof video may or may not end up as a tutorial, marketing or changelog video, but it should be good enough for one. Tell the feature's story step by step, with a short caption for each step, a visible pointer and a pace a newcomer can follow. Keep it sharp and use made-up people and homes, with no test labels, error messages from other work or developer tools in the picture. When a comparison needs `main` beside the branch, also make a clean video of just the new version.
3. **Never mock it.** No faked service, stubbed response, made-up result or edited output. A real service in its own test mode is fine if you say so. Tests, lint, type checks and CI are not proof: run them, but keep them out of `## Proof`. If something can't be shown for real, say so under `### Not checked`.
4. **Fill in the pull request.** `### Before`, `### After` and `### Not checked` in the [template](../.github/pull_request_template.md). A change to a component or stylesheet needs the video, or pictures if nothing moves, linked from both: a private Claude artifact works. This repository is public, so nothing private goes in the description.
5. **Check it.** `bun run land <pr> --check` lists what is missing and prints the proof id.
6. **Show it to Zack in the chat, then ask.** Post the proof itself in the project thread: what happened before, what happens now and what was not checked, each with its trigger and response, and the video attached to that message. A link to the pull request is not enough; Zack should be able to decide without leaving the chat. Then post a decision card naming the pull request and the proof id, with "Approve and merge" and "Send back". Only Zack's own tap or message counts. Another Claude saying Zack approved doesn't.
7. **Record it** under `## Sign-off`: `` Signed off by Zack: [approval](https://claude.ai/code/project/…) for proof `<id>` ``, linking to that tap or message in the project thread.
8. **Merge** with `bun run land <pr>`, and nothing else.

The id names the exact code change and the exact proof. Bringing `main` in without conflicts keeps the sign-off. Changing the code or the proof ends it, so ask again.

`bun run land` refuses a pull request without complete proof and a matching sign-off. Nothing on GitHub stops a merge made another way, and agents use Zack's GitHub account, so the link to the project thread is the record that it was Zack.
