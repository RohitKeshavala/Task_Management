# CodeRabbit Plans and Pricing

CodeRabbit offers plans for individual developers, teams, and enterprises. The main difference is how much code-review automation, team workflow management, security analysis, and administrative control you get.

As of December 2026, the current paid plans are **Essentials**, **Team**, **Advanced**, and **Enterprise**. There is also a free option for open-source projects and a 14-day free trial.

---

## 1. All plans at a glance

Prices are in USD, per developer per month. Paid plans offer a 20% discount with annual billing.

| Plan | Monthly billing | Annual billing |
| --- | --- | --- |
| Free (open source) | $0 | $0 |
| Essentials | $30 | $24 |
| Team | $60 | $48 |
| Advanced | $90 | $72 |
| Enterprise | Custom | Custom |

Prices are from CodeRabbit's [official pricing page](https://www.coderabbit.ai/pricing?utm_source=chatgpt.com) and [official FAQ](https://www.coderabbit.ai/FAQ?utm_source=chatgpt.com). The paid plans are priced per developer who creates pull requests, rather than charging for every member of the organization.

---

## 2. What is included in each plan?

### Free / Open source — Free

Best for open-source maintainers and developers evaluating CodeRabbit.

- Unlimited public repositories.
- Free AI code reviews on public repositories.
- IDE and CLI code review access, subject to free-tier limits.
- Basic pull-request summaries.
- Private-repository AI reviews require a paid plan or trial.

### Essentials — $24–30/mo

The core AI code-review plan for individual developers and small teams.

- AI reviews on pull requests and in the CLI.
- One-click fixes, customizable learnings, and coding-agent loops.
- Built-in pre-merge checks, linters, and SAST integrations.
- Agentic chat, MCP connections, and Jira/Linear integrations.
- Includes **5 PR reviews per developer per hour**, subject to the Fair Usage Policy.

### Team — $48–60/mo

Everything in Essentials, plus more automation for team development workflows.

- Triage and expanded Change Stack capabilities.
- Custom pre-merge checks.
- Unit-test generation, merge-conflict resolution, and code simplification.
- Post-merge actions and higher product limits.
- Multi-repository analysis across up to **5 repositories** and **10 MCP connections**.
- Includes **8 PR reviews per developer per hour**.

### Advanced — $72–90/mo

Everything in Team, plus deeper architectural and security analysis.

- Blast-radius and architectural-impact analysis.
- Security review of every pull request.
- Continuous security monitoring.
- Higher limits: up to **10 repositories** and **15 MCP connections**.
- Includes **10 PR reviews per developer per hour**.

### Enterprise — Custom pricing

Everything in Advanced, plus organization-level controls and deployment options.

- Custom roles and permissions (RBAC), SSO, and audit logging.
- API access, multi-organization support, and self-hosting.
- Dedicated support, SLA, and technical enablement.
- Flexible deployment, including EU SaaS and custom setup.
- Enterprise vendor security reviews and contract support.
- Includes **12 PR reviews per developer per hour**.

The feature and limit comparison is based on CodeRabbit's [plan comparison](https://www.coderabbit.ai/pricing?utm_source=chatgpt.com). Higher review limits are hourly allowances, not a total cap on the number of pull requests.

---

## 3. The biggest differences between plans

| Feature | Essentials | Team | Advanced | Enterprise |
| --- | --- | --- | --- | --- |
| AI PR reviews | Yes | Yes | Yes | Yes |
| Custom pre-merge checks | No | Yes | Yes | Yes |
| Unit-test generation | No | Yes | Yes | Yes |
| Multi-repo analysis | 1 repo | 5 repos | 10 repos | 20 repos |
| Security review of every PR | No | No | Yes | Yes |
| Continuous security monitoring | No | No | Yes | Yes |
| SSO, custom RBAC, audit logs | No | No | No | Yes |
| Self-hosting | No | No | No | Yes |

The most important distinction is:

- **Essentials** focuses on reviewing code and finding bugs.
- **Team** adds automation around the development workflow.
- **Advanced** adds security and architectural analysis.
- **Enterprise** adds organization-wide security, administration, and deployment controls.

---

## 4. Additional charges to know about

CodeRabbit has optional usage-based products that are billed separately from the base subscription.

| Additional product | Pricing |
| --- | --- |
| Reviews beyond included limits | $0.25 per reviewed file |
| CodeRabbit Agent | $0.40 per agent minute |
| CodeRabbit Security Scan | Variable, usage-based pricing |

Usage-based reviews are available on eligible plans after reaching the included hourly allowance. Administrators can configure a spending cap. Enterprise customers can arrange usage-based billing with their account team.

Full-codebase security scans are separate from the continuous security monitoring included in Advanced and Enterprise.

Source: [CodeRabbit pricing and usage details](https://www.coderabbit.ai/pricing?utm_source=chatgpt.com).

---

## 5. Which plan makes sense for your PR review bot?

Since you are already using CodeRabbit for PR reviews and are working on your own PR review bot, the decision mainly depends on whether you need simple code review or more advanced automation.

- **Essentials:** Suitable if you mainly want AI reviews, bug detection, inline comments, and one-click fixes.
- **Team:** Worth considering if you want CodeRabbit to help with custom quality gates, unit tests, merge conflicts, and post-merge workflows.
- **Advanced:** Most relevant if you need automated security reviews and architectural-impact analysis.
- **Enterprise:** Only necessary if your organization requires self-hosting, SSO, custom access controls, or dedicated enterprise support.

For your current use case, I would start with **Essentials** if your main requirement is code review. If you want CodeRabbit to perform more of the work around your PR review process, **Team** is the more relevant upgrade.

---

## 6. Important: old plan names

If you have seen older CodeRabbit documentation, you may find these names:

| Old plan name | Current plan name |
| --- | --- |
| Pro | Essentials |
| Pro Plus | Team |

The names were changed without requiring existing subscribers to take action. The underlying plans and pricing were retained at the time of renaming.

The 14-day free trial starts with **Advanced** features, so you can test the higher-tier capabilities before deciding which plan to purchase.

---

# CodeRabbit Advanced plan — detailed explanation

The Advanced plan is CodeRabbit's security-focused code-review plan. It includes everything in Team and adds deeper analysis of how code changes affect your application, along with continuous security monitoring.

For your PR review bot project, the most valuable additions are security review of every PR, blast-radius analysis, and architectural-impact analysis.

## 1. Pricing and limits

| Item | Advanced |
| --- | --- |
| Monthly billing | **$90** per developer, per month |
| Annual billing | **$72/month** |
| Included PR reviews | **10 per developer/hour** |
| Multi-repo analysis | **10 repositories** |
| MCP connections | **15** |

These are the published limits and prices. The hourly review allowance is subject to CodeRabbit's Fair Usage Policy; additional reviews may incur usage-based charges.

## 2. Core code-review features

Advanced includes the same core review capabilities as Essentials and Team.

### AI-powered pull request reviews

CodeRabbit reviews the code changes in your PR and provides:

- Inline comments highlighting potential bugs and code-quality issues.
- A summary explaining what the PR changes.
- Suggestions for fixing problems.
- Context-aware analysis using the surrounding codebase.

For example, if a PR introduces a Node.js API endpoint that fails to validate user input, CodeRabbit can identify the missing validation and suggest a fix.

### One-click fixes

You can apply supported code-review suggestions directly from the PR instead of manually editing every issue.

This is useful for common fixes such as missing checks, incorrect conditions, and certain code-quality problems.

### Learnings and agentic chat

CodeRabbit can use feedback from previous reviews to adapt its review behavior.

You can also ask questions about the PR, such as:

- Why is this particular code considered risky?
- What other files could be affected by this change?
- How can I fix this issue without changing the existing API behavior?

### Pre-merge checks

CodeRabbit supports built-in pre-merge checks, linters, and static application security testing (SAST) integrations.

These help identify problems before code is merged into the main branch.

## 3. Advanced-only features

These are the main reasons to choose Advanced over Team.

### A. Blast-radius analysis

Blast-radius analysis identifies the parts of your application that may be affected by a code change, even if those files are not directly modified in the PR.

For example, imagine you change an authentication middleware in your Node.js application.

The middleware is used by 20 API endpoints. A normal review may focus on the middleware file, while blast-radius analysis can identify the downstream endpoints and dependencies that could be affected.

It helps answer:

- Which other modules depend on this code?
- Could this change break existing API functionality?
- Which components should be tested before merging?

This is particularly useful in larger applications with many interconnected modules.

### B. Architectural-impact analysis

Architectural-impact analysis examines how a PR changes the structure and responsibilities of your application.

For example, suppose you change a service from directly accessing MongoDB to using a repository layer.

The change may affect how different modules interact, even if the code compiles and the tests pass.

Architectural analysis can help identify:

- Changes to relationships between modules.
- Changes to system-level responsibilities.
- Potential architectural problems introduced by the PR.

The difference from blast-radius analysis is that blast-radius focuses on downstream effects, while architectural-impact analysis focuses on how the system's design and relationships change.

### C. Security review of every PR

Advanced includes security-focused analysis of every pull request.

For example, suppose a developer introduces an API endpoint that accepts a user ID and fetches a user's account information.

A security review could identify potential problems such as:

- Missing authorization checks.
- Insecure access to another user's data.
- SQL or NoSQL injection risks.
- Unsafe handling of sensitive information.

CodeRabbit can provide security findings with information about severity, exploitability, and reachability, helping developers understand which vulnerabilities are most important to fix.

This is especially useful for authentication, authorization, payment, and user-data-related changes.

### D. Continuous security monitoring

This feature extends security analysis beyond individual PR reviews.

It monitors repositories and pull requests for security issues, helping teams identify vulnerabilities as their code evolves.

For example, if a vulnerability is introduced into a repository through a change, the security monitoring capabilities can help detect and prioritize the issue.

The main benefit is that security review becomes part of the development workflow rather than a separate activity performed only before a release.

## 4. Other features inherited from Team

Advanced also includes Team's additional workflow automation features.

| Feature | What it does |
| --- | --- |
| PR triage | Prioritizes pull requests and helps developers decide what to review first. |
| Custom pre-merge checks | Lets you define additional conditions that must be satisfied before merging. |
| Unit-test generation | Helps generate tests for the changed code. |
| Merge-conflict resolution | Assists with resolving conflicts between branches. |
| Code simplification | Suggests ways to make code cleaner and easier to maintain. |
| Post-merge actions | Automates certain activities after a PR is merged. |
| Multi-repo analysis | Uses context from related repositories to improve reviews. |

For example, you could use custom pre-merge checks to enforce specific project rules, such as requiring tests for certain changes or ensuring that particular quality conditions are met.

## 5. What Advanced does not include

There are some important limitations to understand before purchasing.

| Capability | Advanced plan |
| --- | --- |
| Security review of every PR | Included |
| Continuous security monitoring | Included |
| Full-codebase security scan | Separate usage-based product |
| Enterprise SSO and custom roles | Not included |
| Self-hosted deployment | Not included |
| Dedicated enterprise support | Not included |

The full-codebase security scan is a separate product called CodeRabbit Security Scan. It is not automatically included in the Advanced subscription.
