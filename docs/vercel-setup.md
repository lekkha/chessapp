# Put Chessmate on Vercel (SCRUM-22)

The code is ready. These steps need the project owner's Vercel account. Use the free Hobby plan and do not add a payment method.

1. Sign in at vercel.com with GitHub, choose **Add New > Project** and import `lekkha/chessapp`. Keep the suggested Next.js settings.
2. In **Settings > Environment Variables**, add `GEMINI_API_KEY` and `TAVILY_API_KEY`. The app does not use them until SCRUM-26 and SCRUM-28. Never set `TEST_SCENARIOS` here.
3. In **Firewall**, add one custom rule named "Chat limit":
   - If the request path equals `/api/chat`
   - Then rate limit: 10 requests in 60 seconds for each IP address, answering with 429
4. Leave Analytics and Speed Insights off.

## Check it

- The public address opens without a login.
- More than 10 quick requests from one address get status 429.
- The app reads the visitor's country from the `x-vercel-ip-country` header, which Vercel adds. Check from a blocked country, for example with a VPN, that the "not available" message appears.
