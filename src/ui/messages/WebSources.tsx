import type { Source } from "@/shared/chatApi";
import { formatFullDate } from "@/shared/formatDate";
import { WORDING } from "@/shared/wording";
import { Icon } from "@/ui/shared/Icon";

/** R5, R6: shows where an answer came from, and warns about sources that may be out of date. */
export function WebSources({ sources }: { sources: Source[] }) {
  if (sources.length === 0) return null;
  return (
    <section className="web-sources">
      <h2>{WORDING.webSources}</h2>
      <ul>
        {sources.map((source, index) => (
          <li key={index} className="source">
            <SourceCard source={source} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function SourceCard({ source: { title, url, publishedOn, mayBeOutOfDate } }: { source: Source }) {
  return (
    <>
      <div className="source-body">
        <h3>{title}</h3>
        <SourceLink url={url} />
        <p className="small muted">
          {publishedOn ? `Published ${formatFullDate(publishedOn)}` : WORDING.noDateGiven}
        </p>
      </div>
      {mayBeOutOfDate && (
        <div className="source-warning">
          <Icon name="alert" />
          <div>
            <strong>{WORDING.warning}</strong>
            {WORDING.sourceMayBeOutOfDate}
          </div>
        </div>
      )}
    </>
  );
}

function SourceLink({ url }: { url: string }) {
  // Any other kind of address, such as "javascript:", could run code when clicked.
  if (!/^https?:\/\//i.test(url)) return <p className="small">{url}</p>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      <span>{url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "")}</span>
      <Icon name="link" />
      <span className="screen-reader-only">{WORDING.opensInNewTab}</span>
    </a>
  );
}
