export default function ErrorCard({ error, onRetry, debug }) {
  const offline = error?.kind === "offline";
  return (
    <div className="card err" role="alert">
      <b>{offline ? "VOLVOX cannot connect to the local AI engine." : "Something went wrong while creating the file."}</b>
      <p>{offline ? "Check that the backend is running, then try again." : "Try again, or rephrase your request."}</p>
      {onRetry && <button className="primary" onClick={onRetry}>{offline ? "Retry" : "Try again"}</button>}
      {debug && error?.detail && <details><summary>Technical details</summary><pre>{error.detail}</pre></details>}
    </div>
  );
}
