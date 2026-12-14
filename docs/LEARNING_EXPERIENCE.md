# Daily learning experience

The daily-learning workspace brings materials, tasks, and formative practice
forward in the LMS while keeping the official exam flow independent. Protected
routes compose the role-facing pages; feature hooks own request state and cache
updates; typed services define the API boundary. The API remains authoritative
for course membership, scoring, and publication. See the
[architecture guide](ARCHITECTURE.md) for the shared route and data flow.

## Student workspace

| Route | Student task |
|---|---|
| `/student/materials` | Read course materials, view protected images, and record completion. |
| `/student/assignments` | Review instructions and due dates, submit a text response with an optional attachment link, and read teacher feedback and rubric scores. |
| `/student/practice` | Take formative quizzes, use allowed attempts, and review answers after submission. |
| `/student/announcements` | Read published notices for enrolled courses. |
| `/student/calendar` | Scan published task deadlines, exam start times, and scheduled announcements. |

The student dashboard and course navigation surface learning actions alongside
the established official exam and result pages. Formative quiz scores do not
change official exam results.

Unsubmitted assignment answer text is kept in the current browser tab for up to
seven days so a refresh does not erase it. Drafts are separated by account,
course, and assignment, and cleared after a successful submission or logout.
Attachment links are not stored with the draft. Browser storage can be disabled,
so the form reports when a draft could not be saved. Practice-quiz answers use
the same session-only approach, scoped to the student, quiz, and server attempt.
Students explicitly resume an open attempt from the quiz list; the API reports
whether an unfinished attempt exists and remains authoritative for attempt
limits and submission status.
Returned assignments can be revised and resubmitted only while the task remains
published and its deadline is still open.

## Teacher workspace

| Route | Teacher task |
|---|---|
| `/teacher/materials` | Create and arrange course materials, add structured content and protected images, set reading-time estimates, and manage workbook transfer. |
| `/teacher/assignments` | Create tasks, define optional scoring criteria, review submissions, and give feedback. |
| `/teacher/practice` | Draft, edit, and publish formative quizzes with optional material links and answer explanations. |
| `/teacher/announcements` | Draft, schedule, edit, and publish course notices. |
| `/teacher/learning-insights` | Review course-level progress and activity aggregates without student names. |

Teachers can manage a course only when assigned to it. Curriculum coordination
and school-admin access continue to follow the API's separate role rules.

## Content and assessment behavior

The material editor stores a structured document rather than arbitrary HTML.
Its toolbar supports headings, inline formatting, alignment, lists, quotes,
and links. Images are resized/compressed in the browser and uploaded as
protected attachments; the material document stores attachment references.
Students receive image bytes through the protected material route.

Practice quizzes use their own course, question, attempt, and answer records.
Questions use one-correct-answer multiple choice. The server calculates scores
and enforces question and attempt limits. Before submission, student responses
omit correct options and explanations. The submitted review then shows the
result and per-question feedback. This feature does not reuse or modify
official exam attempts, answer snapshots, or result publication.

Assignment rubrics divide a task's maximum score into criteria. Teachers score
each criterion while grading; students see criterion feedback with the returned
submission. The API validates the rubric total and each score.

## Workbook behavior and visual style

The teacher workbook panel provides an XLSX template, course export, and import
feedback. The workbook contains a guide plus separate material, assignment,
and quiz sheets. Its dark evergreen title, green headers, lime accent, pale
sage row bands, and Aptos typography take cues from the Absensi CN workbook
while using the LMS palette and labels.

Imports are course-scoped, validated as a whole, and created as drafts. A
conflict or invalid row rejects the complete workbook, and teachers review the
result in the LMS before publishing. The workbook does not carry protected
image attachments; add those through the material editor. Workbook exports can
include quiz answer keys and task rubrics, so use school-approved storage.

The API owns the exact XLSX field limits, course checks, and transaction
behavior. See the [daily learning API contract](../../lms-cn-api/docs/DAILY_LEARNING.md)
for those rules.

## Implementation boundaries

- `src/app/(protected)/student` and `src/app/(protected)/teacher` compose the
  role-specific routes.
- `src/features/materials` owns the editor, reader, attachment references,
  and workbook panel; `src/services/materials.service.ts` and
  `src/services/learning.service.ts` make the typed requests.
- `src/features/assignments` owns rubric editing, grading, student submissions,
  and feedback through `src/services/assignments.service.ts`.
- `src/features/practice` owns quiz authoring and student attempts through
  `src/services/practice.service.ts`.
- `src/features/learning` owns announcements and the learning calendar.
- `src/features/analytics` owns student dashboard progress and teacher
  aggregates.
- Routes in `src/app/(protected)` compose these features and keep loading
  skeletons shaped for their destination.

Keep shared UI business-agnostic and expose cross-feature hooks only through a
feature's public `index.ts`. Follow the [design system](DESIGN.md) for tokens,
forms, focus, responsive layout, and motion. The current Playwright suite does
not yet cover each new workflow; see [testing and verification](TESTING.md).
The API contract and database behavior are documented in the
[daily learning API guide](../../lms-cn-api/docs/DAILY_LEARNING.md).
