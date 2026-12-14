import { Search } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../../core/settings/AppProvider";
import { formatTime } from "../../core/utils/format";

export function SearchView() {
  const { adapter } = useApp();
  const [query, setQuery] = useState("");
  const results = adapter.search(query);

  return (
    <div className="mx-auto w-full max-w-2xl px-5 pb-24 pt-8 lg:px-10 lg:pb-10">
      <h1 className="text-[32px] font-semibold tracking-[-0.045em] text-ink">
        Search
      </h1>
      <p className="mt-2 text-[14px] leading-relaxed text-secondary">
        Searches the messages saved on this device.
      </p>

      <label htmlFor="message-search" className="sr-only">
        Search messages
      </label>
      <div className="mt-6 flex min-h-12 items-center gap-3 rounded-[16px] border border-line bg-surface px-4">
        <Search size={18} className="text-muted" aria-hidden="true" />
        <input
          id="message-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search the table…"
          className="min-w-0 flex-1 bg-transparent py-3 text-[15px] text-ink placeholder:text-muted focus:outline-none"
        />
      </div>

      <div className="mt-6">
        {query.trim() && results.length === 0 ? (
          <p className="py-10 text-center text-[14px] text-secondary">
            Nothing on this device matches “{query.trim()}”.
          </p>
        ) : null}

        {results.length > 0 ? (
          <ul className="border-t border-line">
            {results.map((result) => (
              <li key={`${result.conversationId}-${result.messageId}`}>
                <Link
                  to={`/chat/${result.conversationId}`}
                  className="flex min-h-[72px] flex-col justify-center gap-1 border-b border-line py-3 hover:bg-raised/30"
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="text-[13px] font-medium text-ink">
                      {result.conversationName}
                    </span>
                    <span className="font-mono text-[10px] text-muted">
                      {formatTime(result.timestamp)}
                    </span>
                  </span>
                  <span className="line-clamp-2 text-[13px] leading-relaxed text-secondary">
                    {result.snippet}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {!query.trim() ? (
        <p className="mt-10 max-w-sm font-mono text-[10px] leading-relaxed tracking-[0.03em] text-muted">
          Search is local. In the Matrix build the server cannot search
          end-to-end encrypted message content.
        </p>
      ) : null}
    </div>
  );
}
