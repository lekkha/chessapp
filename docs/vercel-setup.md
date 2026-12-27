# Put Chessmate on Vercel (SCRUM-22)

The code is ready. These steps need the project owner's Vercel account. Use the free Hobby plan and do not add a payment method.

1. Sign in at vercel.com with GitHub, choose **Add New > Project** and import `lekkha/chessapp`. Keep the suggested Next.js settings.
2. In **Settings > Environment Variables**, add `GEMINI_API_KEY` and `TAVILY_API_KEY`. Without a Gemini key, every question gets "Something went wrong on our side". Without a Tavily key, questions that need a web search get "We couldn’t find that rule". Never set `TEST_SCENARIOS` here.
3. In **Firewall**, add one custom rule named "Chat limit":
   - If the request path equals `/api/chat`
   - Then rate limit: 10 requests in 60 seconds for each IP address, answering with 429
4. Leave Analytics and Speed Insights off.
5. Publish only after the GitHub checks pass: in **Settings > Build and Deployment > Deployment Checks**, choose **Add Checks > GitHub** and select `Code`, `Browser` and `Leaked keys`. They appear in the list after the checks have run once.

Vercel's documentation does not say whether step 5 is part of the free plan. If it asks for payment, stop there. Vercel will then publish each push even when a check fails, until another way is set up.

## Check it

- The public address opens without a login.
- A change with a failing check does not go live.
- More than 10 quick requests from one address get status 429.
- The app reads the visitor's country from the `x-vercel-ip-country` header, which Vercel adds. Check from a blocked country, for example with a VPN, that the "not available" message appears.

## If a release has a fault

1. In the Vercel project, open **Deployments** and find the last version that worked.
2. Choose **⋯ > Instant Rollback** and confirm. The old version is live again within seconds. The free plan can go back only to the version just before the current one.
3. Fix the fault, push, and wait for the checks. After a rollback, Vercel does not publish new pushes by itself, so choose **⋯ > Promote to Production** on the fixed version.

Saved chats stay in each visitor's browser, so a rollback does not delete them.
