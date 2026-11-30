import { normalizeConfig, renderSet } from './core.mjs';

export function updateWorkflow(config, { command = 'node .halio/runtime/bin/halio.mjs generate --config .halio/config.json' } = {}) {
  const c = normalizeConfig(config);
  return `name: Halio badges

on:
  workflow_dispatch:
  schedule:
    - cron: '17 */6 * * *'
  workflow_run:
    workflows: [${JSON.stringify(c.github.workflowName)}]
    branches: [${JSON.stringify(c.github.branch)}]
    types: [requested, in_progress, completed]

permissions:
  contents: write
  actions: read

concurrency:
  group: halio-badges
  cancel-in-progress: false

jobs:
  refresh:
    if: github.event_name != 'workflow_run' || github.event.workflow_run.head_repository.full_name == github.repository
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
        with:
          ref: ${JSON.stringify(c.github.branch)}
      - uses: actions/setup-node@v6
        with:
          node-version: '22'
      - name: Refresh SVGs from GitHub and npm
        env:
          GITHUB_TOKEN: \${{ secrets.GITHUB_TOKEN }}
        run: ${command}
      - name: Commit changed badges
        env:
          BADGE_DIRECTORY: ${JSON.stringify(c.outputDir)}
        run: |
          git add -- "$BADGE_DIRECTORY"
          if git diff --cached --quiet; then
            echo "Badge values have not changed."
            exit 0
          fi
          git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' commit -m 'chore: refresh Halio badges [skip ci]'
          git push
`;
}

export function consumerFiles(config, state, runtime) {
  const c = normalizeConfig(config), rendered = renderSet(c, state);
  const files = {
    '.halio/config.json': JSON.stringify(c, null, 2) + '\n',
    '.github/workflows/halio-badges.yml': updateWorkflow(c),
    'HALIO-BADGES.md': `# Halio badges\n\nPaste the following into your README. The images update automatically; the markup stays the same.\n\n${rendered.markdown}\n\nEdit .halio/config.json, then run:\n\n\`\`\`sh\nnode .halio/runtime/bin/halio.mjs generate --config .halio/config.json\n\`\`\`\n\nCommit these files to ${c.github.branch}. Enable GitHub Actions for this repository and run the Halio badges workflow once. Its GITHUB_TOKEN needs contents: write and actions: read, as declared in the workflow.\n`,
  };
  for (const [path, content] of Object.entries(rendered.files)) files[`${c.outputDir}/${path}`] = content;
  for (const [path, content] of Object.entries(runtime)) files[`.halio/runtime/${path}`] = content;
  return files;
}
