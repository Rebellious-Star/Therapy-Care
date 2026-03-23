# Therapy & Care - Product Requirements Document

## Problem Statement
Build a full-stack website connecting users with therapists, featuring Three.js animations, multi-role authentication (Patient, Doctor, Healthcare Provider, Admin), consultation booking, reports, prescriptions, emergency features, and a Comfort Zone with mini-games.

## Architecture
- **Frontend**: React 19 + Three.js (vanilla) + Framer Motion + Tailwind + Shadcn UI
- **Backend**: FastAPI + MongoDB (Motor async driver)
- **Auth**: Manual (bcrypt + session cookies) + Emergent Google OAuth
- **Three.js**: Vanilla implementation (avoids visual-edits R3F conflict)

## User Personas
1. **Patient**: Seeks therapy, books consultations, views reports/prescriptions
2. **Doctor/Therapist**: Manages appointments, uploads reports, prescribes medicine
3. **Admin**: Manages users, views complaints, ban/softban controls
4. **Healthcare Provider**: Future feature (institutional access)

## Core Requirements
- Three.js animated intro page
- Role-based authentication (Patient, Doctor, Admin)
- Patient signup with health data (height, weight, DOB, blood type, allergies, GPS location)
- Captcha on signin
- Patient dashboard: Home, Guide, Consultation, Reports & Complaints, Medicine & Emergency, Settings, Comfort Zone
- Doctor dashboard: Home, Appointments, Upload Reports, Prescribe, Settings
- Admin panel: User management with ban/softban/unban, complaint viewing
- Comfort Zone: Pastel pink theme with Memory Match, Breathing Exercise, Color Zen mini-games
- Emergency button with location-based currency conversion for fine amount
- Theme switching in settings
- Mock Zoom links for consultations

## What's Been Implemented (March 23, 2026)
- [x] Three.js particle animation intro
- [x] Role selection (Patient, Doctor, Healthcare Provider)
- [x] Patient 3-step signup (personal info, health data, location with GPS)
- [x] Patient/Doctor signin with captcha
- [x] Admin login with hardcoded credentials
- [x] Emergent Google OAuth integration
- [x] Patient dashboard with 7 tabs
- [x] Doctor dashboard with 5 tabs
- [x] Admin panel with user management
- [x] Consultation booking with date/time selection
- [x] My Consultations with Join/Reschedule logic
- [x] Reports viewing & Complaint filing
- [x] Medicine & Emergency with currency conversion
- [x] Settings with theme options & delete account
- [x] Comfort Zone with 3 mini-games
- [x] Full backend API (22+ endpoints)

## Prioritized Backlog
### P0 (Done)
- All core features listed above

### P1
- Doctor ratings/review system after consultation
- Real-time notification system
- Profile photo upload (file upload not just URL)
- Consultation history with detailed notes
- Advanced complaint status tracking

### P2
- Healthcare Provider role implementation
- Video call integration (real Zoom/WebRTC)
- Payment processing for consultations
- Email notifications for appointments
- Chat messaging between patient and doctor
- More mini-games in Comfort Zone
- Appointment reminders

## Next Tasks
1. Implement doctor rating system after completed consultations
2. Add real-time notifications for upcoming appointments
3. Build Healthcare Provider role features
4. Add file upload for doctor photos and patient documents
5. Implement payment integration for consultation fees
