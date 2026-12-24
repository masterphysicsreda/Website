# Science Gate: publishing the iOS and Android app

The app is a native shell (Capacitor 9) that opens https://science-alanjal.pages.dev, so every update to the website appears in the app at once. You only build a new app version when something native changes (icon, name, plugins).

- **App name:** Science Gate · **Bundle / package ID:** `com.alanjal.sciencegate`
- **Android:** minimum Android 8 (API 26), targets API 37 (Google Play requires 36 or higher for new apps).
- **iOS:** iPhone and iPad, iOS 16 or later.
- **Native features:** splash screen, status bar matched to the theme, offline screen, Android back button, light vibration on main buttons, phone share sheet for downloads (roster templates, files), opening science-alanjal.pages.dev links in the app.
- **Builds:** GitHub Actions in the `Website` repository → **Actions** tab → "Android app" / "iOS app" → **Run workflow**.

---

## 1. Accounts you need (one time)

| Store | Account | Cost |
|---|---|---|
| Google Play | Google Play Console developer account (an **Organization** account for the school is best; it needs a D-U-N-S number) | US$25 once |
| App Store | Apple Developer Program (an **Organization** for the school needs a D-U-N-S number; an individual account shows your own name as the seller) | US$99 a year |

## 2. Android → Google Play

1. **Test now:** Actions → "Android app" → Run workflow. When it finishes, download the artifact `science-gate-android-N` and install `app-debug.apk` on an Android phone.
2. **Create the upload key** (once, on your computer with Java installed):
   ```
   keytool -genkeypair -v -keystore upload.jks -alias sciencegate -keyalg RSA -keysize 2048 -validity 10000
   ```
   Keep `upload.jks` and its passwords somewhere safe and **never** put them in the repository.
3. **Add GitHub secrets:** repository → Settings → Secrets and variables → Actions → New repository secret:
   - `ANDROID_KEYSTORE_BASE64`: the output of `base64 -w0 upload.jks` (Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("upload.jks"))`)
   - `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`sciencegate`), `ANDROID_KEY_PASSWORD`
4. Run the workflow again. The artifact now also has `app-release.aab`.
5. **Play Console:** Create app → name "Science Gate", app, free. Fill in **App content** (privacy policy URL, data safety, target audience, content rating, ads = none, government app = no). Then Testing → Internal testing → Create release → upload `app-release.aab`.
6. Google Play requires new personal developer accounts to run a **closed test with at least 12 testers for 14 days** before production. Organization accounts do not have this rule.
7. **Later uploads, automatic:** in Play Console create a service account with release permission, then add its JSON key as secret `PLAY_SERVICE_ACCOUNT_JSON`. Run the workflow with "Upload to Google Play" ticked, and it sends a draft to internal testing.
8. **App links (optional):** in Play Console → Setup → App signing, copy the **SHA-256** of the app signing key and ask Claude to add `/.well-known/assetlinks.json` to the site with it. Links to science-alanjal.pages.dev then open in the app.

## 3. iOS → App Store

You do **not** need a Mac: the build runs on GitHub's Mac computers.

1. **Test build:** Actions → "iOS app" → Run workflow (without "upload"). It checks that the app compiles.
2. In **App Store Connect** → Apps → "+" → New App: platform iOS, name "Science Gate", language English, bundle ID `com.alanjal.sciencegate` (register it first under Certificates, Identifiers & Profiles → Identifiers), SKU `sciencegate`.
3. **App Store Connect API key:** Users and Access → Integrations → App Store Connect API → generate a key with the **App Manager** role. Download the `.p8` file (only once).
4. **Add GitHub secrets:**
   - `APPSTORE_API_KEY_ID`: the key ID
   - `APPSTORE_ISSUER_ID`: the issuer ID shown above the keys
   - `APPSTORE_API_PRIVATE_KEY`: the whole text of the `.p8` file
   - `APPLE_TEAM_ID`: Membership details → Team ID
5. Run "iOS app" with **"Sign and upload"** ticked. After about 15 minutes the build appears in App Store Connect → TestFlight. Install it on your iPhone with the TestFlight app.
6. Fill in the App Store page (texts below, screenshots, privacy "nutrition label", age rating), choose the build, and **Submit for Review**.

## 4. What the reviewers need

- **A demo account.** Apple and Google cannot register and wait for teacher approval. Create one student and one teacher test account with sample content and put the login details in *App Review Information* (Apple) and *App access* (Google).
- **Privacy policy:** https://science-alanjal.pages.dev/privacy.html
- **Support URL:** https://science-alanjal.pages.dev/support.html
- **Account deletion** (required by both stores): in the app, My profile → Delete my account. For Google's "delete account URL" field, use the privacy page, which explains it.
- **Contact:** both stores need a real contact email and phone for the developer. Add a school contact email to `privacy.html` and `support.html` before submitting.

### Apple's "minimum functionality" rule (4.2)
Apple sometimes rejects apps that only show a website. In the review notes, explain that Science Gate is the school's learning platform with accounts, assigned courses, interactive practice, tests, teacher dashboards and grading, and list the native features above. If Apple still asks for more, good next native features are push notifications for new assignments and test reminders, and saving lessons for offline study.

### Students under 13
- **Apple:** don't choose the "Kids" category. It is meant for apps for young children and has strict rules on links and third-party content. Use **Education**, with an age rating of 4+ or 9+ from the questionnaire.
- **Google:** in *Target audience*, if you tick any age group under 13 the app enters the **Families** programme. That brings extra rules on ads, data and third-party SDKs (Science Gate has no ads or trackers). If the app is mainly for Grades 8–12, choose **13–15, 16–17 and 18+**.

## 5. Store texts

**Name:** Science Gate · بوابة العلوم
**Subtitle (Apple, 30 characters):** Science lessons, SAAT, exams
**Short description (Google, 80 characters):** Biology lessons, SAAT preparation and exam practice for Al-Anjal students.
**Category:** Education · **Keywords (Apple):** biology,science,SAAT,tahsili,exam,quiz,chemistry,physics,math,school,التحصيلي

**Full description (English):**
> Science Gate: learn science at your own pace
>
> Science Gate is a private self-learning platform created by Mr. Reda Elsayed to help his students study beyond the classroom. It brings lessons, practice and progress together in one place, so students can prepare for a lesson, review what they missed or move ahead when they are ready.
>
> What students can do
> • Study Biology, Chemistry, Physics and Grade 8 Science
> • Prepare for the SAAT (Grade 12)
> • Complete activities and assignments
> • Follow their own progress and see what to work on next
> • Keep track of quizzes, tests and tasks on a calendar
>
> Guided by a teacher
> Students learn independently, but not alone. Their teacher can follow their progress, see where they need support and give feedback.
>
> Private by design
> Science Gate is not open to the public. Students register with their email, and a teacher approves each account before it can be used.

**Full description (Arabic):**
> بوابة العلوم: تعلّم العلوم بالسرعة التي تناسبك
>
> منصة تعليمية خاصة أنشأها الأستاذ رضا السيد لمساعدة طلابه على التعلّم الذاتي خارج الصف. تجمع المنصة الدروس والأنشطة ومتابعة التقدّم في مكان واحد، ليتمكّن الطالب من التحضير للدرس أو مراجعة ما فاته أو التقدّم حين يكون مستعدًا.
>
> تشمل المنصة الأحياء والكيمياء والفيزياء وعلوم الصف الثامن، إضافةً إلى الاستعداد للاختبار التحصيلي لطلاب الصف الثاني عشر. ويتابع المعلم تقدّم كل طالب ويقدّم له الملاحظات والدعم عند الحاجة.
>
> المنصة غير متاحة للعامة، ولا يُفعَّل أي حساب إلا بعد موافقة المعلم.

**Distribution note:** because the app is only for approved students, Apple may suggest **unlisted distribution** instead of a public listing. The app is then hidden from App Store search and can be installed only through a direct link that you give your students. If you prefer that, request it on Apple's "Unlisted App Distribution" form after creating the app in App Store Connect.

**Review notes (Apple):**
> Science Gate is the learning platform of Al-Anjal Private Schools (Saudi Arabia). Students sign in with accounts approved by their teacher; please use the demo accounts below. Native features: offline screen, share sheet for exported files, Android-style back handling, haptics, theme-matched status bar, and in-app account deletion (My profile → Delete my account).

**Screenshots:** iPhone 6.9" (1320×2868) and iPad 13" (2064×2752); Android phone (at least 2, e.g. 1080×1920). Good screens: the home page, a lesson, a SAAT section, a Prepare for Exam practice, and the teacher dashboard.

## 6. Updating the app

- **Website changes** (lessons, design, features) appear in the app immediately; no new build is needed.
- **Native changes:** edit `mobile/`, push to `main` (the workflows build automatically), then run them with "upload" ticked. The version number goes up with each run.
- To change the icon or splash screen, replace the pictures in `mobile/assets/` and run `npm run assets` in `mobile/` (Node 24).
