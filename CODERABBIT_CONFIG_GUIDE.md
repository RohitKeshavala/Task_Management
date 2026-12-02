# CodeRabbit Configuration & PR Review Guide

This guide explains how CodeRabbit reviews pull requests, how configuration inheritance works, and the purpose of every setting in [`.coderabbit.yaml`](./.coderabbit.yaml) and the CodeRabbit Web UI.

---

## 1. How CodeRabbit Performs a PR Review

When you open or push commits to a pull request, CodeRabbit runs an automated 4-stage pipeline:

1. **Trigger & Filtering**
   - Checks your **Automatic Reviews** rules (base branch, draft status, labels, description keyword).
   - Filters out ignored files using **Path filters** (`path_filters`).
2. **Context Gathering**
   - Builds context from the PR diff, repository **Code guidelines** (e.g., `.agents/GEMINI.md`, `.planning/codebase/CONVENTIONS.md`, `AGENTS.md`, `CONTRIBUTING.md`), linked issues/PRs, and any **Linked repositories**.
3. **Analysis & Static Tools**
   - Runs configured linters and security scanners (under **Tools**, e.g., `gitleaks`, `eslint`) alongside its AI review engine to detect bugs, security flaws, and logic/style issues while scoring merge and security risk.
4. **Output & Interaction**
   - Updates the PR description with a **Summary**, posts a **Walkthrough** comment, leaves inline line-by-line code suggestions, and sets a GitHub check/commit status.
   - You can reply to any comment with `@coderabbitai` to ask questions, request fixes, or run commands.

---

## 2. How Configuration Inheritance Works (Which Config Wins?)

CodeRabbit resolves configuration in layers from **highest priority to lowest**:

1. **Global Overrides** (Org/Workspace enforced rules â€” always win)
2. **Repository File** (`.coderabbit.yaml` or `.coderabbit.config.ts` in your repo)
3. **Central Configuration** (a dedicated `coderabbit` repo in your org)
4. **Web UI Settings** (Repository UI â†’ Organization Defaults â†’ Workspace Defaults)
5. **Built-in Defaults**

- **When `inheritance: true` (ON):** CodeRabbit starts at the highest layer that exists (e.g., your repo's `.coderabbit.yaml`) and merges any unset keys from lower layers (Central Config, Web UI Defaults) into it. If a key is defined in both, the higher layer wins.
- **When `inheritance: false` (OFF):** The highest layer completely replaces lower layers; any unset key falls back directly to CodeRabbit's built-in defaults (except Global Overrides, which still apply).

> **Tip:** Comment `@coderabbitai configuration` on any PR to inspect the exact resolved YAML and see which layer each setting came from.

---

## 3. Configuration Reference

### A. General

| Setting | YAML Key | Purpose |
| :--- | :--- | :--- |
| **Language** | `language` | Language used for review comments, summaries, and walkthroughs (e.g., `"en-US"`). |
| **Inheritance** | `inheritance` | Controls whether unset settings merge from parent layers (Org defaults / Central config). |

---

### B. Review Behavior

| Setting | YAML Key | Purpose |
| :--- | :--- | :--- |
| **Profile** | `reviews.profile` | **`chill`** (default): Balanced feedback focused on bugs, logic errors, and significant issues.<br>**`assertive`**: Stricter, more thorough feedback including minor style/nitpick suggestions. |
| **Path filters** | `reviews.path_filters` | Glob patterns to include or exclude files from review (e.g., `!dist/**`, `!**/package-lock.json`). Prefix with `!` to ignore. |
| **Path instructions** | `reviews.path_instructions` | Custom review rules scoped to specific folders/globs (e.g., RBAC checks in `backend/src/routes/**`, Signal race checks in `frontend/src/app/**/*.ts`). |
| **Code guidelines** | `knowledge_base.code_guidelines` | **`enabled`**: Auto-detects coding guideline files (`AGENTS.md`, `CLAUDE.md`, `.cursorrules`, etc.).<br>**`filePatterns`**: Extra repo paths (or `repo:path`) to include as guidelines. |
| **Multi-repo analysis** | â€” (Web UI / Linking) | Connects up to 10 related repositories (e.g., separate frontend + backend repos) so CodeRabbit can catch cross-repo breaking changes. |
| **Progress updates** | `reviews.commit_status` | Posts a GitHub Check Run (`CodeRabbit`) showing live review progress and final outcome. |
| **Fail on error** | `reviews.fail_commit_status` | Marks the commit status/check as `failure` if CodeRabbit encounters an error and cannot complete the review. |

#### Auto Approvals (`reviews.auto_approvals`)

> **Important:** Do **not** set `reviews.request_changes_workflow` alongside `reviews.auto_approvals`. CodeRabbit treats them as conflicting and disables auto-approvals for safety if both are present.

| Setting | YAML Key / Option | Purpose |
| :--- | :--- | :--- |
| **Enabled** | `reviews.auto_approvals.enabled` | Lets CodeRabbit automatically approve PRs that pass your thresholds. |
| **Min blocking severity** | `min_blocking_severity` | Lowest issue severity (e.g., `high`, `medium`) that blocks auto-approval; lower-severity findings remain advisory. |
| **Approve on skipped review** | `approve_on_skipped_review` | Auto-approves the PR even if the review was skipped (e.g., only ignored files changed). |
| **Max merge / security risk** | `max_merge_risk` / `max_security_risk` | Caps the AI-assessed merge or security risk level allowed for auto-approval. |
| **Allow author approval** | `allow_author_approval` | Lets the PR author run `@coderabbitai approve` or `@coderabbitai resolve` on their own PR. |
| **Overrides / Requested reviewers** | `overrides` | Rules to bypass auto-approval restrictions for specific teams/paths, or restrict overrides to requested reviewers. |
| **Risk instructions** | `merge_risk_instructions` / `security_risk_instructions` | Custom prompts telling CodeRabbit what counts as high merge or security risk in your codebase. |

---

### C. Automatic Reviews (`reviews.auto_review`)

| Setting | YAML Key | Purpose |
| :--- | :--- | :--- |
| **Enabled** | `reviews.auto_review.enabled` | Master switch for automatic PR reviews. |
| **Description keyword** | `description_keyword` | If set, CodeRabbit only auto-reviews PRs whose description contains this keyword. Leave blank to review all PRs. |
| **Incremental review** | `auto_incremental_review` | Automatically reviews new commits pushed to an already-open PR (reviewing only the new diff). |
| **Pause after reviewed commits** | `pause_after_reviewed_commits` | Stops auto-reviewing after *N* (default `5`) reviewed commits on the same PR to avoid noise. Resume with `@coderabbitai resume`. |
| **Labels** | `labels` | Restricts auto-reviews to PRs that have specific labels. Leave empty to review regardless of labels. |
| **Drafts** | `drafts` | When `false`, draft PRs are skipped until marked **Ready for review**. |
| **Base branches** | `base_branches` | Target branches (such as `main`, `develop`, `staging`) that trigger auto-reviews. |

---

### D. Review Output, Chat, Metadata & Tools

| Setting | YAML Key | Purpose |
| :--- | :--- | :--- |
| **Summary** | `reviews.high_level_summary`<br>`high_level_summary_placeholder`<br>`high_level_summary_instructions` | Places a high-level summary in the PR description (replacing `@coderabbitai summary`) using your custom formatting instructions. |
| **Walkthrough** | `reviews.collapse_walkthrough`<br>`review_status`<br>`changed_files_summary`<br>`sequence_diagrams`<br>`assess_linked_issues`<br>`related_issues` / `related_prs` | Controls whether the walkthrough comment is collapsed in `<details>` and toggles each walkthrough section (file summary, sequence diagrams, linked issues/PRs). |
| **Chat** | `chat.auto_reply` | Lets contributors reply to and chat with `@coderabbitai` on PRs. |
| **Metadata (Labels & Reviewers)** | `reviews.suggested_labels`<br>`auto_apply_labels`<br>`suggested_reviewers`<br>`auto_assign_reviewers` | Suggests labels/reviewers in the walkthrough without applying them (`auto_apply_*` / `auto_assign_*` control automatic assignment). |
| **Tools** | `reviews.tools` | Configures static analyzers and scanners (e.g., `eslint`, `gitleaks` for catching leaked secrets/API keys). |
| **Fun / Poem** | `reviews.poem` | Controls whether CodeRabbit includes an optional poem in the walkthrough. |

---

## 4. Useful `@coderabbitai` PR Commands

| Command | Effect |
| :--- | :--- |
| `@coderabbitai configuration` | Prints the final merged YAML config and shows which layer each setting came from. |
| `@coderabbitai review` | Triggers a full incremental review on the PR. |
| `@coderabbitai summary` | Regenerates the high-level PR summary. |
| `@coderabbitai pause` / `@coderabbitai resume` | Pauses or resumes automatic reviews (and CI follow-ups) on the PR. |
| `@coderabbitai resolve` | Marks CodeRabbit's review threads as resolved. |
