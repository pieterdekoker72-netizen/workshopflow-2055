# Workshop Flow - Status: DELIVERED v1

## Done
- API: workers, jobs (CRUD, progress updates, history), dashboard/stats (bottleneck+overdue), upload (presign+view), all zValidator'd
- DB seeded with 5 workers, 7 jobs across all statuses (fabrication/metalwork theme)
- Web dashboard: kanban board by status, bottleneck banner, worker rail, job detail drawer (priority/assign/deadline/ETA/status editing + photo history), new job dialog, live stat counters, dark industrial theme
- Mobile: worker picker (no auth, pick from list, persisted via AsyncStorage), job list (my jobs / others / completed), job detail with stage buttons, camera/gallery photo upload, notes, progress history
- Both bun run build (web) and tsc --noEmit (mobile) pass clean
- Web dev running on 4200, mobile dev running on tmux session "mobile" on 4300

## Notes / possible follow-ups
- Bottleneck threshold: 4h stuck in waiting/blocked status, or past deadline/ETA — tune STUCK_THRESHOLD_HOURS in jobs.ts if needed
- No formal auth per user's request — worker identity is just a device-local profile pick
- Priority reordering is dropdown-based, not drag-and-drop — can add if wanted
