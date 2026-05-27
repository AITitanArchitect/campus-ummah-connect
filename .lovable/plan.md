# Expand Muslim Community Platform

Build out the system into a full community network with directory, posts, and badges — while keeping the existing Circles intact.

## 1. Make "Browse Public Circles" work
- Add a `/circles` page listing all circles where `is_private = false`.
- Wire the Dashboard's "Browse Public Circles" button to navigate there.
- Each card shows name, description, member count, and a "Join" button (creates an approved `circle_memberships` row for public circles).

## 2. Extended profile (the directory data)
Add columns to `profiles`:
- `role_type` enum: `student | alumni | leader | ostadh` (replaces simple student/ostadh distinction for display; keep existing `role` for auth gating)
- `current_location` (city/country)
- `organization` (where they work/study now)
- `position` (job title / role at org)
- `field_of_study` / `profession`
- `graduation_year`
- `willing_to_help` boolean
- `contact_visible` boolean
- `phone`, `whatsapp` (optional, only shown if contact_visible)

## 3. Member Directory `/directory`
- Searchable, filterable list of all users.
- Filters: role type (student/alumni/leader/ostadh), university, location, organization, "willing to help".
- Each card shows name + badge (color-coded by role_type), location, organization, position, and a "View Profile" link.
- Public profile page `/profile/:userId` with full info + posts.

## 4. Community Posts Feed `/feed`
A public-by-default board so users can post help requests and offers.
New table `posts`:
- `id, author_id, category, title, body, location, created_at, updated_at`
- `category` enum: `job_offer | job_seek | marriage_support | masjid_contribution | mentorship | general_help | announcement`
- `is_active` boolean

New table `post_comments` for discussion on each post.

Feed shows posts with filters by category and location. Author's badge is shown on each post.

## 5. Badges
Visual badge component used in directory, feed, and circle members:
- Student — emerald
- Alumni — gold
- Leader — deep purple
- Ostadh (Imam/Mentor) — rich gold with star icon

Badges are derived from `profiles.role_type`.

## 6. Navigation
Add a top nav (after login) with: Dashboard, Circles, Directory, Feed, Settings.

## 7. Settings: complete-your-profile form
Extend Settings page so users can fill in all new profile fields.

## Technical notes
- New migration: extend `profiles`, create `posts`, `post_comments`, plus RLS + GRANTs.
- `posts` readable by all authenticated users; insert/update/delete by author only.
- `post_comments` same model.
- Public circles: SELECT policy already allows `NOT is_private`. Add a self-join INSERT policy so any authenticated user can join a public circle directly.
- Directory uses existing `profiles` "Anyone can view profiles" policy.

After approval I'll write the migration, then build the pages and nav.
