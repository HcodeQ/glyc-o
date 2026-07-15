"use server"

// Authentication is now handled entirely by Clerk.
// Login, signup, and logout are managed via Clerk's components and hooks:
//   - <SignIn /> / <SignUp /> → app/(auth)/login|signup
//   - useClerk().signOut()    → navigation.tsx
// This file is kept for any future server-side auth helpers.
