/** The project owner adds an address before release (SCRUM-18). */
const CONTACT_ADDRESS: string | null = null;

/** Every statement must match docs/what-services-keep.md. The project owner approves the text. */
export const PRIVACY_NOTICE = [
  {
    title: "Your chats",
    text: "Chessmate saves your chats only in your browser. Clearing your browser data deletes them. We don’t store your messages on our server.",
  },
  {
    title: "Google",
    text: "Google’s AI answers your questions. Google receives your messages, including any chess positions. It may use them to improve its products, and people may read them. Don’t type personal details.",
  },
  {
    title: "Web search",
    text: "If our rules don’t answer your question, we send a short chess topic to Tavily, never your message. Tavily may use it to improve its service, and may pass it to other search services.",
  },
  {
    title: "Hosting",
    text: "Vercel hosts Chessmate. It handles your IP address to run the site, and keeps its logs for a short time.",
  },
  {
    title: "Microphone",
    text: "If you speak your question, your browser may send the audio to its own speech service. Chessmate receives only the text.",
  },
  {
    title: "Who can use Chessmate",
    text: "You must be 18 or over. Chessmate isn’t available in the European Economic Area, Switzerland or the United Kingdom.",
  },
  {
    title: "Contact",
    text:
      CONTACT_ADDRESS ?? "We’ll add a contact address here before Chessmate opens to the public.",
  },
];
