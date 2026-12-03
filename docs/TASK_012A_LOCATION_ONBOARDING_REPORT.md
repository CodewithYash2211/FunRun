# Task 012A · Location onboarding

After email verification and profile setup, **Allow location** used the Run/Walk GPS acquisition routine. That routine could reject approximate permission or time out without a position even after Android had granted permission. The account screen reported the acquisition failure and never finished onboarding.

Onboarding now requests foreground permission and accepts precise or approximate access. FunRun saves onboarding completion per account and opens Home as soon as permission is granted. It checks for a position later when a feature needs one. When device location services are off or permission is permanently denied, FunRun offers **Open Settings**. **Skip location** remains available and leads to the existing notification preferences. Granting location and going directly Home leaves notification permission for later.

The recording flow still requires a fresh measured GPS fix within 20 metres and checks precise access where required. Task 012A ships in the v1.0.2 base APK with Task 012B. [OTA and APK verification](TASK_012B_OTA_REPORT.md)

## Verification

- 38 focused mobile tests passed, including approximate permission, no GPS acquisition during native onboarding, denied permissions, duplicate taps, restart persistence, the 20 m recording threshold, and pause/resume.
- A Chrome walkthrough with isolated fixtures completed signup, an eight-digit OTP, profile setup and permission grant without a GPS position. It reached Home and restored the completed session after reload.
- The Android bundle was checked for the onboarding fix. The owner physically verified recording and activity saving with this release runtime. A fresh-account Android onboarding walkthrough with weak indoor GPS remains unverified.
