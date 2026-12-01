import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { pickRandomQuote } from '../lib/quotes';
export default function QuoteBanner() {
    // Random on each mount/refresh (not seeded by date) so the quote changes
    // every time the app is opened, instead of staying fixed all day.
    const [quote] = useState(() => pickRandomQuote());
    return (_jsx("div", { className: "bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 rounded-2xl p-4 mb-3", children: _jsxs("div", { className: "flex items-start gap-2", children: [_jsx("span", { className: "text-lg flex-shrink-0", children: "\u2728" }), _jsxs("div", { className: "min-w-0", children: [_jsx("p", { className: "text-xs font-medium text-text-secondary italic", children: quote.en }), _jsx("p", { className: "text-sm font-bold text-primary mt-1", children: quote.vi }), _jsxs("p", { className: "text-xs text-text-secondary mt-1.5", children: ["\u2014 ", quote.author] })] })] }) }));
}
