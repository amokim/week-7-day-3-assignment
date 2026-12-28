export default function FullPageSpinner({ label = "Loading" }) {
  return (
    <div className="center-screen">
      <div className="spinner spinner-lg" role="status" aria-label={label} />
      {label !== "Loading" && <p className="muted">{label}</p>}
    </div>
  );
}
