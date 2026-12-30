export default function BrandLogo({
  variant = "dark",
  collapsed = false,
  showSubtitle = true,
}) {
  const isLightText = variant === "dark";

  return (
    <div className="flex items-center gap-3 min-w-0">
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
          isLightText
            ? "bg-[#1769F5] text-white shadow-sm"
            : "bg-[#0B1F46] text-white shadow-sm"
        }`}
        aria-hidden="true"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4 6.5C4 5.11929 5.11929 4 6.5 4H17.5C18.8807 4 20 5.11929 20 6.5V13.5C20 14.8807 18.8807 16 17.5 16H11L6.5 20V16C5.11929 16 4 14.8807 4 13.5V6.5Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <circle cx="9.25" cy="10" r="1.15" fill="currentColor" />
          <circle cx="12" cy="10" r="1.15" fill="currentColor" />
          <circle cx="14.75" cy="10" r="1.15" fill="currentColor" />
          <path
            d="M17.2 6.8L18.1 5.9"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {!collapsed && (
        <div className="min-w-0">
          <div
            className={`truncate text-[15px] font-semibold tracking-tight leading-tight ${
              isLightText ? "text-white" : "text-ink"
            }`}
          >
            Gadaa AI Support
          </div>
          {showSubtitle && (
            <div
              className={`truncate text-[11px] leading-tight mt-0.5 ${
                isLightText ? "text-slate-300/80" : "text-ink-secondary"
              }`}
            >
              AI-powered customer support
            </div>
          )}
        </div>
      )}
    </div>
  );
}
