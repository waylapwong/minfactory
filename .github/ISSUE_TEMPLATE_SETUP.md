# GitHub Issue Template Setup

The Task, Feature, Epic, and Bug forms assign their matching native GitHub issue type. Investigation work should use the Task form; there is no separate Spike form or type.

## Account-level issue fields

Native issue types and fields are managed in GitHub settings, not in this repository. Before relying on `Priority` and `Effort`, verify the existing account-level settings:

- Reuse the existing `Priority` field and ensure it has `Urgent`, `High`, `Medium`, and `Low` options.
- Reuse the existing `Effort` field and ensure it has `High`, `Medium`, and `Low` options.
- Make both fields visible to the intended issue viewers. These fields are account-level, so changing visibility may affect other repositories.
- Pin both fields in the issue view for each of `Task`, `Feature`, `Epic`, and `Bug`.
- Do not set a default value, and do not remove or replace unrelated issue types or fields.

After updating settings, preview each form and confirm its assigned type and the visibility of both fields. The repository cannot configure or verify these account-level settings.
