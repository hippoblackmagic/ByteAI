
export default function ErrorCard({ error, onRetry, debug }) {
  const offline = error?.kind === "offline";

  return (
    <div className="card err" role="alert">
      <b>
        {offline
          ? "VOLVOX cannot connect to the local AI engine."
          : "VOLVOX encountered an error."}
      </b>

      <p>
        {offline
          ? "Check that the backend is running, then try again."
          : error?.message || "Something went wrong. Please try again."}
      </p>

      {onRetry && (
        <button className="primary" onClick={onRetry}>
          Try again
        </button>
      )}

      {debug && error?.detail && (
        <details>
          <summary>Technical details</summary>
          <pre>{String(error.detail)}</pre>
        </details>
      )}
    </div>
  );
}
