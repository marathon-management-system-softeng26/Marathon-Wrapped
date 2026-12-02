# Maintenance handover note

**Project:** Marathon Wrapped, Soekarno Run 2027 prototype
**Purpose:** Explains what the client receives and how to access the hosted Marathon Wrapped prototype.
**PDF copy:** [maintenance-handover-note.pdf](maintenance-handover-note.pdf) (one page)

## Delivered project

Marathon Wrapped is a mobile-first web application for personalized race recaps. The delivered scope covers the Soekarno Run 2027 event, including the 5K and 10K categories, BIB-linked race records, pace and split information, matched race photos, runner photo uploads, organizer result management, and downloadable recap images. The application uses Next.js for the web interface and server routes, Supabase for authentication, database records, and photo storage, and Vercel for hosting. ScoreNow results are imported and published into the project data before they appear in runner recaps.

## Client access

The client will be added as a collaborator to the relevant Vercel project and Supabase project. This provides access to the hosted deployment, deployment history, project settings, database dashboard, authentication settings, storage, and service health.

After accepting the invitations:

1. Open the Vercel project and confirm that the latest deployment is marked Ready.
2. Open the Supabase project and confirm that the database, Authentication, and Storage sections are accessible.
3. Open the deployed application, sign in with an approved account, and check a demonstration runner's recap.
4. Open the organizer area only with an account that has organizer access.

## Operational notes

The prototype depends on the configured Supabase and Vercel project settings. Keep environment variables, authentication settings, database policies, storage policies, and deployment settings unchanged unless the project team agrees to a change.

## Excluded from this handover

Strava integration is not part of the delivered feature set. Live timing hardware, registration and payment processing, direct FotoYu marketplace integration, facial recognition, automatic social-media posting, and additional race events are also outside the prototype scope.

## Support

The client can review the application through Vercel and the project data through Supabase. A project walkthrough can be arranged if the client needs help with deployment checks, organizer access, or demonstration data.
