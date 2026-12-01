import { Icon } from "./Icon";

export function SidebarButton({ close = false, onClick }) {
  const label = close ? "Close sidebar" : "Open menu";
  return <button type="button" className={close ? "sidebar-close-btn" : "sidebar-toggle-btn"} aria-label={label} onClick={onClick}><Icon name={close ? "close" : "menu"} /></button>;
}
