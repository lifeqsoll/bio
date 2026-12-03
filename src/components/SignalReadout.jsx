export default function SignalReadout({ lang = "en" }) {
  const label = lang === "ru" ? "Локальный сигнал · без передачи данных" : "Local signal · no data transmitted";
  return <div className="signal-readout" aria-hidden="true">{label}</div>;
}
