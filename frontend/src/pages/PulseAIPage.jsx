import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Bot, Send, ShieldCheck, Sparkles, User } from 'lucide-react';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { askPulseAI } from '../services/api';
import { extractErrorMessage, formatTimestamp } from '../utils/format';

const SUGGESTED_QUESTIONS = [
  'What is happening in the crypto market today?',
  'Which assets show unusual trading volume or activity?',
  'Compare BTC and ETH market performance right now.',
  'Explain why the top flagged assets were detected by PulseDetect.',
  'What are the major market risks visible in this dataset?',
];

export function PulseAIPage() {
  const [searchParams] = useSearchParams();
  const initialSymbol = searchParams.get('symbol') || '';

  const [question, setQuestion] = useState(
    initialSymbol
      ? `Analyze ${initialSymbol.toUpperCase()} using current market data and PulseDetect signals.`
      : ''
  );
  const [focusSymbol, setFocusSymbol] = useState(initialSymbol.toUpperCase());
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    const sym = searchParams.get('symbol');
    if (sym) {
      setFocusSymbol(sym.toUpperCase());
    }
  }, [searchParams]);

  const researchMutation = useMutation({
    mutationFn: ({ q, sym }) =>
      askPulseAI({
        question: q,
        focusSymbol: sym ? sym.trim().toUpperCase() : undefined,
      }),
    onSuccess: (res, variables) => {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          role: 'assistant',
          content: res.data.answer,
          model: res.data.model,
          groundedAt: res.data.groundedAt,
          usedFallback: res.data.usedFallback,
          question: variables.q,
        },
      ]);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (trimmed.length < 3 || researchMutation.isPending) return;

    setMessages((prev) => [
      ...prev,
      { id: Date.now() - 1, role: 'user', content: trimmed, focusSymbol },
    ]);
    researchMutation.mutate({ q: trimmed, sym: focusSymbol });
    setQuestion('');
  };

  const handleQuickPrompt = (promptText) => {
    if (researchMutation.isPending) return;
    setMessages((prev) => [
      ...prev,
      { id: Date.now() - 1, role: 'user', content: promptText, focusSymbol },
    ]);
    researchMutation.mutate({ q: promptText, sym: focusSymbol });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-white">
            PulseAI — Grounded Market Research Assistant
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Ask questions about live CoinMarketCap data and PulseDetect ML findings.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-800/60 bg-emerald-950/40 px-3 py-1 text-xs font-medium text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Data-Grounded Mode
        </div>
      </div>

      <div className="rounded-xl border border-[#2A2418] bg-[#121216] p-4">
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Suggested Research Prompts
        </p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={researchMutation.isPending}
              onClick={() => handleQuickPrompt(q)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A2418] bg-[#181611] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#FBBF24] hover:text-[#FBBF24] disabled:opacity-50 transition-colors"
            >
              <Sparkles className="h-3 w-3 text-[#FBBF24]" />
              {q}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {messages.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#27272A] bg-[#111114] p-8 text-center">
            <Bot className="mx-auto h-8 w-8 text-blue-400" />
            <p className="mt-2 font-heading text-base font-bold text-white">
              Ready to analyze live market data
            </p>
            <p className="mx-auto mt-1 max-w-lg text-sm text-[#A1A1AA]">
              Click a suggested prompt above or type your own question below. PulseAI retrieves live
              CoinMarketCap metrics and PulseDetect anomaly scores before answering.
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`rounded-xl border p-4 ${
              msg.role === 'user'
                ? 'border-zinc-600 bg-[#18181B]'
                : 'border-[#27272A] bg-[#111114]'
            }`}
          >
            <div className="mb-2 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-semibold text-white">
                {msg.role === 'user' ? (
                  <>
                    <User className="h-4 w-4 text-blue-400" />
                    <span>You</span>
                    {msg.focusSymbol && (
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-blue-300">
                        Focus: {msg.focusSymbol}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <Bot className="h-4 w-4 text-cyan-400" />
                    <span>PulseAI</span>
                  </>
                )}
              </div>
              {msg.groundedAt && (
                <span className="text-[11px] text-[#A1A1AA]">
                  Data retrieved: {formatTimestamp(msg.groundedAt)} • {msg.model}
                </span>
              )}
            </div>
            <div className="text-sm leading-relaxed text-slate-200">
              {msg.role === 'assistant' ? (
                <MarkdownRenderer content={msg.content} />
              ) : (
                <p className="whitespace-pre-wrap">{msg.content}</p>
              )}
            </div>
          </div>
        ))}

        {researchMutation.isPending && (
          <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4 text-sm text-[#A1A1AA] animate-pulse">
            Retrieving live CoinMarketCap metrics &amp; PulseDetect signals, then synthesizing research...
          </div>
        )}

        {researchMutation.isError && (
          <div className="rounded-xl border border-red-900/60 bg-red-950/30 p-4 text-sm text-red-200">
            {extractErrorMessage(researchMutation.error)}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[#27272A] bg-[#111114] p-4 space-y-3"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={focusSymbol}
            onChange={(e) => setFocusSymbol(e.target.value.toUpperCase())}
            placeholder="Focus symbol (optional)"
            className="sm:w-52 rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 font-mono text-sm text-white placeholder:text-zinc-500"
          />
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask PulseAI about market conditions, liquidity, or anomalies..."
            maxLength={800}
            className="flex-1 rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-sm text-white placeholder:text-zinc-500"
          />
          <button
            type="submit"
            disabled={researchMutation.isPending || question.trim().length < 3}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#F59E0B] px-4 py-2 text-xs font-bold text-[#09090B] hover:brightness-110 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            Ask PulseAI
          </button>
        </div>
        <p className="text-[11px] text-[#A1A1AA]">
          Informational market research only. PulseAI never invents prices or guarantees future performance.
        </p>
      </form>
    </div>
  );
}
