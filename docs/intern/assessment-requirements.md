# Assessment requirements and evaluation

This document turns the supplied Frigga Cloud assessment email into a project-facing requirements reference.

## Required technology

The application must use all four parts of MERN:

| Technology | Required role in the application |
| --- | --- |
| MongoDB | Persist application data. |
| Express.js | Expose backend HTTP APIs and middleware. |
| React.js | Render the user-facing application. |
| Node.js | Run the backend server and API. |

Supporting packages may be chosen to improve development, but they do not replace the required stack.

## Application development expectations

- Identify a practical problem and define the application's users and main workflows.
- Build a functional React frontend.
- Implement Node.js and Express APIs.
- Connect the API to MongoDB for persistent storage.
- Validate input and handle expected errors in a clear, consistent way.
- Organize the code into understandable, maintainable modules.
- Keep the interface usable for the intended workflows.

## Quality expectations

- Use readable naming and consistent conventions.
- Separate responsibilities such as request routing, persistence, and interface rendering.
- Handle common issues such as invalid input, missing records, and database connection failures.
- Do not include secrets or real credentials in the repository.
- Make setup and run instructions complete enough for another person to follow.

## Testing and debugging expectations

The email expects the candidate to test major workflows, identify and fix bugs, and validate API responses and database operations. Record the actual checks performed, their results, and any known limitations in the project documentation. A checklist is in [the validation and delivery plan](../development/validation-and-delivery.md).

## Mandatory Code0 use and evidence

The assessment names the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) as a required development tool. It may assist with understanding the application, component development, API creation, database integration, debugging, refactoring, or testing.

The repository README must explain how Code0 was used. The submission must include **3–5 specific activities** and for each activity explain:

1. What task was being worked on.
2. How Code0 assisted.
3. What the candidate independently inspected, ran, or reasoned through.
4. The verified outcome or remaining issue.

Only document activities that actually happened. Do not fill the activity log with planned or hypothetical usage. A reusable log table is in [the delivery checklist](delivery-checklist.md).

## Required public repository contents

The GitHub repository README is expected to include:

1. Project name and description.
2. Features and functionality.
3. Technologies used.
4. Application architecture where relevant.
5. Setup and installation instructions.
6. Run instructions.
7. Screenshots or a short demonstration.
8. AI development experience, including how Code0 was used.
9. Three to five specific Code0 tasks, with independent verification and outcomes.

Include known limitations and testing notes as part of the documentation so reviewers can distinguish implemented behavior from planned behavior.

## Evaluation weights

| Area | Weight | Evidence the project should provide |
| --- | ---: | --- |
| Technical skills and implementation | 25% | Working client, API, database integration, and clear implementation choices. |
| Code quality and maintainability | 20% | Focused modules, readable code, validation, and consistent error handling. |
| Problem-solving abilities | 15% | A well-scoped practical problem and coherent workflows. |
| AI tool usage | 15% | Accurate Code0 activity log plus candidate verification. |
| Application functionality and testing | 10% | Demonstrated primary workflows and recorded validation results. |
| GitHub repository and documentation | 10% | Public repository, useful README, setup instructions, and demo material. |
| Independent understanding | 5% | Candidate can explain the architecture, data flow, and implementation. |

## Submission timing

The time limit is **72 hours after email receipt**. The exact due time cannot be calculated from the email text alone; use the message's received timestamp. Prepare the repository and demo before the final hours so there is time to verify access and links.
