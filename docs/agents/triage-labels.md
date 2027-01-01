# Triage Labels

Maps the five canonical triage roles to the labels used in this repo's issue tracker.

| Role              | Label in our tracker | Meaning                                  |
| ----------------- | -------------------- | ---------------------------------------- |
| `needs-triage`    | `needs-triage`       | Maintainer needs to evaluate this issue  |
| `needs-info`      | `needs-info`         | Waiting on reporter for more information |
| `ready-for-agent` | `ready-for-agent`    | Fully specified, ready for an agent      |
| `ready-for-human` | `ready-for-human`    | Requires human implementation            |
| `wontfix`         | `wontfix`            | Will not be actioned                     |

Priority source: board

`board` is the priority field of the project board, **Mimica**, with the options P0, P1 and P2
(highest first). An issue without a value there has no priority.

When a role is mentioned (e.g. "apply the ready-for-agent label"), use the label from this
table.
